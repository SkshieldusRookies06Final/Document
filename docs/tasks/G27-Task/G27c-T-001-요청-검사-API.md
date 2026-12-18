# G27c-T-001 — 요청 검사 API — 두 통계 API의 기간 · 폭 · 쿼리 검사와 401

**담당:** 김정현 · **목표:** G-27c · **에픽:** RQ-26 보고서(LLM 초안 작성) · **브랜치:** `feature/G-27c-report-stats`(스토리 브랜치) · **스프린트:** S? (R4) · **선행:** G27a-T-002 · G27a-T-003

**커밋하는 곳:** 스토리 브랜치에 바로 커밋한다 — 태스크 브랜치 · 태스크 PR은 만들지 않는다(ADR-158) · **커밋:** 제목 `[G27c-T-001] 무엇을 하는지`, 본문 끝 `스토리: G-27c` · `refs #일감번호`(Redmine 태스크 일감) — `깃허브_운영_규칙.md`(저장소 맨 위) 4 · 6절

> 스토리 명세는 Ready다. 가져간 사람이 담당 칸을 채우고 Redmine 일감을 연다.

## [배경]
정본은 스토리 명세 `docs/spec/G-27_ReportStats.md`다. 이 태스크에 닿는 것:

- 두 API(`GET /reports/summary` · `GET /reports/timeline`)에 같은 검사를 쓴다([요청](../../spec/G-27_ReportStats.md#요청) · [기간의 검사](../../spec/G-27_ReportStats.md#기간의-검사)):

| 조건 | 결과 |
|---|---|
| `from` · `to` 가운데 하나라도 없거나 시각으로 읽을 수 없다 | 400 `INVALID_RANGE` |
| `from`이 `to`보다 늦다 · `from`이 지금보다 뒤다 | 400 `INVALID_RANGE` |
| `to` − `from`이 `report_max_range_days`보다 길다 | 400 `RANGE_TOO_WIDE` |
| 표(`from` · `to`)에 없는 쿼리가 있다(예: `bucket_minutes`) | 400 `INVALID_PARAM` |
| `to`만 지금보다 뒤다 | 받는다(200). 저장된 것으로 답한다 |
| `from`과 `to`가 같다 | 받는다(200). 모든 수 0 · 구간은 빈 배열 |
| `to` − `from`이 `report_max_range_days`와 같다 | 받는다(200) |

- 최대 폭은 값 이름 `report_max_range_days`(지금 7)로 읽는다. 7을 코드에 적지 않는다([정해진 값](../../spec/G-27_ReportStats.md#정해진-값))
- 검사는 둘로 나눠 둔다:

| 검사 | 쓰는 곳 |
|---|---|
| 기간 검사(없음 · 읽을 수 없음 · 거꾸로 · 미래 시작 · 폭) | 두 통계 API. G-28 초안 API도 같은 기간 규칙이라 그대로 쓸 수 있게 둔다(G-28 명세 "요청과 응답") |
| 허용 쿼리 검사(표에 없는 쿼리) | 두 통계 API만. 초안 API의 요청 모양은 G-28이 정한다 |

- 규칙은 이벤트 검색(G-08 [기간과 조건의 검사](../../spec/G-08_Search.md#기간과-조건의-검사))과 같다. 이벤트 검색 서비스를 부르거나 그 코드에 기대지 않는다
  - 같은 규칙을 이 서비스 안에 둔다. 공통 모듈로 뺄지 옮겨 쓸지는 Ready 확인 때 정한다
  - G08c-T-001의 경계 사례를 같은 표로 시험해 두 서비스의 규칙이 어긋나지 않게 한다
- 400이면 Elasticsearch · 알림 서비스의 내부 API를 부르지 않는다
- 401은 게이트웨이가 낸다(G02d-T-001 · 경로 `/reports/*`는 G27a-T-001). 서비스는 토큰을 다시 풀지 않는다(ADR-127)
- 오류 응답은 `{ "code": "...", "message": "..." }`다. 오류 코드는 기본 설계서 [오류 코드](../../spec/02_DevSpec.md#오류-코드-err) 표의 것만 쓴다

## [목표]
두 통계 API가 기간이 없거나 넓거나 표에 없는 쿼리가 오면 400으로, 토큰이 없으면 401로 거절하고, 받을 수 있는 기간은 그대로 받는다.

## [수용 기준]
- [ ] `test_report_missing_range_is_400`
- [ ] `test_report_wide_range_is_400`
- [ ] `test_report_unknown_param_is_400`
- [ ] `test_report_requires_token`
- [ ] 그 테스트가 만드는 쪽을 깨면 실패하는 것을 한 번 봤다(예: 폭을 "이상"으로 비교하면 정확히 7일이 400이 되어 개발 테스트가 실패한다)
- [ ] 개발 테스트 — 두 API 각각:
  - 읽을 수 없는 시각 · 한쪽만 없음 · 거꾸로 · 미래 시작 → 400 `INVALID_RANGE`
  - `report_max_range_days`보다 긴 범위 → 400 `RANGE_TOO_WIDE`, 정확히 같은 범위 → 200
  - `to`만 미래 → 200 · `from` = `to` → 200
  - 표에 없는 쿼리 → 400 `INVALID_PARAM`
  - 만료 토큰 → 401 `UNAUTHORIZED`
  - 400일 때 Elasticsearch · 알림 서비스의 내부 API를 부르지 않는다
- [ ] 내 단위 테스트 통과
- [ ] 올리기 전에 로컬에서 같은 검사 통과(자동 검사는 스토리 PR에서 돈다)

## [제약]
- 수정 허용: `services/report/`(요청 검사) · `tests/acceptance/report/` — 확정 레포 `SkshieldusRookies06Final/Backend`
- 게이트웨이와 이벤트 검색 서비스는 고치지 않는다
- 큰 명세(스키마 · 토픽 · 알림 필드 · 권한)는 고치지 않는다. 고쳐야 하면 스토리 명세의 정하지 못한 것에 적는다
- 인수조건은 고치지 않는다. 틀려 보이면 스토리 담당에게
- 이틀 안에 끝나는 크기다. 넘을 것 같으면 쪼갠다

## [확인 명령]
```
(빌드는 레포 루트에서 `./gradlew :services:report:test`(Windows `.\gradlew.bat :services:report:test`). 인수조건은 컴포즈 파일이 있는 자리에서 `docker compose --profile test run --rm test pytest -k <이름>`으로 돌린다. 돌릴 테스트:)
test_report_missing_range_is_400
test_report_wide_range_is_400
test_report_unknown_param_is_400
test_report_requires_token
```
