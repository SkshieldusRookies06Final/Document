# G-04 다른 문서에 반영할 것 — CloudTrail 로그가 수집되어 정규화된다

G-04 담당이 정한 것 가운데 다른 담당의 문서가 따라 고쳐야 하는 것이다(2026-12-10). 공통 문서는 팀장이 수합한다.

| 문서 | 위치 | 반영할 것 |
|---|---|---|
| 이벤트 스키마 `02-1_EventSchema.md` | 42 · 65 · 112행 | `dst_port`를 정수 목록으로(항목마다 시작 포트, `-1` · ICMP는 뺀다). 스키마 파일에 없는 제약에 "`dst_port` 항목의 정수 · 0~65535" |
| | 14 · 49 · 90 · 107행 | 데이터 보강의 미정 넷: 자산을 찾는 필드 `host` · 중요도 `high` · `medium` · `low` · 국가는 GeoIP만 · 내부 여부 필드는 두지 않음 |
| `seams/event-schema.json` · `samples/events.ndjson` | `dst_port` | 배열로 |
| 기본 설계서 `02_DevSpec.md` | 414 · 1041행 | 중요도 `high` · `medium` · `low` |
| | 788행 | Redis 키 `enrich:asset:{host}` · `enrich:geo:{출발지}` · `enrich:block:{출발지}`, 만료 자산 1시간 · GeoIP 24시간 · 차단 IP 10초(`collect_blocklist_cache_seconds`) |
| | 1069행 | GeoLite2 CSV는 멘토 저장소의 것을 갱신 없이 |
| | 위협 목록 | CloudTrail 로그 그룹에 직접 써(`logs:PutLogEvents`) 가짜 기록을 끼워 넣는 경로가 없다(TH-5는 수집 엔드포인트만). 대책: 로그 그룹 쓰기 권한은 CloudTrail 서비스만 |
| 공통 결정 기록 `00_공통_결정기록.md` | 241행 · 새 ADR | "정하지 않은 것"에서 Redis 키 · 만료, 자산을 찾는 필드, 중요도 값을 뺀다. `dst_port` 정수 목록을 새 ADR로 |
| G-25 · G-25b | 건수를 세는 규칙 표 · 정하지 못한 것 | R-102 조건 = `event_name` ConsoleLogin이고 `action` failure(2026-12-10 ADR-132로 옛 R-101이 R-102가 됐다) — G-25 명세 · G-25b에 반영했다 |
| G-23 | 193 · 195 · 197행 · S3 체크포인트 | `collect_send_timeout_seconds` 30 · `collect_alarm_minutes` 5 · `collect_lookback_seconds` 900. S3에 올리는 값은 이 스토리의 체크포인트 파일 |
| G-16 · G-16a | 62행 · 41행 | `dst_port` 정의를 목록으로 |
| G-31 | 인수조건 98행 | 차단 뒤 `collect_blocklist_cache_seconds`(10초)보다 오래 기다린 뒤 재접근한다 |
| G-17 · G-17b | R-005 | 차단 직후 `collect_blocklist_cache_seconds` 동안의 재접근은 표시가 없어 놓친다 |
| G-13 | `host` · 국가 · `message` | 웹 ACL의 `host` 값이 자산 테이블의 키다. `httpRequest.country`는 필드로 옮기지 않는다. aws_waf의 `message` 규칙이 없다 — cloudtrail과 같은 모양(무엇을 · 누가 · 어디서 · 결과, 예: `{eventName} · {user} · {sourceIPAddress} · {action}`)을 제안한다 |
| G-24 | `host` · `message` | Juice Shop의 `host` 값이 자산 테이블의 키다. web의 `message` 규칙이 없다 — G-13과 같은 제안 |
| G-01 | 52 · 123 · 124행 | 자산 칸 `host_value`(text · 기본 키) · `asset_name`(text · 비우지 않음) · `asset_criticality`(text · CHECK 세 값), "서버 · 계정 등" → `host`. GeoIP 칸 `network`(cidr · 기본 키) · `country_code`, GiST 색인 |
| G-03 | 권한 | CloudTrail 로그 그룹의 쓰기 권한은 CloudTrail 서비스만(위 위협 목록 행) |
| G-03 · G-03 스토리 | 명세 312–314행 · 스토리 86행 | CloudTrail 로그 그룹의 이름이 `soc-cloudtrail`로 정해졌다(G-04 담당 — ADR-126). 정하지 못한 것에서 뺀다 |

