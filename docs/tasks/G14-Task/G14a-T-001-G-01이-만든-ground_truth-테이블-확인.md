# G14a-T-001 — G-01이 만든 `ground_truth` 테이블 확인

**담당:** (가져간 사람) · **목표:** G-14a · **에픽:** RQ-27 검증 데이터 기록 · **브랜치:** `feature/G-14a-ground-truth-log`(스토리 브랜치) · **스프린트:** S? · 1일 · **선행:** G-01의 초기화 파일 `05_ground_truth.sql`(S1)

**커밋하는 곳:** 스토리 브랜치에 바로 커밋한다 — 태스크 브랜치 · 태스크 PR은 만들지 않는다(ADR-158) · **커밋:** 제목 `[G14a-T-001] ground_truth 테이블 확인`, 본문 끝 `스토리: G-14a` · `refs #일감번호`(Redmine 태스크 일감) — `깃허브_운영_규칙.md`(저장소 맨 위) 4 · 6절

## [배경]
(`docs/spec/G-14_GroundTruthLog.md` "`ground_truth` 테이블" · "DB 계정이 닿는 테이블" · "검증 데이터 한 줄의 칸" + G-01 "테이블 정의" + ADR)
- 검증 데이터 테이블 `ground_truth`는 **G-01이 초기화 폴더의 `05_ground_truth.sql`로 만든다**(G-01 「초기화 파일」 · 「테이블 정의」). 검증 데이터는 PostgreSQL에 두고 **지우지 않으며** 매일의 백업 · 복원에 들어간다.
- 2026-12-14에 **한 곳에서만 만든다**로 정리했다 — G-01과 이 스토리가 둘 다 만들면 `CREATE TABLE IF NOT EXISTS`라 먼저 돈 쪽이 이기고 나머지가 조용히 무시된다. 본보기는 `04_alerts.sql`이다(G07a-T-001이 만들고 G-01이 그 파일을 읽는다).
- 그래서 이 태스크는 **테이블을 새로 만들지 않는다.** G-01 SQL이 G-14가 정한 칸 · 제약 · 색인과 같은지 확인하고, 어긋난 곳은 **G-01 담당(황인찬님)에게 정정을 요청**한다.
- 칸은 열둘이다 — `id` + 받는 여덟 칸 + 서버가 채우는 세 칸.

| 칸 | 타입 | 제약 |
|---|---|---|
| `id` | 자동 증가 정수(`bigserial`) | PK |
| `started_at` · `ended_at` | `timestamptz` | NOT NULL · `started_at <= ended_at` |
| `tool` | text | NOT NULL · `replay` · `gotestwaf` · `manual`만 |
| `purpose` | text | NOT NULL · `eval` · `dev` · `demo`만 |
| `technique` | text | NOT NULL |
| `target` | text | NOT NULL |
| `expected_rules` | text 배열 | NOT NULL · `cardinality(expected_rules) >= 1` |
| `source_dataset` | text | 비어도 된다(NULL) · `tool = 'replay'`이면 NOT NULL |
| `written_by` | text | NOT NULL |
| `written_at` | `timestamptz` | NOT NULL · 기본값은 PostgreSQL의 지금 시각 |
| `is_late` | boolean | NOT NULL |

- 색인은 `ix_ground_truth_range (started_at, ended_at)` 하나다(G-01).
- (ADR) `written_at`은 **서비스 파드의 시계가 아니라 PostgreSQL의 시계**로 찍는다. 기준 시계를 하나로 모으려는 것이다.
- 보고·검증 서비스의 DB 계정 `report_service`는 `ground_truth`에 **쓰기 · 읽기**, 탐지 규칙 테이블(`detect_rules`)의 `id` · `name` 두 열에 **읽기만** 갖는다([서비스마다의 DB 계정](../../spec/G-01_Skeleton.md#서비스마다의-db-계정)에 이미 반영).

**`purpose` 허용 값.** `eval` · `dev` · `demo`다. G-01 명세의 `05_ground_truth.sql`도 2026-12-15에 이 값으로 맞췄다(ADR-166). 실제 파일의 CHECK가 다르면 `eval` 줄이 DB 제약에 막혀 `500`이 난다.

## [목표]
G-01의 `05_ground_truth.sql`이 만드는 `ground_truth`가 위 열두 칸 · 제약 셋 · 색인과 같은지 확인하고, 다른 곳이 있으면 G-01 담당에게 정정을 요청한다. `report_service` 계정의 권한(`ground_truth` 쓰기 · 읽기, `detect_rules` 읽기)도 확인한다.

## [수용 기준]
- [ ] G-01의 `05_ground_truth.sql`이 만드는 테이블이 칸 열둘 · 타입과 맞다(위 표)
- [ ] 제약 셋이 있다 — `started_at <= ended_at` · `tool <> 'replay' OR source_dataset IS NOT NULL` · `cardinality(expected_rules) >= 1`
- [ ] 색인 `ix_ground_truth_range (started_at, ended_at)`가 있다
- [ ] `purpose` CHECK 값이 `eval` · `dev` · `demo`다(ADR-166)
- [ ] `report_service`가 `ground_truth`에 INSERT · SELECT, `detect_rules`의 `id` · `name` 두 열에 SELECT를 갖는다([서비스마다의 DB 계정](../../spec/G-01_Skeleton.md#서비스마다의-db-계정))
- [ ] 파일이 `IF NOT EXISTS` · `ADD COLUMN IF NOT EXISTS`로 쓰여 다시 돌아도 결과가 같다
- [ ] 닫는 인수조건 없음 — G14a-T-002가 이 테이블로 `test_gt_add_row_is_stored` 등을 닫는다
- [ ] 자동 검사 통과

## [제약]
- 수정 허용: `services/report/src/test/`(스키마 확인 시험) — 확정 레포 `SkshieldusRookies06Final/Backend`의 `services/report/`. **`data/postgres-init/05_ground_truth.sql`은 확인만 하고 고치지 않는다**(파일 소유는 G-01 — 정정은 황인찬님께 요청)
- **테이블을 만드는 마이그레이션을 이 스토리에 두지 않는다.** G-01의 초기화 파일 하나가 정본이다(둘이 만들면 `IF NOT EXISTS`라 먼저 돈 쪽이 이기고 나머지가 조용히 무시된다)
- 값이 어긋나면 **G-01 파일을 직접 고치지 않고** G-01 담당에게 요청한다(파일 소유가 G-01). 이 저장소에서 `05_ground_truth.sql`을 만지는 사람은 G-01 담당 하나다
- `is_late`는 보통 칸이다. 생성 칸(GENERATED)으로 바꾸지 않는다. 계산은 G14a-T-002가 INSERT 문에서 한다
- 허용 값 제약은 CHECK로 둔다. PostgreSQL enum 타입은 쓰지 않는다(값을 더할 때 마이그레이션이 무거워진다 — G-06 ADR과 같은 까닭)
- PostgreSQL을 매일 복원하므로 스키마 적용은 **다시 돌아도 결과가 같아야** 한다
- 고치거나 지우는 권한(UPDATE · DELETE)은 서비스 DB 계정에 주지 않는다. 검증 데이터는 지우지 않는다
- 거절한 요청을 남기는 테이블은 만들지 않는다(스토리 명세 정하지 못한 것)

## [확인 명령]
```
# 컴포즈 파일이 있는 자리에서(infra/docker-compose.yml이면 -f infra/docker-compose.yml) — 초기화 파일은 data/postgres-init/05_ground_truth.sql(G-01 소유, 컨테이너 첫 기동 때 이름 차례로 돈다)
docker compose up -d postgres
docker compose exec postgres psql -c '\d+ ground_truth'   # 칸·타입·제약·색인
docker compose exec postgres psql -c '\dp ground_truth'   # report_service 권한
# 스키마 확인 시험(서비스 모듈) — Windows는 .\gradlew.bat
./gradlew :services:report:test --tests "*GroundTruth*"
```
