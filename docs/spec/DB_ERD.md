# DB 테이블 관계도 (ERD)

## 한눈에
- **무엇** — PostgreSQL 17의 DB 하나에 스키마 다섯으로 나눠 두는 테이블 14개의 열과 관계를 그린 그림이다.
- **정본** — 열 · 타입 · 제약의 정본은 스토리 명세의 SQL이다. 이 문서와 다르면 명세가 맞다([테이블과 정본](#테이블과-정본)).
- **문서 상태** — 필수 범위의 테이블은 다 정해졌다. 고도화(G-20 · G-31)에서 열이 더해질 수 있다([정하지 못한 것](#정하지-못한-것)).
- **검수할 때 볼 것** — 외래 키 4개와 값으로만 잇는 관계 8개가 맞는지, 맡은 테이블의 열이 명세의 SQL과 같은지 본다.

## 그림 읽는 법
| 표시 | 뜻 |
|---|---|
| 실선 | 외래 키. DB가 지킨다 |
| 점선 | 값으로만 잇는 관계. 외래 키가 없어 DB가 지키지 않는다 |
| 세로 막대 · 갈래 | 하나인 쪽 · 여럿인 쪽 |
| `→ users` | `users.username`의 값을 담는 열. 외래 키가 없다 |
| `PK` · `UK` · `FK` | 기본 키 · 고유 제약 · 외래 키 |
| 회색 점선 테두리 | 스키마. 테두리 위에 스키마 이름과 역할을 적었다(ADR-173) |
| `NULL` | 비어도 되는 열. 표시가 없으면 NOT NULL이다 |

## 탐지 · 알림 · 대응 · 검증 데이터
![탐지 규칙 · 알림 · 대응 · 검증 데이터 테이블 7개의 관계도 — detect · report · alert 스키마](DB_ERD_alert.svg)

## 로그인 · 데이터 보강
이 테이블 7개 사이에는 관계가 없다.

![로그인과 데이터 보강 테이블 7개의 열 — auth · enrich 스키마](DB_ERD_auth.svg)

## 외래 키를 두지 않은 관계
| 열 | 가리키는 것 | 알아 둘 것 |
|---|---|---|
| `alerts.rule_id` | `detect_rules.id` | 규칙 행이 없으면 화면에 규칙 이름 대신 `rule_id`를 싣는다(ADR-152) |
| `alerts.matched_rules` | `detect_rules.id` | 걸린 규칙의 목록이다. 항목마다 `rule_id`에 규칙 번호를 담는다(알림 명세 [걸린 규칙 목록](02-3_Alert.md#걸린-규칙-목록)) |
| `ground_truth.expected_rules` | `detect_rules.id` | 저장할 때 보고·검증 서비스가 규칙이 있는지 본다(G-14) |
| `blocked_ips.response_id` | `responses.id` | 대응 기록 테이블이 더 늦게 만들어진다. 사람이 넣은 행은 비어 있다(G-01) |
| `alerts.assignee_id` | `users.username` | 사용자 테이블은 인증 서비스가 맡는다. NEW에서는 비어 있다 |
| `alert_history.changed_by` | `users.username` | 알림 처리 작업이 쓴 줄은 `SYSTEM`이다 |
| `responses.executed_by` | `users.username` | 대응을 실행한 요원이다 |
| `ground_truth.written_by` | `users.username` | 게이트웨이가 붙인 `X-User-Id`다 |

## 테이블과 정본
파일은 모두 `data/postgres-init/`에 둔다. 차례는 G-01 [PostgreSQL 스키마 — 초기화 파일과 차례](G-01_Skeleton.md#postgresql-스키마--초기화-파일과-차례)에 있다.

| 파일 | 스키마 | 테이블 | 정본 |
|---|---|---|---|
| `00_schemas.sql` | 다섯 모두 | 없음(스키마만 만든다) | 기본 설계서 [테이블의 주인](02_DevSpec.md#테이블의-주인) |
| `01_detect_rules.sql` | `detect` | `detect_rules` | G-01 [테이블 정의](G-01_Skeleton.md#테이블-정의) |
| `02_enrichment.sql` | `enrich` | `assets` · `geoip` | G-01 [테이블 정의](G-01_Skeleton.md#테이블-정의) |
| `02_enrichment.sql` | `alert` | `blocked_ips` | G-01 [테이블 정의](G-01_Skeleton.md#테이블-정의) |
| `03_auth_schema.sh` | `auth` | `users` · `employee_key` · `signup_attempts` · `auth_audit` | G-02 [테이블 정의](G-02_Login.md#테이블-정의) |
| `03_auth_schema.sh` | `auth` | `users`의 `fail_count` · `locked_until` | G-01 [테이블 정의](G-01_Skeleton.md#테이블-정의) |
| `03_auth_schema.sh` | `auth` | `login_unknown_attempts` | G-22 [없는 아이디의 실패 수](G-22_Accounts.md#없는-아이디의-실패-수) |
| `04_alerts.sql` | `alert` | `alerts` · `alert_history` | 알림 명세 [알림 테이블](02-3_Alert.md#알림-테이블-alert-table) · G-07 [스키마 파일](G-07_AlertFeed.md#스키마-파일) |
| `05_ground_truth.sql` | `report` | `ground_truth` | G-01 [테이블 정의](G-01_Skeleton.md#테이블-정의) · G-14 [`ground_truth` 테이블](G-14_GroundTruthLog.md#ground_truth-테이블) |
| `06_responses.sql` | `alert` | `responses` · `blocked_accounts` | G-01 [테이블 정의](G-01_Skeleton.md#테이블-정의) |

- CHECK 제약과 색인은 그림에 다 싣지 않았다. 위 정본에서 본다.
- 그림은 테이블을 스키마마다 점선 테두리로 묶었다. 테이블 이름에는 스키마를 붙이지 않았다. 외래 키 4개는 모두 `alert` 스키마 안에 있다.
- 테이블마다의 스키마 · 역할 · 주인은 기본 설계서 [테이블의 주인](02_DevSpec.md#테이블의-주인)에 있다(ADR-172 · ADR-173).
- 계정마다의 권한은 G-01 [서비스마다의 DB 계정](G-01_Skeleton.md#서비스마다의-db-계정)에 있다.
- 명세의 SQL을 바꾸면 이 그림도 같은 커밋에서 맞춘다.

## 정하지 못한 것
- **차단 계정 목록의 끝나는 시각** — G-31 담당이 정한다(고도화). 두기로 하면 `blocked_accounts`에 열이 더해진다. 그때까지 위 그림대로 둔다.
- **알림 그룹핑의 열** — G-20 담당이 정한다(고도화). 넣으면 `alerts`에 `alert_key` 등의 열과 부분 고유 색인이 더해진다. 그때까지 두지 않는다.
- **거절한 검증 데이터 요청을 남기는 테이블** — 필요하면 계획 회의에서 정한다(G-14). 그때까지 지표로 건수만 본다.
