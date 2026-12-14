# G07e-T-001 — 스트림 `GET /alerts/stream` — 새 알림을 SSE로 밀기

**담당:** (가져간 사람) · **목표:** G-07e · **에픽:** RQ-18 실시간 알림 표시 · **브랜치:** `feature/G-07e-alert-feed`(스토리 브랜치) · **스프린트:** S? (R2 · WBS 4.3.1) · **선행:** G07c-T-002 · G07a-T-002

**커밋하는 곳:** 스토리 브랜치에 바로 커밋한다 — 태스크 브랜치 · 태스크 PR은 만들지 않는다(ADR-158) · **커밋:** 제목 `[G07e-T-001] 무엇을 하는지`, 본문 끝 `스토리: G-07e` · `refs #일감번호`(Redmine 태스크 일감) — `깃허브_운영_규칙.md`(저장소 맨 위) 4 · 6절

> 스토리 명세는 Ready다. 가져간 사람이 담당 칸을 채우고 Redmine 일감을 연다.

## [배경]
정본은 스토리 명세 `docs/spec/G-07_AlertFeed.md`다. 이 태스크에 닿는 것:

- 파드마다 커서(마지막으로 본 알림 번호) 하나를 둔다. 파드가 뜰 때 `max(id)`로 정한다. 그때 PostgreSQL에 닿지 못하면 주기마다 다시 읽는다
- `alert_stream_poll_seconds`(1초)마다 `id`가 커서보다 큰 알림을 `id` 순으로 읽어 그 파드에 연결된 모든 스트림에 보내고 커서를 옮긴다
- 연결된 스트림이 없어도 커서는 옮긴다. PostgreSQL에 닿지 못하면 Warn 로그를 남기고 다음 주기에 다시 읽는다. 연결은 끊지 않는다
- 보내는 줄: `event: alert.created` · `id: <알림 번호>` · `data: <알림 응답 모양 JSON 한 줄>`
- `data`의 `rule_name`은 목록과 같이 `rule_id`로 탐지 규칙 테이블의 `name`을 읽어 붙인다(ADR-152)
- `alert_stream_heartbeat_seconds`(15초)마다 주석 줄 `: ping`을 보낸다. ALB가 유휴 연결을 60초 뒤에 끊지 않게 한다
- 새 알림만 민다. 정탐 확률이 붙은 알림 · 확인 · 종결된 알림은 밀지 않는다. `Last-Event-ID` 이어 받기는 하지 않는다
- 인증은 다른 API처럼 `Authorization: Bearer <토큰>`이다. 단기 티켓(`POST /alerts/stream-ticket`)은 두지 않는다
- 토큰은 연결할 때만 본다. 연결한 뒤 토큰이 지나도 끊지 않는다
- `X-User-Id`가 없는 연결의 401 `UNAUTHORIZED`는 G07c-T-001이 둔 확인을 거친다. 스트림도 그 확인을 거치는지 본다
- 게이트웨이의 이 경로에는 응답 시간 제한을 두지 않는다. G-02가 만든 라우팅 설정 파일에 한 줄을 더한다
- 화면 전달은 "스트림으로 받은 시각 − 메시지의 `detected_at`"으로 잰다. `alert_stream_target_seconds`(3초) 안이어야 한다

## [목표]
새 알림이 저장되면 연결된 모든 화면에 `alert_stream_target_seconds` 안에 스트림으로 간다.

## [수용 기준]
- [ ] `test_alert_stream_delivers_within_target`
- [ ] 그 테스트가 만드는 쪽을 깨면 실패하는 것을 한 번 봤다
- [ ] 내 단위 테스트 통과
- [ ] 올리기 전에 로컬에서 같은 검사 통과(자동 검사는 스토리 PR에서 돈다)

## [제약]
- 수정 허용: `services/alert/` · `services/gateway/`(스트림 경로의 시간 제한만) · `tests/acceptance/alert/` (코드 저장소의 폴더가 정해지면 Ready 확인 때 고친다)
- 큰 명세(스키마 · 토픽 · 알림 필드 · 권한)는 고치지 않는다. 고쳐야 하면 스토리 명세의 정하지 못한 것에 적는다
- 인수조건은 고치지 않는다. 틀려 보이면 스토리 담당에게
- 이틀 안에 끝나는 크기다. 넘을 것 같으면 쪼갠다

## [확인 명령]
```
(빌드는 저장소가 만들어진 뒤 적는다. 인수조건은 `docker compose --profile test run --rm test pytest -k <이름>`으로 돌린다. 돌릴 테스트:)
test_alert_stream_delivers_within_target
```
