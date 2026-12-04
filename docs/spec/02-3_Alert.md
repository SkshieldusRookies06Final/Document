# 02-3 알림 메시지
> 트리: 부품 · 상위: 02_DevSpec.md
> 참조: [[TERM]]

## 1. 필드 {#ALERT-Fields}
[[TERM]]의 알림 하나는 아래 필드를 가진 JSON 객체다. 탐지 엔진이 만들어 알림 토픽에 넣고, 백엔드가 받아 저장하고 화면에 보낸다.

| 필드 | 타입 | 필수 | 허용 값·형식 | 뜻 |
|---|---|---|---|---|
| alert_key | string | 예 | 해시 | 규칙 번호 + 묶는 기준 값의 해시. 같은 값이면 같은 알림으로 묶인다 |
| kind | string | 예 | new · update | 새 알림인지, 건수와 마지막 발생 시각이 바뀐 갱신인지 |
| rule_id | string | 예 | | 규칙 번호 |
| rule_name | string | 예 | | 규칙 이름 |
| engine | string | 예 | simple · threshold | 엔진 종류 |
| source_type | string | 예 | 이벤트 스키마의 발생원 값 | 알림을 처음 만든 근거 이벤트의 발생원 |
| priority | string | 예 | [[ALERT-Priority]] | 위험 레벨. 규칙 파일에 적은 값 그대로 |
| title | string | 예 | | 한 줄 요약 |
| group | object | 예 | | 묶는 기준의 이름과 값 |
| first_event_at | string | 예 | ISO 8601 UTC | 근거 이벤트의 처음 발생 시각 |
| last_event_at | string | 예 | ISO 8601 UTC | 근거 이벤트의 마지막 발생 시각 |
| detected_at | string | 예 | ISO 8601 UTC | 엔진이 탐지한 시각. 탐지 지연을 재는 기준 |
| event_count | integer | 예 | 1 이상 | 근거 이벤트의 건수 |
| response | string | 아니오 | | 권장 대응의 이름 |

필드는 14개이고 필수가 13개다.

`risk_score`(위험 점수) · `triage`(선별 결과) · `score_reasons`(점수 근거)는 v0.17(2026-12-02)에서 뺐다. 위험 점수와 선별을 없애고 위험 레벨만 쓰기로 했다(팀장 결정). 이 셋을 쓰던 스토리 G-09 · G-10c · G-23도 같이 뺐다.

`source_type`은 v0.12에서 더했다 `[초안 — 계획 회의 확인]`. R-001처럼 발생원 둘을 보는 규칙의 알림이 어느 발생원에서 온 것인지를 알림만 보고 알 수 있게 한다. 갱신(update)에서는 처음 값을 그대로 싣는다. 처음 값은 열린 알림 키에 두고, 아침에 키를 다시 채울 때도 알림 테이블에서 같이 채운다(`G-07_OpenAlert.md`). 2026-12-03 로컬 검증에서 키에 발생원이 없어 엔진 재시작 · 키 다시 채우기 뒤 처음 값을 알 수 없는 것을 찾아 고쳤다(변경 기록 `27_검증_반영_변경기록_1203.md` C-05).

`event_ids`(근거 이벤트 식별자 목록)는 v0.14에서 뺐다 `[초안 — 계획 회의 확인]`. 알림은 근거 이벤트를 하나하나 가리키지 않는다. 반복은 건수로만 센다. 근거는 `group`의 값과 `first_event_at` ~ `last_event_at`으로 이벤트를 검색해서 본다. 검색을 여는 조건의 세부는 `G-10b_AlertHandling.md`가 정한다.

## 2. 위험 레벨 {#ALERT-Priority}
`priority`: P1, P2, P3.

| 값 | 뜻 | 요원이 할 일 |
|---|---|---|
| P1 | 지금 침해가 진행 중이거나 방어 수단이 꺼졌다 | 바로 확인하고 대응한다 |
| P2 | 공격 시도가 탐지됐다 | 근무 중에 확인한다 |
| P3 | 참고할 이상 징후 | 모아서 본다 |

레벨은 규칙마다 정한다. 규칙 파일에 적은 값이 그 규칙이 만든 알림의 레벨이다. 발생원으로 정하지 않고, 점수로 다시 계산하지 않는다. 이번에 넣는 규칙은 P1과 P2만 쓴다. P3는 AI 탐지 등이 쓸 자리로 남긴다.

관제 메인의 목록은 위험 레벨이 높은 것부터, 같은 레벨 안에서는 마지막 발생 시각이 늦은 것부터 보인다(`G-10a_AlertFeed.md`).

## 3. 선별 결과 — 삭제
v0.17(2026-12-02)에서 뺐다. 즉시 대응 · 확인 필요 · 기록만으로 나누던 선별 결과(`triage`)는 쓰지 않는다. 참조 이름 `ALERT-Triage`도 없앴다.

## 4. 테스트
test_alert_required_fields_have_values
test_alert_enum_values_only
test_alert_key_same_for_same_rule_and_group
test_alert_update_keeps_alert_key
test_alert_update_keeps_source_type
test_alert_update_keeps_first_event_at
