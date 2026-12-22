# G27c-T-002 — 저장소 장애 API — 두 통계 API의 503

**담당:** 김정현 · **목표:** G-27c · **에픽:** RQ-26 보고서(LLM 초안 작성) · **브랜치:** `feature/G-27c-report-stats`(스토리 브랜치) · **스프린트:** S? (R4) · **선행:** G27a-T-002 · G27a-T-003

**커밋하는 곳:** 스토리 브랜치에 바로 커밋한다 — 태스크 브랜치 · 태스크 PR은 만들지 않는다(ADR-158) · **커밋:** 제목 `[G27c-T-002] 무엇을 하는지`, 본문 끝 `스토리: G-27c` · `refs #일감번호`(Redmine 태스크 일감) — `깃허브_운영_규칙.md`(저장소 맨 위) 4 · 6절

> 스토리 명세는 Ready다. 가져간 사람이 담당 칸을 채우고 Redmine 일감을 연다.

## [배경]
정본은 스토리 명세 `docs/spec/G-27_ReportStats.md`다. 이 태스크에 닿는 것:

- 그 API가 읽는 곳(Elasticsearch · PostgreSQL의 읽기 전용 뷰 둘) 가운데 하나라도 실패하면 일부 숫자 없이 503 `STORE_UNAVAILABLE`이다([저장소에 닿지 못할 때](../../spec/G-27_ReportStats.md#저장소에-닿지-못할-때)):

| 읽는 곳 | 503인 경우 |
|---|---|
| Elasticsearch | 닿지 못함 · 시간 초과(`timed_out`) · 샤드 실패(`_shards.failed`가 1 이상). `allow_partial_search_results`는 false(G08d-T-002와 같다) |
| PostgreSQL(알림 뷰 · 이력 뷰) | 닿지 못함 · 시간 초과 · 조회 오류(ADR-175). 알림 서비스가 멈춰도 통계는 낸다 |

- 이벤트 수만 또는 알림 수만 주지 않는다. 200 · 0건으로 바꾸지 않는다
- G27a-T-002 · T-003 · G-27b 태스크는 저장소 실패를 0으로 바꾸지 않고 오류로 올린다. 이 태스크는 그 오류를 503으로 바꾸는 곳 하나만 만든다
  - 그래서 G-27b가 나중에 더하는 두 뷰 집계 값도 같은 503이 된다
- 장애가 아닌 것: 보관 기간이 지났거나 아직 없는 날짜의 색인은 빼고 200이다(G-08 [색인과 저장소](../../spec/G-08_Search.md#색인과-저장소))
- 오류 응답 본문은 `code` · `message`뿐이다. 통계 칸이나 기술적 원인(예외 이름 · 주소 · 쿼리)을 싣지 않는다
  - 원인은 서버 로그에 남긴다. 토큰 · 비밀번호 같은 민감한 값은 로그에 남기지 않는다
- 저장소(Elasticsearch · PostgreSQL)를 내리는 시험은 G07a-T-003과 같이 호스트의 실행 스크립트가 `docker compose stop` · `start`를 부른다
  - 시험이 실패해도 내린 것을 다시 올린다(스크립트의 정리 단계 — 예: `trap`)
- 준비 확인(readiness) · 살아 있음 확인(liveness):
  - 저장소 장애 때도 파드가 요청을 받아야 서비스가 503을 낸다. 확인에 Elasticsearch · PostgreSQL 연결을 넣으면 파드가 빠져 게이트웨이가 다른 응답을 낸다
  - 이벤트 검색 서비스는 그렇게 정했다(G-08 결정 D07). 보고·검증 서비스에는 아직 정한 것이 없다
  - 서비스 뼈대(G14a-T-002 · 손인선)와 배포(G-11 · 황인찬) 담당과 확인한다. G-14 · G-21도 같은 서비스다. 이 태스크는 그 설정을 고치지 않는다
- G-28 초안 API의 저장소 · LLM 장애 처리는 G-28이 정한다. 이 태스크의 503 변환은 두 통계 API에만 쓴다

## [목표]
Elasticsearch나 PostgreSQL(알림 뷰 · 이력 뷰) 가운데 하나라도 실패하면 두 통계 API가 일부 숫자 없이 503 `STORE_UNAVAILABLE`로 답한다.

## [수용 기준]
- [ ] `test_report_store_down_is_503`
- [ ] `test_report_alert_store_down_is_503`
- [ ] 그 테스트가 만드는 쪽을 깨면 실패하는 것을 한 번 봤다(예: PostgreSQL 실패를 잡아 알림 수 0으로 주면 둘째 행이 실패한다)
- [ ] 개발 테스트 — 두 API 각각:
  - PostgreSQL이 정상이고 알림이 있을 때 Elasticsearch만 내림 → 503, 본문은 `code` · `message`뿐
  - Elasticsearch가 정상이고 이벤트가 있을 때 PostgreSQL만 내림 → 503, 본문은 `code` · `message`뿐
  - Elasticsearch 시간 초과 · 샤드 실패 · PostgreSQL 시간 초과와 조회 오류 → 503
  - 보관 기간이 지난 날짜 · 없는 색인만 걸친 기간 → 200(장애가 아니다)
  - 서버 로그에 원인이 남고 응답에는 없다
- [ ] G-27b가 이 태스크보다 뒤에 들어오면, 그 뒤 두 행을 다시 돌려 요약의 새 칸까지 503으로 덮이는지 본다(G27b-T-002의 회귀 확인과 같다)
- [ ] 내 단위 테스트 통과
- [ ] 올리기 전에 로컬에서 같은 검사 통과(자동 검사는 스토리 PR에서 돈다)

## [제약]
- 수정 허용: `services/report/`(503 변환) · `tests/acceptance/report/` · 저장소를 내리고 올리는 호스트 스크립트 — 확정 레포 `SkshieldusRookies06Final/Backend`
- 준비 확인 · 살아 있음 확인 설정(서비스 뼈대 · 배포)은 고치지 않는다. 담당과 확인한다
- 큰 명세(스키마 · 토픽 · 알림 필드 · 권한)는 고치지 않는다. 고쳐야 하면 스토리 명세의 정하지 못한 것에 적는다
- 인수조건은 고치지 않는다. 틀려 보이면 스토리 담당에게
- 이틀 안에 끝나는 크기다. 넘을 것 같으면 쪼갠다

## [확인 명령]
```
(빌드는 레포 루트에서 `./gradlew :services:report:test`(Windows `.\gradlew.bat :services:report:test`). 인수조건은 컴포즈 파일이 있는 자리에서 `docker compose --profile test run --rm test pytest -k <이름>`으로 돌린다. 돌릴 테스트:)
test_report_store_down_is_503
test_report_alert_store_down_is_503
```
