#!/usr/bin/env node
// seams/scaffold_docs.mjs — 프로젝트 문서 원장: 뼈대 생성 · 단계별 존재 검사  (spec-bootcamp-long chapters/documents.md)
//
//   node seams/scaffold_docs.mjs                 뼈대 생성 — 없는 파일만 만든다(있는 파일은 건드리지 않는다)
//   node seams/scaffold_docs.mjs --check P1      게이트 전: P1까지 있어야 할 문서 중 없거나 아직 뼈대인 것 (무출력 + exit 0이 정상)
//   node seams/scaffold_docs.mjs --list          문서 원장 표(마크다운) — chapters/documents.md §1 표의 정본
//   node seams/scaffold_docs.mjs --upto P0       P0 문서만 뼈대 생성 (기본은 전부)
//
// 이 파일의 DOCS 배열이 문서 목록의 정본이다. 팀이 문서를 더하거나 빼면 여기 한 곳만 고친다.
// --check: 필수 문서가 없거나 뼈대 표식이 남아 있으면 exit 1 · 권장 문서는 알리기만 한다(exit 0) · 단계 이름이 틀리면 exit 2.
// 의존성 0 (Node 18+). 리포 루트에서 실행한다.
import { existsSync, mkdirSync, writeFileSync, readFileSync, readdirSync } from "node:fs";
import { dirname } from "node:path";

const MARK = "<!-- 뼈대: 내용을 채우면 이 줄을 지운다 -->";
// [경로, 단계, 필수(true)/권장(false), 누가, 무엇으로(스킬·양식), 종류(저작/파생/기계), 한 줄]
const DOCS = [
  ["GOALS.md", "P0", true, "팀장 초안 → 전원 동결", "이 스킬 templates §1", "저작", "목표 원장 — 무엇을 끝내면 끝인가"],
  ["TEAM-STATUS.md", "P0", true, "팀장", "이 스킬 templates §2 · plan_calendar · pulse", "저작+기계", "달력 · 편성 · 주간 기록 · 위험 · 외부 의견 처리"],
  ["team.txt", "P0", true, "팀장", "이 스킬 templates §5", "저작", "명단 — pulse가 읽는다"],
  ["seams/GATES.md", "P0", true, "팀장 + 계약 오너", "이 스킬 run_gate.mjs --init · chapters/verification.md", "저작", "게이트 명령표 — 무엇을 어떤 명령으로 검사하나"],
  ["docs/00_Overview.md", "P0", true, "팀장 초안 → 전원 확인", "spec-overview", "저작", "개요서 — 왜 · 무엇 · 누구"],
  ["docs/team-charter.md", "P0", false, "전원", "이 스킬 templates §6", "저작", "팀 헌장 — 가용 시간 · 통보 · 재배정 · 결정 방식"],
  ["README.md", "P0", true, "인프라 조", "이 스킬 chapters/repo-flow.md §3·§5", "저작", "clone부터 실행·게이트까지 — 새 팀원이 그대로 따라 한다"],
  ["CLAUDE.md", "P0", false, "계약 오너", "이 스킬 chapters/team-protocol.md §7", "파생", "에이전트 컨텍스트 20줄 — 위임하는 팀원이 있을 때"],
  ["docs/spec/01_PRD.md", "P1", true, "계약 오너", "spec-authoring", "저작", "제품기획서 — 왜 · 무엇을 만족해야 하나"],
  ["docs/spec/02_DevSpec.md", "P1", true, "계약 오너 (+기능 오너: 02-N 하위)", "spec-authoring", "저작", "개발명세서 — 계약 · 상태 · 권한 · API"],
  ["docs/spikes/", "P1", true, "스파이크 담당", "spec-spike", "저작", "SPIKE-NN 계획서 · 보고서"],
  ["docs/spec/07_ReviewLog.md", "P1", true, "계약 오너", "spec-audit", "저작", "독립 검토 처리 원장"],
  ["docs/spec/SPEC-STATUS.md", "P1", true, "계약 오너", "spec-freeze-gate §0", "기계", "동결 증거 — audit · exec_gate · tree_gate 출력"],
  ["docs/spec/04_Decomposition.md", "P1", true, "팀장 + 조 오너", "spec-decomposition 가로 분해", "파생", "seam 표 · 위상 순서 · 역할 패키지"],
  [".github/CODEOWNERS", "P1", true, "팀장", "이 스킬 references/role-task-split.md §1", "파생", "파일 → 오너 한 명"],
  ["onboarding/", "P1", true, "조 오너", "이 스킬 references/role-task-split.md §4 · chapters/repo-flow.md §5", "파생", "역할 시트 — 역할 패키지의 요약"],
  ["tasks/", "P1", true, "조 오너", "이 스킬 references/role-task-split.md §3", "저작", "티켓 — 다음 스프린트분까지만"],
  ["docs/verify/evidence/", "P1", true, "run_gate.mjs", "이 스킬 run_gate.mjs", "기계", "게이트 실행 증거 — 게이트·날짜마다 한 파일"],
  ["docs/verify/mid.md", "P2", true, "팀장 또는 계약 오너", "이 스킬 chapters/cadence.md §4", "저작", "중간 전수 검증 — A 코드 · B 검증 장치 · C 문서"],
  ["docs/flows/", "P2", false, "레인 오너", "flow-map-html", "파생", "레인별 흐름 지도"],
  ["docs/qa.md", "P2", false, "전원 → 한 명 취합", "TEAM-STATUS 외부 의견 처리 표", "파생", "발표 Q&A — 각자 자기 파트의 '왜' 3개"],
  ["docs/architecture.md", "P2", true, "계약 오너", "정본 다이어그램에서 파생", "파생", "아키텍처 한 장 — 발표·README가 가리킨다"],
  ["docs/presentation/", "P3", true, "발표자", "GOALS 닫힌 행 · 흐름 지도 · qa.md", "파생", "발표 자료 — 초안은 기능 동결 주에"],
  ["docs/verify/final.md", "P3", true, "팀장 또는 계약 오너", "이 스킬 chapters/cadence.md §4", "저작", "최종 전수 검증"],
  ["docs/retro.md", "P3", false, "전원", "TEAM-STATUS 주간 기록 · 파일럿 기록", "파생", "회고 — 맡은 것은 git log로 채운다"],
];
const ORDER = ["P0", "P1", "P2", "P3"];
const args = process.argv.slice(2);
const opt = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : undefined; };
const phaseArg = (k) => { const v = opt(k); if (v !== undefined && !ORDER.includes(v)) { console.error(`단계는 P0·P1·P2·P3 중 하나: ${v}`); process.exit(2); } return v; };

if (args.includes("--list")) {
  console.log("| 문서 | 단계 | 필수 | 누가 | 무엇으로 | 종류 | 한 줄 |");
  console.log("|---|---|---|---|---|---|---|");
  for (const [p, ph, req, who, by, kind, one] of DOCS) console.log(`| \`${p}\` | ${ph} | ${req ? "필수" : "권장"} | ${who} | ${by} | ${kind} | ${one} |`);
  process.exit(0);
}

const upTo = (ph, lim) => ORDER.indexOf(ph) <= ORDER.indexOf(lim);
const isDir = (p) => p.endsWith("/");
const filled = (p) => {
  if (isDir(p)) return existsSync(p) && readdirSync(p).some((n) => n !== ".gitkeep");
  return existsSync(p) && !readFileSync(p, "utf8").includes(MARK);
};

if (args.includes("--check")) {
  const lim = phaseArg("--check");
  if (!lim) { console.error("사용: --check P0|P1|P2|P3"); process.exit(2); }
  let bad = 0;
  for (const [p, ph, req] of DOCS) {
    if (!upTo(ph, lim) || filled(p)) continue;
    const why = isDir(p) ? (existsSync(p) ? "비어 있음" : "없음") : existsSync(p) ? "아직 뼈대" : "없음";
    console.log(`${req ? "MISS" : "권장"}  ${p}  (${ph} · ${why})`);
    if (req) bad++;
  }
  process.exit(bad ? 1 : 0);
}

const lim = phaseArg("--upto") ?? "P3";
let made = 0;
for (const [p, ph, req, who, by, kind, one] of DOCS) {
  if (!upTo(ph, lim) || existsSync(p)) continue;
  if (isDir(p)) { mkdirSync(p, { recursive: true }); writeFileSync(p + ".gitkeep", ""); made++; continue; }
  if (dirname(p) !== ".") mkdirSync(dirname(p), { recursive: true });
  const plain = !p.endsWith(".md");   // team.txt · CODEOWNERS 는 주석 문법이 다르다
  const body = plain
    ? `# ${MARK}\n# ${one}\n# 누가: ${who} · 무엇으로: ${by}\n`
    : `# ${p.split("/").pop().replace(/\.md$/, "")}\n\n${MARK}\n\n> ${one}\n> 단계: ${ph} · ${req ? "필수" : "권장"} · 누가: ${who} · 무엇으로: ${by} · 종류: ${kind}\n`;
  writeFileSync(p, body); made++;
}
console.log(`뼈대 ${made}개 생성 (${lim}까지 · 있는 파일은 그대로). 채운 뒤 뼈대 표식 줄을 지운다 — 게이트 전에 --check <단계>.`);
