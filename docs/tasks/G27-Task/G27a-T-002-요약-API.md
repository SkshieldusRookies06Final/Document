# G27a-T-002 — 요약 API — 로그 소스별 이벤트 수 · 알림 수

**담당:** 김정현 · **목표:** G-27a · **에픽:** RQ-26 보고서(LLM 초안 작성) · **브랜치:** `feature/G-27a-report-stats`(스토리 브랜치) · **스프린트:** S? (R4) · **선행:** G27a-T-001 · G08a-T-003

**커밋하는 곳:** 스토리 브랜치에 바로 커밋한다 — 태스크 브랜치 · 태스크 PR은 만들지 않는다(ADR-158) · **커밋:** 제목 `[G27a-T-002] 무엇을 하는지`, 본문 끝 `스토리: G-27a` · `refs #일감번호`(Redmine 태스크 일감) — `깃허브_운영_규칙.md`(저장소 맨 위) 4 · 6절

> 스토리 명세는 Ready다. 가져간 사람이 담당 칸을 채우고 Redmine 일감을 연다.

## [배경]
정본은 스토리 명세 `docs/spec/G-27_ReportStats.md`다. 이 태스크에 닿는 것:

- G-27의 세 스토리가 같은 API를 나눠 만든다. G-27a는 정상 경로만 만든다:

| 할 일 | 맡는 곳 |
|---|---|
| 요약의 `from` · `to` · `events` · `alerts`, 시간 구간별 수 전체 | G-27a |
| 요약의 `closed` · `tp_ratio` · `by_analyst` | G-27b |
| 400(기간 · 폭 · 표에 없는 쿼리) · 401 · 503(Elasticsearch · PostgreSQL) | G-27c |
- `GET /reports/summary?from=…&to=…`. 기간은 시작을 넣고 끝은 넣지 않는다. 최대 `report_max_range_days` 7일([요청](../../spec/G-27_ReportStats.md#요청))
- 이 태스크가 채우는 칸([응답](../../spec/G-27_ReportStats.md#응답)):

| 칸 | 세는 것 | 읽는 곳 |
|---|---|---|
| `events.cloudtrail` · `aws_waf` · `web` · `total` | `@timestamp`가 기간 안인 이벤트. 로그 소스마다, `total`은 셋의 합 | Elasticsearch |
| `alerts.by_status.NEW` · `ACK` · `CLOSED` | `occurred_at`이 기간 안인 알림. 담당 요원과 상관없이 모두 | PostgreSQL 알림 뷰(`alert.report_alerts_v`) |
| `alerts.total` | 상태별 알림 수의 합 | 보고·검증 서비스가 계산한다 |

- 로그 소스 셋 · 상태 셋의 칸은 늘 모두 있다. 센 것이 없으면 0이다. 수는 모두 정확한 정수다
- G-27b가 더하는 칸(`closed` · `tp_ratio` · `by_analyst`)은 이 태스크의 응답에 넣지 않는다
  - 0이나 `null`을 미리 넣지 않는다. 0은 실제로 센 값으로, `null`은 "정탐 비율이 비어 있다"로 읽힌다
  - G-27b가 칸을 더해 응답 모양을 다 채운다
- PostgreSQL 알림 뷰(`alert.report_alerts_v` — ADR-175 · 기본 설계서 [테이블의 주인](../../spec/02_DevSpec.md#테이블의-주인)):
  - `report_service` 계정으로 `alert.report_alerts_v`에서 `occurred_at`이 기간 안인 알림을 상태별로 직접 집계한다. `alert.alerts` 테이블에는 권한이 없고 알림 서비스의 API는 부르지 않는다
  - 요약에 쓰는 알림 집계는 한 읽기 전용 트랜잭션(`REPEATABLE READ`)에서 읽는다. G-27b가 `closed` · `by_analyst`를 더할 때도 같은 트랜잭션 안에서 읽어 같은 시점의 값을 맞춘다
  - 뷰는 G07a-T-001의 `04_alerts.sql`이 만든다. 알림 서비스가 멈춰도 통계는 낸다
- Elasticsearch:
  - 색인은 한국 날짜로 고르고, 지워졌거나 아직 없는 날짜의 색인만 뺀다(G-08 [색인과 저장소](../../spec/G-08_Search.md#색인과-저장소)). 검색 API와 같은 기준이다
  - 집계만 요청한다(`size` 0). 문서를 가져오지 않는다
  - 개발 참고: 로그 소스마다 이름 붙인 `filters` 집계로 세면 셋이 늘 나오고 수가 정확하다. `terms` 집계는 크기를 잘못 두면 근사값이 될 수 있다
- 실패를 0으로 바꾸지 않는다. 없는 색인을 빼는 것 말고 Elasticsearch의 실패(닿지 못함 · 시간 초과 · 샤드 실패)와 PostgreSQL의 실패(닿지 못함 · 시간 초과 · 조회 오류)는 오류로 올린다
  - 응답 코드(503)는 G-27c가 정한다. 이 태스크는 실패가 정상 응답(0건)으로 나가지 않게만 한다
- 색인 고르기는 G08a-T-003과 같은 규칙이다. 코드를 함께 쓸지 옮겨 쓸지는 Ready 확인 때 정한다

## [목표]
요원이 기간을 주면 로그 소스별 이벤트 수와 상태별 알림 수를 정확한 수로 받고, 이벤트 수의 합이 같은 기간 검색의 전체 건수와 같다.

## [수용 기준]
- [ ] `test_report_summary_counts_by_source`
- [ ] `test_report_event_total_equals_search_total`
- [ ] 그 테스트가 만드는 쪽을 깨면 실패하는 것을 한 번 봤다(예: 색인을 UTC 날짜로 고르면 한국 자정 근처 이벤트가 빠져 둘째 행이 실패한다)
- [ ] 개발 테스트:
  - 이벤트가 10,000건을 넘어도 로그 소스별 수가 정확하고, 합이 검색의 전체 건수(G-08 `track_total_hits`)와 같다 — 검색의 쪽 이동 상한(`search_result_window`)과 상관없다
  - 알려진 알림을 넣고 전체 · NEW · ACK · CLOSED 수가 기대와 같다. `alerts.total`은 상태별 수의 합이다
  - `occurred_at`이 `from`과 같은 알림은 들고 `to`와 같은 알림은 들지 않는다. 기간 밖 알림은 세지 않는다
  - 이벤트도 알림도 없는 기간은 칸이 모두 있고 0이다
  - 보관 기간이 지나 이벤트는 0인데 알림은 있는 기간 — `events`는 모두 0, `alerts`는 센 수다(오류가 아니다)
  - Elasticsearch나 PostgreSQL을 멈추면 200 · 0건이 아니라 오류다
- [ ] 내 단위 테스트 통과
- [ ] 올리기 전에 로컬에서 같은 검사 통과(자동 검사는 스토리 PR에서 돈다)

## [제약]
- 수정 허용: `services/report/`(요약 API) · `tests/acceptance/report/` — 확정 레포 `SkshieldusRookies06Final/Backend`
- 이벤트 · 알림 · 이력에 쓰지도 지우지도 않는다
- 큰 명세(스키마 · 토픽 · 알림 필드 · 권한)는 고치지 않는다. 고쳐야 하면 스토리 명세의 정하지 못한 것에 적는다
- 인수조건은 고치지 않는다. 틀려 보이면 스토리 담당에게
- 이틀 안에 끝나는 크기다. 넘을 것 같으면 쪼갠다

## [확인 명령]
```
(빌드는 레포 루트에서 `./gradlew :services:report:test`(Windows `.\gradlew.bat :services:report:test`). 인수조건은 컴포즈 파일이 있는 자리에서 `docker compose --profile test run --rm test pytest -k <이름>`으로 돌린다. 돌릴 테스트:)
test_report_summary_counts_by_source
test_report_event_total_equals_search_total
```
