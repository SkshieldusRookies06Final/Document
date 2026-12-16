# G07c-T-002 — 알림 서비스와 목록 `GET /alerts` — 순서 · 응답 모양 · 상한

**담당:** (가져간 사람) · **목표:** G-07c · **에픽:** RQ-16 관제 대시보드 · **브랜치:** `feature/G-07c-alert-feed`(스토리 브랜치) · **스프린트:** S? (R2 · WBS 4.3.1) · **선행:** G07c-T-001 · G07a-T-003

**커밋하는 곳:** 스토리 브랜치에 바로 커밋한다 — 태스크 브랜치 · 태스크 PR은 만들지 않는다(ADR-158) · **커밋:** 제목 `[G07c-T-002] 무엇을 하는지`, 본문 끝 `스토리: G-07c` · `refs #일감번호`(Redmine 태스크 일감) — `깃허브_운영_규칙.md`(저장소 맨 위) 4 · 6절

> 스토리 명세는 Ready다. 가져간 사람이 담당 칸을 채우고 Redmine 일감을 연다.

## [배경]
정본은 스토리 명세 `docs/spec/G-07_AlertFeed.md`다. 이 태스크에 닿는 것:

- 알림 서비스(Spring)는 PostgreSQL의 `alerts`를 읽는다. 토픽을 읽지 않는다. DB 계정은 `alert_service`다
- 순서: `priority` 오름차순(P1이 먼저) → `occurred_at`이 늦은 것 먼저 → `id`가 큰 것 먼저
- 앞 100건(목록 응답 상한)만 준다. 쪽 넘기기는 두지 않는다
- 응답 200은 `{ "items": [<알림 응답 모양>…], "total": N }`이다. `total`은 상한을 적용하기 전의 수다
- 알림 응답 모양은 `02-3_Alert.md` "알림 응답 모양"이다. 비어 있는 값은 `null`, 시각은 UTC(`Z`), `group`은 테이블의 `group_key`다
- `rule_name`은 알림 행에 없다. `rule_id`로 탐지 규칙 테이블의 `name`을 읽어 붙인다. 규칙 행이 없으면 `rule_id`를 싣는다(ADR-152)
- 알림마다 `ml_probability`(비어 있을 수 있다)와 `assignee_id`를 싣는다. 정탐 확률은 순서에 쓰지 않는다
- 이 태스크는 거르기 없이 모든 알림을 순서대로 준다. 기본값(미종결만) · 보이는 범위 · 거르기는 G07c-T-003이 더한다
- 서비스 뼈대 · 게이트웨이 경로 · `X-User-Id` 확인은 G07c-T-001이 만든다

## [목표]
요원이 목록을 조회하면 위험 등급 순으로 앞 100건이 알림 응답 모양으로 온다.

## [수용 기준]
- [ ] `test_alert_list_orders_by_priority_then_occurred_at`
- [ ] `test_alert_list_includes_probability_field`
- [ ] `test_alert_list_capped_at_limit`
- [ ] `test_alert_list_includes_rule_name`
- [ ] 그 테스트가 만드는 쪽을 깨면 실패하는 것을 한 번 봤다
- [ ] 내 단위 테스트 통과
- [ ] 올리기 전에 로컬에서 같은 검사 통과(자동 검사는 스토리 PR에서 돈다)

## [제약]
- 수정 허용: `services/alert/` · `tests/acceptance/alert/` (코드 저장소의 폴더가 정해지면 Ready 확인 때 고친다)
- 큰 명세(스키마 · 토픽 · 알림 필드 · 권한)는 고치지 않는다. 고쳐야 하면 스토리 명세의 정하지 못한 것에 적는다
- 인수조건은 고치지 않는다. 틀려 보이면 스토리 담당에게
- 이틀 안에 끝나는 크기다. 넘을 것 같으면 쪼갠다

## [확인 명령]
```
(빌드는 저장소가 만들어진 뒤 적는다. 인수조건은 `docker compose --profile test run --rm test pytest -k <이름>`으로 돌린다. 돌릴 테스트:)
test_alert_list_orders_by_priority_then_occurred_at
test_alert_list_includes_probability_field
test_alert_list_capped_at_limit
test_alert_list_includes_rule_name
```
