# G08d-T-001 — 요청 검사 `GET /events` — 조건 · 쿼리 · 쪽의 400과 토큰 없는 요청의 401

**담당:** (가져간 사람) · **목표:** G-08d · **에픽:** RQ-20 이벤트 검색 · **브랜치:** `feature/G-08d-search`(스토리 브랜치) · **스프린트:** S? (R2) · **선행:** G08a-T-004(조건 거르기) · G08b-T-001(쪽 나누기 API)

**커밋하는 곳:** 스토리 브랜치에 바로 커밋한다 — 태스크 브랜치 · 태스크 PR은 만들지 않는다(ADR-158) · **커밋:** 제목 `[G08d-T-001] 무엇을 하는지`, 본문 끝 `스토리: G-08d` · `refs #일감번호`(Redmine 태스크 일감) — `깃허브_운영_규칙.md`(저장소 맨 위) 4 · 6절

> 스토리 명세는 Ready다. 가져간 사람이 담당 칸을 채우고 Redmine 일감을 연다.

## [배경]
정본은 스토리 명세 `docs/spec/G-08_Search.md`다. 이 태스크에 닿는 것:

- 서비스 뼈대와 시험 도우미는 G-08a의 것(G08a-T-001 · T-002)을 쓴다
- 아래는 모두 400 `INVALID_PARAM`이다([기간과 조건의 검사](../../spec/G-08_Search.md#기간과-조건의-검사)):
  - `source_type`이 cloudtrail · aws_waf · web가 아니다
  - 요청 표(`from` · `to` · `source_type` · `src_ip` · `user` · `cloud_account` · `page` · `as_of`)에 없는 쿼리가 있다
  - 조건 값이 빈 문자열이거나 공백뿐이다
  - `page`가 1보다 작거나 정수가 아니다
  - (`page` − 1) × `search_page_max`가 `search_result_window` 이상이다(20건이면 501쪽부터)
  - `as_of`가 지금보다 뒤이거나 시각으로 읽을 수 없다
  - `page`가 2 이상인데 `as_of`가 없다
- 출발지는 형식을 보지 않는다. IP가 아닌 값으로도 찾는다(ADR-131) — 400이 아니다
- 이 검사는 Elasticsearch를 부르기 전에 한다. 거르지 않으면 400이 아니라 Elasticsearch의 오류가 올라올 수 있다
- 토큰이 없거나 만료면 게이트웨이가 401 `UNAUTHORIZED`로 답한다(G-02d · G08a-T-001의 경로). 이 태스크는 그 행을 이 API로 확인한다
- `page_beyond_window` 행은 1쪽 응답의 `as_of`를 쓴다. 그래서 G-08b의 쪽 나누기(G08b-T-001)가 먼저 있어야 한다
- 다른 곳이 맡는 것: 기간의 400(G-08c) · 저장소 장애의 503(G08d-T-002) · 화면의 문구(G08d-T-003)

## [목표]
잘못된 조건 · 쿼리 · 쪽은 Elasticsearch를 부르기 전에 400 `INVALID_PARAM`이고, 토큰 없는 검색은 401이다.

## [수용 기준]
- [ ] `test_search_invalid_source_is_400`
- [ ] `test_search_unknown_param_is_400` — 기간 · 토큰이 맞는 요청에 표에 없는 쿼리 하나만 붙인다
- [ ] `test_search_page_beyond_window_is_400` — 기간 · 토큰 · `as_of`가 맞는 요청이다. `as_of`가 빠지면 다른 400으로 통과해 버린다
- [ ] `test_search_requires_token`
- [ ] 그 테스트가 만드는 쪽을 깨면 실패하는 것을 한 번 봤다
- [ ] 개발 테스트: 빈 문자열 · 공백뿐인 조건 값 · `page`가 1보다 작거나 정수가 아님 · `as_of` 미래 · 읽을 수 없음 · 2쪽부터 `as_of` 빠짐 · 500쪽은 200 · 만료 토큰 · IP가 아닌 출발지는 200 · 400일 때 Elasticsearch를 부르지 않음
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
test_search_invalid_source_is_400
test_search_unknown_param_is_400
test_search_page_beyond_window_is_400
test_search_requires_token
```
