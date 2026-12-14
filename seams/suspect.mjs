#!/usr/bin/env node
// seams/suspect.mjs — 가리킨 절이 바뀌면, 그 절을 가리키는 문서를 "다시 볼 것"으로 올린다
//
//   node seams/suspect.mjs                     검사 — 다시 볼 것 · 깨진 가리킴이 있으면 exit 1
//   node seams/suspect.mjs --mine 황인찬        내 문서(스토리 담당 이름)만 본다
//   node seams/suspect.mjs --init              아직 적히지 않은 가리킴을 지금 내용으로 적는다(다시 볼 것은 건드리지 않는다)
//   node seams/suspect.mjs --clear G-24        읽고 확인했다 — 경로에 G-24가 든 문서의 다시 볼 것을 지금 내용으로 적는다
//   node seams/suspect.mjs --clear G-24 Topics     그중 가리킨 곳 경로에 Topics가 든 것만
//   node seams/suspect.mjs --clear --all       전부 확인했다
//
// 생각은 Doorstop의 suspect link에서 가져왔다 — 가리킴마다 "확인했을 때의 가리킨 절 지문"을 적어 두고,
// 지금 지문과 다르면 그 가리킴은 다시 봐야 한다. 정본 한 절을 고치면 그 절을 옮겨 적은 문서가 전부 올라온다.
//   - 가리킴: 마크다운 링크 [글](경로.md#절). 절(#)이 없는 링크는 세지 않는다(파일 전체는 너무 자주 바뀐다).
//   - 지문: 가리킨 절(그 제목부터 같은 높이나 더 높은 다음 제목 전까지)의 sha256 앞 12자. 줄 끝 공백 · 빈 줄 · HTML 주석은 뺀다.
//   - 원장: seams/suspect-reviewed.txt — 한 줄에 `가리키는 문서|가리킨 문서#절|지문`. 정렬해 쓴다(합칠 때 덜 부딪힌다).
//   - docs/drafts 는 가리키는 쪽으로 세지 않는다(옛 초안이다).
// 고치는 사람이 쓰는 차례: 정본을 고친다 → 이 스크립트를 돌린다 → 올라온 문서를 같이 고치거나 그대로 둬도 되는지 읽는다 → --clear → 같은 커밋에 원장도 넣는다.
// 이 스크립트는 내용이 맞는지 판정하지 않는다 — "다시 읽어야 하는 곳"만 빠짐없이 알려 준다.
// 의존성 0 (Node 18+). 리포 루트에서 돌린다.
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, posix } from "node:path";

const LEDGER = "seams/suspect-reviewed.txt";
const SKIP_DIR = new Set([".git", "node_modules", ".claude"]);
const NOT_CHILD = [/^docs\/drafts\//, /^docs\/verify\/evidence\//];
const args = process.argv.slice(2);
const has = (k) => args.includes(k);
const opt = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : undefined; };
if (!existsSync("docs")) { console.error("리포 루트에서 돌린다 — docs/ 가 없다"); process.exit(2); }

// ── 1. 문서 읽기
const walk = (d, out = []) => {
  for (const n of readdirSync(d)) {
    if (SKIP_DIR.has(n)) continue;
    const p = d === "." ? n : `${d}/${n}`;
    if (statSync(p).isDirectory()) walk(p, out); else if (n.endsWith(".md")) out.push(p);
  }
  return out;
};
const FILES = walk(".").sort();
const TEXT = Object.fromEntries(FILES.map((f) => [f, readFileSync(f, "utf8").split(/\r?\n/)]));

// ── 2. 제목 → 절. GitHub이 앵커를 만드는 방식: 소문자 · 글자/숫자/밑줄/붙임표/공백만 남김 · 공백은 붙임표 · 같은 이름은 -1, -2
const slug = (s) => s.trim().toLowerCase().replace(/[^\p{L}\p{N}\p{M}_\- ]/gu, "").replace(/ /g, "-");
const SECTIONS = {};   // 파일 → Map(앵커 → 지문)
for (const f of FILES) {
  const L = TEXT[f], heads = [], seen = new Map();
  let fence = false;
  L.forEach((l, i) => {
    if (/^\s*(```|~~~)/.test(l)) { fence = !fence; return; }
    if (fence) return;
    const m = l.match(/^(#{1,6})\s+(.+?)\s*#*\s*$/);
    if (!m) return;
    const title = m[2].replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/[`*]/g, "");   // 제목 안의 링크 · 강조는 글자만
    let a = slug(title);
    const n = seen.get(a) ?? 0; seen.set(a, n + 1); if (n) a = `${a}-${n}`;
    heads.push({ i, level: m[1].length, a });
  });
  const map = new Map();
  heads.forEach((h, k) => {
    let end = L.length;
    for (let j = k + 1; j < heads.length; j++) if (heads[j].level <= h.level) { end = heads[j].i; break; }
    const body = L.slice(h.i, end).join("\n").replace(/<!--[\s\S]*?-->/g, "").split("\n").map((x) => x.trimEnd()).filter((x) => x !== "").join("\n");
    map.set(h.a, createHash("sha256").update(body).digest("hex").slice(0, 12));
  });
  SECTIONS[f] = map;
}

// ── 3. 가리킴 모으기
const owner = (f) => { const m = TEXT[f].slice(0, 8).join("\n").match(/스토리 담당:\s*([^(·\n]+)/); return m ? m[1].trim() : ""; };
const LINK = /\[[^\]]*\]\(([^)\s#]+\.md)#([^)\s]+)\)/g;
const links = new Map();   // "child|parent#anchor" → { child, parent, anchor, line, now }
const broken = [];
for (const f of FILES) {
  if (NOT_CHILD.some((r) => r.test(f))) continue;
  let fence = false;
  TEXT[f].forEach((l, i) => {
    if (/^\s*(```|~~~)/.test(l)) { fence = !fence; return; }
    if (fence) return;
    for (const m of l.replace(/`[^`]*`/g, (c) => (c.includes("](") ? "" : c)).matchAll(LINK)) {   // 백틱 안에 통째로 든 링크는 예시다
      if (/^[a-z]+:\/\//i.test(m[1])) continue;
      const parent = posix.normalize(posix.join(dirname(f).replace(/\\/g, "/"), decodeURI(m[1]))).replace(/^\.\//, "");
      if (parent === f) continue;
      let anchor; try { anchor = decodeURIComponent(m[2]).toLowerCase(); } catch { anchor = m[2].toLowerCase(); }
      const key = `${f}|${parent}#${anchor}`;
      if (links.has(key)) continue;
      const now = SECTIONS[parent]?.get(anchor);
      if (!now) { broken.push({ child: f, line: i + 1, parent, anchor, why: SECTIONS[parent] ? "절이 없다" : "파일이 없다" }); continue; }
      links.set(key, { child: f, parent, anchor, line: i + 1, now });
    }
  });
}

// ── 4. 원장과 대조
const reviewed = new Map();
if (existsSync(LEDGER)) for (const l of readFileSync(LEDGER, "utf8").split(/\r?\n/)) {
  if (!l || l.startsWith("#")) continue;
  const k = l.lastIndexOf("|"); if (k > 0) reviewed.set(l.slice(0, k), l.slice(k + 1));
}
const fresh = [], suspect = [];
for (const [key, v] of links) {
  const was = reviewed.get(key);
  if (was === undefined) fresh.push(key); else if (was !== v.now) suspect.push(key);
}
const save = () => {
  const head = [
    "# 가리킴마다 확인했을 때의 가리킨 절 지문. seams/suspect.mjs 가 읽고 쓴다 — 손으로 고치지 않는다.",
    "# 가리키는 문서|가리킨 문서#절|지문",
  ];
  const body = [...links.keys()].filter((k) => reviewed.has(k)).sort().map((k) => `${k}|${reviewed.get(k)}`);   // 없어진 가리킴은 여기서 빠진다
  writeFileSync(LEDGER, [...head, ...body].join("\n") + "\n");
};

// ── 5. 적기: --init · --clear
if (has("--init")) {
  for (const k of fresh) reviewed.set(k, links.get(k).now);
  save();
  console.log(`적었다 — 새 가리킴 ${fresh.length}개 · 원장 ${[...links.keys()].filter((k) => reviewed.has(k)).length}줄 (${LEDGER})`);
  if (suspect.length) console.log(`다시 볼 것 ${suspect.length}개는 그대로 있다 — node seams/suspect.mjs`);
  process.exit(0);
}
if (has("--clear")) {
  const rest = args.slice(args.indexOf("--clear") + 1).filter((a) => !a.startsWith("--"));
  const all = has("--all");
  if (!all && !rest.length) { console.error("사용: node seams/suspect.mjs --clear <문서 경로의 일부> [가리킨 곳 경로의 일부]   또는   --clear --all"); process.exit(2); }
  const [c, p] = rest;
  const hit = suspect.filter((k) => all || (links.get(k).child.includes(c) && (!p || `${links.get(k).parent}#${links.get(k).anchor}`.includes(p))));
  for (const k of hit) reviewed.set(k, links.get(k).now);
  save();
  console.log(`확인으로 적었다 — ${hit.length}개 · 남은 다시 볼 것 ${suspect.length - hit.length}개`);
  for (const k of hit) console.log(`  ${links.get(k).child} → ${links.get(k).parent}#${links.get(k).anchor}`);
  process.exit(0);
}

// ── 6. 검사 출력
const mine = opt("--mine");
const keep = (child) => !mine || owner(child).includes(mine);
const S = suspect.filter((k) => keep(links.get(k).child));
const B = broken.filter((b) => keep(b.child));
console.log(`가리킴 ${links.size}개 · 확인됨 ${links.size - fresh.length - suspect.length} · 새 가리킴 ${fresh.length} · 다시 볼 것 ${S.length}${mine ? `(${mine})` : ""} · 깨진 가리킴 ${B.length}`);
if (!existsSync(LEDGER)) console.log(`\n원장이 없다 — 지금 상태를 출발점으로 적으려면: node seams/suspect.mjs --init`);
else if (fresh.length) console.log(`\n새 가리킴 ${fresh.length}개는 아직 적히지 않았다 — 가리킨 절을 읽고 썼으면: node seams/suspect.mjs --init`);

if (S.length) {
  console.log(`\n■ 다시 볼 것 — 가리킨 절이 확인한 뒤에 바뀌었다. 바뀐 절마다 그 절을 가리키는 문서다`);
  const by = new Map();
  for (const k of S) { const v = links.get(k), t = `${v.parent}#${v.anchor}`; (by.get(t) ?? by.set(t, []).get(t)).push(v); }
  for (const [t, vs] of [...by].sort()) {
    console.log(`\n${t}`);
    for (const v of vs.sort((a, b) => a.child.localeCompare(b.child))) console.log(`  ← ${v.child}:${v.line}${owner(v.child) ? ` (${owner(v.child)})` : ""}`);
  }
  console.log(`\n무엇이 바뀌었는지: git log -p -- <가리킨 문서>   ·   읽고 맞췄으면: node seams/suspect.mjs --clear <문서 경로의 일부>`);
}
if (B.length) {
  console.log(`\n■ 깨진 가리킴 — 가리킨 절이나 파일이 없다`);
  for (const b of B) console.log(`  ${b.child}:${b.line} → ${b.parent}#${b.anchor} (${b.why})${owner(b.child) ? ` (${owner(b.child)})` : ""}`);
}
process.exit(S.length || B.length ? 1 : 0);
