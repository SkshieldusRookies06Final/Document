#!/usr/bin/env node
// seams/check-events.mjs — 정규화 이벤트가 계약(스키마)대로인지 검사한다  (spec-bootcamp-long chapters/profile-soc.md §3)
//
//   node seams/check-events.mjs seams/event-schema.json samples/events.ndjson      파일(한 줄에 JSON 하나)
//   cat events.ndjson | node seams/check-events.mjs seams/event-schema.json -      표준 입력
//   node seams/check-events.mjs seams/event-schema.json --es http://localhost:9200/events-* [--size 200]
//                                                                                  Elasticsearch에서 최근 문서를 가져와 검사(_source)
//   --min N    검사한 이벤트가 N건 미만이면 미검사로 본다(기본 1)
//
// 스키마 파일(JSON) — 정본의 이벤트 스키마 절에서 옮긴 것. 정본이 바뀌면 이 파일도 같은 PR에서 바뀐다.
//   { "fields": { "event_id":  { "type": "string", "required": true },
//                 "@timestamp": { "type": "string", "required": true, "format": "date-time" },
//                 "severity":  { "type": "string", "required": true, "enum": ["low","medium","high","critical"] },
//                 "src_ip":    { "type": "string", "format": "ip" },
//                 "bytes":     { "type": "number", "min": 0 } },
//     "additional": false }                    ← false면 스키마에 없는 필드가 오면 위반
//   type: string | number | integer | boolean | object | array     format: date-time | ip
//
// 존재가 아니라 값을 본다 — required 필드는 null·빈 문자열이면 위반이다(필드는 다 있는데 값이 비어 있으면 화면이 빈다).
// 종료 코드: 0 전부 계약대로 · 1 위반이 있다 · 2 미검사(스키마·입력을 못 읽음 · 이벤트 0건 · --min 미달). 2는 통과가 아니다.
// 의존성 0 (Node 18+).
import { readFileSync } from "node:fs";

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const skip2 = (m) => { console.error(`미검사: ${m}`); process.exit(2); };
const pos = args.filter((a, i) => !a.startsWith("--") && !["--es", "--size", "--min"].includes(args[i - 1]));
const schemaPath = pos[0];
if (!schemaPath) skip2("사용: node seams/check-events.mjs <스키마.json> <이벤트.ndjson | - | --es URL/인덱스>");
let schema;
try { schema = JSON.parse(readFileSync(schemaPath, "utf8")); } catch (e) { skip2(`스키마를 못 읽었다 — ${e.message}`); }
const F = schema.fields ?? {};
if (!Object.keys(F).length) skip2("스키마에 fields가 없다");

let events = [];
const bad = [];
if (args.includes("--es")) {
  const url = opt("--es"), size = Number(opt("--size", 200));
  try {
    const r = await fetch(`${url.replace(/\/$/, "")}/_search`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ size, sort: [{ "@timestamp": { order: "desc", unmapped_type: "date" } }] }) });
    if (!r.ok) skip2(`Elasticsearch 응답 ${r.status}`);
    const j = await r.json();
    events = (j.hits?.hits ?? []).map((h, i) => ({ n: h._id ?? i + 1, v: h._source }));
  } catch (e) { skip2(`Elasticsearch에 못 닿았다 — ${e.message}`); }
} else {
  const src = pos[1];
  if (!src) skip2("이벤트 입력이 없다(파일 경로 · - · --es)");
  let text;
  try { text = readFileSync(src === "-" ? 0 : src, "utf8"); } catch (e) { skip2(`입력을 못 읽었다 — ${e.message}`); }
  text.split("\n").forEach((l, i) => {
    if (!l.trim()) return;
    try { events.push({ n: i + 1, v: JSON.parse(l) }); } catch { bad.push(`${i + 1}: JSON이 아니다`); }
  });
}
const MIN = Number(opt("--min", 1));
if (events.length + bad.length < MIN) skip2(`이벤트 ${events.length}건 — 최소 ${MIN}건이 있어야 검사다`);

const ip4 = /^(25[0-5]|2[0-4]\d|1?\d?\d)(\.(25[0-5]|2[0-4]\d|1?\d?\d)){3}$/, ip6 = /^[0-9a-fA-F:]+:[0-9a-fA-F:.]*$/;
const typeOf = (x) => (Array.isArray(x) ? "array" : x === null ? "null" : typeof x);
const okType = (x, t) => (t === "integer" ? Number.isInteger(x) : t === "number" ? typeof x === "number" && Number.isFinite(x) : typeOf(x) === t);
const perField = {};
const hit = (n, f, m) => { bad.push(`${n}: ${f} — ${m}`); perField[f] = (perField[f] ?? 0) + 1; };

for (const { n, v } of events) {
  if (typeOf(v) !== "object") { bad.push(`${n}: 객체가 아니다`); continue; }
  for (const [f, r] of Object.entries(F)) {
    const x = v[f];
    const empty = x === undefined || x === null || x === "";
    if (empty) { if (r.required) hit(n, f, x === undefined ? "없음(required)" : "값이 비어 있음(required)"); continue; }
    if (r.type && !okType(x, r.type)) { hit(n, f, `타입 ${typeOf(x)} — ${r.type}이어야`); continue; }
    if (r.enum && !r.enum.includes(x)) hit(n, f, `'${x}' — 허용 값 ${r.enum.join("|")}`);
    if (r.format === "date-time" && (typeof x !== "string" || !/^\d{4}-\d\d-\d\dT\d\d:\d\d/.test(x) || Number.isNaN(Date.parse(x)))) hit(n, f, `'${x}' — ISO 8601 날짜·시각이 아니다`);
    if (r.format === "ip" && !(ip4.test(x) || ip6.test(x))) hit(n, f, `'${x}' — IP 주소가 아니다`);
    if (typeof r.min === "number" && x < r.min) hit(n, f, `${x} < ${r.min}`);
    if (typeof r.max === "number" && x > r.max) hit(n, f, `${x} > ${r.max}`);
  }
  if (schema.additional === false) for (const k of Object.keys(v)) if (!(k in F)) hit(n, k, "스키마에 없는 필드");
}

if (!bad.length) { console.log(`이벤트 ${events.length}건 · 필드 ${Object.keys(F).length}개 — 전부 계약대로`); process.exit(0); }
for (const b of bad.slice(0, 20)) console.log(`RED  ${b}`);
if (bad.length > 20) console.log(`… 외 ${bad.length - 20}건`);
const top = Object.entries(perField).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([f, c]) => `${f} ${c}`).join(" · ");
console.log(`→ 위반 ${bad.length}건 / 이벤트 ${events.length}건${top ? ` · 필드별: ${top}` : ""}`);
process.exit(1);
