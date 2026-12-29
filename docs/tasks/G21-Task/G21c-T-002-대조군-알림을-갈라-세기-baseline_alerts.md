# G21c-T-002 — 대조군 알림을 갈라 세기(`baseline_alerts`)

**담당:** (가져간 사람) · **목표:** G-21c · **에픽:** RQ-28 탐지 성능 평가 · **브랜치:** `feature/G-21c-score`(스토리 브랜치) · **스프린트:** S? (1일) · **선행:** G21c-T-001

**커밋하는 곳:** 스토리 브랜치에 바로 커밋한다 — 태스크 브랜치 · 태스크 PR은 만들지 않는다(ADR-158) · **커밋:** 제목 `[G21c-T-002] 대조군 알림을 baseline_alerts로 가른다`, 본문 끝 `스토리: G-21c` · `refs #일감번호`(Redmine 태스크 일감) — `깃허브_운영_규칙.md`(저장소 맨 위) 4 · 6절

## [배경]
정본은 스토리 명세 `docs/spec/G-21_Score.md`다("따로 세는 것" · "실행을 가르는 법"). G21c-T-001이 세운 오탐 · 미판정 위에 대조군을 갈라낸다.

- **대조군** — 비교용 정상 로그(공격이 아닌 기록). G-15가 리플레이로 넣고 검증 데이터에는 적지 않는다. 그래서 대조군에서 울린 알림은 어느 줄과도 맞지 않는다.
- **대조군 알림 수(`baseline_alerts`)** — 대조군에서 울린 알림의 수. **판정과 상관없이** 센다. `undecided` · `false_alerts`에는 넣지 않는다.
- 대조군 알림을 따로 세는 이유: 그대로 두면 판정 전에는 `undecided`로 부풀고 요원이 오탐으로 누르면 `false_alerts`로 샌다. G-15는 규칙별로 세어 적기를 말하고, 이 응답은 합계만 싣는다.
- **대조군인지 가르는 법** — 알림의 그룹 키 값(`alerts.group_key`의 값)으로 가른다. 둘 가운데 하나라도 맞으면 대조군이다.

| 값 | 대조군인가 | 왜 |
|---|---|---|
| 행위 계정이 `replay-ctrl-`로 시작 | 대조군 | 리플레이가 실행마다 대조군 행위 계정에 붙이는 접두사 |
| AWS 계정 번호가 `98`로 시작 | 대조군 | 리플레이가 실행마다 정하는 대조군 계정 앞자리 |
| 행위 계정이 `replay-atk-`로 시작 · 계정 번호가 `99`로 시작 | 아니다(공격 실행) | 같은 G-15 합의의 공격 쪽 값 |
| 그 밖(실제 팀 계정 · 실제 주소) | 아니다 | |

- 두 값을 다 보는 까닭: 루트 계정 사용 규칙(R-002)처럼 알림에 계정 번호만 실리는 규칙이 있어, 행위 계정 접두사만 보면 놓친다. `report_service` 계정의 알림 뷰(`alert.report_alerts_v`) SELECT만으로 가를 수 있다(ADR-175).
- **한계** — 그룹 키가 출발지인 R-102는 접두사로 갈리지 않는다(원본 출발지를 그대로 쓴다). 지금 대조군 189건에는 R-102 알림이 0건이라 실제 문제는 없다(G-15). 이 태스크는 R-102를 따로 가리는 장치를 만들지 않는다.
- **G-23 전 옛 이벤트의 알림** — 다시 읽은 옛 이벤트가 만든 알림은 **별도 예외 없이 `undecided`로 둔다**(2026-12-14 결정). 이것을 가리는 코드를 만들지 않는다. G-23이 닫히면 더 생기지 않고, 이미 남은 것은 요원이 종결한다.

## [목표]
어느 줄과도 맞지 않는 알림 가운데 대조군의 그룹 키 값을 가진 것을 `baseline_alerts`로 따로 세고, `undecided` · `false_alerts`에서 뺀다.

## [수용 기준]
- [ ] 닫는 인수조건 없음 — 이 태스크가 닫는 행은 없다. 스토리 명세 "정하지 못한 것"의 "보는 행이 없는 응답 값"이 이것이고, 아래 단위 테스트로 본다(행을 더할지는 계획 회의에서 정한다)
- [ ] 내 단위 테스트 통과(`replay-ctrl-` 접두사 · 계정 앞자리 `98` · 접두사가 값의 앞에 있어야 한다 · 공격 쪽 값은 대조군이 아니다 · 판정과 상관없이 센다 · `dev` · `demo` 지연 줄에 맞는 알림의 처리)
  - `test_gt_baseline_alert_by_actor_prefix` — 그룹 키 값이 `replay-ctrl-alice`인 알림 둘(하나는 오탐 종결, 하나는 `NEW`) → `baseline_alerts 2` · `false_alerts 0` · `undecided 0`
  - `test_gt_baseline_alert_by_account_prefix` — 그룹 키 값이 `981234567890`인 알림 하나(오탐 종결) → `baseline_alerts 1` · `false_alerts 0`
  - `test_gt_baseline_prefix_must_lead` — 값 가운데에 `replay-ctrl-`이 들어간 알림(`i-am-replay-ctrl-x`)은 대조군이 아니다
  - `test_gt_attack_prefix_is_not_baseline` — `replay-atk-` · `99`로 시작하는 그룹 키의 알림은 판정대로 `false_alerts` · `undecided`에 든다
  - `test_gt_late_demo_row_alert_is_not_baseline` — 지연 기록인 `demo` 줄에만 맞을 알림을 오탐으로 종결하면 `false_alerts 1`이고 `baseline_alerts`는 늘지 않는다(정탐으로 종결하면 어느 값에도 들지 않는다)
- [ ] 그 테스트가 만드는 쪽을 깨면 실패하는 것을 한 번 봤다
- [ ] 자동 검사 통과

## [제약]
- 수정 허용: `services/report/`(`baseline_alerts` 분리) · `tests/acceptance/report/` — 확정 레포 `SkshieldusRookies06Final/Backend`
- **대조군 값은 상수 한 곳에 둔다** — 접두사 둘(`replay-ctrl-` · `replay-atk-`)과 계정 앞자리 둘(`98` · `99`)을 이름 있는 상수로 모은다. 값은 G-15가 정하고 2026-12-14 합의의 제안값이다 — 바뀌면 이 상수만 고친다. 스토리 명세에 값이 바뀌었다는 말이 오면 스토리 담당에게 확인한다.
- **가르는 순서에 기대지 않는다.** `false_alerts` · `undecided`를 센 뒤 빼는 방식이 아니라, 어느 줄과도 맞지 않는 알림을 **먼저 대조군과 그 밖으로 나누고** 그 밖에서 판정으로 센다. 빼는 방식은 `baseline_alerts`에 든 알림이 `undecided`에도 남는 실수를 부른다.
- 기준은 **알림의 그룹 키 값**이다. 검증 데이터 줄의 `target`이나 `expected_rules`로 가르지 않는다 — 대조군은 검증 데이터에 없어서 줄 쪽에는 아무 표시도 없다.
- `group_key`는 JSONB 객체다. 값 하나(문자열)를 꺼내 접두사를 본다. 값이 비어 있으면 대조군이 아니다(가린 필드가 빈 값으로 들어온 경우 — G-06 한계).
- **R-102를 따로 가리는 장치를 만들지 않는다.** 그룹 키가 출발지라 접두사로 갈리지 않는 것을 아는 한계이고, 지금 대조군에 R-102 알림이 0건이다. 이 주석을 코드 옆에 남겨 다음 사람이 "빠뜨렸다"고 고치지 않게 한다.
- **옛 이벤트 알림을 가리는 예외를 만들지 않는다.** 그 알림은 그대로 `undecided`에 선다.
- 401 · 400 · 응답 모양은 G21a-T-002 · G21d-T-001이 닫는다. 이 태스크는 열두 칸의 값 하나(`baseline_alerts`)를 채운다.
- 큰 명세(스키마 · 토픽 · 알림 필드 · 권한)는 고치지 않는다. 고쳐야 하면 스토리 명세의 정하지 못한 것에 적는다
- 인수조건은 고치지 않는다. 틀려 보이면 스토리 담당에게
- 이틀 안에 끝나는 크기다. 넘을 것 같으면 쪼갠다

## [확인 명령]
```
(빌드는 레포 루트에서 `./gradlew :services:report:test`. 닫는 인수조건이 없어 아래 단위 테스트로 본다 — 컴포즈 파일이 있는 자리에서 `docker compose --profile test run --rm test pytest -k <이름>`으로 돌린다. 돌릴 테스트:)
test_gt_baseline_alert_by_actor_prefix
test_gt_baseline_alert_by_account_prefix
test_gt_baseline_prefix_must_lead
test_gt_attack_prefix_is_not_baseline
test_gt_late_demo_row_alert_is_not_baseline
```
