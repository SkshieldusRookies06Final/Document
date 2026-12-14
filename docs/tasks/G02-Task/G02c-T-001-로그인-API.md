# G02c-T-001 — 로그인 API와 HS256 토큰 발급

**담당:** (가져간 사람) · **목표:** G-02c · **에픽:** RQ-23 로그인 · **브랜치:** `백엔드-G02c-T-001-로그인-API` · **스프린트:** S1 · **선행:** G02a-T-002

**만드는 곳 → PR 보내는 곳:** `feature/G-02c` → 같은 곳 · **커밋:** 제목 `[G02c-T-001] 무엇을 하는지`, 본문 끝 `스토리: G-02c` · PR을 합칠 때의 커밋 메시지 끝에 `refs #일감번호`(Redmine) — `깃허브_운영_규칙.md`(저장소 맨 위) 4 · 6절

> 초안이다(G-02 세부명세와 함께 씀). 스토리 명세가 Ready가 되면 담당이 가져가고 Redmine 일감을 연다.

## [배경]
정본은 스토리 명세 `docs/spec/G-02_Login.md` "규칙"이다. 이 태스크에 닿는 것:

- `POST /auth/login` 본문 `{ username, password }` — 빠지면 400 · 맞으면 200 `{ access_token, token_type: "Bearer", expires_in }`
- 없는 아이디와 틀린 비밀번호는 같은 401 `AUTH_FAILED`(본문 글자까지 같다) · 없는 아이디도 가짜 해시와 비교한다
- 토큰은 JWT HS256 — `sub` · `iat` · `exp`(+`auth_token_minutes`분). 서명 비밀 키는 `JWT_SECRET`(로컬은 G-01의 공통 비밀 파일 `.env.secrets`)
- `X-Client-Ip`가 없는 요청은 400 `INVALID_PARAM`이다. 시험은 게이트웨이를 거쳐 부른다(경로는 G02a-T-004)
- `JWT_SECRET`은 32바이트 이상이어야 한다. 짧으면 기동할 때 멈추게 한다(HS256은 256비트보다 짧은 키를 받지 않는다)
- `JWT_SECRET` 문자열의 UTF-8 바이트를 그대로 HMAC 키로 쓴다. 16진수로 보여도 풀지 않는다(게이트웨이 · 시험 코드와 같게)
- `auth_audit`에 `LOGIN_OK` · `LOGIN_FAIL`(`username`은 앞 64자로 자른다) · 응답에 비밀번호 · 해시를 싣지 않는다
- 서명할 때 알고리즘을 HS256으로 적어 준다. 키 길이로 고르게 두면 64바이트 키에서 HS512가 된다

## [목표]
가입한 계정으로 로그인하면 토큰을 받고, 틀리면 어느 쪽이 틀렸는지 드러나지 않는다.

## [수용 기준]
- [ ] `test_auth_login_returns_token`
- [ ] `test_auth_wrong_password_is_401`
- [ ] `test_auth_unknown_user_looks_same_as_wrong_password`
- [ ] `test_auth_password_never_in_response`
- [ ] 그 테스트가 만드는 쪽을 깨면 실패하는 것을 한 번 봤다
- [ ] 내 단위 테스트 통과
- [ ] 자동 검사 통과

## [제약]
- 수정 허용: `services/auth/` · `tests/acceptance/auth/`
- 큰 명세(스키마 · 토픽 · 알림 필드 · 권한)는 고치지 않는다. 고쳐야 하면 스토리 명세의 정하지 못한 것에 적는다
- 인수조건은 고치지 않는다. 틀려 보이면 스토리 담당에게
- 이틀 안에 끝나는 크기다. 넘을 것 같으면 쪼갠다

## [확인 명령]
```
(빌드는 Gradle 멀티 모듈이다. 명령은 저장소가 만들어진 뒤 적는다. 인수조건은 `docker compose --profile test run --rm test pytest -k <이름>`으로 돌린다. 돌릴 테스트:)
test_auth_login_returns_token
test_auth_wrong_password_is_401
test_auth_unknown_user_looks_same_as_wrong_password
test_auth_password_never_in_response
```
