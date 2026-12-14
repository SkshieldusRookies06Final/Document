#!/usr/bin/env node
// 주인 표와 가리킴 대조.
//   node tools/check-owners.mjs            검사만 한다(어긋남이 있으면 종료 코드 1)
//   node tools/check-owners.mjs --write    docs/OWNERS.md를 다시 만든다
//   node tools/check-owners.mjs --json     결과를 JSON으로 낸다
// 설계 문서 폴더(README.md가 있는 곳)에서 돌린다. 사실 목록은 tools/owners-facts.json,
// 사람이 읽고 그대로 두기로 한 줄은 tools/owners-reviewed.txt에 있다.
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const args = new Set(process.argv.slice(2));
const CFG = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/owners-facts.json'), 'utf8'));
const REVIEWED_PATH = path.join(ROOT, 'tools/owners-reviewed.txt');
const REVIEWED = new Set(fs.existsSync(REVIEWED_PATH)
  ? fs.readFileSync(REVIEWED_PATH, 'utf8').split(/\r?\n/).filter(l => l && !l.startsWith('#')) : []);

// ---------- 문서 읽기
const specDir = path.join(ROOT, 'docs/spec');
const files = fs.readdirSync(specDir).filter(f => f.endsWith('.md')).sort().map(f => 'docs/spec/' + f)
  .concat(['README.md', 'GOALS.md', 'docs/PROCESS.md', 'sprints/S1.md']);
const DOC = {};
for (const f of files) DOC[f] = fs.readFileSync(path.join(ROOT, f), 'utf8').split(/\r?\n/);
const short = f => f.replace('docs/spec/', '');
const ID = /(?<!구)G-\d+[a-z]?(?:-[ab])?/g; // 구G-는 번호 재정렬(2026-12-06) 전의 옛 번호다
const storyOf = f => { const b = path.basename(f); const m = b.match(/^(G-\d+[a-z]?(?:-[ab])?)_/); return m ? m[1] : null; };
// 2026-12-08(ADR-123): 인수조건 행은 docs/stories/G-번호.md(조각은 G-번호 뒤에 글자)에 있다.
// 스토리 명세의 "테스트" 절 끝에 끼워 읽는다 — 아래 검사는 "G-xx의 테스트"를 그 스토리 파일들의 행으로 본다(파일은 고치지 않는다).
const storyDir = path.join(ROOT, 'docs/stories');
const storyRows = id => !fs.existsSync(storyDir) ? [] : fs.readdirSync(storyDir).filter(f => new RegExp('^' + id + '[a-z]?\\.md$').test(f)).sort()
  .flatMap(f => fs.readFileSync(path.join(storyDir, f), 'utf8').split(/\r?\n/).filter(l => /^\| test_/.test(l)));
for (const f of files) {
  const id = storyOf(f); if (!id) continue;
  const L = DOC[f]; const s9 = L.findIndex(l => /^## 테스트/.test(l)); if (s9 < 0) continue;
  let e = L.findIndex((l, i) => i > s9 && /^## /.test(l)); if (e < 0) e = L.length;
  L.splice(e, 0, ...storyRows(id));
}

// 스토리 명세: 머리 · "이 기능이 하는 일" · "테스트" · 정하지 못한 것의 줄 범위
const STORY = {};
for (const f of files) {
  const id = storyOf(f); if (!id) continue;
  const L = DOC[f];
  const head = L.slice(0, 30).join('\n'); // 머리의 > 참조: 목록이 길어 30줄까지 본다
  const m = head.match(/릴리즈 (R\d) · 우선순위 (필수|권장|고도화) · 인수조건: 초안 (\d+)행/);
  if (!m) continue; // 나눈 표 · 지운 스토리
  const at = re => L.findIndex(l => re.test(l));
  const s1 = at(/^## 이 기능이 하는 일/), s2 = at(/^## 엔드포인트/), s9 = at(/^## 테스트/), task = at(/^## 태스크/), blk = at(/^## 정하지 못한 것/);
  const settled = L.findIndex((l, i) => i > blk && /^아래는 이미 정해진 것/.test(l));
  STORY[id] = { id, file: f, L, release: m[1], priority: m[2], rows: +m[3], s1, s2, s9, task, blk, settled,
    sec(name) {
      if (name === '이 기능이 하는 일') return [s1, s2 < 0 ? L.length : s2];
      if (name === '테스트') return [s9, blk < 0 ? L.length : blk];
      if (name === '정하지 못한 것') return [blk, L.length];
      return [0, L.length];
    } };
}
const stories = Object.keys(STORY);
const relNum = id => +STORY[id].release.slice(1);

// 이력 줄인가 — 스토리 머리("이 기능이 하는 일" 앞) · 변경 표 · 판별 목록 · "v0.x에서 …" 문단
function isHistory(f, i) {
  const L = DOC[f], l = L[i];
  const id = storyOf(f);
  if (id && STORY[id] && i < STORY[id].s1) return true;
  if (!id) { const first = L.findIndex(x => /^## /.test(x)); if (i < first) return true; }
  if (f === 'README.md' && i < L.findIndex(x => /^## 큰 명세/.test(x))) return true;
  if (/^\| v0\.\d+ /.test(l) || /^- \*\*v0\.\d+/.test(l) || /^\| 20\d\d-\d\d-\d\d \|/.test(l) || /^v0\.\d+/.test(l)) return true;
  return false;
}
const stripOld = s => s.replace(/그 전에는[^)]*/g, '').replace(/G-[0-9a-z-]+(\([^)]*\))?(의 [^ ]+)?에서 (옮겼|뗐|되돌렸)[^).]*/g, '')
  .replace(/G-[0-9a-z-]+(\(R\d\))?로 옮겼다가[^).]*/g, '');

const hard = [], soft = [], info = [];
const H = (kind, where, msg) => hard.push({ kind, where, msg });
const S = (kind, where, msg) => { const key = `${kind}|${where.replace(/:\d+$/, '')}|${msg.slice(0, 60)}`; if (!REVIEWED.has(key)) soft.push({ kind, where, msg, key }); };

// ---------- 1. 사실의 주인 · 보는 행
const rowsOf = id => { const s = STORY[id]; const out = []; for (let i = s.s9; i < (s.blk < 0 ? s.L.length : s.blk); i++) if (/^\| test_/.test(s.L[i])) out.push([i, s.L[i]]); return out; };
const FACTS = CFG.facts.map(fc => {
  const o = STORY[fc.owner]; let defLine = -1;
  if (!o) H('주인', fc.fact, `주인 스토리 ${fc.owner}가 없다`);
  else {
    const re = new RegExp(fc.def); const [a, b] = o.sec('이 기능이 하는 일');
    for (let i = a; i < b; i++) if (re.test(o.L[i])) { defLine = i; break; }
    if (defLine < 0) H('주인', fc.fact, `${fc.owner}의 "이 기능이 하는 일"에 정의 줄이 없다(찾는 낱말: ${fc.def})`);
  }
  const rre = new RegExp(fc.rows || fc.find); const viewers = {};
  for (const id of (fc.rowsIn || stories)) for (const [i, l] of rowsOf(id)) if (rre.test(l)) (viewers[id] ||= []).push(l.match(/^\| (test_\w+)/)[1]);
  return { ...fc, defLine, viewers };
});

// ---------- 2. 이름 붙인 값
const VALUES = {};
for (const id of stories) {
  const s = STORY[id]; const [a, b] = s.sec('이 기능이 하는 일');
  for (let i = a; i < b; i++) {
    const m = s.L[i].match(/^\| `([a-z][a-z0-9_]+)` \| (.*)\|\s*$/);
    if (m && m[1].includes('_')) (VALUES[m[1]] ||= []).push({ id, line: i, cell: m[2].trim() });
  }
}
const VAL = {};
for (const [name, tabs] of Object.entries(VALUES)) {
  let owner = null;
  if (tabs.length === 1) owner = tabs[0];
  else {
    const pointed = new Set();
    for (const t of tabs) { const m = t.cell.match(/정의는 (?<!구)(G-\d+[a-z]?(?:-[ab])?)/); if (m) pointed.add(m[1]); else if (!/정의는/.test(t.cell)) pointed.add(t.id); if (/정의는 이 스토리/.test(t.cell)) pointed.add(t.id); }
    if (pointed.size !== 1) H('값', name, `정의 스토리가 하나로 모이지 않는다: ${[...pointed].join(' · ') || '없음'} (표가 있는 곳: ${tabs.map(t => t.id).join(' · ')})`);
    owner = tabs.find(t => pointed.has(t.id)) || tabs[0];
    const nums = new Set(tabs.map(t => (t.cell.match(/^미정 — 담당이 정한다|^[^(]+/) || [''])[0].trim()));
    if (nums.size !== 1) H('값', name, `표마다 값이 다르다: ${[...nums].join(' / ')}`);
  }
  const users = {}; let inRows = [];
  for (const f of files) {
    const id = storyOf(f) && STORY[storyOf(f)] ? storyOf(f) : short(f);
    DOC[f].forEach((l, i) => { if (l.includes('`' + name + '`') && !isHistory(f, i)) { users[id] = (users[id] || 0) + 1; if (/^\| test_/.test(l)) inRows.push(id); } });
  }
  VAL[name] = { name, owner: owner.id, line: owner.line, value: (owner.cell.match(/^[^(]+/) || [''])[0].trim().slice(0, 40), users, inRows: [...new Set(inRows)] };
  // 정의가 뒤 릴리즈에 있는데 앞 릴리즈가 쓰는가
  for (const u of Object.keys(users)) if (STORY[u] && relNum(u) < relNum(owner.id))
    info.push({ kind: '릴리즈', where: `${STORY[u].file}`, msg: `\`${name}\` — 정의 ${owner.id}(${STORY[owner.id].release}) · 쓰는 곳 ${u}(${STORY[u].release})` });
}
// 표에 없는데 쓰이는 이름
const pre = new RegExp('`((?:' + CFG.valuePrefixes.join('|') + ')_[a-z0-9_]+)`', 'g');
const undefinedNames = {};
for (const f of files) DOC[f].forEach((l, i) => { if (isHistory(f, i)) return; for (const m of l.matchAll(pre)) if (!VAL[m[1]] && !CFG.notValues.includes(m[1])) (undefinedNames[m[1]] ||= []).push(`${short(f)}:${i + 1}`); });
for (const [n, w] of Object.entries(undefinedNames)) S('값', w[0], `\`${n}\` — 정해진 값 표에 없는 이름이다(${w.length}곳)`);

// ---------- 3. 가리킴 대조: 사실의 낱말 바로 뒤 괄호가 가리키는 스토리
const POINT = [];
const esc = x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const TARGETS = FACTS.map(fc => ({ fact: fc.fact, find: fc.find, owner: fc.owner, ok: [fc.owner, ...(fc.alsoOwner || []), ...Object.keys(fc.viewers)] }))
  .concat(Object.values(VAL).map(v => ({ fact: '`' + v.name + '`', find: '`' + esc(v.name) + '`', owner: v.owner, ok: [v.owner, ...v.inRows], isValue: true })));
for (const fc of TARGETS) {
  const re = new RegExp(fc.find, 'g'); const ok = new Set(fc.ok);
  const st = { fact: fc.fact, found: 0, pointing: 0, same: 0, off: [], isValue: !!fc.isValue };
  for (const f of files) {
    const me = storyOf(f);
    DOC[f].forEach((l, i) => {
      if (isHistory(f, i)) return;
      for (const m of l.matchAll(re)) {
        st.found++;
        // 낱말 뒤 40자 안에서 여는 첫 괄호, 또는 "…는 G-xx가/에/의" 꼴
        const tail = l.slice(m.index + m[0].length, m.index + m[0].length + 160);
        let seg = null; const p = tail.search(/[(（]/);
        if (p >= 0 && p <= 40) { const q = tail.indexOf(')', p); seg = tail.slice(p, q < 0 ? undefined : q + 1); }
        else { const d = tail.slice(0, 60).match(/(은|는|이|가|도) `?(?<!구)G-\d+[a-z]?(?:-[ab])?[^ ]*`?(가|이|에|의| \[이 기능이 하는 일\]| 담당)/); if (d) seg = d[0]; }
        if (!seg) continue;
        const refs = new Set((stripOld(seg).match(ID) || []).filter(r => r !== me && STORY[r]));
        if (!refs.size) continue;
        st.pointing++;
        if ([...refs].some(r => ok.has(r))) st.same++;
        else { const where = `${short(f)}:${i + 1}`; const msg = `${fc.fact} — 주인 ${fc.owner} · 가리킨 곳 ${[...refs].join(' · ')} · "${l.slice(Math.max(0, m.index - 30), m.index + m[0].length + 60)}"`;
          const key = `가리킴|${short(f)}|${fc.fact}|${[...refs].join(',')}`; if (REVIEWED.has(key)) st.same++; else st.off.push({ where, msg, key }); }
      }
    });
  }
  POINT.push(st); for (const o of st.off) hard.push({ kind: '가리킴', where: o.where, msg: o.msg, key: o.key });
}

// ---------- 4. "G-xx 정하지 못한 것 / 이 기능이 하는 일 / 테스트 / 정해진 값 표"라고 가리킨 자리에 그 낱말이 있는가
// 절은 제목 링크로 가리킨다: G-03 [이 기능이 하는 일](G-03_CloudSkeleton.md#이-기능이-하는-일)
const STOP = new Set('정하 않았 있다 없다 이미 그것 것을 것은 어느 스토 담당 한다 된다 이다 이고 하는 에서 으로 같은 그대 위의 아래 이것 무엇 어떻 것이 수 있 때문 대로 까지 부터 에는 에도 이를 정한 적었 적는 올렸 열려 가리 그리 여기 정해 보는 행이 행은 행을 둔다 두지 한계 확인'.split(' '));
const stems = s => { const out = new Set(); s = s.replace(/\]\([^)]*\)/g, ']');   // 링크 주소의 낱말은 세지 않는다
  for (const m of s.matchAll(/`([^`]+)`/g)) out.add('`' + m[1] + '`');
  for (const m of s.replace(/`[^`]*`/g, ' ').matchAll(/[가-힣]{2,}|[A-Za-z][A-Za-z0-9_-]{2,}/g)) { const w = /[가-힣]/.test(m[0]) ? m[0].slice(0, 2) : m[0].toLowerCase(); if (!STOP.has(w) && !/^g-\d/.test(w)) out.add(w); }
  return [...out]; };
const secText = (id, name) => { const s = STORY[id]; const [a, b] = name === '정해진 값 표' ? s.sec('이 기능이 하는 일') : s.sec(name); return a < 0 ? null : s.L.slice(a, b).join('\n'); };
const PTR = { total: 0, strongOk: 0, weakOk: 0 };
const ptrRe = /(?<!구)(G-\d+[a-z]?(?:-[ab])?)(?:\([^)]*\))?(?:의)? ?(정하지 못한 것|\[이 기능이 하는 일\]\([^)]*\)|\[테스트\]\([^)]*\)|정해진 값 표)/g;
for (const f of files) {
  DOC[f].forEach((l, i) => {
    if (isHistory(f, i)) return;
    for (const m of l.matchAll(ptrRe)) {
      const id = m[1], name = m[2].replace(/^\[([^\]]+)\].*$/, '$1'); const where = `${short(f)}:${i + 1}`;
      if (!STORY[id]) { S('자리', where, `${id} ${name} — 그런 스토리 명세가 없다`); continue; }
      PTR.total++;
      const text = secText(id, name);
      if (text == null) { H('자리', where, `${id}에 ${name}이 없다`); continue; }
      // 가리키는 말: 같은 문장에서 가리킴 앞쪽
      let pre2 = l.slice(Math.max(0, m.index - 110), m.index); const cut = Math.max(pre2.lastIndexOf('다. '), pre2.lastIndexOf('| '), pre2.lastIndexOf('. - '));
      if (cut >= 0 && pre2.length - cut > 12) pre2 = pre2.slice(cut + 2);
      let post = l.slice(m.index + m[0].length, m.index + m[0].length + 50).split(/다\. |\) /)[0];
      const st = stems(pre2 + ' ' + post).filter(x => x !== '`' + id + '`');
      const strong = st.filter(x => x.startsWith('`'));
      if (strong.length) {
        const miss = strong.filter(x => !text.includes(x));
        if (miss.length === strong.length) S('자리', where, `${id} ${name}에 ${miss.join(' · ')}이 없다 — "${l.slice(Math.max(0, m.index - 50), m.index + m[0].length)}"`); else PTR.strongOk++;
      } else {
        const hit = st.filter(x => text.includes(x)).length;
        if (st.length >= 3 && hit / st.length < 0.5) S('자리', where, `${id} ${name}에서 낱말을 못 찾았다(${hit}/${st.length}) — "${l.slice(Math.max(0, m.index - 50), m.index + m[0].length)}"`); else PTR.weakOk++;
      }
    }
  });
}

// ---------- 5. README "정하지 못한 것" 표의 "어디에" 칸
const RB = { rows: 0, cells: 0 };
{ const L = DOC['README.md']; const a = L.findIndex(l => /^## 정하지 못한 것/.test(l)); const b = L.findIndex((l, i) => i > a && /^## /.test(l));
  for (let i = a + 1; i < b; i++) { const c = L[i].split('|').map(x => x.trim()); if (c.length < 4 || /^-+$/.test(c[1]) || c[1] === '무엇') continue;
    RB.rows++; const what = c[1], whereCell = stripOld(c[c.length - 2]); const st = stems(what);
    for (const id of new Set(whereCell.match(ID) || [])) { if (!STORY[id]) continue; RB.cells++;
      const text = secText(id, '정하지 못한 것'); const hit = st.filter(x => text && text.includes(x)).length;
      if (!text || (st.length >= 3 && hit / st.length < 0.4)) S('README 정하지 못한 것', `README.md:${i + 1}`, `"${what.slice(0, 50)}" — ${id} 정하지 못한 것에서 낱말을 못 찾았다(${hit}/${st.length})`); } } }

// ---------- 6. 기본 설계서 흐름 · 저장 · 위협 모델 · 화면 목록 · PRD 요구 표의 "정의 위치" 칸이 주인 표와 같은가
const DEFCOL = { rows: 0, checked: 0 };
function defCol(f, startRe, endRe, label) {
  const L = DOC[f]; const a = L.findIndex(l => startRe.test(l)); const b = endRe ? L.findIndex((l, i) => i > a && endRe.test(l)) : L.length;
  for (let i = a + 1; i < (b < 0 ? L.length : b); i++) { const l = L[i]; if (!/^\| /.test(l) || /^\|[- |]+\|$/.test(l)) continue;
    const c = l.split('|').map(x => x.trim()); const last = c[c.length - 2] || ''; if (!/G-\d/.test(last)) continue;
    DEFCOL.rows++; const body = c.slice(1, c.length - 2).join(' | '); const pointed = new Set(stripOld(last).match(ID) || []);
    for (const fc of FACTS) { if (!new RegExp(fc.find).test(body)) continue; DEFCOL.checked++;
      const ok = [fc.owner, ...(fc.alsoOwner || [])];
      if (!ok.some(o => pointed.has(o))) S('정의 위치', `${short(f)}:${i + 1}`, `${label} ${c[1]} — "${fc.fact}"를 말하는데 정의 위치 칸에 주인 ${fc.owner}가 없다(칸: ${[...pointed].join(' · ')})`); } }
}
defCol('docs/spec/02_DevSpec.md', /^## 흐름/, /^## 규약/, '흐름');
defCol('docs/spec/02_DevSpec.md', /^## 저장/, /^## 실행 환경/, '저장');
defCol('docs/spec/02_DevSpec.md', /^## 위협/, /^## 화면 목록/, '위협 모델');
defCol('docs/spec/02_DevSpec.md', /^## 화면 목록/, /^## API 목록/, '화면 목록');
defCol('docs/spec/01_PRD.md', /^## /, null, 'PRD');

// ---------- 7. 주인이 없는 사실이 가리킨 정하지 못한 것에 실제로 열려 있는가
for (const u of CFG.unowned) for (const id of u.where) { const t = secText(id, '정하지 못한 것'); if (!t || !new RegExp(u.find).test(t)) H('주인 없음', u.fact, `${id} 정하지 못한 것에 "${u.find}"가 없다`); }

// ---------- 내보내기
if (args.has('--write')) {
  const o = [];
  const loc = (id, i) => `\`${short(STORY[id].file)}:${i + 1}\``;
  o.push('# 주인 표 — 사실마다 정의가 있는 스토리 하나', '',
    '이 문서는 `tools/check-owners.mjs --write`가 만든다. 손으로 고치지 않는다 — 사실을 더하거나 주인을 바꾸려면 `tools/owners-facts.json`을 고치고 다시 만든다. 이름 붙인 값은 스토리 명세 "이 기능이 하는 일"의 정해진 값 표에서 읽는다.', '',
    '- **주인**은 그 사실의 정의가 스토리 명세 "이 기능이 하는 일"에 있는 스토리다. 다른 문서가 그 사실을 가리킬 때는 주인을 가리킨다.',
    '- **보는 행**은 스토리 파일의 인수조건(스토리 명세 "테스트")에서 그 사실을 관찰하는 행이다. "행이 있다"는 뜻으로는 그 스토리를 가리켜도 된다.',
    '- 줄 번호는 만든 때의 것이다. 문서를 고치면 다시 만든다(`node tools/check-owners.mjs --write`).',
    '- 검사: `node tools/check-owners.mjs` — 주인을 벗어난 가리킴 · 가리킨 자리에 낱말이 없는 줄 · 정의가 둘인 값을 찾는다.', '',
    `## 사실 (${FACTS.length}행)`, '', '| 사실 | 주인 스토리(정의 줄) | 보는 행이 있는 스토리 |', '|---|---|---|');
  for (const fc of FACTS) { const v = Object.entries(fc.viewers).map(([id, r]) => `${id}(${r.map(x => '`' + x + '`').join(' · ')})`).join(' · ');
    o.push(`| ${fc.fact} | ${fc.owner} — ${fc.defLine >= 0 ? loc(fc.owner, fc.defLine) : '정의 줄 없음'}${fc.alsoOwner ? ` (같이: ${fc.alsoOwner.join(' · ')})` : ''} | ${v || fc.rowsNote || '없음'}${v && fc.rowsNote ? ' — ' + fc.rowsNote : ''} |`); }
  o.push('', `## 주인이 없는 사실 (${CFG.unowned.length}행)`, '', '| 사실 | 주인 | 열려 있는 곳 | 메모 |', '|---|---|---|---|');
  for (const u of CFG.unowned) o.push(`| ${u.fact} | 없음 — 계획 회의에서 정한다 | ${u.where.map(x => x + ' 정하지 못한 것').join(' · ')} | ${u.note} |`);
  const names = Object.values(VAL).sort((a, b) => a.name.localeCompare(b.name));
  o.push('', `## 이름 붙인 값 (${names.length}행)`, '', '정의는 정해진 값 표가 있는 스토리다. 표가 여러 스토리에 있으면 "정의는 G-xx"라고 적힌 쪽이 주인이다.', '', '| 이름 | 값 | 정의 스토리(표의 줄) | 쓰는 곳 | 인수조건 행이 쓰는 스토리 |', '|---|---|---|---|---|');
  for (const v of names) o.push(`| \`${v.name}\` | ${v.value.replace(/\|/g, '/')} | ${v.owner}(${STORY[v.owner].release}) — ${loc(v.owner, v.line)} | ${Object.keys(v.users).filter(u => u !== v.owner).join(' · ') || '—'} | ${v.inRows.join(' · ') || '없음'} |`);
  fs.writeFileSync(path.join(ROOT, 'docs/OWNERS.md'), o.join('\n') + '\n');
  console.log(`docs/OWNERS.md — 사실 ${FACTS.length}행 · 주인 없음 ${CFG.unowned.length}행 · 이름 붙인 값 ${names.length}행`);
}

const result = { facts: FACTS.length, unowned: CFG.unowned.length, values: Object.keys(VAL).length, pointing: POINT, ptr: PTR, readme: RB, defcol: DEFCOL, hard, soft, info };
if (args.has('--json')) { console.log(JSON.stringify(result, null, 1)); process.exit(hard.length ? 1 : 0); }
console.log(`주인 표: 사실 ${FACTS.length} · 주인 없는 사실 ${CFG.unowned.length} · 이름 붙인 값 ${Object.keys(VAL).length}`);
console.log('\n[가리킴 대조] 사실 | 낱말이 나온 곳 | 스토리를 가리킨 곳 | 그대로 | 어긋남');
for (const p of POINT.filter(p => !p.isValue)) console.log(`  ${p.fact} | ${p.found} | ${p.pointing} | ${p.same} | ${p.off.length}`);
{ const v = POINT.filter(p => p.isValue); const sum = k => v.reduce((a, p) => a + (k === 'off' ? p.off.length : p[k]), 0);
  console.log(`  이름 붙인 값 ${v.length}개(합) | ${sum('found')} | ${sum('pointing')} | ${sum('same')} | ${sum('off')}`); }
console.log(`\n[자리] "G-xx 정하지 못한 것 · 이 기능이 하는 일 · 테스트 · 정해진 값 표" 가리킴 ${PTR.total}곳 — 이름으로 확인 ${PTR.strongOk} · 낱말로 확인 ${PTR.weakOk}`);
console.log(`[README 정하지 못한 것 표] ${RB.rows}행 · "어디에" 칸의 스토리 ${RB.cells}곳`);
console.log(`[정의 위치 칸] 스토리를 가리킨 행 ${DEFCOL.rows} · 주인 표의 사실을 말하는 곳 ${DEFCOL.checked}`);
console.log(`\n어긋남(고쳐야 한다) ${hard.length}건`); for (const h of hard) console.log(`  [${h.kind}] ${h.where} — ${h.msg}${h.key ? `\n      (그대로 두려면 owners-reviewed.txt에: ${h.key})` : ''}`);
console.log(`\n사람이 볼 것 ${soft.length}건`); for (const s of soft) console.log(`  [${s.kind}] ${s.where} — ${s.msg}\n      (읽고 그대로 두려면: ${s.key})`);
console.log(`\n정의가 뒤 릴리즈에 있는데 앞 릴리즈가 쓰는 값 ${info.length}건`); for (const s of info) console.log(`  ${s.msg}`);
process.exit(hard.length ? 1 : 0);
