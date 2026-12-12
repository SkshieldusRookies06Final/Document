#!/usr/bin/env node
// seams/run_gate.mjs — 게이트 명령표(seams/GATES.md)를 실행하고 증거 파일을 남긴다  (spec-bootcamp-long chapters/verification.md)
//
//   node seams/run_gate.mjs --init               seams/GATES.md 출발 표를 만든다(있으면 건드리지 않는다)
//   node seams/run_gate.mjs G1 [--owner]         '언제' 칸에 G1이 든 행을 실행 → 표 출력 + docs/verify/evidence/G1-<날짜>.md
//   node seams/run_gate.mjs weekly               금요일 통합용 행
//   node seams/run_gate.mjs pr                   PR 전 행
//   node seams/run_gate.mjs G1 --list            실행하지 않고 대상 행만 본다
//
//   --owner     종류가 '오너'인 행도 실행한다(계약 오너의 환경 — 스펙 스킬 스크립트가 있는 자리. 경로는 $SPEC_SKILLS)
//   --strict    'red 목격' 칸이 빈 자동·오너 행을 미검사로 센다(한 번도 실패한 적 없는 검사는 검사가 아닐 수 있다)
//   --no-write  증거 파일을 쓰지 않는다
//   --timeout N 행당 제한 시간(초, 기본 600)
//
// 종료 코드: 0 전부 통과 · 1 실패한 행이 있다 · 2 미검사가 있다(명령 칸이 비었거나, 오너 행을 건너뛰었거나, 대상 행이 0이거나, --strict 미목격)
//   **2는 통과가 아니다.** '사람' 행은 실행하지 않고 체크리스트로 증거 파일에 적는다 — 사람이 채운다.
// 명령은 리포 루트에서 셸로 실행한다. 표 안의 `|`는 `\|`로 적는다. Windows면 팀 전원이 같은 셸(Git Bash 권장)에서 도는 명령만 적는다.
// 의존성 0 (Node 18+).
import { execSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";

const FILE = "seams/GATES.md";
const args = process.argv.slice(2);
const has = (k) => args.includes(k);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };

const INIT = `# 게이트 명령표

> 이 표가 "무엇을 어떤 명령으로 검사하나"의 정본이다. 실행: \`node seams/run_gate.mjs <G0|G1|G2|G3|weekly|pr> [--owner]\`
> 명령 칸이 빈 자동·오너 행은 **미검사**(exit 2)다 — 채우거나, 해당 없으면 행을 지우고 아래 "뺀 행"에 사유를 적는다.
> 종류: 자동(누구나·CI) · 오너(계약 오너 환경 — $SPEC_SKILLS) · 사람(체크리스트). red 목격: 그 검사가 실패하는 것을 본 날짜.
> 행을 더하는 때: 전수 검증 B칸("왜 게이트가 못 잡았나")이 나올 때마다 한 행.

| ID | 언제 | 층 | 묻는 것 | 명령 | 종류 | red 목격 |
|---|---|---|---|---|---|---|
| V-01 | G0,G1,G2,G3,weekly | 통합 | main이 시연 환경에서 핵심 경로를 통과하는가 | | 자동 | |
| V-02 | G0 | 문서 | 정렬 단계 문서가 있는가 | node seams/scaffold_docs.mjs --check P0 | 자동 | |
| V-03 | G1 | 문서 | 설계 단계 문서가 있는가 | node seams/scaffold_docs.mjs --check P1 | 자동 | |
| V-04 | G2 | 문서 | 구축 단계 문서가 있는가 | node seams/scaffold_docs.mjs --check P2 | 자동 | |
| V-05 | G3 | 문서 | 발표 단계 문서가 있는가 | node seams/scaffold_docs.mjs --check P3 | 자동 | |
| V-06 | G1,weekly | 오너십 | 추적 파일마다 오너가 정확히 하나인가 | node seams/check-scope.mjs --owners | 자동 | |
| V-20 | G1 | 정본 | 기능 하위 문서가 전부 Ready인가(틀 그대로·없음 0) | node seams/subdoc_frames.mjs docs/spec --check | 자동 | |
| V-07 | G1,revise | 정본 | 정본이 문서로서 정합한가(참조 실재 · 열거 · 집계 · 전이) | python3 "$SPEC_SKILLS/spec-freeze-gate/scripts/audit.py" docs/spec | 오너 | |
| V-08 | G1,revise | 실행 계약 | DDL · 정책 · 롤이 빈 DB에 적용되고 행렬 스모크가 도는가 | python3 "$SPEC_SKILLS/spec-freeze-gate/scripts/exec_gate.py" docs/spec | 오너 | |
| V-09 | G1 | 흐름 | 위험 seam 스파이크의 가설이 재검증에서 전부 통과하는가 | | 오너 | |
| V-19 | G1 | 판정 | 동결 범위의 판정 테스트가 전수 커밋됐는가(개수 = 정본의 칸·전이·오류 행 수 · 절 번호 없는 테스트 0) | | 오너 | |
| V-10 | G1 | 설계 검토 | spec-audit 처리 원장 1회가 완료됐는가(회차 종료 줄) | | 사람 | |
| V-11 | pr,weekly,G2 | seam | 구현이 계약대로 응답하는가(웹: check-api · 데이터: 스키마 검증) | | 자동 | |
| V-12 | pr,G2 | 티켓 | 판정 테스트가 통과하는가(G2: 동결 범위 전수) | | 자동 | |
| V-13 | weekly,G2,G3 | 목표 | 닫힌 행에 증거가 있고 일하는 행에 티켓이 있는가 | node seams/pulse.mjs --gate | 자동 | |
| V-14 | G2 | 목표 | 필수 행이 전부 닫혔는가 | node seams/pulse.mjs --gate --must-closed | 자동 | |
| V-15 | weekly | 사람 눈 | 클릭 체크리스트 5줄 — 네 상태(로딩 · 정상 · 빈 결과 · 에러)를 눈으로 | | 사람 | |
| V-16 | G2,G3 | 전수 검증 | A칸(코드 결함) 미해결 0 · B칸이 이 표의 행으로 들어왔는가 | | 사람 | |
| V-17 | G2 | 팀 밖 | 팀 밖 사람 2~3명이 써 본 기록이 있는가 | | 사람 | |
| V-18 | G3 | 발표 | 리허설 2회 · 백업 경로 1회 실행 | | 사람 | |

## 뺀 행 (해당 없음 — 사유)
| ID | 사유 |
|---|---|
`;

if (has("--init")) {
  if (existsSync(FILE)) { console.log(`${FILE} 가 이미 있다 — 건드리지 않는다`); process.exit(0); }
  mkdirSync("seams", { recursive: true }); writeFileSync(FILE, INIT);
  console.log(`${FILE} 생성 — 명령 칸이 빈 자동·오너 행을 채우거나 지운다(지금은 미검사로 센다)`); process.exit(0);
}
const gate = args.find((a) => !a.startsWith("--") && args[args.indexOf(a) - 1] !== "--timeout");
if (!gate) { console.error("사용: node seams/run_gate.mjs <G0|G1|G2|G3|weekly|pr|revise> [--owner] [--strict] [--list] | --init"); process.exit(2); }
if (!existsSync(FILE)) { console.error(`${FILE} 없음 — node seams/run_gate.mjs --init`); process.exit(2); }

const cells = (l) => l.split(/(?<!\\)\|/).slice(1, -1).map((x) => x.trim().replace(/\\\|/g, "|"));
const rows = readFileSync(FILE, "utf8").split("\n").filter((l) => /^\|\s*V-\d+/.test(l)).map(cells)
  .filter((c) => c.length >= 6)
  .map(([id, when, layer, ask, cmd, kind, red]) => ({ id, when: when.split(",").map((x) => x.trim()), layer, ask, cmd: cmd.replace(/^`|`$/g, "").trim(), kind, red: (red ?? "").trim() }))
  .filter((r) => r.when.includes(gate));
if (!rows.length) { console.error(`'${gate}' 에 걸린 행이 없다 — 미검사`); process.exit(2); }
if (has("--list")) { for (const r of rows) console.log(`${r.id}  [${r.kind}]  ${r.layer} — ${r.ask}\n      ${r.cmd || "(명령 없음)"}`); process.exit(0); }

const timeout = Number(opt("--timeout", 600)) * 1000;
const empty = (c) => !c || c === "—" || c === "-";
let fail = 0, unchecked = 0; const res = [];
for (const r of rows) {
  if (r.kind === "사람") { res.push({ ...r, st: "사람", out: "" }); continue; }
  if (empty(r.cmd)) { res.push({ ...r, st: "미검사(명령 없음)", out: "" }); unchecked++; continue; }
  if (r.kind === "오너" && !has("--owner")) { res.push({ ...r, st: "미검사(오너 행 — --owner)", out: "" }); unchecked++; continue; }
  let out = "", code = 0;
  try { out = execSync(r.cmd, { shell: process.env.GATE_SHELL || true, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], timeout }); }
  catch (e) { code = e.status ?? 1; out = `${e.stdout ?? ""}${e.stderr ?? ""}` || String(e.message); }
  let st = code === 0 ? "통과" : code === 2 ? "미검사(exit 2)" : `실패(exit ${code})`;
  if (code === 2) unchecked++; else if (code !== 0) fail++;
  if (code === 0 && !r.red) { if (has("--strict")) { st = "미검사(red 미목격)"; unchecked++; } else st = "통과 · red 미목격"; }
  res.push({ ...r, st, out: out.trim() });
}

const today = new Date().toISOString().slice(0, 10);
let head = ""; try { head = execSync("git rev-parse --short HEAD", { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim(); } catch {}
const verdict = fail ? "실패" : unchecked ? "미검사 있음 — 통과 아님" : "통과";
const lines = [`# 게이트 ${gate} — ${today}${head ? ` · ${head}` : ""} · 판정: ${verdict}`, "",
  "| ID | 층 | 묻는 것 | 결과 |", "|---|---|---|---|",
  ...res.filter((r) => r.kind !== "사람").map((r) => `| ${r.id} | ${r.layer} | ${r.ask} | ${r.st} |`)];
const human = res.filter((r) => r.kind === "사람");
if (human.length) lines.push("", "## 사람이 확인하는 것 (실행기가 판정하지 않는다)", ...human.map((r) => `- [ ] ${r.id} ${r.layer} — ${r.ask}`));
const detail = res.filter((r) => r.out);
if (detail.length) {
  lines.push("", "## 출력 (행마다 마지막 15줄)");
  for (const r of detail) lines.push("", `### ${r.id} — \`${r.cmd}\``, "```", ...r.out.split("\n").slice(-15), "```");
}
const text = lines.join("\n") + "\n";
process.stdout.write(text);
if (!has("--no-write")) {
  mkdirSync("docs/verify/evidence", { recursive: true });
  const f = `docs/verify/evidence/${gate}-${today}.md`; writeFileSync(f, text);
  console.log(`\n증거: ${f}`);
}
process.exit(fail ? 1 : unchecked ? 2 : 0);
