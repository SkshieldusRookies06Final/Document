# G27a-T-003 — 시간 구간별 수 API — 60분 구간의 이벤트 수 · 알림 수

**담당:** 김정현 · **목표:** G-27a · **에픽:** RQ-26 보고서(LLM 초안 작성) · **브랜치:** `feature/G-27a-report-stats`(스토리 브랜치) · **스프린트:** S? (R4) · **선행:** G27a-T-002

**커밋하는 곳:** 스토리 브랜치에 바로 커밋한다 — 태스크 브랜치 · 태스크 PR은 만들지 않는다(ADR-158) · **커밋:** 제목 `[G27a-T-003] 무엇을 하는지`, 본문 끝 `스토리: G-27a` · `refs #일감번호`(Redmine 태스크 일감) — `깃허브_운영_규칙.md`(저장소 맨 위) 4 · 6절

> 스토리 명세는 Ready다. 가져간 사람이 담당 칸을 채우고 Redmine 일감을 연다.

## [배경]
정본은 스토리 명세 `docs/spec/G-27_ReportStats.md`다. 이 태스크에 닿는 것:

- `GET /reports/timeline?from=…&to=…`. 응답은 `from` · `to` · `bucket_minutes` · `buckets`(`start` · `end` · `events` · `alerts`)다([응답](../../spec/G-27_ReportStats.md#응답))
- 구간([시간 구간](../../spec/G-27_ReportStats.md#시간-구간)):
  - `from`부터 `report_bucket_minutes` 60분씩이다. 요청으로 바꾸지 않는다
  - 마지막 구간은 `to`에서 끊긴다(예: 09:30 ~ 12:00이면 09:30 · 10:30 · 11:30에 시작하는 셋, 마지막은 30분)
  - 각 구간은 시작을 넣고 끝은 넣지 않는다
  - 이벤트도 알림도 없는 구간은 0으로 채운다. `from`과 `to`가 같으면 `buckets`는 빈 배열이다
- 이벤트 수와 알림 수는 서비스가 계산한 같은 경계로 센다. Elasticsearch의 정시 경계 구간(`date_histogram`)에 맡기지 않는다
  - 개발 참고: 서비스가 계산한 경계를 Elasticsearch `range` 집계에 넘기면 된다. `range` 집계도 시작을 넣고 끝을 뺀다
- 색인 고르기 · 집계만 요청하기(`size` 0) · 실패를 0으로 바꾸지 않기는 G27a-T-002와 같다
- 알림은 `occurred_at`으로 구간에 넣는다. `report_service` 계정으로 알림 뷰(`alert.report_alerts_v`)에서 서비스가 계산한 경계로 시간 구간별 알림 수를 집계한다(ADR-175 · 기본 설계서 [테이블의 주인](../../spec/02_DevSpec.md#테이블의-주인))
  - `alert.alerts` 테이블에는 권한이 없고 알림 서비스의 API는 부르지 않는다. 뷰는 G07a-T-001의 `04_alerts.sql`이 만든다. 알림 서비스가 멈춰도 통계는 낸다

## [목표]
요원이 기간을 주면 `from`부터 60분씩 나눈 구간마다 이벤트 수와 알림 수를 받고, 빈 구간도 0으로 채워진다.

## [수용 기준]
- [ ] `test_report_timeline_fills_empty_buckets`
- [ ] 그 테스트가 만드는 쪽을 깨면 실패하는 것을 한 번 봤다(예: 빈 구간을 빼고 돌려주면 구간이 2개라 실패한다)
- [ ] 개발 테스트:
  - 정시가 아닌 시작 시각(예: 09:30)이면 구간이 09:30부터 시작한다
  - 마지막 구간이 60분보다 짧으면 `end`가 `to`다
  - 구간 경계와 같은 시각의 이벤트 · 알림은 뒤 구간에 든다
  - `from` = `to`면 200 · `buckets`가 빈 배열이다
  - 알려진 알림을 넣고 구간마다 알림 수가 기대와 같다
  - 데이터가 바뀌지 않을 때 `buckets`의 합이 같은 기간 요약의 이벤트 수 · 알림 수와 같다
- [ ] 내 단위 테스트 통과
- [ ] 올리기 전에 로컬에서 같은 검사 통과(자동 검사는 스토리 PR에서 돈다)

## [제약]
- 수정 허용: `services/report/`(시간 구간별 수 API) · `tests/acceptance/report/` — 확정 레포 `SkshieldusRookies06Final/Backend`
- 이벤트 · 알림 · 이력에 쓰지도 지우지도 않는다
- 큰 명세(스키마 · 토픽 · 알림 필드 · 권한)는 고치지 않는다. 고쳐야 하면 스토리 명세의 정하지 못한 것에 적는다
- 인수조건은 고치지 않는다. 틀려 보이면 스토리 담당에게
- 이틀 안에 끝나는 크기다. 넘을 것 같으면 쪼갠다

## [확인 명령]
```
(빌드는 레포 루트에서 `./gradlew :services:report:test`(Windows `.\gradlew.bat :services:report:test`). 인수조건은 컴포즈 파일이 있는 자리에서 `docker compose --profile test run --rm test pytest -k <이름>`으로 돌린다. 돌릴 테스트:)
test_report_timeline_fills_empty_buckets
```
