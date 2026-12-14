# G02a-T-002 — 가입 API — 맞는 키로 계정 만들기

**담당:** (가져간 사람) · **목표:** G-02a · **에픽:** RQ-22 사원인증키 · **브랜치:** `백엔드-G02a-T-002-가입-API` · **스프린트:** S1 · **선행:** G02a-T-001 · G02a-T-004

**만드는 곳 → PR 보내는 곳:** `feature/G-02a` → 같은 곳 · **커밋:** 제목 `[G02a-T-002] 무엇을 하는지`, 본문 끝 `스토리: G-02a` · PR을 합칠 때의 커밋 메시지 끝에 `refs #일감번호`(Redmine) — `깃허브_운영_규칙.md`(저장소 맨 위) 4 · 6절

> 초안이다(G-02 세부명세와 함께 씀). 스토리 명세가 Ready가 되면 담당이 가져가고 Redmine 일감을 연다.

## [배경]
정본은 스토리 명세 `docs/spec/G-02_Login.md` "규칙"이다. 이 태스크에 닿는 것:

- `POST /auth/signup` 본문 `{ username, password, employee_key }` — 맞으면 201 `{ username, created_at }`
- 비밀번호는 BCrypt(강도 10)로 해시해 `users`에 둔다. 원문은 어디에도 남기지 않는다
- 같은 키로 여러 명이 가입한다
- 성공하면 `auth_audit`에 `SIGNUP_OK` 1줄
- 키는 `employee_key`의 해시와 비교한다. 틀리면 403 `FORBIDDEN` · 계정을 만들지 않는다 · `auth_audit`에 `SIGNUP_BAD_KEY` 1줄(ADR 21)
- 성공할 때 `signup_attempts`를 0으로 되돌리는 것은 G02b-T-002가 한다
- 시험은 시험 컨테이너가 게이트웨이를 거쳐 부른다(경로는 G02a-T-004). 시험마다 다른 `X-Forwarded-For`를 넣는다
- `X-Client-Ip`가 없는 요청은 400 `INVALID_PARAM`이다
- 아이디 · 비밀번호의 형식 검사와 그 400은 G02b-T-001이 더한다. 이 태스크는 형식을 보지 않는다
- 감사 기록의 `username`은 앞 64자로 잘라 넣는다
- 나머지 거절 규칙(400 · 429)과 틀린 횟수 세기는 G02b 태스크가 더한다

## [목표]
맞는 사원인증키로 가입하면 계정이 생긴다.

## [수용 기준]
- [ ] `test_auth_signup_with_valid_key_creates_user`
- [ ] `test_auth_signup_same_key_allows_second_user`
- [ ] `test_auth_password_stored_as_hash`
- [ ] `test_auth_signup_wrong_key_is_403`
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
test_auth_signup_with_valid_key_creates_user
test_auth_signup_same_key_allows_second_user
test_auth_password_stored_as_hash
test_auth_signup_wrong_key_is_403
```
