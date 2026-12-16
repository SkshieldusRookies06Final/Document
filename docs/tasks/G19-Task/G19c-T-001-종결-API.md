# G19c-T-001 — 종결 `PATCH /alerts/{id}` — 판정 · 메모 검사와 ACK → CLOSED

**담당:** (가져간 사람) · **목표:** G-19c · **에픽:** RQ-17 알림 확인과 종결 · **브랜치:** `feature/G-19c-alert-review`(스토리 브랜치) · **스프린트:** S? (R3) · **선행:** G19b-T-001

**커밋하는 곳:** 스토리 브랜치에 바로 커밋한다 — 태스크 브랜치 · 태스크 PR은 만들지 않는다(ADR-158) · **커밋:** 제목 `[G19c-T-001] 무엇을 하는지`, 본문 끝 `스토리: G-19c` · `refs #일감번호`(Redmine 태스크 일감) — `깃허브_운영_규칙.md`(저장소 맨 위) 4 · 6절

> 스토리 명세는 Ready다. 가져간 사람이 담당 칸을 채우고 Redmine 일감을 연다.

## [배경]
정본은 스토리 명세 `docs/spec/G-19_AlertReview.md`다. 이 태스크에 닿는 것:

- 요청 본문은 `{ "status": "CLOSED", "verdict": "...", "memo": "..." }`다
- `verdict`는 `TRUE_POSITIVE` · `FALSE_POSITIVE` · `BENIGN` 가운데 하나다(`02-3_Alert.md`)
- `memo`가 없거나 공백뿐이면 비어 있는 것으로 본다
- 판정이나 메모가 없거나 판정이 허용 값이 아니면 400 `INVALID_PARAM`이다. 상태는 바뀌지 않는다
- `UPDATE alerts SET status = 'CLOSED', verdict = ?, updated_at = now() WHERE id = ? AND status = 'ACK' AND assignee_id = ?`(마지막 값은 `X-User-Id`) 하나로 바꾼다
- 같은 트랜잭션에서 `alert_history`에 한 줄(ACK → CLOSED · 메모 · 바꾼 사람은 요청한 요원)을 쓴다
- 바뀐 행에 따른 응답은 확인과 같다(1이면 200과 바뀐 뒤의 상세, 0이면 409 또는 404)
- 담당 요원이 아닌 요원이 부르면 바뀐 행이 0이라 409다. 그 거절의 시험은 G19d-T-001이 묶는다
- 상태와 열의 관계는 `ck_alerts_status_columns`가 한 번 더 본다

## [목표]
요원이 확인한 알림을 판정과 메모로 종결한다.

## [수용 기준]
- [ ] `test_alert_close_from_ack`
- [ ] `test_alert_close_benign`
- [ ] `test_alert_close_false_positive`
- [ ] `test_alert_close_requires_verdict_and_memo`
- [ ] `test_alert_close_invalid_verdict_is_400`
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
test_alert_close_from_ack
test_alert_close_benign
test_alert_close_false_positive
test_alert_close_requires_verdict_and_memo
test_alert_close_invalid_verdict_is_400
```
