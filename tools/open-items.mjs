#!/usr/bin/env node
// 스토리 명세의 "정하지 못한 것"을 모아 누가 정해야 하는지로 나눈다.
//   node tools/open-items.mjs                         명세마다 · 종류마다 개수
//   node tools/open-items.mjs --list                  항목 전부
//   node tools/open-items.mjs --list --kind 팀        한 종류만 (팀 · 다른 담당과 · 외부 · 보류 · 주인 없음 · 담당)
//   node tools/open-items.mjs --list --who 김영서     그 사람이 담당인 스토리 명세의 항목만
//   node tools/open-items.mjs --list --story G-07     그 스토리 명세의 항목만
//   node tools/open-items.mjs --md                    위 조건으로 마크다운 표를 낸다(공유 문서용)
//   node tools/open-items.mjs --json                  기계가 읽는 꼴
// 설계 문서 폴더(README.md가 있는 곳)에서 돌린다. 문서는 고치지 않는다. 종료 코드는 늘 0. 의존성 0 (Node 18+).
//
// 읽는 곳: docs/spec/G-*.md 의 "## 정하지 못한 것" 절에서 "- **제목** — 내용" 꼴의 줄(아래 들여 쓴 줄은 그 항목에 붙인다).
// "아래는 이미 정해진 것이다" 줄과 "### 정하지 못한 것의 배경" 뒤는 읽지 않는다(알아 둘 사실이다). 정하지 못한 것은 그 줄 위에 굵은 제목으로 둔다.
// 종류는 항목 글의 낱말로 나눈다(위에서부터 처음 맞는 것). 낱말이 애매하면 "담당"으로 떨어진다 — 사람이 --list로 확인한다.
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const opt = k => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
const has = k => args.includes(k);
const KIND = opt('--kind'), WHO = opt('--who'), STORY = opt('--story');

const KINDS = [
  ['보류', /보류/],
  ['외부', /강사|멘토/],
  ['주인 없음', /범위에 없|어느 스토리의 범위에도|맡을 스토리/],
  ['팀', /팀이 정한다|계획 회의/],
  // 다른 담당과: "G-03과 정한다" · "인프라 파트(G-03)와 같이 정한다" · "파트가 정한다" · 다른 스토리의 "G-10 담당이 정한다"(아래)
  ['다른 담당과', /(G-\d+[a-z]?|파트|담당)(?:\([^)]*\))?(?:과|와) (?:같이 |함께 )?(?:정한다|맞춘다|닫는다)|담당이 G-\d+[a-z]? 담당과|파트가 정한다/],
  ['담당', /./],
];

const specDir = 'docs/spec', storyDir = 'docs/stories';
if (!fs.existsSync(specDir)) { console.error('설계 문서 폴더(README.md가 있는 곳)에서 돌린다.'); process.exit(0); }

// 스토리 명세 번호 → 담당 이름들 (스토리 파일 머리의 "스토리 담당:")
const owners = {};
for (const f of fs.readdirSync(storyDir).filter(n => /^G-\d+[a-z]?\.md$/.test(n))) {
  const id = f.match(/^G-\d+/)[0];
  const line = fs.readFileSync(path.join(storyDir, f), 'utf8').split(/\r?\n/).find(l => l.startsWith('스토리 담당:')) || '';
  const name = line.replace(/^스토리 담당:\s*/, '').split(/[ (·]/)[0] || '없음';
  (owners[id] ||= new Set()).add(name === '없음' ? '없음(고도화)' : name);
}

const items = [];
for (const f of fs.readdirSync(specDir).filter(n => /^G-\d+_.*\.md$/.test(n)).sort()) {
  const id = f.match(/^G-\d+/)[0];
  const L = fs.readFileSync(path.join(specDir, f), 'utf8').split(/\r?\n/);
  const head = L.slice(0, 30).join('\n').match(/릴리즈 (R\d) · 우선순위 (필수|권장|고도화)/) || [];
  const a = L.findIndex(l => /^## 정하지 못한 것\s*$/.test(l));
  if (a < 0) continue;
  let inComment = false, cur = null;
  for (let i = a + 1; i < L.length; i++) {
    const l = L[i];
    if (/^## /.test(l) || /^### 정하지 못한 것의 배경/.test(l) || /^아래는 이미 정해진 것/.test(l)) break;
    if (/^\s*<!--/.test(l)) { inComment = !/-->/.test(l); continue; }
    if (inComment) { if (/-->/.test(l)) inComment = false; continue; }
    const m = l.match(/^- \*\*(.+?)\*\*\s*(?:—|-|:)?\s*(.*)$/);
    if (m) {
      cur = { story: id, file: `${specDir}/${f}`, line: i + 1, title: m[1].trim(), body: m[2].trim(),
              release: head[1] || '', priority: head[2] || '', owners: [...(owners[id] || ['없음'])] };
      items.push(cur);
    } else if (cur && /^\s+\S/.test(l)) cur.body += ' ' + l.trim();
    else if (!l.trim() || /^- /.test(l)) cur = null;
  }
}
for (const it of items) {
  const text = `${it.title} ${it.body}`;
  it.kind = KINDS.find(([, re]) => re.test(text))[0];
  // 다른 스토리의 담당이 정한다고 적었으면(자기 번호의 a · b 스토리는 제외) 다른 담당과로 올린다
  if (it.kind === '담당' && [...text.matchAll(/(G-\d+)[a-z]? 담당이 (?:[^.]{0,20})?정한다/g)].some(m => m[1] !== it.story)) it.kind = '다른 담당과';
  // 다른 명세의 정하지 못한 것을 가리키면 같은 일이 거기에도 적혀 있다 — 두 번 세지 않게 표시한다
  it.sameAs = [...new Set([...text.matchAll(/(G-\d+)[a-z]?(?:의)? 정하지 못한 것(?:에 있다|에만 있다|과 같다|의 답)/g)].map(m => m[1]))].filter(x => x !== it.story);
  it.deadline = (text.match(/(20\d\d-\d\d-\d\d)까지/) || [])[1] || (text.match(/\b(R\d) 전\b|(R\d) 계획 회의/) || []).filter(Boolean)[1] || '';
  it.with = [...new Set(text.match(/G-\d+[a-z]?/g) || [])].filter(x => x.replace(/[a-z]$/, '') !== it.story);
}

const sel = items.filter(it => (!KIND || it.kind === KIND) && (!WHO || it.owners.includes(WHO)) && (!STORY || it.story === STORY.replace(/[a-z]$/, '')));
const order = KINDS.map(k => k[0]);
const short = s => s.replace(/\]\([^)]*\)/g, ']').replace(/\|/g, '/');

if (has('--json')) { console.log(JSON.stringify(sel, null, 1)); process.exit(0); }

if (has('--md')) {
  const o = [`| 종류 | 스토리 명세 | 담당 | 무엇 | 같이 보는 스토리 | 기한 | 적힌 곳 |`, `|---|---|---|---|---|---|---|`];
  for (const it of [...sel].sort((x, y) => order.indexOf(x.kind) - order.indexOf(y.kind) || x.story.localeCompare(y.story, 'en', { numeric: true })))
    o.push(`| ${it.kind} | ${it.story} | ${it.owners.join(' · ')} | **${short(it.title)}** — ${short(it.body)} | ${it.with.join(' · ') || '—'} | ${it.deadline || '—'} | \`${it.file}:${it.line}\` |`);
  console.log(o.join('\n'));
  process.exit(0);
}

if (has('--list')) {
  for (const it of sel) {
    console.log(`[${it.kind}] ${it.story} (${it.owners.join(' · ')}${it.deadline ? ' · 기한 ' + it.deadline : ''}) ${it.title}`);
    console.log(`    ${short(it.body).slice(0, 220)}${it.body.length > 220 ? '…' : ''}`);
    console.log(`    ${it.file}:${it.line}${it.sameAs.length ? ' · 같은 일: ' + it.sameAs.join(' · ') + ' 정하지 못한 것' : ''}`);
  }
  console.log(`\n${sel.length}개`);
  process.exit(0);
}

// 요약: 명세마다 · 종류마다
const by = {};
for (const it of sel) { const r = (by[it.story] ||= { owners: it.owners, release: it.release, priority: it.priority, n: {} }); r.n[it.kind] = (r.n[it.kind] || 0) + 1; }
console.log(`| 스토리 명세 | 담당 | 릴리즈 | ${order.join(' | ')} | 합계 |`);
console.log(`|---|---|---|${order.map(() => '---:').join('|')}|---:|`);
const ids = Object.keys(by).sort((x, y) => x.localeCompare(y, 'en', { numeric: true }));
for (const id of ids) { const r = by[id]; const sum = Object.values(r.n).reduce((s, x) => s + x, 0);
  console.log(`| ${id} | ${r.owners.join(' · ')} | ${r.release} · ${r.priority} | ${order.map(k => r.n[k] || 0).join(' | ')} | ${sum} |`); }
const tot = k => sel.filter(it => it.kind === k).length;
console.log(`| 합계 | | | ${order.map(tot).join(' | ')} | ${sel.length} |`);
const due = sel.filter(it => /^20\d\d/.test(it.deadline)).sort((x, y) => x.deadline.localeCompare(y.deadline));
if (due.length) { console.log(`\n날짜 기한이 있는 것 ${due.length}개`); for (const it of due) console.log(`  ${it.deadline} ${it.story} ${it.title}`); }
console.log(`\n팀이 볼 것(팀 · 주인 없음 · 외부): ${tot('팀') + tot('주인 없음') + tot('외부')}개 — 항목은 --list --kind 팀 / "주인 없음" / 외부`);
const dupN = sel.filter(it => it.sameAs.length).length;
if (dupN) console.log(`다른 명세의 정하지 못한 것을 가리키는 항목 ${dupN}개 — 같은 일이 두 곳에 적혀 있다(--list에 "같은 일"로 보인다)`);
