# G07c-T-004 — 요약 `GET /alerts/summary`

**담당:** (가져간 사람) · **목표:** G-07c · **에픽:** RQ-16 관제 대시보드 · **브랜치:** `백엔드-G07c-T-004-요약-API` · **스프린트:** S? (R2 · WBS 4.3.1) · **선행:** G07c-T-002

**만드는 곳 → PR 보내는 곳:** `feature/G-07c` → 같은 곳 · **커밋:** 제목 `[G07c-T-004] 무엇을 하는지`, 본문 끝 `스토리: G-07c` · PR을 합칠 때의 커밋 메시지 끝에 `refs #일감번호`(Redmine) — `깃허브_운영_규칙.md`(저장소 맨 위) 4 · 6절

> 스토리 명세는 Ready다. 가져간 사람이 담당 칸을 채우고 Redmine 일감을 연다.

## [배경]
정본은 스토리 명세 `docs/spec/G-07_AlertFeed.md`다. 이 태스크에 닿는 것:

- 쿼리는 없다. 응답 200은 `open_by_priority` · `open_by_status` · `recent_by_priority` · `window_minutes`다
- `open_by_priority` · `open_by_status`는 미종결 알림(NEW · ACK)을 담당 요원과 상관없이 모두 센다
- `recent_by_priority`는 지금부터 `alert_summary_window_minutes`(60)분 안에 저장된(`created_at`) 알림을 상태와 상관없이 센다
- 0건인 등급 · 상태도 0으로 싣는다. `window_minutes`에는 설정 값을 싣는다
- 인수조건 행은 Given에 요원 B가 담당 요원인 ACK가 있고 When이 요원 A다

## [목표]
요약이 등급별 · 상태별 미종결 수와 최근 창의 등급별 발생량을 준다.

## [수용 기준]
- [ ] `test_alert_summary_counts_by_priority`
- [ ] 그 테스트가 만드는 쪽을 깨면 실패하는 것을 한 번 봤다
- [ ] 내 단위 테스트 통과
- [ ] 자동 검사 통과

## [제약]
- 수정 허용: `services/alert/` · `tests/acceptance/alert/`
- 큰 명세(스키마 · 토픽 · 알림 필드 · 권한)는 고치지 않는다. 고쳐야 하면 스토리 명세의 정하지 못한 것에 적는다
- 인수조건은 고치지 않는다. 틀려 보이면 스토리 담당에게
- 이틀 안에 끝나는 크기다. 넘을 것 같으면 쪼갠다

## [확인 명령]
```
(빌드는 저장소가 만들어진 뒤 적는다. 인수조건은 `docker compose --profile test run --rm test pytest -k <이름>`으로 돌린다. 돌릴 테스트:)
test_alert_summary_counts_by_priority
```
