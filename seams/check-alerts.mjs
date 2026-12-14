#!/usr/bin/env node
// seams/check-alerts.mjs — 탐지 시나리오 검증: 공격 견본을 흘린 뒤 기대한 알림이 생겼는지, 정상 견본에는 알림이 없는지  (spec-bootcamp-long chapters/profile-soc.md SOC-6)
//
//   node seams/check-alerts.mjs expect.json alerts.ndjson        파일(한 줄에 알림 하나) 또는 JSON 배열 파일
//   curl -s -H "Authorization: Bearer $T" "$API/alerts?status=CLOSED" | node seams/check-alerts.mjs expect.json - --rows
//   --rows           입력이 API(GET /alerts)의 알림 행이다 — 행 하나가 알림 하나이므로 alert_key가 같아도 따로 센다(종결 뒤 새 알림은 같은 alert_key의 새 행이다 — 02-3)
//   --field rule_id  알림에서 규칙 번호가 들어 있는 필드(기본 rule_id — 알림 명세 02-3의 필드 이름)
//   알림 명세(02-3, 필드 13개)에서 이 검사가 읽는 것은 rule_id 하나다. 한 알림이 여러 번 실리는 입력(알림 토픽의 탐지 결과)을 주면 alert_key로 한 번만 센다. API(GET /alerts)의 알림 행을 줄 때는 --rows를 붙인다 — 붙이지 않으면 종결 뒤 같은 대상의 새 알림(같은 alert_key)이 한 건으로 세어진다.
//
// 기대 파일(JSON):
//   { "expect": { "R-101": { "min": 1, "max": 1 } },           ← 이 규칙의 알림이 min 이상 · max 이하
//     "others": 0 }                                             ← 적지 않은 규칙의 알림은 이 수 이하(기본: 세지 않는다)
//   정상 견본(오탐 검사): { "expect": {}, "others": 0 }  — 알림이 하나라도 있으면 위반
//
// 탐지는 양쪽을 다 본다 — 잡아야 할 것을 잡는가(정탐) · 잡지 말아야 할 것을 안 잡는가(오탐). 한쪽만 검사하면 임계값을 0으로 낮춰도 초록이다.
// 종료 코드: 0 기대대로 · 1 어긋남 · 2 미검사(기대 파일·입력을 못 읽음 · 입력이 비었거나 JSON이 아님). 2는 통과가 아니다. 의존성 0 (Node 18+).
import { readFileSync } from "node:fs";
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const skip2 = (m) => { console.error(`미검사: ${m}`); process.exit(2); };
const pos = args.filter((a, i) => (a === "-" || !a.startsWith("--")) && args[i - 1] !== "--field");
const ROWS = args.includes("--rows");
if (pos.length < 2) skip2("사용: node seams/check-alerts.mjs <기대.json> <알림.ndjson | 알림.json | ->");
let exp; try { exp = JSON.parse(readFileSync(pos[0], "utf8")); } catch (e) { skip2(`기대 파일을 못 읽었다 — ${e.message}`); }
if (typeof exp.expect !== "object" || exp.expect === null) skip2("기대 파일에 expect가 없다");
let text; try { text = readFileSync(pos[1] === "-" ? 0 : pos[1], "utf8").trim(); } catch (e) { skip2(`알림 입력을 못 읽었다 — ${e.message}`); }
let alerts;
try {
  if (text === "") skip2("입력이 비어 있다 — 알림이 없으면 빈 목록 [] 을 준다(빈 응답은 API가 멈춘 것과 구분되지 않는다)");
  else if (text[0] === "[") alerts = JSON.parse(text);
  else if (text[0] === "{" && !text.includes("\n")) { const j = JSON.parse(text); alerts = Array.isArray(j.items) ? j.items : Array.isArray(j.content) ? j.content : Array.isArray(j.data) ? j.data : [j]; }
  else alerts = text.split("\n").filter((l) => l.trim()).map((l) => JSON.parse(l));
} catch (e) { skip2(`알림 입력이 JSON이 아니다 — ${e.message}`); }
if (!Array.isArray(alerts)) skip2("알림 입력이 목록이 아니다");
const F = opt("--field", "rule_id"), cnt = {}, seen = new Set(); let dup = 0;
for (const a of alerts) { if (!ROWS && typeof a?.alert_key === "string") { if (seen.has(a.alert_key)) { dup++; continue; } seen.add(a.alert_key); } const r = a?.[F]; if (typeof r !== "string") skip2(`알림에 '${F}' 필드가 없다 — --field 로 규칙 번호 필드를 알려 준다`); cnt[r] = (cnt[r] ?? 0) + 1; }
if (dup) console.log(`같은 alert_key ${dup}건을 한 번으로 셌다 — API 행이면 --rows`);
const bad = [];
for (const [r, c] of Object.entries(exp.expect)) {
  const n = cnt[r] ?? 0;
  if (typeof c.min === "number" && n < c.min) bad.push(`${r}: 알림 ${n}건 — ${c.min}건 이상이어야(놓쳤다)`);
  if (typeof c.max === "number" && n > c.max) bad.push(`${r}: 알림 ${n}건 — ${c.max}건 이하여야(묶이지 않았거나 과하게 잡았다)`);
}
if (typeof exp.others === "number") {
  const o = Object.entries(cnt).filter(([r]) => !(r in exp.expect));
  const n = o.reduce((a, [, c]) => a + c, 0);
  if (n > exp.others) bad.push(`기대하지 않은 알림 ${n}건(${o.map(([r, c]) => `${r} ${c}`).join(" · ")}) — ${exp.others}건 이하여야(오탐)`);
}
const sum = Object.entries(cnt).map(([r, c]) => `${r} ${c}`).join(" · ") || "없음";
if (!bad.length) { console.log(`알림 ${alerts.length}건(${sum}) — 기대대로`); process.exit(0); }
for (const b of bad) console.log(`RED  ${b}`);
console.log(`→ 어긋남 ${bad.length}건 · 알림 ${alerts.length}건(${sum})`);
process.exit(1);
