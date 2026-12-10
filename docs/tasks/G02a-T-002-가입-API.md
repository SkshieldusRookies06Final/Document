# G02a-T-002 — 가입 API — 맞는 키로 계정 만들기

**담당:** (가져간 사람) · **목표:** G-02a · **에픽:** RQ-22 사원인증키 · **브랜치:** `백엔드-G02a-T-002-가입-API` · **스프린트:** S1 · **선행:** G02a-T-001

**만드는 곳 → PR 보내는 곳:** `feature/G-02a` → 같은 곳 · **커밋:** 제목 `[G02a-T-002] 무엇을 하는지`, 본문 끝 `스토리: G-02a` · PR을 합칠 때의 커밋 메시지 끝에 `refs #일감번호`(Redmine) — `깃허브_운영_규칙.md`(저장소 맨 위) 4 · 6절

> 초안이다(G-02 세부명세와 함께 씀). 스토리 명세가 접수되면 담당이 가져가고 Redmine 일감을 연다.

## [배경]
정본은 스토리 명세 `docs/spec/G-02_Login.md` "규칙"이다. 이 태스크에 닿는 것:

- `POST /auth/signup` 본문 `{ username, password, employee_key }` — 맞으면 201 `{ username, created_at }`
- 비밀번호는 BCrypt(강도 10)로 해시해 `users`에 둔다. 원문은 어디에도 남기지 않는다
- 같은 키로 여러 명이 가입한다
- 성공하면 `auth_audit`에 `SIGNUP_OK` 1줄 · 그 주소의 `signup_attempts`를 0으로
- 거절 규칙(400 · 403 · 429)은 G02b 태스크가 더한다

## [목표]
맞는 사원인증키로 가입하면 계정이 생긴다.

## [수용 기준]
- [ ] `test_auth_signup_with_valid_key_creates_user`
- [ ] `test_auth_signup_same_key_allows_second_user`
- [ ] `test_auth_password_stored_as_hash`
- [ ] 그 테스트가 만드는 쪽을 깨면 실패하는 것을 한 번 봤다
- [ ] 내 단위 테스트 통과
- [ ] 자동 검사 통과

## [제약]
- 수정 허용: (코드 저장소의 폴더 구조가 정해지면 접수 때 적는다 — `check-scope.mjs`가 이 줄의 백틱 경로를 읽는다)
- 큰 명세(스키마 · 토픽 · 알림 필드 · 권한)는 고치지 않는다. 고쳐야 하면 스토리 명세의 정하지 못한 것에 적는다
- 인수조건은 고치지 않는다. 틀려 보이면 스토리 담당에게
- 이틀 안에 끝나는 크기다. 넘을 것 같으면 쪼갠다

## [확인 명령]
```
(빌드 도구가 정해지면 명령을 적는다. 돌릴 테스트:)
test_auth_signup_with_valid_key_creates_user
test_auth_signup_same_key_allows_second_user
test_auth_password_stored_as_hash
```
