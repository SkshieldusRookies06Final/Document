# 02-3 알림 메시지
> 트리: 부품 · 상위: 02_DevSpec.md
> 참조: [[TERM]]

## 1. 필드 {#ALERT-Fields}
알림 토픽(`alerts.new`)의 메시지 하나는 아래 필드를 가진 JSON 객체다. 탐지 잡이 한 탐지 주기에서 같은 규칙 · 같은 묶는 기준 값에 걸린 이벤트를 모아 하나를 만든다(탐지 결과). 알림 잡이 받아 PostgreSQL의 알림 한 건으로 묶어 저장한다 — 같은 `alert_key`의 열린 알림이 있으면 건수를 더하고 마지막 발생 시각을 늦추며, 없으면 새 알림을 만든다. 백엔드는 저장된 알림을 PostgreSQL에서 읽어 화면에 보낸다(v0.22).

| 필드 | 타입 | 필수 | 허용 값·형식 | 뜻 |
|---|---|---|---|---|
| alert_key | string | 예 | 해시 | 규칙 번호 + 묶는 기준 값의 해시. 같은 값이면 같은 알림으로 묶인다 |
| rule_id | string | 예 | | 규칙 번호 |
| rule_name | string | 예 | | 규칙 이름 |
| engine | string | 예 | simple · threshold | 엔진 종류 |
| source_type | string | 예 | 이벤트 스키마의 발생원 값 | 이 탐지 결과의 처음 근거 이벤트의 발생원. 열린 알림에 더할 때는 알림의 처음 발생원을 바꾸지 않는다 |
| priority | string | 예 | [[ALERT-Priority]] | 위험 레벨. 규칙 파일에 적은 값 그대로 |
| title | string | 예 | | 한 줄 요약 |
| group | object | 예 | | 묶는 기준의 이름과 값 |
| first_event_at | string | 예 | ISO 8601 UTC | 이 탐지 결과의 근거 이벤트 가운데 처음 발생 시각. 열린 알림에 더할 때는 알림의 값을 바꾸지 않는다 |
| last_event_at | string | 예 | ISO 8601 UTC | 이 탐지 결과의 근거 이벤트 가운데 마지막 발생 시각 |
| detected_at | string | 예 | ISO 8601 UTC | 엔진이 탐지한 시각. 탐지 지연을 재는 기준 |
| event_count | integer | 예 | 1 이상 | 이 탐지 결과의 근거 이벤트 건수. 알림 잡이 열린 알림의 건수에 더한다 |
| response | string | 아니오 | | 권장 대응의 이름 |

필드는 13개이고 필수가 12개다.

`kind`(new · update)는 v0.22(2026-12-05)에서 뺐다. 데이터 흐름도 v3에서 탐지와 알림을 Spark 작업 둘로 나누고 Redis를 정규화 캐시로만 쓰게 되어, 탐지 잡은 열린 알림이 있는지 모른다. 새 알림인지 갱신인지는 알림 잡이 PostgreSQL을 보고 정한다. 같은 이유로 `event_count` · `first_event_at` · `last_event_at`은 누계가 아니라 그 탐지 결과의 값이다. 누계는 알림 테이블에 있다(`G-07_AlertFeed.md` — v0.28. 그 전에는 `G-20_OpenAlert.md`로 가리켰다. 알림 테이블과 건수 더하기는 v0.27부터 G-07의 범위다).

`risk_score`(위험 점수) · `triage`(선별 결과) · `score_reasons`(점수 근거)는 v0.17(2026-12-02)에서 뺐다. 위험 점수와 선별을 없애고 위험 레벨만 쓰기로 했다(팀장 결정). 이 셋을 쓰던 스토리 구G-09 · 구G-10c · 구G-23도 같이 뺐다.

`source_type`은 v0.12에서 더했다 `[초안 — 계획 회의 확인]`. 알림이 어느 발생원에서 온 것인지를 알림만 보고 알 수 있게 한다(더할 때는 R-001이 aws_waf와 modsec 둘을 봤다. v0.26에 modsec를 빼 지금은 발생원 둘을 보는 규칙이 없다 — 필드와 처음 발생원 규칙은 그대로 둔다). 열린 알림에 더할 때 알림 잡은 알림 테이블의 처음 발생원을 바꾸지 않는다(`G-20_OpenAlert.md`). 처음 값이 알림 테이블에 있으므로 엔진을 다시 시작해도 잃지 않는다(v0.22. 그 전에는 Redis의 열린 알림 키에 두었다 — 변경 기록 `27_검증_반영_변경기록_1203.md` C-05).

`event_ids`(근거 이벤트 식별자 목록)는 v0.14에서 뺐다 `[초안 — 계획 회의 확인]`. 알림은 근거 이벤트를 하나하나 가리키지 않는다. 반복은 건수로만 센다. 근거는 `group`의 값과 `first_event_at` ~ `last_event_at` · `source_type`으로 이벤트를 검색해서 본다(v0.27 — 발생원을 더해 기본 설계서 §4.1과 맞췄다). 검색을 여는 조건의 세부는 `구G-10b_AlertHandling.md`가 정한다.

탐지 방식 값(규칙 · ML) · 모델 점수 · 모델 버전 필드는 두지 않는다. AI 탐지를 범위에서 뺐다(2026-12-04, v0.23). `engine`의 값은 simple · threshold 둘뿐이다.

## 2. 위험 레벨 {#ALERT-Priority}
`priority`: P1, P2, P3.

| 값 | 뜻 | 요원이 할 일 |
|---|---|---|
| P1 | 지금 침해가 진행 중이거나 방어 수단이 꺼졌다 | 바로 확인하고 대응한다 |
| P2 | 공격 시도가 탐지됐다 | 근무 중에 확인한다 |
| P3 | 참고할 이상 징후 | 모아서 본다 |

레벨은 규칙마다 정한다. 규칙 파일에 적은 값이 그 규칙이 만든 알림의 레벨이다. 발생원으로 정하지 않고, 점수로 다시 계산하지 않는다. 이번에 넣는 규칙은 P1과 P2만 쓴다. P3는 허용 값으로만 남기고 쓰는 규칙이 없다 — P3를 쓰려던 2차 탐지(규칙 뒤의 AI 탐지)는 하지 않기로 했다(2026-12-04, v0.23). 뒤에 P3 규칙을 더하려면 규칙 파일에 적기만 하면 되고 이 명세는 고치지 않는다.

관제 메인의 목록은 위험 레벨이 높은 것부터, 같은 레벨 안에서는 마지막 발생 시각이 늦은 것부터 보인다(`G-07_AlertFeed.md`).

## 3. 선별 결과 — 삭제
v0.17(2026-12-02)에서 뺐다. 즉시 대응 · 확인 필요 · 기록만으로 나누던 선별 결과(`triage`)는 쓰지 않는다. 참조 이름 `ALERT-Triage`도 없앴다.

## 4. 테스트
아래 여섯 이름은 스토리 명세 9절의 행으로 닫는다(v0.27 — `41_전체_검증_결과_1206.md`의 지적). 같은 이름의 행은 스토리 명세에 없고 인수조건 집계(195행)에도 들어가지 않는다. 짝은 이름 목록 아래 표에 있다. 짝이 없는 이름은 계획 회의에서 닫을 스토리를 정한다.

test_alert_required_fields_have_values
test_alert_enum_values_only
test_alert_key_same_for_same_rule_and_group
test_alert_merge_keeps_alert_key
test_alert_merge_keeps_source_type
test_alert_merge_keeps_first_event_at

| 이 문서의 이름 | 닫는 스토리 행 |
|---|---|
| test_alert_required_fields_have_values | 짝 없음 — `test_alert_new_message_creates_row`(G-07)는 상태와 위험 레벨만 본다 |
| test_alert_enum_values_only | 짝 없음 |
| test_alert_key_same_for_same_rule_and_group | 짝 없음 — `test_alert_update_changes_count_only`(G-07)는 같은 키가 이미 주어진 뒤를 본다 |
| test_alert_merge_keeps_alert_key | `test_alert_update_changes_count_only`(G-07 — 행은 그대로 1개) |
| test_alert_merge_keeps_source_type | 지금은 관찰할 수 없다 — 규칙마다 발생원이 하나라 다른 발생원의 탐지 결과가 같은 알림에 더해지는 일이 없다. 발생원 둘을 보는 규칙이 생길 때까지 보는 행이 없다(`G-20_OpenAlert.md` 1절) |
| test_alert_merge_keeps_first_event_at | `test_alert_update_changes_count_only`(G-07 — 처음 발생 시각 그대로) · `test_ops_open_alerts_continue_after_restore`(G-10 — 복원 뒤에도 처음 발생 시각은 그대로) |
