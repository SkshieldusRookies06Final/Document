# G08c-T-001 — 기간 검사 `GET /events` — 400 `INVALID_RANGE` · `RANGE_TOO_WIDE`

**담당:** (가져간 사람) · **목표:** G-08c · **에픽:** RQ-20 이벤트 검색 · **브랜치:** `feature/G-08c-search`(스토리 브랜치) · **스프린트:** S? (R2) · **선행:** G08a-T-003(기간 검색 API)

**커밋하는 곳:** 스토리 브랜치에 바로 커밋한다 — 태스크 브랜치 · 태스크 PR은 만들지 않는다(ADR-158) · **커밋:** 제목 `[G08c-T-001] 무엇을 하는지`, 본문 끝 `스토리: G-08c` · `refs #일감번호`(Redmine 태스크 일감) — `깃허브_운영_규칙.md`(저장소 맨 위) 4 · 6절

> 스토리 명세는 Ready다. 가져간 사람이 담당 칸을 채우고 Redmine 일감을 연다.

## [배경]
정본은 스토리 명세 `docs/spec/G-08_Search.md`다. 이 태스크에 닿는 것:

- 서비스 뼈대와 시험 도우미는 G-08a의 것(G08a-T-001 · T-002)을 쓴다
- 기간의 검사([기간과 조건의 검사](../../spec/G-08_Search.md#기간과-조건의-검사)):
  - `from` · `to` 가운데 하나라도 없거나 시각으로 읽을 수 없으면 400 `INVALID_RANGE`
  - `from`이 `to`보다 늦으면 400 `INVALID_RANGE`
  - `from`이 지금(서버 시각)보다 뒤면 400 `INVALID_RANGE`
  - `to` − `from`이 `search_max_range_days`(7일)보다 길면 400 `RANGE_TOO_WIDE`
  - `from`과 `to`가 같으면 200 · 빈 결과 · 전체 건수 0이다(시작 포함 · 끝 제외라 빈 구간)
  - `to`만 지금보다 뒤면 받는다. 저장된 이벤트로 답한다
- 기간의 검사는 Elasticsearch를 부르기 전에 한다. 400이 Elasticsearch의 오류에서 나오면 안 된다
- 오류 응답은 `{ "code": "...", "message": "..." }`다. `message`는 화면에 보이지 않는다
- G-19가 넘긴 기간은 바꾸지 않는다. 서버는 받은 기간을 그대로 검사한다
- 다른 곳이 맡는 것: `source_type` · 표에 없는 쿼리 · 빈 값 · `page` · `as_of`의 400 `INVALID_PARAM`과 503(G-08d) · 화면의 기간 검사(G08c-T-002) · 서버 오류의 화면 문구(G-08d)

## [목표]
기간이 없거나 거꾸로이거나 시작이 미래면 400 `INVALID_RANGE`, 7일보다 넓으면 400 `RANGE_TOO_WIDE`이고, Elasticsearch를 부르지 않는다.

## [수용 기준]
- [ ] `test_search_missing_range_is_400`
- [ ] `test_search_reversed_range_is_400`
- [ ] `test_search_future_range_is_400`
- [ ] `test_search_wide_range_is_400`
- [ ] 그 테스트가 만드는 쪽을 깨면 실패하는 것을 한 번 봤다
- [ ] 개발 테스트: 읽을 수 없는 시각 · `from`만 없음 · `to`만 없음 · `from`과 `to`가 같음(200 · 0건) · `to`만 미래(200) · 정확히 7일(200) · 400일 때 Elasticsearch를 부르지 않음
- [ ] 내 단위 테스트 통과
- [ ] 올리기 전에 로컬에서 같은 검사 통과(자동 검사는 스토리 PR에서 돈다)

## [제약]
- 수정 허용: `services/search/` · `tests/acceptance/search/` (코드 저장소의 폴더가 정해지면 Ready 확인 때 고친다)
- 큰 명세(스키마 · 토픽 · 알림 필드 · 권한)는 고치지 않는다. 고쳐야 하면 스토리 명세의 정하지 못한 것에 적는다
- 인수조건은 고치지 않는다. 틀려 보이면 스토리 담당에게
- 이틀 안에 끝나는 크기다. 넘을 것 같으면 쪼갠다

## [확인 명령]
```
(빌드는 저장소가 만들어진 뒤 적는다. 인수조건은 `docker compose --profile test run --rm test pytest -k <이름>`으로 돌린다. 돌릴 테스트:)
test_search_missing_range_is_400
test_search_reversed_range_is_400
test_search_future_range_is_400
test_search_wide_range_is_400
```
