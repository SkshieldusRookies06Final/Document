# G-22 틀린 비밀번호가 이어지면 계정이 잠긴다
> 트리: 하위 · 상위: 02_DevSpec.md — 이 문서는 기본 설계서(`02_DevSpec.md`) 아래의 스토리 명세다. 기본 설계서가 정한 것을 따르고, 새로 정하지 않는다.
스토리 담당: 윤동호(12/09 스토리 분배) · 파트: 백엔드 파트 · 프론트 파트 · 릴리즈 R3 · 우선순위 필수 · 인수조건: 초안 5행 · 에픽: RQ-23 로그인 · 관련 RQ: RQ-9

**한눈에**

- 하는 일: 틀린 비밀번호가 `auth_fail_limit`번 이어진 계정을 `auth_lock_minutes`분 동안 잠근다. 없는 아이디도 똑같이 잠근다.
- 맡는 서비스: 인증 서비스. 새 엔드포인트는 없고 `POST /auth/login`(G-02)의 동작에 잠금을 더한다.
- 문서 상태: 모든 절을 채운 초안이다(담당 확인 전). 태스크는 셋이다(`../stories/G-22.md`).
- 검수할 때 볼 것:
  - 가입 · 사원인증키 · 비밀번호 조건이 G-02에만 있고 여기와 겹치지 않는가.
  - 잠금(423)으로 아이디가 있는지 드러나지 않는가([없는 아이디의 실패 수](#없는-아이디의-실패-수)).
  - 정하지 못한 것 한 줄의 정하는 사람이 맞는가.

[이 기능이 하는 일](#이-기능이-하는-일)과 [테스트](#테스트)는 이 스토리를 고른 계획 회의에서 팀이 같이 읽고 확정한다. 확정한 뒤에 바꿔야 하면 정하지 못한 것에 적고 계획 회의에서 정한다.

참고 초안은 `docs/drafts/02-10_Auth.md`다. 옛 내용이 남아 있으니 그대로 옮기지 않는다. 다르면 이 문서가 맞다.

- 초안에 남은 옛 내용: 관리자(admin) 역할 · `GET /users` · `POST /users` · `X-Role` · 인수조건 행 수.
- 사원인증키 가입(`POST /auth/signup`)은 초안에 없다.

## 따르는 정의의 내용
기본 설계서와 공통 명세(이벤트 스키마 · 토픽 명세 · 알림 명세)에서 이 문서가 쓰는 용어와 정의의 내용이다. 다른 문서를 찾아가지 않아도 된다. 스토리 파일(`../stories/G-22*.md`)의 "이 스토리를 만드는 데 필요한 것"을 모았다. 정본과 다르면 정본이 맞다.

**용어.**

| 용어 | 뜻 | 쓰는 스토리 |
|---|---|---|
| 게이트웨이 · 서비스 | 게이트웨이(Spring Cloud)는 화면의 요청을 받아 맡은 서비스로 보낸다. 인증 서비스는 가입 · 로그인 · 토큰 발급 · `GET /auth/me` · 감사 기록을 맡는다 | G-22 |
| 관제 요원(analyst) | 시스템의 역할은 관제 요원 하나뿐이다. 관리자(admin) 역할은 없다 | G-22 |
| 사원인증키 | 계정을 만들 자격이 있는지 확인하는 값. 팀 공용 하나다. 계정은 사원인증키 가입으로 만든다. 로그인할 때는 묻지 않는다 | G-22 |

**지켜야 하는 정의.** 이 문서 [이 기능이 하는 일](#이-기능이-하는-일)에 있는 것은 뺐다.

| 무엇 | 내용 | 정본 | 쓰는 스토리 |
|---|---|---|---|
| `POST /auth/login` | 로그인하고 토큰을 받는다. 성공 200. 인증 서비스가 맡는다. 잠금만을 위한 엔드포인트는 없다 | 기본 설계서 [API 목록](02_DevSpec.md#api-목록) · G-02 스토리 명세 [엔드포인트](G-02_Login.md#엔드포인트) | G-22 |
| 423 `ACCOUNT_LOCKED` | 연속 실패로 잠김. 잠긴 동안은 맞는 비밀번호에도 낸다 | 기본 설계서 [오류 코드](02_DevSpec.md#오류-코드-err) · 스토리 명세 머리 | G-22 |
| 401 `AUTH_FAILED` | 로그인 실패(잠기기 전의 틀린 비밀번호) | 기본 설계서 [오류 코드](02_DevSpec.md#오류-코드-err) | G-22 |
| 오류 응답 형식 | `{ "code": "...", "message": "..." }`. API는 오류 코드 표의 코드만 쓴다 | 기본 설계서 [공통 기본값](02_DevSpec.md#공통-기본값) · [오류 코드](02_DevSpec.md#오류-코드-err) | G-22 |
| 로그인 실패 수 | PostgreSQL 사용자 행에 두고 지우지 않는다. 없는 아이디의 실패 수는 테이블 `login_unknown_attempts`에 둔다. Redis는 NiFi 정규화의 데이터 보강 캐시 말고는 쓰지 않으므로 실패 수를 두지 않는다 | 기본 설계서 [PostgreSQL에 두는 것](02_DevSpec.md#postgresql에-두는-것) · [구성요소와 버전](02_DevSpec.md#구성요소와-버전) | G-22 |
| 잠금을 푸는 길 | 계정을 없애거나 잠금을 푸는 화면은 없다. 필요하면 팀원이 DB에서 직접 한다 | 기본 설계서 [행위자 행렬에 붙는 것](02_DevSpec.md#행위자-행렬에-붙는-것) | G-22 |
| TH-1 | 관제 화면 계정 무차별 대입을 연속 실패 잠금(로그인)으로 막는다 | 기본 설계서 [위협 모델](02_DevSpec.md#위협-모델) | G-22 |
| 숫자 · 시각 | 임계값 · 주기 · 상한은 이름을 붙여 적고 같은 이름은 값이 하나다. 시각은 UTC · ISO 8601 | 기본 설계서 [공통 기본값](02_DevSpec.md#공통-기본값) | G-22 |
| 같은 응답(RQ-23) | 비밀번호 오류와 없는 계정에 같은 응답을 준다(G-02의 `test_auth_unknown_user_looks_same_as_wrong_password`) | G-02 스토리 명세 [로그인과 응답](G-02_Login.md#로그인과-응답) | G-22 |

## 이 기능이 하는 일
**스토리.** 관제 요원의 계정은 틀린 비밀번호가 이어지면 정한 시간 동안 잠겨, 남이 비밀번호를 맞히려는 시도를 버틴다.

| 항목 | 내용 |
|---|---|
| 범위 | (맡는 서비스: 인증 서비스) 연속 실패 수 세기(PostgreSQL 사용자 행 · 없는 아이디는 `login_unknown_attempts`)와 잠금 · 잠금 풀림 |
| 범위 밖 | 가입과 사원인증키 · 비밀번호 조건(G-02) · 사용자 고치기와 지우기 · 비밀번호 재설정 · 잠금을 사람이 푸는 화면 |
| 먼저 있어야 하는 것 | G-02 |
| 지켜야 하는 정의 | [따르는 정의의 내용](#따르는-정의의-내용)의 두 표(용어 · 지켜야 하는 정의)에 내용을 그대로 적었다 |

**정해진 것.**

- 연속 실패 수는 PostgreSQL의 사용자 행에 둔다. Redis에 두지 않는다(Redis는 정규화 캐시로만 쓴다).
- 없는 아이디도 똑같이 세고 잠근다. 423이 나오는지로 아이디가 있는지 알 수 없게 한다.
- 잠금은 시간이 지나면 저절로 풀린다.
- 사람이 푸는 화면은 없다. 관리자 역할이 없다(RQ-24 — 모든 기능을 관제 요원이 한다).
- 급하면 팀원이 DB에서 직접 푼다. 시스템 안의 역할이 아니라 팀원이 시스템 밖에서 하는 일이다.
- 잠긴 계정에는 맞는 비밀번호도 받지 않는다.
- 계정은 사원인증키 가입으로 만든다. 가입 · 아이디 중복 · 비밀번호 길이는 G-02의 범위다.

**정해진 값(초기값).** 인수조건이 가리키는 이름이다. 재지 않은 값이라 만들면서 바꿀 수 있다. 바꾸면 팀에 알린다.

| 이름 | 값 |
|---|---|
| `auth_fail_limit` | 5 |
| `auth_lock_minutes` | 15 |

`auth_lock_minutes` 15는 요구사항 정의서 RQ-23의 값이다(스토리 파일의 규칙). 바꾸면 제출 문서와 달라진다. `auth_password_min`의 정의는 G-02다.

### 잠금과 RQ-23
- 제출 요구사항 RQ-23은 "비밀번호 오류와 없는 계정에 같은 응답을 준다"이다.
- RQ-23의 비고는 "계정 잠금은 기능 확장 단계에서 만든다"이다.
- 있는 계정만 잠그면 423이 나오는지로 아이디가 있는지 가려진다.
- 그래서 없는 아이디도 같은 횟수에 같은 시간 동안 잠근다. 제출 문서와 다른 점이 없다.

## 엔드포인트
해당 없음 — 새 엔드포인트가 없다. `POST /auth/login`(G-02)의 동작에 잠금을 더한다.

## 규칙
### 사용자 행의 칸
- `users`에 칸 둘을 더한다. SQL과 권한은 G-01 [테이블 정의](G-01_Skeleton.md#테이블-정의)의 "사용자의 연속 실패 수(G-22)"를 쓴다.
- 관리 계정으로 돌리는 SQL은 테이블 이름 앞에 스키마를 붙인다(`auth.users` — G-02 [테이블 정의](G-02_Login.md#테이블-정의)). G-01의 SQL은 `users`로 적혀 있어 `auth.users`로 바꿔 넣는다.
- `fail_count`는 연속으로 틀린 횟수다. 처음 값은 0이다.
- `locked_until`은 잠금이 끝나는 시각이다. 잠긴 적이 없거나 풀린 뒤에는 비어 있다.
- 인증 서비스의 DB 계정은 `users`에서 이 두 칸만 고칠 수 있다. 아이디와 비밀번호 해시는 고치지 못한다.
- 시각은 모두 PostgreSQL의 `now()`로 잰다. 인증 서비스의 시계를 쓰지 않는다.

### 로그인의 순서
G-02 [로그인](G-02_Login.md#로그인-post-authlogin)의 흐름에 2 · 4 · 5를 더하고 3을 바꾼다. 처음 걸린 곳에서 멈춘다.

| 순서 | 보는 것 | 결과 |
|---|---|---|
| 1 | 아이디나 비밀번호가 빠졌다 · `X-Client-Ip`가 없다 | 400 `INVALID_PARAM`(G-02 그대로). 실패로 세지 않는다 |
| 2 | 그 계정의 `locked_until`이 지금보다 뒤다 | 423 `ACCOUNT_LOCKED`. 비밀번호를 비교하지 않는다 |
| 3 | 없는 아이디다 | 잠겨 있으면 423 `ACCOUNT_LOCKED`. 아니면 401 `AUTH_FAILED`(G-02 그대로 — 가짜 해시와 비교)이고 실패를 하나 센다([없는 아이디의 실패 수](#없는-아이디의-실패-수)) |
| 4 | 비밀번호가 틀리다 | 401 `AUTH_FAILED`. 실패를 하나 센다([세는 법](#세는-법)) |
| 5 | 비밀번호가 맞다 | 200과 토큰. `fail_count`를 0으로, `locked_until`을 비움으로 되돌린다 |

- `auth_fail_limit`번째 틀린 요청의 응답은 401이다. 423은 그다음 요청부터다.
- 401의 본문은 G-02와 같다. 남은 횟수를 알려 주지 않는다.
- 423의 `message`에도 남은 시간과 횟수를 싣지 않는다.
- 401과 423의 본문은 있는 계정과 없는 아이디가 글자까지 같다.

### 세는 법
- 틀리면 `fail_count`를 하나 늘린다. `auth_fail_limit`에 이르면 `locked_until`을 그때부터 `auth_lock_minutes`분 뒤로 적는다.
- 잠긴 동안의 시도는 세지 않고 `locked_until`도 늘리지 않는다.
- 잠금이 지난 뒤 첫 요청은 0에서 다시 센다. 그 요청이 틀리면 `fail_count`는 1이다.
- `fail_count`는 시간이 지났다고 줄지 않는다. 0이 되는 때는 로그인 성공과 잠금이 지난 때뿐이다.
- 주소(`X-Client-Ip`)는 보지 않는다. 여러 주소에서 틀려도 계정 하나에 모아 센다.

### 동시에 온 로그인
값을 읽은 뒤 따로 쓰면 동시에 온 실패가 하나로 세어진다. 그래서 `UPDATE` 한 문장으로 세고, 잠긴 행은 조건으로 거른다.

```sql
-- 틀렸을 때. 고친 행이 0이면 그 사이에 잠긴 것이다 → 423
UPDATE users SET
  fail_count   = CASE WHEN locked_until IS NULL THEN fail_count + 1 ELSE 1 END,
  locked_until = CASE WHEN locked_until IS NULL AND fail_count + 1 >= :auth_fail_limit
                      THEN now() + make_interval(mins => :auth_lock_minutes) END
WHERE id = :id AND (locked_until IS NULL OR locked_until <= now());

-- 맞았을 때. 고친 행이 0이면 토큰을 주지 않는다 → 423
UPDATE users SET fail_count = 0, locked_until = NULL
WHERE id = :id AND (locked_until IS NULL OR locked_until <= now());
```

- 비밀번호 비교는 이 문장 앞에서 트랜잭션 밖에서 한다. BCrypt가 도는 동안 DB 연결을 잡지 않는다.
- 이 문장과 감사 기록 한 줄은 같은 트랜잭션이다. 토큰은 커밋한 뒤에 돌려준다.

### 없는 아이디의 실패 수
없는 아이디는 `users`에 행이 없다. 그래서 실패 수를 테이블 `login_unknown_attempts`에 따로 둔다. SQL은 `03_auth_schema.sh`에 더한다.

```sql
CREATE TABLE IF NOT EXISTS auth.login_unknown_attempts (
  username     varchar(20)  PRIMARY KEY,   -- auth_username_max
  fail_count   integer      NOT NULL DEFAULT 0,
  locked_until timestamptz
);
GRANT SELECT, INSERT, UPDATE ON auth.login_unknown_attempts TO auth_service;
```

로그인이 `users`에서 아이디를 찾지 못하면 이 테이블을 본다. 잠겨 있지 않으면 가짜 해시와 비교한 뒤 아래 한 문장으로 센다.

```sql
-- 고친 행이 0이면 그 사이에 잠긴 것이다 → 423
INSERT INTO login_unknown_attempts AS a (username, fail_count) VALUES (:username, 1)
ON CONFLICT (username) DO UPDATE SET
  fail_count   = CASE WHEN a.locked_until IS NULL THEN a.fail_count + 1 ELSE 1 END,
  locked_until = CASE WHEN a.locked_until IS NULL AND a.fail_count + 1 >= :auth_fail_limit
                      THEN now() + make_interval(mins => :auth_lock_minutes) END
WHERE a.locked_until IS NULL OR a.locked_until <= now();
```

- 세는 법과 잠금 시간은 있는 계정과 같다([세는 법](#세는-법)).
- 이 문장과 감사 기록 한 줄은 같은 트랜잭션이다.
- 가입할 수 없는 모양의 아이디(G-02 [가입](G-02_Login.md#가입)의 형식)는 세지 않고 늘 401이다. 그 모양의 계정은 있을 수 없고 가입 규칙은 화면에 보이므로 새로 드러나는 것이 없다.
- 2026-12-15에 PostgreSQL 17(`postgres:17-alpine`)에서 돌려 봤다. 동시에 10번 틀리면 있는 계정과 똑같이 5번만 세고 5번은 고친 행이 0이다. 잠금이 지난 뒤 첫 실패는 1이다.
- 나중에 그 아이디로 가입하면 `users`의 행만 본다. 이 테이블에 남은 행은 쓰지 않는다.
- 행은 자동으로 지우지 않는다. 쌓이면 팀원이 관리 계정으로 지운다.

### 감사 기록
- 423도 `auth_audit`에 `LOGIN_FAIL` 1줄을 남긴다. 사건의 종류를 새로 만들지 않는다.

### 손으로 풀기
급하면 팀원이 관리 계정으로 푼다. `auth_audit`의 줄은 지우지 않는다.

```sql
UPDATE auth.users SET fail_count = 0, locked_until = NULL WHERE username = '<아이디>';
```

## 예외
로그인의 나머지 예외(400 · 503)는 G-02 [예외](G-02_Login.md#예외) 그대로다.

| 상황 | 응답 (상태 코드 · 오류 코드) | 바뀌는 것 |
|---|---|---|
| 잠긴 계정이다(비밀번호가 맞아도 같다) | 423 `ACCOUNT_LOCKED` | `auth_audit`에 `LOGIN_FAIL` 1줄. `fail_count` · `locked_until`은 그대로 |
| 없는 아이디로 `auth_fail_limit`번 틀린 뒤 또 로그인한다 | 423 `ACCOUNT_LOCKED`(있는 계정과 본문이 같다) | `auth_audit`에 `LOGIN_FAIL` 1줄. `login_unknown_attempts`는 그대로 |
| 비밀번호가 틀렸다(`auth_fail_limit`번째 전) | 401 `AUTH_FAILED` | `fail_count` +1 · `LOGIN_FAIL` 1줄 |
| 비밀번호가 틀렸다(`auth_fail_limit`번째) | 401 `AUTH_FAILED` | `fail_count` +1 · `locked_until`을 적는다 · `LOGIN_FAIL` 1줄 |

틀린 비밀번호의 두 행은 없는 아이디도 같다. 고치는 곳만 `login_unknown_attempts`다.

## 화면 상태
SCR-001의 로그인 탭이다. 로딩 · 정상과 다른 에러는 G-02 [화면 상태](G-02_Login.md#화면-상태) 그대로이고 한 줄을 더한다.

| 상태 | 보이는 것 |
|---|---|
| 에러 — 423 `ACCOUNT_LOCKED` | "비밀번호를 여러 번 틀려 계정이 잠겼습니다. 잠시 뒤 다시 시도하세요" |

- 남은 시간은 보이지 않는다. 화면은 `auth_lock_minutes`의 값을 갖지 않는다.
- 아이디는 남기고 비밀번호 칸은 비운다. 로그인 버튼은 막지 않는다. 다른 계정으로 로그인할 수 있어야 한다.
- 화면을 보는 인수조건 행은 두지 않는다. 리뷰에서 시연한다(G-02와 같다).

## 결정과 이유
이 스토리의 결정과 이유는 [`../adr/G-22_Accounts.md`](../adr/G-22_Accounts.md)에 적는다.

## 테스트
인수조건은 스토리 파일(`../stories/`)에 있다(ADR-123). 다른 문서가 이 스토리의 "[테스트](#테스트)"이라고 적은 곳은 아래 스토리 파일의 인수조건 표를 뜻한다.

- 스토리 파일의 인수조건이 전부 통과해야 그 스토리가 닫힌다.
- 담당이 [예외](#예외)에 예외를 더하면 그 예외의 행을 해당 스토리 파일에 더한다.
- 행은 G-02와 같은 시험 컨테이너에서 게이트웨이를 거쳐 부른다(G-02 [테스트](G-02_Login.md#테스트)). 시험마다 계정을 새로 만든다. 없는 아이디도 시험마다 새 이름을 쓴다. 같은 이름을 되풀이해 쓰면 G-02의 `test_auth_unknown_user_looks_same_as_wrong_password`가 401 대신 423을 받는다.
- `test_auth_lock_expires`는 `auth_lock_minutes`분을 기다리지 않는다. 시험 코드가 관리 계정으로 그 계정의 `locked_until`을 1초 전으로 고친다.
- `test_auth_success_clears_fail_count`의 실패 수 2는 로그인을 두 번 틀려 만든다.

| 스토리 | 스토리 파일 | 인수조건 행 |
|---|---|---|
| G-22 틀린 비밀번호가 이어지면 계정이 잠긴다 | [`../stories/G-22.md`](../stories/G-22.md) | 5 |

## 태스크
태스크 표는 스토리 파일에 있다(ADR-123) — `../stories/G-22.md`. 태스크는 스토리 파일의 스토리 번호를 가리킨다.

## 정하지 못한 것
- **남이 일부러 잠그는 것** — 남이 아이디를 알면 일부러 틀려 그 요원을 `auth_lock_minutes`분씩 잠글 수 있다. 사람이 푸는 길이 없으므로 시연 중에 걸리면 기다리거나 DB에서 풀어야 한다.
