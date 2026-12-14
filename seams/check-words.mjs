#!/usr/bin/env node
// seams/check-words.mjs — 리포의 문서에 들어가면 안 되는 낱말이 있는지 센다  (spec-bootcamp-long chapters/profile-soc.md SOC-12)
//
//   node seams/check-words.mjs                         기본 경로(docs · GOALS.md · TEAM-STATUS.md · README.md)에서 기본 낱말을 찾는다
//   node seams/check-words.mjs docs README.md          볼 경로를 준다(폴더는 .md 파일 전부)
//   --words "배점,심사위원"                             찾을 낱말을 바꾼다
//
// 쓰는 까닭: 리포의 문서는 팀 밖 사람(강사 · 멘토 · 심사위원)이 읽는다. 평가 기준을 거꾸로 맞춘 흔적이나 도구 내부의 말이 문서에 남으면 안 된다.
// 종료 코드: 0 없음 · 1 있음 · 2 미검사(볼 파일이 0개). 의존성 0 (Node 18+).
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
const args = process.argv.slice(2);
const wi = args.indexOf("--words");
const WORDS = (wi >= 0 ? args[wi + 1] : "배점,심사위원,평가표,가점,감점,역산표,점수를 받").split(",").map((w) => w.trim()).filter(Boolean);
const paths = args.filter((a, i) => !a.startsWith("--") && args[i - 1] !== "--words");
const roots = paths.length ? paths : ["docs", "GOALS.md", "TEAM-STATUS.md", "README.md"];
const files = [];
const walk = (p) => { if (!existsSync(p)) return; const st = statSync(p); if (st.isDirectory()) { for (const n of readdirSync(p)) if (!n.startsWith(".") && n !== "node_modules") walk(join(p, n)); } else if (/\.(md|txt)$/i.test(p)) files.push(p); };
roots.forEach(walk);
if (!files.length) { console.error(`미검사: 볼 문서가 없다 (${roots.join(" · ")})`); process.exit(2); }
const hits = [];
for (const f of files) readFileSync(f, "utf8").split("\n").forEach((l, i) => { for (const w of WORDS) if (l.includes(w)) hits.push(`${f}:${i + 1}: '${w}' — ${l.trim().slice(0, 80)}`); });
if (!hits.length) { console.log(`문서 ${files.length}개 · 낱말 ${WORDS.length}개 — 없음`); process.exit(0); }
for (const h of hits.slice(0, 30)) console.log(`RED  ${h}`);
if (hits.length > 30) console.log(`… 외 ${hits.length - 30}건`);
console.log(`→ ${hits.length}건 / 문서 ${files.length}개`);
process.exit(1);
