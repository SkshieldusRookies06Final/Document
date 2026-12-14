#!/usr/bin/env node
// seams/subdoc_frames.mjs — 기능 하위 문서의 틀을 만들고, 채운 정도를 센다  (spec-bootcamp-long references/subdoc-kit.md)
//
//   node seams/subdoc_frames.mjs docs/spec            상위 "하위 목록" 표에서 역할이 기능인데 파일이 없는 것 → 틀 생성(있는 파일은 건드리지 않는다)
//   node seams/subdoc_frames.mjs docs/spec --check    현황판 — 문서마다 틀 표시 · 결정 행 · 시나리오 행 · 정하지 못한 것 · [착수 전] 줄을 센다   (--why N: 요약에서 셀 결정 최소 행 수, 기본 3)
//   node seams/subdoc_frames.mjs docs/spec --upper 02_DevSpec.md      상위 파일을 직접 지정
//
// 틀에는 상위에서 온 것만 미리 채운다 — 제목 · 헤더(트리: 하위 · 상위) · 오너 · 범위 · 가져다 쓸 수 있는 상위/부품 정의 목록.
// 그 기능의 결정(엔드포인트 · 규칙 · 예외 · 화면 · 테스트)은 비워 둔다 — 쓰는 사람 몫이다.
// --check: 세기만 하고 Ready를 판정하지 않는다. 늘 exit 0이고, 상위나 하위 목록 표를 못 찾으면 exit 2(ADR-148).
//   착수해도 되는지는 docs/REVIEW-CHECKLIST.md "착수 기준"으로 담당이 정한다. [착수 전] 줄은 목록으로 낸다.
// "테스트" 절 시나리오: 행 하나 = 테스트 이름 · 스토리(G-nn) · Given · When · Then. --gwt는 예전 명령과 맞추려고 받기만 한다.
// 결정과 이유: 2026-12-08부터 docs/adr/<같은 파일 이름>에 적는다. "결정과 이유"가 ../adr/ 파일을 가리키면 그 파일의 표를 세고, 틀을 만들 때 adr 파일도 같이 만든다.
// 이 스크립트는 내용을 검증하지 않는다.
// 의존성 0 (Node 18+).
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const MARK = "<!-- 틀: 다 채우면 이 줄을 지운다 -->";
const WHY = Number((() => { const i = process.argv.indexOf("--why"); return i >= 0 ? process.argv[i + 1] : 3; })());   // 결정과 이유 최소 행 수
const args = process.argv.slice(2);
const dir = args.find((a) => !a.startsWith("--") && !["--upper", "--why"].includes(args[args.indexOf(a) - 1]));
const opt = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : undefined; };
const die = (m) => { console.error(m); process.exit(2); };
if (!dir || !existsSync(dir)) die("사용: node seams/subdoc_frames.mjs <정본 디렉토리> [--check] [--upper 02_DevSpec.md]");

const mds = readdirSync(dir).filter((f) => f.endsWith(".md"));
// 2026-12-08(ADR-123): 인수 시나리오 행은 <dir>/../stories/G-번호.md(조각은 번호 뒤에 글자)에 있다 — 스토리 명세의 "테스트" 절 머리 바로 아래에 끼워 읽는다(파일은 고치지 않는다)
const storyDir = join(dir, "..", "stories");
const storyRows = (f) => {
  const m = f.match(/^(G-\d+)_/); if (!m || !existsSync(storyDir)) return [];
  return readdirSync(storyDir).filter((n) => new RegExp(`^${m[1]}[a-z]?\\.md$`).test(n)).sort()
    .flatMap((n) => readFileSync(join(storyDir, n), "utf8").split(/\r?\n/).filter((l) => /^\| test_/.test(l)));
};
const read = (f) => { const t = readFileSync(join(dir, f), "utf8"); const rows = storyRows(f); return rows.length ? t.replace(/^(##\s*(?:9\.\s*)?테스트[^\n]*\n)/m, (h) => h + rows.join("\n") + "\n") : t; };
const upper = opt("--upper") ?? mds.filter((f) => /^\d\d_/.test(f) && /^>\s*트리:\s*상위/m.test(read(f))).sort().at(-1);
if (!upper || !existsSync(join(dir, upper))) die("상위 문서(헤더 '> 트리: 상위')를 못 찾았다 — --upper 로 지정한다");
const U = read(upper);

// ── 하위 목록 표
const cells = (l) => l.split(/(?<!\\)\|/).slice(1, -1).map((x) => x.trim());
const lines = U.split("\n");
const hi = lines.findIndex((l) => /^\|\s*하위 문서\s*\|/.test(l));
if (hi < 0) die(`${upper}: '하위 문서' 열이 있는 하위 목록 표가 없다`);
const head = cells(lines[hi]);
const col = (re) => head.findIndex((h) => re.test(h));
const iF = col(/하위 문서/), iR = col(/역할/), iS = col(/범위/), iO = col(/오너/);
const subs = [];
for (const l of lines.slice(hi + 2)) {
  if (!l.trim().startsWith("|")) break;
  const c = cells(l);
  const m = l.match(/`([^`]+\.md)`/) ?? l.match(/\]\(([^)]+\.md)\)/);
  if (!m) continue;
  const role = iR >= 0 ? c[iR] : "기능";
  subs.push({ file: m[1].replace(/^\.\//, ""), role, scope: iS >= 0 ? c[iS] : "", owner: iO >= 0 ? c[iO] : "" });
}
const feats = subs.filter((s) => /기능/.test(s.role));
if (!feats.length) die(`${upper}: 하위 목록에 역할이 '기능'인 행이 없다`);

// ── 가져다 쓸 수 있는 정의: 상위와 부품의 {#ID} (코드 안은 세지 않는다)
const strip = (t) => t.replace(/```[\s\S]*?```/g, "").replace(/`[^`\n]*`/g, "");
const ids = (f) => [...strip(read(f)).matchAll(/^(#{1,6})\s+(.*?)\s*\{#([A-Za-z][\w.-]*)\}\s*$/gm)].map((m) => `${m[3]} (${m[2].trim()})`);
const upperIds = ids(upper);
// 행위자 이름: '행위자 행렬' 헤딩 아래 첫 표의 첫 칸
const actors = (() => {
  const i = lines.findIndex((l) => /^#{2,6}\s.*행위자 행렬/.test(l)); if (i < 0) return [];
  const out = []; let seen = false;
  for (const l of lines.slice(i + 1)) {
    if (/^#{1,6}\s/.test(l)) break;
    if (!l.trim().startsWith("|")) { if (seen) break; continue; }
    if (!seen) { seen = true; continue; }
    if (/^\|\s*-/.test(l)) continue;
    out.push(cells(l)[0]);
  }
  return out.filter(Boolean);
})();
const partIds = subs.filter((s) => /부품/.test(s.role) && existsSync(join(dir, s.file))).flatMap((s) => ids(s.file).map((x) => `${x} — ${s.file}`));

// "테스트" 절의 인수 시나리오 표 — 표가 아니고 이름만 나열돼 있으면 옛 형식으로 센다(설명 문장 속 백틱 안의 이름은 세지 않는다)
function scenarios(t) {
  const m = t.match(/^##\s*(?:9\.\s*)?테스트[^\n]*\n([\s\S]*?)(?=^##\s|(?![\s\S]))/m);
  const body = (m ? m[1] : "").replace(/<!--[\s\S]*?-->/g, "").split("\n");
  let rows = 0, bad = 0, old = 0;
  for (const l of body) {
    if (!/(?<![A-Za-z0-9_])test_\w+/.test(l)) continue;
    if (!/^\s*\|/.test(l)) { if (/(?<![A-Za-z0-9_])test_\w+/.test(l.replace(/`[^`]*`/g, ""))) old++; continue; }
    const c = cells(l); rows++;
    if (!(c.length >= 5 && /G-\d+[a-z]?(?:-[a-z])?/.test(c[1]) && c.slice(2, 5).every(Boolean))) bad++;
  }
  return { rows, bad, old };
}
const state = (s) => {
  if (!existsSync(join(dir, s.file))) return null;
  const t = read(s.file);
  const sec = (re) => { const m = t.match(new RegExp(`^##\\s*(?:\\d+\\.\\s*)?${re}[^\\n]*\\n([\\s\\S]*?)(?=^##\\s|(?![\\s\\S]))`, "m")); return m ? m[1].replace(/<!--[\s\S]*?-->/g, "") : ""; };
  const open = sec("정하지 못한 것").split("\n").map((x) => x.replace(/^[-*\d.\s]+/, "").trim()).filter((x) => x && !/^없음\.?$/.test(x));
  const gate = open.filter((x) => /^\[착수 전\]/.test(x));
  // 결정과 이유: 표의 데이터 행 중 세 칸이 다 찬 것만 센다. "결정과 이유"가 ../adr/ 파일을 가리키면 그 파일의 표를 센다
  const w = t.match(/^##\s*\d*\.?\s*결정과 이유[^\n]*\n([\s\S]*?)(?=^##\s|(?![\s\S]))/m);
  let whyText = w ? w[1] : "";
  const link = whyText.match(/\]\((\.\.\/adr\/[^)\s]+\.md)\)/) ?? whyText.match(/`(\.\.\/adr\/[^`\s]+\.md)`/);
  if (link) whyText = existsSync(join(dir, link[1])) ? readFileSync(join(dir, link[1]), "utf8") : "";
  const why = whyText.replace(/<!--[\s\S]*?-->/g, "").split("\n").filter((l) => /^\|/.test(l) && !/^\|\s*-/.test(l)).slice(1)
    .filter((l) => { const c = cells(l); return c.length >= 3 && c.slice(0, 3).every(Boolean); }).length;
  // 인수 시나리오: "테스트" 절 표에서 테스트 이름이 있는 행. 다섯 칸(이름 · 스토리 G-nn · Given · When · Then)이 다 차야 완성이다
  const sc = scenarios(t);
  return { mark: t.includes(MARK), why, sc, open, gate };
};

if (args.includes("--check")) {
  // 세기만 한다. 착수해도 되는지는 docs/REVIEW-CHECKLIST.md "착수 기준"으로 사람이 정한다(ADR-148)
  console.log(`| 하위 문서 | 오너 | 틀 표시 | 결정 | 시나리오 | 정하지 못한 것 | [착수 전] |\n|---|---|---|---|---|---|---|`);
  const all = []; const n = { none: 0, mark: 0, why: 0, sc: 0, gate: 0 };
  for (const s of feats) {
    const r = state(s);
    if (!r) { n.none++; console.log(`| \`${s.file}\` | ${s.owner} | 파일 없음 | | | | |`); continue; }
    const scTxt = r.sc.old ? `옛 형식 ${r.sc.old}줄` : `${r.sc.rows}행${r.sc.bad ? ` · 미완 ${r.sc.bad}` : ""}`;
    if (r.mark) n.mark++; if (r.why < WHY) n.why++; if (r.sc.old || !r.sc.rows || r.sc.bad) n.sc++; n.gate += r.gate.length;
    console.log(`| \`${s.file}\` | ${s.owner} | ${r.mark ? "남음" : "없음"} | ${r.why}행 | ${scTxt} | ${r.open.length} | ${r.gate.length} |`);
    for (const o of r.gate) all.push(`- ${s.file}: ${o}`);
  }
  if (all.length) console.log(`\n[착수 전] 줄:\n${all.join("\n")}`);
  console.log(`\n기능 하위 ${feats.length}개 — 파일 없음 ${n.none} · 틀 표시 남음 ${n.mark} · 결정 ${WHY}행 미만 ${n.why} · 시나리오 0행이거나 미완 ${n.sc} · [착수 전] ${n.gate}건.`);
  process.exit(0);
}

let made = 0;
for (const s of feats) {
  const p = join(dir, s.file);
  if (existsSync(p)) continue;
  const num = (s.file.match(/^(\d\d-\d+)/) ?? [, ""])[1];
  const menu = [...upperIds.map((x) => `    ${x}`), ...partIds.map((x) => `    ${x}`)].join("\n") || "    (상위에 {#ID} 정의가 아직 없다 — 계약 오너에게 알린다)";
  writeFileSync(p, `# ${num} ${s.scope || s.file.replace(/\.md$/, "")}
> 트리: 하위 · 상위: ${upper}
> 참조:

${MARK}
<!-- 오너: ${s.owner || "(미정)"} · 범위: ${s.scope || "(미정)"}

쓰는 법
 1. 아래 목록에서 이 기능이 쓰는 정의를 골라, 위 "참조:" 줄에 대괄호 두 겹으로 적는다. 본문에서 쓴 정의는 전부 참조 줄에 있어야 한다.
 2. 상위에 없는 용어 · 상태 · 역할 · 테이블을 새로 만들지 않는다. 필요하면 맨 아래 "정하지 못한 것"에 적는다.
 3. 다른 기능의 문서를 가리키지 않는다. 다른 기능과 같이 쓰는 규칙이면 "정하지 못한 것"에 적는다 — 상위나 부품으로 올라가야 하는 것이다.
 4. 규칙과 숫자에는 이름을 붙인다 (예: 글자 수 상한이면 백틱 안에 영문 이름, 등호, 값 — 이 기능만의 이름으로). 이름 하나에 값은 하나다.
 5. 상위의 이름은 적힌 그대로 쓴다 — 테이블 이름과 열 이름을 점으로 합쳐 새 이름을 만들지 않는다.
 6. 상태가 바뀌는 일은 상위 전이표의 번호로 적는다 (예: T7). 번호가 없는 전이는 이 기능이 만들 수 없다 — 정하지 못한 것에 적는다.
 7. 각 절의 안내 주석은 지워도 된다. 이 기능의 결정은 쓰는 사람 몫이다 — 정답을 찾지 말고 정한다.

가져다 쓸 수 있는 정의 (상위 · 부품)
${menu}

부를 수 있는 사람 칸에 쓸 수 있는 이름 (상위 행위자 행렬)
    ${actors.join(" · ") || "(상위에 행위자 행렬이 아직 없다)"}
-->

## 이 기능이 하는 일
<!-- 누가 무엇을 하면 무엇이 일어나는가. 두세 문장. -->

## 엔드포인트
<!-- 한 줄에 하나, 첫 칸은 백틱 안에 "메서드 경로". 여기 적은 행은 상위의 API 목록에도 있어야 한다(정의 위치 = 이 파일 이름) — 계약 오너에게 알린다. 다른 기능이 이미 가진 엔드포인트는 여기 다시 적지 않는다. -->
| 엔드포인트 | 하는 일 | 부를 수 있는 사람 | 성공 응답 |
|---|---|---|---|

## 규칙
<!-- 언제 되고 언제 안 되는가. 상위의 상태 · 엔터티를 참조로 가리키며 적는다. "여기서는 예외로"는 쓰지 않는다 — 상위가 틀렸으면 정하지 못한 것에 적는다. -->

## 예외
<!-- "규칙"의 "안 되는 경우" 한 줄마다 한 행. -->
| 상황 | 응답 (상태 코드 · 오류 코드) | 바뀌는 것 |
|---|---|---|

## 화면 상태
<!-- 화면이 있으면 로딩 · 정상 · 빈 결과 · 에러 각각 무엇이 보이는가. 없으면 "해당 없음". -->

## 결정과 이유
이 스토리의 결정과 이유는 [\`../adr/${s.file}\`](../adr/${s.file})에 적는다.

## 테스트
<!-- 인수 시나리오 표다. "규칙" 한 줄과 "예외" 한 줄마다 한 행 — 되는 경우 하나 이상, 안 되는 경우는 "예외" 행 수만큼.
     테스트 이름은 test_기능_상황 꼴. 코드는 쓰지 않는다. 스토리 칸에는 이 시나리오가 닫는 제품 백로그 행 번호(G-nn)를 적는다 — 모르면 계약 오너에게 묻는다.
     Given = 미리 있는 상황 · When = 한 번의 행동 · Then = 확인할 결과. Then 은 값으로 쓴다(상태 코드 · 오류 코드 · 건수) — "잘 된다"는 결과가 아니다.
     "규칙"과 "예외"가 서로 다른 말을 하지 않는지 여기서 한 번 더 본다. -->
| 테스트 이름 | 스토리 | Given (상황) | When (행동) | Then (결과) |
|---|---|---|---|---|

## 정하지 못한 것
<!-- 상위에 답이 없어 못 정한 것 · 다른 기능과 겹치는 것. 한 줄에 하나. 없으면 "없음".
     정해야 착수할 수 있는 줄은 맨 앞에 [착수 전]을 붙인다(docs/REVIEW-CHECKLIST.md "착수 기준"). 표시 없는 줄은 만들면서 정한다. -->
`);
  // 결정 기록 파일(docs/adr/) — "결정과 이유"가 가리킨다. 이미 있으면 건드리지 않는다
  const adrDir = join(dir, "..", "adr"), ap = join(adrDir, s.file);
  if (!existsSync(adrDir)) mkdirSync(adrDir, { recursive: true });
  if (!existsSync(ap)) writeFileSync(ap, `# ${num} 결정과 이유

> 스토리 명세 [\`../spec/${s.file}\`](../spec/${s.file})의 "결정과 이유"다. 이 스토리에서 담당이 정한 것만 적는다 — 상위가 정한 것은 적지 않는다.

<!-- 이 기능에서 내가 정한 것과 왜 그렇게 정했는지. 최소 세 행 — 발표에서 "왜 이렇게 했나"에 답할 내용이다.
     "다른 선택지" 칸이 비면 결정이 아니다(고를 것이 없었다는 뜻). 이유는 한두 문장, 내 말로 쓴다. -->
| 정한 것 | 다른 선택지 | 이렇게 정한 이유 |
|---|---|---|
`);
  made++; console.log(`틀 생성: ${join(dir, s.file)} · ${ap}  (오너 ${s.owner || "미정"})`);
}
console.log(`기능 하위 ${feats.length}개 중 틀 ${made}개 생성. 채운 정도: --check`);
