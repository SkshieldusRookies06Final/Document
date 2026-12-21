
# G01-T-003 — PostgreSQL 테이블 4종 스키마 초기화

담당: 황인찬 · 목표: G-01 · 에픽: RQ-32 토픽 기반 파이프라인 · 브랜치: `feature/G-01-skeleton` · 스프린트: S1 · 선행: G01-T-001

만드는 곳 → PR 보내는 곳: `feature/G-01-skeleton` → `develop` · 커밋: 제목 `[G01-T-003] 무엇을 하는지`, 본문 끝 `스토리: G-01` · PR을 합칠 때의 커밋 메시지 끝에 `refs #일감번호`(Redmine) — `깃허브_운영_규칙.md` 4 · 6절

## \[배경\]

PostgreSQL 초기화 SQL을 통해 다음 테이블 4종의 스키마를 생성한다.

- 탐지 규칙
- 자산
- GeoIP
- 차단 IP 목록

초기화 SQL은 `data/postgres-init/`에 관리한다.

파일 구성:

text

```text
data/postgres-init/
├── 00_schemas.sql
├── 01_detect_rules.sql
├── 02_enrichment.sql
├── 03_auth_schema.sql
├── 04_alerts.sql
├── 05_ground_truth.sql
├── 06_responses.sql
├── 10_service_accounts.sh
└── 99_legacy_control_plane.sql
```

DB 접속 정보는 `.env` 파일로 관리하고 Docker Compose의 `env_file`을 통해 컨테이너에 전달한다.

## \[목표\]

빈 PostgreSQL 볼륨에서 초기화 SQL을 실행해 테이블 4종과 인증 서비스의 DB 접근 기반을 구성한다.

## \[수용 기준\]

- [ ]`test_ops_compose_creates_tables_and_auth_service`
- [ ]빈 PostgreSQL 볼륨에서 테이블 4종이 생성된다.
- [ ]인증 서비스 컨테이너가 준비 상태가 된다.
- [ ]DB 접속 정보가 `.env` 환경변수로 전달된다.
- [ ]그 테스트가 만드는 쪽을 깨면 실패하는 것을 한 번 봤다.
- [ ]내 단위 테스트 통과
- [ ]자동 검사 통과

## \[제약\]

- 수정 허용: `data/postgres-init/` · `SSOT/db/postgres-init/` · `Z-Login/modern-nifi/data/postgres-init/` · `nerdctl-compose.yml` · `nerdctl-compose.dev.yml` · `.env.example` (ADR-154 기준 `data/postgres-init/` 정본은 backend 레포)
- SQL 초기화 파일은 번호 순서대로 실행한다.
- 인증 서비스 DB 계정 생성은 G-02 테이블 SQL보다 앞서야 한다.
- 운영 DB 덤프는 스키마 초기화와 실행 순서를 구분한다.
- 실제 비밀번호 및 민감정보는 Git에 커밋하지 않는다.
- 테이블의 칸 타입은 담당 스토리에서 정한 내용을 따른다.
- 이틀 안에 끝나는 크기다.

## \[확인 명령\]

bash

```bash
nerdctl compose -f Z-Login/modern-nifi/data/nerdctl-compose.yml up -d postgres
nerdctl compose -f Z-Login/modern-nifi/data/nerdctl-compose.yml ps
nerdctl compose -f Z-Login/modern-nifi/data/nerdctl-compose.yml exec postgres psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "\dt *.*"
```



