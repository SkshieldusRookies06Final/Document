# 02-1 정규화 이벤트 스키마
> 트리: 부품 · 상위: 02_DevSpec.md
> 참조: [[TERM]]

## 1. 필드 {#EVT-Fields}
[[TERM]]의 정규화 이벤트 하나는 아래 필드를 가진 JSON 객체다. 이 표가 `seams/event-schema.json`의 원본이다. 표가 바뀌면 같은 PR에서 그 파일도 바뀐다. 다만 표의 세 제약 — `cloud_account`의 숫자 12자리 · `src_country`의 두 글자 · `rule_labels`의 항목 타입(문자열) — 은 스키마 파일에 없다(v0.27 — `41_전체_검증_결과_1206.md`). 스키마 파일은 세 필드의 타입만 보므로 `check-events.mjs`는 이 셋을 잡지 못한다. 파일에 넣을지는 스크립트가 그 키워드를 읽는지 본 뒤에 정한다.

| 필드 | 타입 | 필수 | 허용 값·형식 | 뜻 |
|---|---|---|---|---|
| event_id | string | 예 | 원본에서 계산한 해시([[EVT-Id]]) | 같은 원본이면 같은 값. 다시 보내져 두 번 들어온 로그를 가리고, 유실을 대조하는 열쇠(4절) |
| @timestamp | string | 예 | ISO 8601 UTC | 원본 로그가 일어난 시각 |
| event_count | integer | 예 | 1 | 이 이벤트가 대표하는 원본 건수. 원본을 합치지 않으므로 항상 1 |
| ingested_at | string | 예 | ISO 8601 UTC | 정규화한 시각(정규화 토픽에 넣기 직전). 탐지 지연의 시작점으로 쓴다. 수집 지연의 끝점(검색 저장소에 저장된 때)은 이 값이 아니다 — 시험 도구가 검색 저장소를 조회해 잰다(2026-12-08 — `02_DevSpec.md` [[NFR]]) |
| source_type | string | 예 | [[EVT-Source]] | 발생원 종류 |
| host | string | 예 | | 로그를 낸 자원 |
| severity | string | 예 | [[EVT-Severity]] | 발생원이 매긴 심각도 |
| action | string | 아니오 | allow · deny · success · failure | 결과 |
| event_name | string | 아니오 | | 무슨 일인가 |
| http_method | string | 아니오 | | 웹 요청의 메서드 |
| url_path | string | 아니오 | | 웹 요청의 주소 |
| url_query | string | 아니오 | | 웹 요청의 쿼리 문자열 |
| rule_labels | array | 아니오 | 문자열 목록 | 걸린 규칙 표시. 웹 방화벽(AWS WAF)이 붙인 표시와, 정규화가 출발지가 차단 주소 목록(PostgreSQL)에 있는 기록에 붙이는 차단 목록 표시가 들어간다. 비어 있으면 걸린 규칙이 없다 |
| src_ip | string | 아니오 | IP | 출발지 |
| dst_ip | string | 아니오 | IP | 목적지 |
| dst_port | integer | 아니오 | 0~65535 | 목적지 포트. 보안 그룹에 인바운드를 더하는 계정 활동에서는 연 포트(시작 포트)를 넣는다 |
| user | string | 아니오 | | 행위 계정 |
| user_type | string | 아니오 | | 행위 계정의 종류(예: Root · IAMUser · AssumedRole) |
| cloud_account | string | 아니오 | 숫자 12자리 | AWS 계정 |
| cloud_region | string | 아니오 | | AWS 리전 |
| src_country | string | 아니오 | 국가 코드 두 글자 | 출발지 국가. 정규화가 GeoIP(GeoLite2 국가 CSV를 넣은 PostgreSQL 테이블)에서 출발지 주소가 든 대역으로 찾아 붙인다(2026-12-07 · 12-08). 찾지 못하거나 조회가 실패하면 비운다. AWS WAF 원본의 국가 값과의 관계는 미정(G-04 담당) |
| asset_name | string | 아니오 | | 자산 이름. 정규화가 자산 테이블(PostgreSQL)에서 찾아 붙이는 관제 대상 자원의 이름(2026-12-07 · 12-08). 어느 이벤트 필드로 자산을 찾는지는 미정(G-04 담당). 찾지 못하거나 조회가 실패하면 비우고 계속한다 |
| asset_criticality | string | 아니오 | 글자 값(값의 종류는 G-04 담당) | 자산 중요도. 자산 테이블의 중요도를 `asset_name`과 함께 붙인다(2026-12-08). 글자 값이다 — 검색 저장소의 색인 타입은 `asset_name`과 같이 keyword다(2026-12-08 — `G-05_Load.md`). 값의 종류는 미정(G-04 담당)이고 알림의 위험 레벨과 다른 값이다. 찾지 못하거나 조회가 실패하면 비우고 계속한다 |
| message | string | 예 | | 사람이 읽는 한 줄 |
| raw | string | 예 | | 원본 로그 한 건(web은 로그 줄 — 4절) |

표에 없는 필드는 보내지 않는다. 필드는 25개이고 필수는 9개다(2026-12-08 — 자산 보강 `asset_name` · `asset_criticality` 둘을 더해 23 → 25. 둘 다 필수가 아니다).

정보 보강(자산 · 국가 · 차단 주소 목록 표시)은 2026-12-07부터 필수다. 정규화가 PostgreSQL의 자산 · GeoIP · 차단 주소 목록에서 찾아 붙이고 Redis에 캐시한다(`G-04_CollectCloudTrail.md`). 자산은 `asset_name` · `asset_criticality`, 국가는 `src_country`, 차단 주소 목록 표시는 `rule_labels`에 둔다. 자산 필드는 이름 · 중요도 둘이다(2026-12-08 — 제출 요구사항 RQ-7. 필드 이름은 이날 정했다. 바꾸려면 G-04 담당이 바꾸고 이 표 · `seams/event-schema.json` · 설계 문서를 같이 고친다). 중요도는 글자 값이다(색인 타입 keyword — 2026-12-08). 중요도 값의 종류와 어느 이벤트 필드로 자산을 찾는지는 미정(G-04 담당)이다. 그 전에 보류한 필드 넷(마지막으로 본 시각 · 내부 여부 · 자산 이름 · 자산 중요도) 가운데 자산 둘이 이 두 필드다. 마지막으로 본 시각은 원본 묶기를 하게 되면 더하고, 내부 여부를 더할지도 G-04 담당이 정한다. 행위 계정의 종류는 루트 계정 사용 규칙이 쓰는 값이라 v0.7에서 더했다 `[초안 — 아키텍트 확인]`.

v0.12에서 필드를 더하지 않고 세 필드의 뜻을 넓혔다 `[초안 — 계획 회의 확인]`.

- `rule_labels` — 정규화가 붙이는 차단 목록 표시가 같이 들어간다. 2026-12-07부터 붙이는 조건은 출발지가 차단 주소 목록(PostgreSQL)에 있는 것이다(그 전에는 막은 규칙의 이름으로 알아봤다). 표시 값과 붙이는 발생원은 `G-13_CollectWaf.md`가 정한다. 탐지 규칙은 표시의 앞부분으로 웹 방화벽의 표시와 우리 표시를 가른다.
- `dst_port` — 보안 그룹 변경의 연 포트를 넣는다. 포트를 범위로 연 경우는 다루지 않는다. 옮기는 규칙은 `G-04_CollectCloudTrail.md`가 정한다.
- `user` — 재생한 CloudTrail 기록은 행위 계정을 바꿔 넣는다. v0.26에서 ModSecurity 재생을 빼면서 `src_ip`를 바꿔 넣는 경우는 없어졌다. `G-15_Replay.md`가 정한다. 재생분임을 나타내는 필드는 두지 않는다.

v0.23(2026-12-05)에서 이 스키마는 바뀌지 않았다. 2026-12-04 · 12-05의 결정(요원 종결 · 관리자 삭제 · 사원인증키 · AI 탐지 삭제 · 인그레스)은 이벤트의 필드에 닿지 않는다. 같은 날 검수에서 4절의 옛 표현(200 응답)만 고쳤다.

v0.26(2026-12-06): 발생원 값에서 modsec를 뺐다(허용 값 넷 → 셋). 필드는 그대로다.

2026-12-07: 정보 보강을 필수로 했다. 자산 필드를 더하고(이름 · 타입 · 개수는 G-04 담당) `src_country`를 GeoIP로 찾게 했다. `seams/event-schema.json`은 자산 필드의 이름이 정해진 뒤 같은 PR에서 바꾼다.

2026-12-08: 자산 보강을 `asset_name`(string) · `asset_criticality`(string) 두 필드로 정했다(둘 다 필수 아님 — 필드 23 → 25, 필수 9 그대로). `seams/event-schema.json`에도 선택 필드로 더했다. GeoIP는 GeoLite2 국가 CSV를 PostgreSQL 테이블에 넣어 대역으로 찾는다(제출 요구사항 RQ-7). `ingested_at`의 뜻을 탐지 지연의 시작점으로 고쳤고(4절 · `02_DevSpec.md` §6), 유실 대조를 건수 등식에서 식별자 대조로 바꿨다(4절).

## 2. 발생원 {#EVT-Source}
`source_type`: cloudtrail, aws_waf, web.

| 값 | 발생원 | 범위 |
|---|---|---|
| cloudtrail | AWS 계정 활동 | 필수 |
| aws_waf | AWS WAF 웹 요청 기록 | 필수 |
| web | Juice Shop 서버의 웹 접속 로그 | 필수(2026-12-02) |

modsec(ModSecurity 기록 재생)는 v0.11에서 더했다가 v0.26(2026-12-06 팀 결정)에서 뺐다. 통과된 웹 공격의 흐름은 GoTestWAF로 만든 실제 AWS WAF 로그(aws_waf)로 보인다(`G-18_GoTestWaf.md`). 발생원은 원본 토픽으로 가린다 — cloudtrail은 `logs.raw.trail`, aws_waf는 `logs.raw.waf`, web은 `logs.raw.juice`다(`02-2_Topics.md`).

## 3. 심각도 {#EVT-Severity}
`severity`: low, medium, high, critical. 발생원마다 원본 값을 이 넷으로 옮기는 표는 수집 기능이 정한다.

심각도는 발생원이 매긴 값이고, 알림의 위험 레벨(P1 · P2 · P3, `02-3_Alert.md`)과 다른 것이다. 위험 레벨은 탐지 규칙 테이블의 값이며 심각도에서 계산하지 않는다.

## 4. 이벤트 식별자와 중복 {#EVT-Id}
v0.18(2026-12-03)에서 더했다. 보내는 쪽은 브로커의 확인(ack)을 받아야 읽은 위치를 넘기므로, 확인을 놓친 건은 다시 보내지고 같은 로그가 두 번 들어올 수 있다(적어도 한 번 전달 — v0.22에서 확인이 HTTP 200에서 브로커의 ack로 바뀌었다). 그래서 `event_id`가 같으면 같은 로그로 본다 `[초안 — 계획 회의 확인]`.

**만드는 법.** 정규화가 `event_id` = SHA-256(`source_type` + 줄바꿈 + `raw`)의 16진수 문자열로 만든다. `raw`는 받은 원본 한 건의 바이트 그대로다. web만 다르다(v0.25) — `event_id` = SHA-256(`source_type` + 줄바꿈 + 파일 경로 + 줄바꿈 + 읽은 위치 + 줄바꿈 + 로그 줄)이고 `raw`에는 로그 줄을 둔다. Fluent Bit의 kafka 출력이 읽은 시각(`@timestamp`)을 레코드에 넣고 끌 수 없어, 받은 바이트로 계산하면 같은 줄을 다시 읽을 때 값이 달라지기 때문이다(`37_로컬_재검증_결과.md` 4절 · 8절). 발생원 값을 넣는 이유는 다른 발생원의 원본이 우연히 같아도 섞이지 않게 하려는 것이다. 2026-12-03 로컬 검증(5번)에서 같은 원본 → 같은 값 · 발생원만 다르면 다른 값 · 밖에서 계산한 값과 같음을 확인했다.

| 발생원 | 같은 로그가 다른 식별자를 갖게 하는 값(원본 안에 있음) | 주의 |
|---|---|---|
| cloudtrail | 원본 레코드의 `eventID` | 없음 |
| aws_waf | 원본의 `httpRequest.requestId` | 없음 |
| cloudtrail(재생) | 재생 스크립트가 바꾼 시각 · 계정 번호 · 행위 계정 | 재생 스크립트는 바꾼 줄을 재생 실행마다 한 번만 만들고, 다시 보낼 때는 같은 바이트를 보낸다. 다시 보낼 때 시각을 새로 넣으면 식별자가 달라져 중복을 못 가린다(`G-15_Replay.md`) |
| web | Fluent Bit tail 입력이 붙이는 파일 경로(`Path_Key`)와 읽은 위치(`Offset_Key`) | 접속 로그에는 고유 ID가 없다. 같은 초 · 같은 주소 · 같은 요청이면 줄이 똑같아 하나로 합쳐질 수 있으므로 두 값을 계산에 넣는다. Fluent Bit가 넣는 읽은 시각(`@timestamp`)은 계산에 넣지 않고 `raw`에도 두지 않는다(`G-24_WebLog.md`) |

**쓰는 곳.**

| 단계 | 하는 일 | 정의 위치 |
|---|---|---|
| 적재 | `event_id`를 검색 저장소의 문서 ID로 쓴다. 같은 식별자가 다시 오면 덮어써 문서는 하나다. 일자별 색인은 `@timestamp`로 고른다(받은 날이 아니라 일어난 날). 날짜는 한국 시각으로 자른다 | `G-05_Load.md` |
| 탐지 | 규칙을 보기 전에 `event_id`가 같은 이벤트는 하나만 남긴다. 지나간 `event_id`는 탐지 잡이 떠 있는 동안(하루 가동 안)만 기억한다(2026-12-08 — RQ-11). 구현은 Spark의 `` withWatermark("`@timestamp`", detect_dedup_watermark).dropDuplicatesWithinWatermark(["event_id"]) ``(워터마크는 이름 붙인 값 `detect_dedup_watermark` — G-06의 출발 값 1 hour. v0.28에서 숫자를 이름으로 고쳤다). 열 이름 `@timestamp`는 역따옴표로 감싼다 — 그대로 쓰면 Spark 3.5.1이 SQL 식별자로 읽어 `PARSE_SYNTAX_ERROR`가 난다(2026-12-03 로컬 검증 X-1) | `G-06_DetectEngine.md` |
| 유실 대조 | 보낸 원본의 `event_id`가 검색 저장소(문서 ID)나 DLQ 둘(정규화 전 · 후 — 2026-12-08 ADR-118. 원본에서 계산) 가운데 한 곳에는 빠짐없이 있는지 본다. 같은 식별자는 한 번으로 센다. 보낸 식별자 목록은 시험 도구가 이 절의 식으로 밖에서 만든다. 원본 토픽의 건수는 다시 보낸 것을 포함하므로 대조에 쓰지 않는다(2026-12-08 — 그 전에는 건수 등식이었다) | `02_DevSpec.md` §6 |

## 5. 테스트
아래 일곱 이름은 스토리 명세 9절의 행으로 닫는다(v0.27 — `41_전체_검증_결과_1206.md`의 지적). 같은 이름의 행은 스토리 명세에 없고 인수조건 집계(215행 — 2026-12-08 ADR-119 반영. ADR-118 반영 때 214행, v0.31 재검토에서 216행, 그 전에는 206행이라 적었다)에도 들어가지 않는다. 짝은 이름 목록 아래 표에 있다. 짝이 없는 이름은 계획 회의에서 닫을 스토리를 정한다.

test_event_required_fields_have_values
test_event_enum_values_only
test_event_rejects_unknown_field
test_event_count_is_one
test_event_id_same_for_same_raw
test_event_id_differs_by_source_type
test_event_id_differs_for_same_web_line_at_other_offset

| 이 문서의 이름 | 닫는 스토리 행 |
|---|---|
| test_event_required_fields_have_values | `test_collect_missing_required_goes_to_dlq`(G-04 — 필수 값이 빠지면 DLQ) · `test_collect_cloudtrail_sample_normalizes`(G-04) — 견본이 스키마 검사를 통과한다. `test_collect_awswaf_sample_normalizes`(G-13)는 정규화 토픽 건수 · 발생원 값 · DLQ 0건만 보고(v0.28 — 발생원 값을 더해 적었다) 스키마 검사는 Then에 없다 |
| test_event_enum_values_only | `test_collect_invalid_value_goes_to_dlq`(G-04) |
| test_event_rejects_unknown_field | `test_load_unknown_field_is_rejected`(G-05) |
| test_event_count_is_one | 짝 없음 |
| test_event_id_same_for_same_raw | `test_collect_same_log_twice_has_same_id`(G-04) |
| test_event_id_differs_by_source_type | 짝 없음 |
| test_event_id_differs_for_same_web_line_at_other_offset | `test_collect_web_same_line_twice_is_two_events`(G-24) |
