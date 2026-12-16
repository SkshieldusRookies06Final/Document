# G19b-T-001 — 확인 `PATCH /alerts/{id}` — 조건 붙은 `UPDATE` 하나로 NEW → ACK

**담당:** (가져간 사람) · **목표:** G-19b · **에픽:** RQ-17 알림 확인과 종결 · **브랜치:** `feature/G-19b-alert-review`(스토리 브랜치) · **스프린트:** S? (R3) · **선행:** G19a-T-001

**커밋하는 곳:** 스토리 브랜치에 바로 커밋한다 — 태스크 브랜치 · 태스크 PR은 만들지 않는다(ADR-158) · **커밋:** 제목 `[G19b-T-001] 무엇을 하는지`, 본문 끝 `스토리: G-19b` · `refs #일감번호`(Redmine 태스크 일감) — `깃허브_운영_규칙.md`(저장소 맨 위) 4 · 6절

> 스토리 명세는 Ready다. 가져간 사람이 담당 칸을 채우고 Redmine 일감을 연다.

## [배경]
정본은 스토리 명세 `docs/spec/G-19_AlertReview.md`다. 이 태스크에 닿는 것:

- 요청 본문은 `{ "status": "ACK" }`다. `status`가 없거나 ACK · CLOSED가 아니면 400 `INVALID_PARAM`이다
- `UPDATE alerts SET status = 'ACK', assignee_id = ?, updated_at = now() WHERE id = ? AND status = 'NEW'` 하나로 바꾼다
- 담당 요원은 요청한 요원(`X-User-Id`)이다
- 같은 트랜잭션에서 `alert_history`에 한 줄(NEW → ACK · 바꾼 사람은 요청한 요원)을 쓴다
- 먼저 읽어 NEW인지 보고 나서 쓰는 두 단계로 나누지 않는다. 행 잠금도 쓰지 않는다
- 바뀐 행이 1이면 200이고 본문은 바뀐 뒤의 상세 응답 모양이다
- 바뀐 행이 0이면 알림이 있으면 409 `INVALID_TRANSITION`, 없으면 404 `NOT_FOUND`다. 409에서는 이력을 쓰지 않는다
- 종결(`status`가 CLOSED)은 G19c-T-001이 더한다
- 담당 요원이 다시 열 때 이력이 늘지 않는 것은 화면이 다시 부르지 않는 것과 409가 이력을 쓰지 않는 것이 함께 지킨다. 그 행은 G19b-T-002가 닫는다

## [목표]
요원이 NEW 알림을 확인하면 담당 요원이 되고, 여럿이 같이 눌러도 한 명만 담당이 된다.

## [수용 기준]
- [ ] `test_alert_open_moves_new_to_ack`
- [ ] `test_alert_open_concurrent_first_wins`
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
test_alert_open_moves_new_to_ack
test_alert_open_concurrent_first_wins
```
