# G19a-T-001 — 알림 상세 `GET /alerts/{id}` — 근거 조건 · 상태 변경 이력 · 404

**담당:** (가져간 사람) · **목표:** G-19a · **에픽:** RQ-17 알림 확인과 종결 · **브랜치:** `feature/G-19a-alert-review`(스토리 브랜치) · **스프린트:** S? (R3) · **선행:** G07c-T-002(알림 응답 모양) · G07a-T-003(시험 도우미)

**커밋하는 곳:** 스토리 브랜치에 바로 커밋한다 — 태스크 브랜치 · 태스크 PR은 만들지 않는다(ADR-158) · **커밋:** 제목 `[G19a-T-001] 무엇을 하는지`, 본문 끝 `스토리: G-19a` · `refs #일감번호`(Redmine 태스크 일감) — `깃허브_운영_규칙.md`(저장소 맨 위) 4 · 6절

> 스토리 명세는 Ready다. 가져간 사람이 담당 칸을 채우고 Redmine 일감을 연다.

## [배경]
정본은 스토리 명세 `docs/spec/G-19_AlertReview.md`다. 이 태스크에 닿는 것:

- 알림 서비스(Spring)가 맡는다. DB 계정은 `alert_service`다. 서비스 뼈대 · 게이트웨이 경로 · `X-User-Id` 확인은 G07c-T-001이 만든다
- 응답 200은 알림 응답 모양(`02-3_Alert.md`)에 `evidence` · `history`를 더한 것이다(스토리 명세 "상세 응답 모양")
- `evidence`는 `group` · `source_type` · `from` · `to`다. `from`과 `to`는 `occurred_at`에서 `alert_evidence_window_minutes`(30)를 빼고 더한 시각이다
- `evidence.group`은 알림의 `group`에서 값이 빈 키(null · 빈 문자열 · 공백뿐인 글)를 뺀 것이다. 다 빠지면 빈 객체다. G-08이 빈 값 조건을 400으로 거절하기 때문이다
- `history`는 `alert_history`의 그 알림 줄 전부다. `changed_at`이 이른 것부터 싣는다. `ix_alert_history_alert` 색인을 쓴다
- 상세는 상태 · 담당 요원 · 상태 변경 이력을 바꾸지 않는다
- 상태가 ACK이고 담당 요원이 `X-User-Id`가 아니면 404 `NOT_FOUND`다(ADR-118 ④). NEW · 종결한 알림은 누구에게나 준다
- 없는 번호는 404 `NOT_FOUND`, PostgreSQL에 닿지 못하면 503 `STORE_UNAVAILABLE`이다
- 상세가 상태를 바꾸지 않는 것은 이 태스크가 만든다. `test_alert_open_closed_keeps_state`는 화면이 확인을 부르지 않는 것까지 보므로 G19a-T-002가 닫는다
- 시험 준비로 상태 변경 이력 줄을 직접 넣어야 한다. G07a-T-003의 "알림 직접 넣기" 도우미(`tests/acceptance/alert/`)에 이력 넣기를 더한다

## [목표]
요원이 알림 번호로 상세를 부르면 근거를 여는 조건과 상태 변경 이력이 함께 온다.

## [수용 기준]
- [ ] `test_alert_detail_has_evidence_query_and_history`
- [ ] `test_alert_unknown_id_is_404`
- [ ] `test_alert_detail_of_others_ack_is_404`
- [ ] `test_alert_detail_includes_probability`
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
test_alert_detail_has_evidence_query_and_history
test_alert_unknown_id_is_404
test_alert_detail_of_others_ack_is_404
test_alert_detail_includes_probability
```
