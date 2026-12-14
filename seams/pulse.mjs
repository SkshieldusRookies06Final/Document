#!/usr/bin/env node
// seams/pulse.mjs — 주간 현황판: 사람·브랜치·티켓·목표 원장을 리포에서 뽑는다  (spec-bootcamp-long chapters/management.md §3)
//
//   node seams/pulse.mjs [--days 7] [--stale 3] [--ticket-days 5] [--wip 2] [--main main]
//                        [--team-file team.txt] [--goals GOALS.md] [--tasks docs/tasks] [--spec docs/spec] [--now YYYY-MM-DD]
//   node seams/pulse.mjs --stories                스토리 보드 — 제품 백로그(목표 원장)의 행 전부를 스토리로 보고, 행마다 인수 시나리오 수(기능 명세서 "테스트" 절의 표의 스토리 칸)와
//                                                 그 스토리에 달린 티켓(담당 · main에 들어감/진행/미착수)을 한 표로 낸다. 기본 출력에는 탐색·실행 중인 스토리만 나온다.
//   node seams/pulse.mjs --gate [--must-closed]   게이트 모드 — 목표 원장만 판정한다: NO-EVIDENCE·NO-TICKET이 있으면 exit 1,
//                                                 --must-closed면 필수 행이 남아도 exit 1, GOALS.md를 못 읽으면 exit 2. 사람 신호는 판정에 쓰지 않는다.
//   node seams/pulse.mjs --daily [--now YYYY-MM-DD]   데일리 스크럼 초안 — 사람마다 직전 작업일에 커밋한 티켓 · main에 들어간 것 · 진행 중인 것 · 신호.
//                                                 과정 양식(데일리 스크럼 표)에 옮겨 적는 재료다. 미완료 사유 · 막힌 부분 · 요청사항은 사람이 적는다.
// 진행률: 목표 원장의 닫힌 행 / (전체 − 보류). 느낌이 아니라 증거가 붙은 닫힘만 센다(NO-EVIDENCE 행은 빼고 센다).
//
// 기본은 현황판이다 — 신호가 있어도 exit 0. (exit 2 = git 리포가 아니거나 기준 브랜치가 없음) 게이트로 쓰려면 --gate.
// 신호: QUIET(무소식) · STALE-BRANCH(묵은 브랜치) · LONG-TICKET(오래 열린 티켓) · WIP(동시 진행 초과) · NO-TAG([G00-T-###]도 [문서]도 없는 main 커밋 — [문서]는 태스크 번호가 없는 문서 · 저장소 설정 커밋의 표시다)
//       · NO-TICKET(탐색·실행 중인 목표 행을 가리키는 티켓 없음 — 티켓 머리 줄 **목표:** G-nn) · NO-EVIDENCE(증거 없는 닫힘)
//       · NOT-READY(실행 중인 스토리의 인수 시나리오에 빈 칸이 있음) · NO-STORY(스토리 칸이 비었거나 백로그에 없는 번호를 가리키는 시나리오)
//         — 둘은 현황 신호다. --gate 판정에는 넣지 않는다.
// 날 수는 전부 작업일(월~금)로 센다. 커밋 수는 기여도가 아니다 — 순위를 매기는 데 쓰지 않는다.
// 한계: squash 머지한 브랜치는 "안 들어간 커밋"으로 보인다 — 머지한 브랜치는 지운다(원격 포함).
// 의존성 0 (Node 18+ · git). 리포 루트에서 실행한다. 원격 브랜치를 보려면 먼저 git fetch --prune.
import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync, existsSync } from "node:fs";

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const DAYS = Number(opt("--days", 7)), STALE = Number(opt("--stale", 3)), TDAYS = Number(opt("--ticket-days", 5)), WIP = Number(opt("--wip", 2));
const TEAM = opt("--team-file", "team.txt"), GOALS = opt("--goals", "GOALS.md"), TASKS = opt("--tasks", "docs/tasks"), SPEC = opt("--spec", "docs/spec");
const now = opt("--now") ? new Date(opt("--now") + "T23:59:59Z") : new Date();

const git = (...a) => {
  try { return execFileSync("git", ["-c", "core.quotepath=off", ...a], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).split("\n").filter(Boolean); }
  catch { return null; }
};
if (!git("rev-parse", "--git-dir")) { console.error("git 리포가 아니다 — 리포 루트에서 실행한다"); process.exit(2); }
let MAIN = opt("--main");
if (!MAIN) MAIN = ["main", "master", "origin/main", "origin/master"].find((b) => git("rev-parse", "--verify", "--quiet", b));
if (!MAIN || !git("rev-parse", "--verify", "--quiet", MAIN)) { console.error(`기준 브랜치가 없다: ${MAIN ?? "main"} — --main 으로 지정한다`); process.exit(2); }

// 작업일 차이 (a 다음 날부터 b까지의 평일 수)
const workdays = (a, b) => {
  let n = 0; const d = new Date(Date.UTC(a.getUTCFullYear(), a.getUTCMonth(), a.getUTCDate()));
  const e = Date.UTC(b.getUTCFullYear(), b.getUTCMonth(), b.getUTCDate());
  while (d.getTime() < e) { d.setUTCDate(d.getUTCDate() + 1); const w = d.getUTCDay(); if (w !== 0 && w !== 6) n++; }
  return n;
};
const ymd = (d) => d.toISOString().slice(5, 10).replace("-", "/");
const SEP = "\x1f";
const parseLog = (lines) => (lines ?? []).map((l) => { const [h, an, ct, s] = l.split(SEP); return { h, an, t: new Date(Number(ct) * 1000), s: s ?? "" }; });
const fmt = `--format=%H${SEP}%an${SEP}%ct${SEP}%s`;
const all = parseLog(git("log", "--all", "--no-merges", fmt)).filter((c) => c.t <= now);
const onMain = parseLog(git("log", MAIN, "--no-merges", fmt)).filter((c) => c.t <= now);
const mainSet = new Set(onMain.map((c) => c.h));
const since = new Date(now.getTime() - DAYS * 86400000);
const flags = { QUIET: 0, "STALE-BRANCH": 0, "LONG-TICKET": 0, WIP: 0, "NO-TAG": 0, "NO-TICKET": 0, "NO-EVIDENCE": 0, "NOT-READY": 0, "NO-STORY": 0 };
const out = [];
let goalsRead = false, mustLeft = 0, progress = "미검사(목표 원장 없음)";
const stories = [];   // 제품 백로그의 행 = 스토리 { id, title, st }

// ── 1. 사람
const alias = new Map(); const team = [];
if (existsSync(TEAM)) {
  for (const raw of readFileSync(TEAM, "utf8").split("\n")) {
    const l = raw.replace(/#.*/, "").trim(); if (!l) continue;
    const [name, rest] = l.split("=").map((x) => x.trim());
    team.push(name); alias.set(name, name);
    for (const a of (rest ?? "").split(",").map((x) => x.trim()).filter(Boolean)) alias.set(a, name);
  }
}
const who = (an) => alias.get(an) ?? an;
const people = new Map(team.map((n) => [n, null]));
for (const c of all) if (!people.has(who(c.an))) people.set(who(c.an), null);
out.push(`## pulse — ${now.toISOString().slice(0, 10)} · 최근 ${DAYS}일 · 기준 ${MAIN}`);
out.push("");
out.push("### 사람 (순위가 아니다 — 신호만 본다)");
out.push("| 이름 | 기간 커밋 | 그중 main | 마지막 커밋 | 지난 작업일 | 신호 |");
out.push("|---|---|---|---|---|---|");
for (const name of people.keys()) {
  const mine = all.filter((c) => who(c.an) === name);
  const recent = mine.filter((c) => c.t >= since);
  const last = mine.reduce((a, c) => (!a || c.t > a ? c.t : a), null);
  const gap = last ? workdays(last, now) : null;
  let sig = "";
  if (gap === null || gap >= STALE) { sig = "QUIET"; flags.QUIET++; }
  const note = !existsSync(TEAM) || team.includes(name) ? "" : " (team.txt에 없음)";
  out.push(`| ${name}${note} | ${recent.length} | ${recent.filter((c) => mainSet.has(c.h)).length} | ${last ? ymd(last) : "없음"} | ${gap ?? "—"} | ${sig} |`);
}
if (!existsSync(TEAM)) out.push(`\n> ${TEAM} 없음 — 한 번도 커밋하지 않은 사람은 이 표에 안 나온다.`);

// ── 2. 브랜치 (main에 안 들어간 커밋이 있는 것)
const refs = git("for-each-ref", "refs/heads", "refs/remotes", "--format=%(refname)") ?? [];
const seen = new Map();
for (const r of refs) {
  if (/\/HEAD$/.test(r)) continue;
  const short = r.replace(/^refs\/heads\//, "").replace(/^refs\/remotes\/[^/]+\//, "");
  if (short === MAIN.replace(/^origin\//, "")) continue;
  if (!seen.has(short) || r.startsWith("refs/remotes/")) seen.set(short, r);
}
const rows = [];
for (const [short, ref] of seen) {
  const ahead = parseLog(git("log", `${MAIN}..${ref}`, "--no-merges", fmt)).filter((c) => c.t <= now);
  if (!ahead.length) continue;
  const oldest = ahead.at(-1), newest = ahead[0];
  const age = workdays(oldest.t, now);
  let sig = ""; if (age >= STALE) { sig = "STALE-BRANCH"; flags["STALE-BRANCH"]++; }
  rows.push({ short, n: ahead.length, who: who(newest.an), age, last: ymd(newest.t), sig });
}
out.push("");
out.push("### 브랜치 — main에 안 들어간 커밋");
if (!rows.length) out.push("없음");
else {
  out.push("| 브랜치 | 커밋 | 마지막 작성자 | 가장 오래된 미머지 커밋 뒤 작업일 | 마지막 커밋 | 신호 |");
  out.push("|---|---|---|---|---|---|");
  for (const r of rows.sort((a, b) => b.age - a.age)) out.push(`| ${r.short} | ${r.n} | ${r.who} | ${r.age} | ${r.last} | ${r.sig} |`);
}

// ── 3. 티켓 — 커밋 제목의 [G04a-T-001] 로 센다. 태스크 번호는 스토리마다 001부터라 스토리 번호까지가 태스크 ID다
const TASK_ID = String.raw`G\d+[a-z]?-T-\d{3,}`;
const tagOf = (s) => [...s.matchAll(new RegExp(`\\[(${TASK_ID})\\]`, "g"))].map((m) => m[1]);
// 태스크 파일 이름에서 ID를 찾는다 — G04a-T-001-이름.md → G04a-T-001
const idOfFile = (n) => n.split("/").pop().match(new RegExp(`^(${TASK_ID})(?=-|\\.md$)`))?.[1];
const tix = new Map();
const files = existsSync(TASKS) ? readdirSync(TASKS, { recursive: true }).map((n) => n.replace(/\\/g, "/")).filter((n) => /\.md$/.test(n) && idOfFile(n)) : [];
const goalRefs = new Set();   // 티켓 파일이 가리키는 목표 행 (머리 쪽 '목표:' 줄의 G-nn)
const storyTix = new Map();   // 스토리(G-nn) → 그 스토리에 달린 티켓 번호들
const ownerOf = new Map();    // 티켓 번호 → 머리 줄 **담당:** 의 이름
for (const f of files) {
  const id = idOfFile(f);
  tix.set(id, { file: true, first: null, main: false, who: new Set() });
  for (const l of readFileSync(`${TASKS}/${f}`, "utf8").split("\n").slice(0, 12)) {
    const o = l.match(/담당:\**\s*([^·|*\n]+)/); if (o && !ownerOf.has(id)) ownerOf.set(id, o[1].trim());
    if (/목표/.test(l)) for (const m of l.matchAll(/G-\d+[a-z]?(?:-[a-z])?/g)) { goalRefs.add(m[0]); storyTix.set(m[0], [...new Set([...(storyTix.get(m[0]) ?? []), id])]); }
  }
}
for (const c of all) for (const id of tagOf(c.s)) {
  const t = tix.get(id) ?? { file: false, first: null, main: false, who: new Set() };
  t.who.add(who(c.an));
  if (!t.first || c.t < t.first) t.first = c.t;
  if (mainSet.has(c.h)) t.main = true;
  tix.set(id, t);
}
let merged = 0, open = 0, idle = 0; const long = [], orphan = [], wipBy = new Map();
for (const [id, t] of [...tix].sort()) {
  if (!t.file && files.length) orphan.push(id);
  if (t.main) merged++;
  else if (t.first) {
    open++; const d = workdays(t.first, now); if (d >= TDAYS) { long.push(`${id}(${d}일)`); flags["LONG-TICKET"]++; }
    for (const n of t.who) wipBy.set(n, [...(wipBy.get(n) ?? []), id]);
  }
  else idle++;
}
out.push("");
out.push("### 티켓");
out.push(`main에 들어감 ${merged} · 진행(커밋은 있고 main에 없음) ${open} · 미착수 ${idle}${files.length ? "" : ` · ${TASKS}/ 폴더에 티켓 파일 없음(커밋 태그로만 셈)`}`);
if (long.length) out.push(`LONG-TICKET: ${long.join(" · ")}`);
const over = [...wipBy].filter(([, ids]) => ids.length > WIP);
flags.WIP = over.length;
if (over.length) out.push(`WIP(동시 진행 ${WIP}개 초과): ${over.map(([n, ids]) => `${n} ${ids.length}개(${ids.join(",")})`).join(" · ")}`);
if (orphan.length) out.push(`티켓 파일 없는 태그: ${orphan.join(" · ")}`);
const isDoc = (s) => /^\[문서\]/.test(s.trim());   // 태스크 번호가 없는 문서 · 저장소 설정 커밋(깃허브_운영_규칙.md 6절)
const untagged = onMain.filter((c) => c.t >= since && !tagOf(c.s).length && !isDoc(c.s));
flags["NO-TAG"] = untagged.length;
if (untagged.length) {
  out.push(`NO-TAG ${untagged.length}건:`);
  for (const c of untagged.slice(0, 5)) out.push(`- ${c.h.slice(0, 7)} ${who(c.an)}: ${c.s}`);
  if (untagged.length > 5) out.push(`- … 외 ${untagged.length - 5}건`);
}

// ── 4. 목표 원장
out.push("");
out.push("### 목표 원장");
if (!existsSync(GOALS)) out.push(`${GOALS} 없음 — 미검사`);
else {
  const lines = readFileSync(GOALS, "utf8").split("\n");
  const cells = (l) => l.split(/(?<!\\)\|/).slice(1, -1).map((x) => x.trim());
  const hi = lines.findIndex((l) => /^\|\s*ID\s*\|/.test(l));
  if (hi < 0) out.push("`| ID |` 로 시작하는 표 헤더가 없다 — 미검사");
  else {
    const head = cells(lines[hi]);
    const col = (re) => head.findIndex((h) => re.test(h));
    const iS = col(/^상태/), iE = col(/^증거/), iW = col(/^무게/), iR = col(/^슬라이스/);
    if (iS < 0 || iE < 0) out.push("헤더에 `증거` · `상태` 열이 없다 — 미검사");
    else {
      const cnt = {}; const noev = [], noticket = [], slice = {}; let must = 0, mustOpen = 0, mustNoEv = 0, total = 0;
      for (const l of lines.slice(hi + 2)) {
        if (!/^\|\s*G-\d+/.test(l)) { if (!l.trim().startsWith("|")) break; continue; }
        const c = cells(l); let st = c[iS] || "빈칸"; total++;
        if (st === "진행") st = "실행";   // 0.1.x 낱말
        stories.push({ id: c[0], title: c[1] ?? "", st });
        if ((st === "탐색" || st === "실행") && files.length && !goalRefs.has(c[0])) { noticket.push(c[0]); flags["NO-TICKET"]++; }
        if (iR >= 0 && /^R\d/.test(c[iR])) { const r = (slice[c[iR]] ??= { n: 0, done: 0 }); r.n++; if (st === "닫힘" || st === "보류") r.done++; }
        cnt[st] = (cnt[st] ?? 0) + 1;
        if (st === "닫힘" && !c[iE]) { noev.push(c[0]); flags["NO-EVIDENCE"]++; if (iW >= 0 && c[iW] === "필수") mustNoEv++; }
        if (iW >= 0 && c[iW] === "필수") { must++; if (st !== "닫힘" && st !== "보류") mustOpen++; }
      }
      goalsRead = true; mustLeft = mustOpen;
      const blank = total - (cnt["닫힘"] ?? 0) - (cnt["보류"] ?? 0);
      const base = total - (cnt["보류"] ?? 0), done = (cnt["닫힘"] ?? 0) - noev.length;
      progress = base ? `${Math.round((done / base) * 100)}% (닫힘 ${done} / ${base}행${iW >= 0 && must ? ` · 필수 ${must - mustOpen - mustNoEv}/${must}` : ""})` : "미검사(행 0)";
      out.push(`**진행률 ${progress}** — 증거가 붙은 닫힘만 센다`);
      out.push(`전체 ${total}행 · 닫힘 ${cnt["닫힘"] ?? 0} · 실행 ${cnt["실행"] ?? 0} · 탐색 ${cnt["탐색"] ?? 0} · 빈칸 ${cnt["빈칸"] ?? 0} · 보류 ${cnt["보류"] ?? 0} → **남은 칸 ${blank}**${iW >= 0 ? ` (필수 ${must}행 중 ${mustOpen}행 남음)` : ""}`);
      const sk = Object.keys(slice).sort();
      if (sk.length) {
        out.push(`슬라이스: ${sk.map((k) => `${k} ${slice[k].done}/${slice[k].n}`).join(" · ")}`);
        const firstOpen = sk.find((k) => slice[k].done < slice[k].n);
        const jumped = lines.slice(hi + 2).filter((l) => /^\|\s*G-\d+/.test(l)).map(cells).filter((c) => /^R\d/.test(c[iR]) && c[iR] > firstOpen && ["탐색", "실행", "진행"].includes(c[iS])).map((c) => c[0]);
        if (firstOpen && jumped.length) out.push(`순서: ${firstOpen}이 안 닫혔는데 뒤 슬라이스가 열려 있다 — ${jumped.join(" · ")}`);
      }
      const odd = Object.keys(cnt).filter((k) => !["닫힘", "실행", "탐색", "빈칸", "보류"].includes(k));
      if (odd.length) out.push(`알 수 없는 상태 낱말: ${odd.join(" · ")} — 빈칸/탐색/실행/닫힘/보류 다섯만 쓴다`);
      if (noticket.length) out.push(`NO-TICKET: ${noticket.join(" · ")} — 탐색·실행 중인데 이 행을 가리키는 티켓(머리 줄 **목표:** G-nn)이 없다`);
      if (noev.length) out.push(`NO-EVIDENCE: ${noev.join(" · ")} — 증거 칸이 비었다. 실행으로 되돌린다`);
    }
  }
}

// ── 5. 스토리 — 백로그 행마다 인수 시나리오(기능 명세서 "테스트" 절의 표)와 티켓을 모은다
const ALLSTORIES = args.includes("--stories");
const scen = new Map(); const orphanScen = []; let scenFiles = 0, oldFmt = 0;
if (existsSync(SPEC)) {
  const cellsOf = (l) => l.split(/(?<!\\)\|/).slice(1, -1).map((x) => x.trim());
  for (const f of readdirSync(SPEC).filter((n) => n.endsWith(".md")).sort()) {
    let t = readFileSync(`${SPEC}/${f}`, "utf8");
    // 2026-12-08(ADR-123): 인수 시나리오 행은 <SPEC>/../stories/G-번호.md(조각은 번호 뒤에 글자)에 있다 — 스토리 명세의 "테스트" 절 머리 아래에 끼워 읽는다
    const sid = f.match(/^(G-\d+)_/), sdir = `${SPEC}/../stories`;
    if (sid && existsSync(sdir)) {
      const rows = readdirSync(sdir).filter((n) => new RegExp(`^${sid[1]}[a-z]?\\.md$`).test(n)).sort()
        .flatMap((n) => readFileSync(`${sdir}/${n}`, "utf8").split(/\r?\n/).filter((l) => /^\| test_/.test(l)));
      if (rows.length) t = t.replace(/^(##\s*(?:9\.\s*)?테스트[^\n]*\n)/m, (h) => h + rows.join("\n") + "\n");
    }
    const m = t.match(/^##\s*(?:9\.\s*)?테스트[^\n]*\n([\s\S]*?)(?=^##\s|(?![\s\S]))/m); if (!m) continue;
    let used = false;
    for (const l of m[1].replace(/<!--[\s\S]*?-->/g, "").split("\n")) {
      const name = l.match(/(?<![A-Za-z0-9_])test_\w+/); if (!name) continue;
      if (!/^\s*\|/.test(l)) { if (/(?<![A-Za-z0-9_])test_\w+/.test(l.replace(/`[^`]*`/g, ""))) oldFmt++; continue; }
      used = true;
      const c = cellsOf(l); const ids = [...(c[1] ?? "").matchAll(/G-\d+[a-z]?(?:-[a-z])?/g)].map((x) => x[0]);
      const done = c.length >= 5 && c.slice(2, 5).every(Boolean);
      if (!ids.length) { orphanScen.push(`${f}: ${name[0]} (스토리 칸이 비었다)`); continue; }
      for (const id of ids) scen.set(id, [...(scen.get(id) ?? []), { name: name[0], file: f, done }]);
    }
    if (used) scenFiles++;
  }
}
if (stories.length) {
  const known = new Set(stories.map((s) => s.id));
  for (const [id, list] of scen) if (!known.has(id)) for (const x of list) orphanScen.push(`${x.file}: ${x.name} (${id}는 백로그에 없다)`);
  flags["NO-STORY"] = orphanScen.length;
  const tstate = (id) => { const t = tix.get(id); return !t ? "?" : t.main ? "들어감" : t.first ? "진행" : "미착수"; };
  const notReady = [];
  const show = stories.filter((s) => ALLSTORIES || s.st === "탐색" || s.st === "실행");
  out.push("");
  out.push(`### 스토리${ALLSTORIES ? " (전체)" : " — 탐색·실행 중인 것 (전체는 --stories)"}`);
  if (!show.length) out.push("없음");
  else {
    out.push("| 스토리 | 한 줄 | 상태 | 인수 시나리오(완성/전체) | 티켓 — 담당(상태) |");
    out.push("|---|---|---|---|---|");
    for (const s of show) {
      const sc = scen.get(s.id) ?? [], ok = sc.filter((x) => x.done).length;
      if (s.st === "실행" && sc.length && ok < sc.length) notReady.push(`${s.id}(빈 칸 ${sc.length - ok}행)`);
      const tk = (storyTix.get(s.id) ?? []).sort().map((id) => `${id} ${ownerOf.get(id) ?? "담당 없음"}(${tstate(id)})`).join(" · ") || "—";
      out.push(`| ${s.id} | ${s.title.length > 28 ? s.title.slice(0, 27) + "…" : s.title} | ${s.st} | ${sc.length ? `${ok}/${sc.length}` : "0"} | ${tk} |`);
    }
  }
  // 신호는 표에 안 나온 스토리까지 전부 센다
  for (const s of stories) { if (show.includes(s)) continue; const sc = scen.get(s.id) ?? []; const ok = sc.filter((x) => x.done).length; if (s.st === "실행" && sc.length && ok < sc.length) notReady.push(`${s.id}(빈 칸 ${sc.length - ok}행)`); }
  flags["NOT-READY"] = notReady.length;
  if (!existsSync(SPEC)) out.push(`> ${SPEC}/ 없음 — 인수 시나리오는 세지 않았다(--spec 으로 지정).`);
  else if (!scenFiles) out.push(`> ${SPEC}/ 에 "테스트" 절 시나리오 표가 있는 문서가 없다 — 시나리오 수는 미검사${oldFmt ? ` (이름만 나열한 옛 형식 ${oldFmt}줄 — 표로 옮기면 센다)` : ""}.`);
  else if (oldFmt) out.push(`> 이름만 나열한 옛 형식 ${oldFmt}줄은 세지 않았다 — 표로 옮긴다.`);
  if (notReady.length) out.push(`NOT-READY: ${notReady.join(" · ")} — 실행 중인데 인수 시나리오의 스토리·Given·When·Then 칸이 덜 찼다. 기능 오너가 채울 때까지 새 티켓을 열지 않는다`);
  if (orphanScen.length) { out.push(`NO-STORY ${orphanScen.length}건:`); for (const x of orphanScen.slice(0, 8)) out.push(`- ${x}`); if (orphanScen.length > 8) out.push(`- … 외 ${orphanScen.length - 8}건`); }
}

out.push("");
out.push(`**신호 합계** QUIET ${flags.QUIET} · STALE-BRANCH ${flags["STALE-BRANCH"]} · LONG-TICKET ${flags["LONG-TICKET"]} · WIP ${flags.WIP} · NO-TAG ${flags["NO-TAG"]} · NO-TICKET ${flags["NO-TICKET"]} · NO-EVIDENCE ${flags["NO-EVIDENCE"]} · NOT-READY ${flags["NOT-READY"]} · NO-STORY ${flags["NO-STORY"]}`);
if (args.includes("--daily")) {
  // 직전 작업일 = now 당일을 뺀, 가장 가까운 평일
  const d0 = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  do d0.setUTCDate(d0.getUTCDate() - 1); while ([0, 6].includes(d0.getUTCDay()));
  const d1 = new Date(d0.getTime() + 86400000);
  const title = (id) => { const f = files.find((n) => idOfFile(n) === id); if (!f) return id; const h = readFileSync(`${TASKS}/${f}`, "utf8").split("\n").find((l) => /^#\s/.test(l)); return h ? `${id} ${h.replace(/^#\s*/, "").replace(new RegExp(`^\\[?${id}\\]?\\s*[-—:·]?\\s*`), "")}`.trim() : id; };
  const D = [`## 데일리 스크럼 초안 — ${now.toISOString().slice(0, 10)} · 직전 작업일 ${d0.toISOString().slice(0, 10)} · 진행률 ${progress}`, "",
    "| 팀원 | 직전 작업일에 커밋한 티켓 | 그중 main에 들어간 것 | 진행 중(오늘 할 일 후보) | 신호 |", "|---|---|---|---|---|"];
  for (const name of people.keys()) {
    const y = all.filter((c) => who(c.an) === name && c.t >= d0 && c.t < d1);
    const yT = [...new Set(y.flatMap((c) => tagOf(c.s)))], yM = [...new Set(y.filter((c) => mainSet.has(c.h)).flatMap((c) => tagOf(c.s)))];
    const doing = wipBy.get(name) ?? [];
    const last = all.filter((c) => who(c.an) === name).reduce((a, c) => (!a || c.t > a ? c.t : a), null);
    const sig = [last && workdays(last, now) < STALE ? "" : "QUIET", doing.some((id) => long.some((x) => x.startsWith(id))) ? "LONG-TICKET" : "", doing.length > WIP ? "WIP" : ""].filter(Boolean).join(" · ");
    D.push(`| ${name} | ${yT.map(title).join(" · ") || (y.length ? `커밋 ${y.length}건(티켓 번호 없음)` : "—")} | ${yM.join(" · ") || "—"} | ${doing.map(title).join(" · ") || "—"} | ${sig} |`);
  }
  D.push("", "> 기계가 채운 초안이다 — 미완료 사유 · 막힌 부분 · 요청사항 칸은 본인이 적는다. 커밋이 없다고 일을 안 한 것은 아니다(조사 · 회의 · 문서).");
  console.log(D.join("\n")); process.exit(0);
}
console.log(out.join("\n"));
if (args.includes("--gate")) {
  if (!goalsRead) { console.error("게이트: 목표 원장을 읽지 못했다 — 미검사"); process.exit(2); }
  const bad = flags["NO-EVIDENCE"] + flags["NO-TICKET"] + (args.includes("--must-closed") ? mustLeft : 0);
  if (bad) console.error(`게이트: NO-EVIDENCE ${flags["NO-EVIDENCE"]} · NO-TICKET ${flags["NO-TICKET"]}${args.includes("--must-closed") ? ` · 필수 남음 ${mustLeft}` : ""}`);
  process.exit(bad ? 1 : 0);
}
