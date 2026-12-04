# 02-1 정규화 이벤트 스키마
> 트리: 부품 · 상위: 02_DevSpec.md
> 참조: [[TERM]]

## 1. 필드 {#EVT-Fields}
[[TERM]]의 정규화 이벤트 하나는 아래 필드를 가진 JSON 객체다. 이 표가 `seams/event-schema.json`의 원본이다. 표가 바뀌면 같은 PR에서 그 파일도 바뀐다.

| 필드 | 타입 | 필수 | 허용 값·형식 | 뜻 |
|---|---|---|---|---|
| event_id | string | 예 | 원본에서 계산한 해시([[EVT-Id]]) | 같은 원본이면 같은 값. 다시 보내져 두 번 들어온 로그를 가리는 열쇠 |
| @timestamp | string | 예 | ISO 8601 UTC | 원본 로그가 일어난 시각 |
| event_count | integer | 예 | 1 | 이 이벤트가 대표하는 원본 건수. 원본을 합치지 않으므로 항상 1 |
| ingested_at | string | 예 | ISO 8601 UTC | 정규화한 시각. 수집 지연을 재는 기준 |
| source_type | string | 예 | [[EVT-Source]] | 발생원 종류 |
| host | string | 예 | | 로그를 낸 자원 |
| severity | string | 예 | [[EVT-Severity]] | 발생원이 매긴 심각도 |
| action | string | 아니오 | allow · deny · success · failure | 결과 |
| event_name | string | 아니오 | | 무슨 일인가 |
| http_method | string | 아니오 | | 웹 요청의 메서드 |
| url_path | string | 아니오 | | 웹 요청의 주소 |
| url_query | string | 아니오 | | 웹 요청의 쿼리 문자열 |
| rule_labels | array | 아니오 | 문자열 목록 | 걸린 규칙 표시. 웹 방화벽(AWS WAF · ModSecurity)이 붙인 표시와, 정규화가 차단 목록에 걸린 기록에 붙이는 표시가 들어간다. 비어 있으면 걸린 규칙이 없다 |
| src_ip | string | 아니오 | IP | 출발지 |
| dst_ip | string | 아니오 | IP | 목적지 |
| dst_port | integer | 아니오 | 0~65535 | 목적지 포트. 보안 그룹에 인바운드를 더하는 계정 활동에서는 연 포트(시작 포트)를 넣는다 |
| user | string | 아니오 | | 행위 계정 |
| user_type | string | 아니오 | | 행위 계정의 종류(예: Root · IAMUser · AssumedRole) |
| cloud_account | string | 아니오 | 숫자 12자리 | AWS 계정 |
| cloud_region | string | 아니오 | | AWS 리전 |
| src_country | string | 아니오 | 국가 코드 두 글자 | 출발지 국가. AWS WAF 원본에 있을 때만 옮긴다 |
| message | string | 예 | | 사람이 읽는 한 줄 |
| raw | string | 예 | | 원본 로그 한 건 |

표에 없는 필드는 보내지 않는다. 필드는 23개이고 필수는 9개다.

보류한 필드 넷(마지막으로 본 시각 · 내부 여부 · 자산 이름 · 자산 중요도)은 정보 보강과 원본 묶기를 하게 되면 더한다. 행위 계정의 종류는 루트 계정 사용 규칙이 쓰는 값이라 v0.7에서 더했다 `[초안 — 아키텍트 확인]`.

v0.12에서 필드를 더하지 않고 세 필드의 뜻을 넓혔다 `[초안 — 계획 회의 확인]`.

- `rule_labels` — 정규화가 붙이는 차단 목록 표시가 같이 들어간다. 표시 값과 붙이는 조건은 `G-04b_CollectWaf.md`가 정한다. 탐지 규칙은 표시의 앞부분으로 웹 방화벽의 표시와 우리 표시를 가른다.
- `dst_port` — 보안 그룹 변경의 연 포트를 넣는다. 포트를 범위로 연 경우는 다루지 않는다. 옮기는 규칙은 `G-04a_CollectCloudTrail.md`가 정한다.
- `src_ip` · `user` — 재생한 기록은 이 두 값을 바꿔 넣는다. ModSecurity 재생분의 출발지와 CloudTrail 재생분의 행위 계정이다. `G-27_Replay.md`가 정한다. 재생분임을 나타내는 필드는 두지 않는다.

## 2. 발생원 {#EVT-Source}
`source_type`: cloudtrail, aws_waf, modsec, web.

| 값 | 발생원 | 범위 |
|---|---|---|
| cloudtrail | AWS 계정 활동 | 필수 |
| aws_waf | AWS WAF 웹 요청 기록 | 필수 |
| modsec | ModSecurity 웹 방화벽 기록. 수집 에이전트가 읽는 것이 아니라 보유한 기록을 재생해 넣는다 | 필수 |
| web | Juice Shop 서버의 웹 접속 로그 | 필수(2026-12-02) |

modsec는 v0.11에서 더했다. 클라우드에서 공격 요청을 보내지 않기로 하면서, 통과된 웹 공격이 탐지에서 화면까지 가는 흐름을 실제 웹 방화벽 기록으로 보이기 위해서다 `[초안 — 계획 회의 확인]`.

## 3. 심각도 {#EVT-Severity}
`severity`: low, medium, high, critical. 발생원마다 원본 값을 이 넷으로 옮기는 표는 수집 기능이 정한다.

## 4. 이벤트 식별자와 중복 {#EVT-Id}
v0.18(2026-12-03)에서 더했다. 수집 구간이 200 응답을 받아야 읽은 위치를 넘기므로, 응답을 놓친 묶음은 다시 보내지고 같은 로그가 두 번 들어올 수 있다(적어도 한 번 전달). 받는 쪽에서 원본 토픽으로 넣을 때 다시 시도해도 같다. 그래서 `event_id`가 같으면 같은 로그로 본다 `[초안 — 계획 회의 확인]`.

**만드는 법.** 정규화가 `event_id` = SHA-256(`source_type` + 줄바꿈 + `raw`)의 16진수 문자열로 만든다. `raw`는 받은 원본 한 건의 바이트 그대로다. 발생원 값을 넣는 이유는 다른 발생원의 원본이 우연히 같아도 섞이지 않게 하려는 것이다. 2026-12-03 로컬 검증(5번)에서 같은 원본 → 같은 값 · 발생원만 다르면 다른 값 · 밖에서 계산한 값과 같음을 확인했다.

| 발생원 | 같은 로그가 다른 식별자를 갖게 하는 값(원본 안에 있음) | 주의 |
|---|---|---|
| cloudtrail | 원본 레코드의 `eventID` | 없음 |
| aws_waf | 원본의 `httpRequest.requestId` | 없음 |
| modsec | 재생 스크립트가 바꾼 시각 · 출발지 | 재생 스크립트는 바꾼 줄을 재생 실행마다 한 번만 만들고, 다시 보낼 때는 같은 바이트를 보낸다. 다시 보낼 때 시각을 새로 넣으면 식별자가 달라져 중복을 못 가린다(`G-27_Replay.md`) |
| cloudtrail(재생) | 재생 스크립트가 바꾼 시각 · 계정 번호 · 행위 계정 | modsec와 같다 |
| web | Fluent Bit tail 입력이 붙이는 파일 경로(`path_key`)와 읽은 위치(`offset_key`) | 접속 로그에는 고유 ID가 없다. 같은 초 · 같은 주소 · 같은 요청이면 줄이 똑같아 하나로 합쳐질 수 있으므로 두 값을 원본에 넣는다. Fluent Bit가 읽은 시각(`date`)은 원본에 넣지 않는다(`G-25_WebLog.md`) |

**쓰는 곳.**

| 단계 | 하는 일 | 정의 위치 |
|---|---|---|
| 적재 | `event_id`를 검색 저장소의 문서 ID로 쓴다. 같은 식별자가 다시 오면 덮어써 문서는 하나다. 일자별 색인은 `@timestamp`로 고른다(받은 날이 아니라 일어난 날). 날짜는 한국 시각으로 자른다 | `G-05_Load.md` |
| 탐지 | 규칙을 보기 전에 `event_id`로 중복을 지운다. Spark의 `` withWatermark("`@timestamp`", "1 hour").dropDuplicatesWithinWatermark(["event_id"]) ``. 열 이름 `@timestamp`는 역따옴표로 감싼다 — 그대로 쓰면 Spark 3.5.1이 SQL 식별자로 읽어 `PARSE_SYNTAX_ERROR`가 난다(2026-12-03 로컬 검증 X-1) | `G-08a_DetectEngine.md` |
| 유실 대조 | 보낸 고유 건수와 검색 저장소의 문서 수를 댄다. 원본 토픽의 건수는 다시 보낸 것을 포함하므로 대조에 쓰지 않는다 | `02_DevSpec.md` §6 |

## 5. 테스트
test_event_required_fields_have_values
test_event_enum_values_only
test_event_rejects_unknown_field
test_event_count_is_one
test_event_id_same_for_same_raw
test_event_id_differs_by_source_type
test_event_id_differs_for_same_web_line_at_other_offset
