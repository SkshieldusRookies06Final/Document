#!/usr/bin/env node
// 사람이 검수할 수 있는 글인지 센다 (docs/WRITING.md).
//   node tools/check-readable.mjs                       긴 줄 · 이력 표현을 파일마다 센다
//   node tools/check-readable.mjs --compare ../1_설계문서  이전 판에 있던 이름 · 번호가 빠졌는지 본다
//   node tools/check-readable.mjs --detail <파일>        그 파일의 걸린 줄을 보인다
//   경로를 주면 그 파일 · 폴더만 본다. 설계 문서 폴더(README.md가 있는 곳)에서 돌린다.
// 종료 코드: 0 걸린 것 없음 · 1 있음. 의존성 0 (Node 18+).
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const opt = k => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
const OLD = opt('--compare'), DETAIL = opt('--detail');
const given = args.filter((a, i) => !a.startsWith('--') && !['--compare', '--detail'].includes(args[i - 1]));
const ROOTS = given.length ? given : ['README.md', 'GOALS.md', 'docs', 'sprints'];
// 검수 대상이 아닌 곳: 옛 초안 · 보관 · 결정 기록(이력이 본업) · 양식 · 이 규칙 문서
const SKIP = /(^|\/)(drafts|_archive|adr|templates)\/|WRITING\.md$|OWNERS\.md$|REVIEW-NOTES\.md$|CHANGELOG\.md$/;

const files = [];
const walk = p => { if (!fs.existsSync(p)) return; const s = fs.statSync(p);
  if (s.isDirectory()) fs.readdirSync(p).sort().forEach(n => walk(path.posix.join(p, n)));
  else if (p.endsWith('.md') && !SKIP.test(p)) files.push(p); };
ROOTS.forEach(r => walk(r.replace(/\\/g, '/')));

const LEN = l => [...l.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')].length;   // 링크는 화면에 보이는 글씨만 센다
const HISTORY = [
  [/v0\.\d+/, '판 번호'],
  [/그 전에는|그때까지는 .{0,20}였다|옛 (R|G)-|예전에는/, '옛 값'],
  [/20\d\d-\d\d-\d\d(?: · \d\d-\d\d)? ?—|\(20\d\d-\d\d-\d\d(?: · \d\d-\d\d)?(\)| ADR| 고침| 확인| 팀 결정| 결정)/, '날짜 꼬리'],
  [/(으로|로|에서|에|을|를) (고쳤다|옮겼다|바꿨다|더했다|지웠다|맞췄다|뺐다|당겼다|되돌렸다|내렸다|올렸다|갈랐다)/, '바꾼 일'],
  [/(그대로다|대체했다|대체됐다|로 대체)/, '대체 · 그대로'],
];
const strip = l => l.replace(/`[^`]*`/g, '``');   // 백틱 안은 보지 않는다

let bad = 0; const rows = [];
for (const f of files) {
  const L = fs.readFileSync(f, 'utf8').split(/\r?\n/);
  let long = 0, hist = 0, max = 0, inComment = false; const hits = [];
  L.forEach((l, i) => {
    if (/^\s*<!--/.test(l)) inComment = !/-->/.test(l);
    else if (inComment) { if (/-->/.test(l)) inComment = false; return; }
    if (/^\s*<!--.*-->\s*$/.test(l)) return;
    const n = LEN(l); if (n > max) max = n;
    const isRow = /^\s*\|/.test(l), isHead = /^(스토리 담당:|>)/.test(l);
    if (/^\| ?`?test_/.test(l) || /^#/.test(l)) return;   // 인수조건 행과 제목은 글자 그대로 둔다
    if (!isHead && n > (isRow ? 300 : 200)) { long++; hits.push(`${i + 1}: 긴 줄(${n}자) ${l.slice(0, 60)}…`); }
    if (!/^> 버전 /.test(l)) for (const [re, name] of HISTORY) { const m = strip(l).replace(/상태가 그대로다/g, '').match(re); if (m) { hist++; hits.push(`${i + 1}: ${name} "${m[0]}" — ${l.slice(Math.max(0, m.index - 20), m.index + 50)}`); break; } }
  });
  rows.push({ f, lines: L.length, max, long, hist, hits });
  if (long || hist) bad++;
}

if (DETAIL) { const r = rows.find(x => x.f.endsWith(DETAIL.replace(/\\/g, '/'))); if (!r) { console.error('그런 파일이 없다'); process.exit(2); }
  r.hits.forEach(h => console.log(h)); console.log(`\n${r.f}: 긴 줄 ${r.long} · 이력 표현 ${r.hist}`); process.exit(r.long || r.hist ? 1 : 0); }

if (!OLD) {
  for (const r of rows.filter(x => x.long || x.hist)) console.log(`${r.f}  줄 ${r.lines} · 가장 긴 줄 ${r.max}자 · 긴 줄 ${r.long} · 이력 표현 ${r.hist}`);
  const sum = k => rows.reduce((a, r) => a + r[k], 0);
  console.log(`\n문서 ${files.length}개 · 걸린 문서 ${bad}개 · 긴 줄 ${sum('long')} · 이력 표현 ${sum('hist')} · 가장 긴 줄 ${Math.max(...rows.map(r => r.max))}자`);
  process.exit(bad ? 1 : 0);
}

// ---------- 이전 판과 대조: 이름 · 번호가 빠졌는가
const TOK = [
  [/`([^`\n]+)`/g, m => '`' + m[1] + '`'],
  [/(?<![A-Za-z0-9_`])test_\w+/g, m => m[0]],
  [/(?<!구)\bG-\d+[a-z]?\b/g, m => m[0]], [/\bR-\d{3}\b/g, m => m[0]], [/\bADR-\d+\b/g, m => m[0]],
  [/\bRQ-\d+\b/g, m => m[0]], [/\bTH-\d+\b/g, m => m[0]], [/\bD-\d+\b/g, m => m[0]], [/\[\[[^\]]+\]\]/g, m => m[0]], [/\{#[\w.-]+\}/g, m => m[0]],
];
const toks = t => { const s = new Set(); for (const [re, f] of TOK) for (const m of t.matchAll(re)) s.add(f(m)); return s; };
let lost = 0;
for (const r of rows) {
  const of = path.posix.join(OLD.replace(/\\/g, '/'), r.f);
  if (!fs.existsSync(of)) continue;
  const o = fs.readFileSync(of, 'utf8'), n = fs.readFileSync(r.f, 'utf8');
  const N = toks(n), miss = [...toks(o)].filter(x => !N.has(x));
  const tr = t => (t.match(/^\| ?`?test_\w+/gm) ?? []).length;
  const rowsDiff = tr(o) !== tr(n) ? ` · 인수조건 행 ${tr(o)} → ${tr(n)}` : '';
  if (miss.length || rowsDiff) { lost += miss.length; console.log(`${r.f}  빠진 이름 · 번호 ${miss.length}${rowsDiff}\n    ${miss.join('  ')}`); }
}
console.log(`\n이전 판에 있고 새 판에 없는 이름 · 번호 ${lost}개 (이력 문장에만 있던 것은 빠져도 된다 — 하나씩 읽고 판단한다)`);
process.exit(lost ? 1 : 0);
