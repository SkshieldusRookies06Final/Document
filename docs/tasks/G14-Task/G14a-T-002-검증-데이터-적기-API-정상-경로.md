# G14a-T-002 — 검증 데이터 적기 API(정상 경로)

**담당:** (가져간 사람) · **목표:** G-14a · **에픽:** RQ-27 검증 데이터 기록 · **브랜치:** `feature/G-14a-ground-truth-log`(스토리 브랜치) · **스프린트:** S? · 2일(서비스 뼈대 포함) · **선행:** G14a-T-001 · G02d-T-001(게이트웨이 토큰 확인 · `X-User-Id`)

**커밋하는 곳:** 스토리 브랜치에 바로 커밋한다 — 태스크 브랜치 · 태스크 PR은 만들지 않는다(ADR-158) · **커밋:** 제목 `[G14a-T-002] 검증 데이터 적기 API`, 본문 끝 `스토리: G-14a` · `refs #일감번호`(Redmine 태스크 일감) — `깃허브_운영_규칙.md`(저장소 맨 위) 4 · 6절

## [배경]
(`docs/spec/G-14_GroundTruthLog.md` "요청" · "저장" · "응답" · "시작과 끝" + ADR)
- `POST /ground-truth` — analyst가 부르고 성공은 201. 게이트웨이의 `/api` 아래로 들어오고 보고·검증 서비스가 맡는다.
- 받는 칸은 여덟이다: `started_at` · `ended_at` · `tool` · `purpose` · `technique` · `target` · `expected_rules` · `source_dataset`.
- 서버가 채우는 셋:
  - `written_by` = 게이트웨이가 붙인 `X-User-Id`(서비스는 토큰을 다시 풀지 않는다 — ADR-127)
  - `written_at` = 그 줄을 저장한 **PostgreSQL의 지금 시각**
  - `is_late` = `written_at` − `ended_at` > `gt_late_entry_seconds`(600). **저장한 `written_at`으로** 판정한다
- 시각은 시간대가 붙은 ISO 8601로 받아 UTC로 저장한다. 응답의 시각도 UTC다.
- 응답 201의 본문은 저장한 줄이다 — `id` + 받은 여덟 칸 + 서버 셋.
- `tool`이 `replay`가 아닐 때 `source_dataset`이 없거나 빈 문자열이면 NULL로 저장한다.

## [목표]
보고·검증 서비스(`report_service`) 뼈대(Spring Boot · 컴포즈 · DB 연결 · `/health`)와 게이트웨이 `/ground-truth*` 경로를 올리고, 맞게 채운 한 줄을 받아 서버 칸 셋을 채워 `ground_truth`에 저장한 뒤 201 + 저장한 줄을 돌려준다. G-21 · G-27 · G-28은 이 태스크가 올린 서비스 뼈대 위에서 이어 간다.

## [수용 기준]
- [ ] `test_gt_add_row_is_stored` — `docs/stories/G-14a.md` 인수조건 표의 테스트
- [ ] `test_gt_late_row_is_flagged` — 같은 표
- [ ] `test_gt_requires_token` — 같은 표(게이트웨이를 거쳐 부른다)
- [ ] 그 테스트들이 만드는 쪽을 깨면 실패하는 것을 한 번 봤다
- [ ] 내 단위 시험 통과(응답에 `id` · 서버 셋이 있다 · 시각이 UTC · `+09:00`으로 보낸 시각이 UTC로 저장된다 · `manual`이고 데이터셋이 없는 줄이 201이고 NULL로 저장된다 · `is_late`가 599초 · 601초 경계에서 맞다)
- [ ] 자동 검사 통과

## [제약]
- 수정 허용: `services/report/`(검증 데이터 API `POST /ground-truth` · 서비스 뼈대 · `/health`) · `services/gateway/`(`/ground-truth*` 라우팅 — G-02 담당과 겹치니 PR에서 한 번 확인) · `infra/docker-compose.yml`(report 서비스 기동 · DB 연결) · `tests/acceptance/report/` — 확정 레포 `SkshieldusRookies06Final/Backend`
- **요청 모양에는 여덟 칸만 둔다.** 응답 모양과 같이 쓰지 않는다 — 요청 모양에 `writtenAt` 같은 서버 칸이 있으면 요청의 값이 그대로 저장될 수 있다(과다 바인딩).
- `written_at`에 **서비스 파드의 시계를 쓰지 않는다.** INSERT 때 DB가 채우게 한다.
- `is_late`는 **같은 INSERT 문에서** DB의 지금 시각으로 계산한다. PostgreSQL의 지금 시각은 한 트랜잭션 안에서 같은 값이라 `written_at`과 어긋나지 않는다. 서비스에서 따로 계산하지 않는다.
- 지연 기록의 경계 시험(599초 · 601초)은 시험의 시계와 DB의 시계가 조금만 달라도 흔들린다. `ended_at`을 **DB의 지금 시각에서 빼서** 만들거나, 여유를 둔 값(예: 590초 · 610초)으로 본다.
- 저장한 줄을 돌려줄 때 DB가 채운 값(`id` · `written_at` · `is_late`)을 **DB에서 받아** 응답에 싣는다. 서비스가 짐작해 채우지 않는다.
- 400 검사(검증 순서 1 ~ 8)와 503은 **G14b-T-001 · T-002**가 맡는다. 이 태스크는 맞는 줄의 경로까지다.
  - 그래서 G-14b가 닫히기 전에는 잘못된 요청이 DB 제약(NOT NULL · 허용 값)에 걸려 500이 날 수 있다. 그 사이에도 **DB 오류 내용(테이블 · 제약 이름 · SQL)을 응답에 싣지 않는다.**
- 시험이 적는 기대하는 규칙은 탐지 규칙 테이블에 있는 `R-002`다. G14b-T-002가 "없는 번호는 400"을 더해도 이 태스크의 행이 깨지지 않게 하려는 것이다.
- 게이트웨이 경로는 G02a-T-004와 같은 방식이다 — `/api`를 떼고 보내며 `X-User-Id` · `X-Client-Ip`를 지우고 다시 붙인다. 게이트웨이 설정은 G-02 담당과 겹치니 PR에서 한 번 확인받는다.

## [확인 명령]
```
# 레포 루트에서 — 빌드·단위 시험(서비스 모듈). 인수조건은 컴포즈 파일이 있는 자리에서 돈다(infra/docker-compose.yml이면 -f infra/docker-compose.yml)
./gradlew :services:report:test --tests "*GroundTruth*"   # Windows: .\gradlew.bat :services:report:test --tests "*GroundTruth*"
docker compose --profile test run --rm test pytest -k <이름>   # test_gt_add_row_is_stored · test_gt_late_row_is_flagged · test_gt_requires_token
```
