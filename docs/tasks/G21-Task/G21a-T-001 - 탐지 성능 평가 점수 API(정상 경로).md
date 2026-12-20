# G21a-T-001 — 탐지 성능 평가 점수 API(정상 경로) — 규칙과 대상으로 정탐 세기

**담당:** (가져간 사람) · **목표:** G-21a · **에픽:** RQ-28 탐지 성능 평가 · **브랜치:** `feature/G-21a-score`(스토리 브랜치) · **스프린트:** S? (1~2일) · **선행:** G14a-T-001 · G14a-T-002 · G07a-T-001 · G02d-T-001

**커밋하는 곳:** 스토리 브랜치에 바로 커밋한다 — 태스크 브랜치 · 태스크 PR은 만들지 않는다(ADR-158) · **커밋:** 제목 `[G21a-T-001] 점수 API 뼈대와 정탐 세기`, 본문 끝 `스토리: G-21a` · `refs #일감번호`(Redmine 태스크 일감) — `깃허브_운영_규칙.md`(저장소 맨 위) 4 · 6절

## [배경]
정본은 스토리 명세 `docs/spec/G-21_Score.md`다. 이 태스크에 닿는 것:

- **엔드포인트** — `GET /ground-truth/score`는 기간의 탐지 성능 평가 결과를 준다. 부를 수 있는 사람은 analyst이고 성공 응답은 200이다. 보고·검증 서비스가 맡고 게이트웨이의 `/api` 아래로 들어온다.
  - 역할에 따라 가르는 API는 없다 — 로그인한 요원은 모두 같은 일을 한다(`02_DevSpec.md` 688행). 그래서 이 태스크는 역할 검사를 만들지 않고, 토큰 확인은 게이트웨이(G02d-T-001)에 맡긴다.
  - 게이트웨이의 `/ground-truth*` 경로는 G14a-T-002가 더했다. `/ground-truth/score`도 그 경로로 닿으므로 **라우팅을 고치지 않는다.**
- **읽는 곳** — 알림 서비스의 API를 부르지 않고 `report_service` 계정으로 PostgreSQL을 읽는다. 알림은 테이블이 아니라 읽기 전용 뷰로 읽는다(ADR-175 · 기본 설계서 [테이블의 주인](../../spec/02_DevSpec.md#테이블의-주인)).
  - `ground_truth` — G14a-T-001이 확인한 테이블. 칸은 `id` · `started_at` · `ended_at` · `tool` · `purpose` · `technique` · `target` · `expected_rules`(text 배열) · `source_dataset` · `written_by` · `written_at` · `is_late`. 색인은 `ix_ground_truth_range (started_at, ended_at)`.
  - `alert.report_alerts_v` — 알림 뷰. `alert.alerts`를 바탕으로 알림·대응 역할(G-07 담당)이 만들고 정의를 지킨다([G-07 명세](../../spec/G-07_AlertFeed.md)). 열은 `id` · `detection_id` · `rule_id` · `source_type` · `priority` · `group_key` · `matched_rules` · `occurred_at` · `detected_at` · `status` · `verdict` 열한 개다. 이 태스크가 쓰는 열은 `occurred_at` · `group_key`(JSONB) · `matched_rules`(JSONB)다(`status` · `verdict`는 G-21c가 쓴다). 그룹 키만 열 이름이 `group_key`다(GROUP은 예약어).
  - `alert.report_alert_history_v` — 이력 뷰(`alert_id` · `from_status` · `to_status` · `changed_by` · `changed_at` 다섯 열 — 메모는 없다). `report_service`가 읽을 수 있지만 이 태스크는 쓰지 않는다 — 판정은 알림 뷰의 `verdict` · `status` 지금 값으로 본다(G21c-T-001).
- **무엇을 세는가**

| 값 | 뜻 |
|---|---|
| 넣은 공격 수(`attacks`) | 고른 기간에 드는 평가용 줄(`purpose = 'eval'`) 가운데 지연 기록이 아닌 줄의 수 |
| 정탐(`detected`) | `attacks`에 든 줄 가운데 맞는 알림이 있는 줄의 수 |
| 미탐(`missed`) | `attacks`에 든 줄 가운데 맞는 알림이 없는 줄의 수 |
| 탐지율(`detection_rate`) | `detected ÷ attacks`. 0.0 ~ 1.0 사이 소수(백분율이 아니다) |

- **맞추는 법(이 태스크는 조건 ① · ②)** — 검증 데이터 한 줄에 "맞는 알림"은 아래 셋이 다 맞는 알림이다.

| 조건 | 내용 | 이 태스크 |
|---|---|---|
| ① 규칙 | 알림의 걸린 규칙 목록(`matched_rules`)에 그 줄의 기대하는 규칙(`expected_rules`)인 항목이 있다 | 만든다 |
| ② 대상 | 그 항목의 그룹 키 값이 그 줄의 `target`과 같다 | 만든다 |
| ③ 시각 | 알림의 `occurred_at`이 그 줄의 구간(앞뒤 `gt_margin_seconds` 60초) 안에 있다 | G21b-T-001 |

- ①과 ②는 **같은 항목**으로 맞춘다. 대표 규칙(알림 뷰의 `rule_id`)만 보면 위험 등급이 더 높은 다른 규칙과 함께 걸린 공격이 미탐으로 세어진다(ADR-130).
- 맞는 알림이 무엇으로 종결됐는지는 보지 않는다. 요원이 잘못 종결해도 정탐 수는 바뀌지 않는다(`test_gt_detected_ignores_verdict`).
- 탐지 결과 한 건이 알림 한 건이므로 한 줄에 맞는 알림이 여럿일 수 있다. 하나라도 있으면 그 줄은 detected다.
- 기간에 드는 줄은 그 줄의 `started_at`이 고른 기간 안에 있는 것이다. 기간은 시작을 넣고 끝을 넣지 않는다(자세한 기간 검사 · 경계 여유는 G21d-T-001).

## [목표]
기간을 받아 `ground_truth`의 줄과 알림 뷰 `alert.report_alerts_v`의 알림을 규칙 ① · 대상 ②로 맞춰 `attacks` · `detected` · `missed` · `detection_rate`를 계산해 200으로 돌려주는 `GET /ground-truth/score`를 보고·검증 서비스에 세운다.

## [수용 기준]
- [ ] `test_gt_score_counts_detected` — `docs/stories/G-21a.md` 인수조건 표의 테스트
- [ ] `test_gt_wrong_rule_is_not_detected` — 같은 표
- [ ] `test_gt_wrong_target_is_not_detected` — 같은 표
- [ ] `test_gt_detected_ignores_verdict` — 같은 표
- [ ] 그 테스트가 만드는 쪽을 깨면 실패하는 것을 한 번 봤다
- [ ] 내 단위 테스트 통과(`+09:00`으로 받은 기간이 UTC로 바뀌어 비교된다 · 걸린 규칙이 여럿인 알림이 두 번째 항목으로 맞는다 · 그룹 키 값이 `target`과 글자 그대로 같아야 맞는다 · `detection_rate`가 0.0 ~ 1.0 사이 소수다 · `attacks`가 0일 때 0으로 나누지 않는다)
- [ ] 자동 검사 통과

## [제약]
- 수정 허용: `services/report/`(점수 API `GET /ground-truth/score`) · `tests/acceptance/report/` — 확정 레포 `SkshieldusRookies06Final/Backend`
- **이 태스크가 닫는 응답 칸은 넷뿐이다** — `attacks` · `detected` · `missed` · `detection_rate`. 나머지 여덟 칸(`start` · `end` · `false_alerts` · `late_rows` · `undecided` · `duplicate_target_rows` · `baseline_alerts` · `technique_count`)은 G21a-T-002와 G-21c가 채운다.
- **읽기 전용이다.** 이 API는 아무것도 저장하지 않는다. `INSERT` · `UPDATE` · `DELETE`를 쓰지 않고, `report_service` 계정의 권한도 읽기뿐이다.
- **알림 서비스의 API를 부르지 않는다.** 알림은 `report_service` 계정으로 알림 뷰 `alert.report_alerts_v`를 읽는다(ADR-175). `alert.alerts` 테이블을 직접 읽지 않는다 — 그 계정에는 테이블 권한이 없다. 뷰에 없는 열이 필요하면 G-07 담당에게 뷰 정의를 요청한다(이 태스크에서 뷰를 고치지 않는다).
- **판정을 조건에 넣지 않는다.** 알림 뷰의 `status` · `verdict`로 정탐을 거르지 않는다(`test_gt_detected_ignores_verdict`). 오탐 · 미판정을 세는 것은 G-21c다.
- `matched_rules`의 항목은 `rule_id` · `priority` · `group`을 가진 객체이고, `group`은 그룹 키 이름과 값 하나짜리 객체다. 값 하나를 꺼내 `target`과 **글자 그대로** 비교한다(대소문자 · 앞뒤 공백 · 정규화 없음). 그룹 키가 둘 이상인 항목을 만나면 그 규칙의 `group_by`가 하나라는 정본(G-06)과 어긋난 것이므로 스토리 담당에게 알린다.
- 기간으로 좁힌 뒤 앱에서 맞춘다. `matched_rules` · `group_key`가 JSONB라 SQL에서 규칙 · 대상 조건을 풀지 않는다. 줄은 `ix_ground_truth_range`, 알림은 뷰의 `occurred_at`으로 좁힌다(뷰를 읽어도 `alert.alerts`의 색인이 쓰인다) — `ix_alerts_list`는 `status` · `priority`가 앞이라 이 조회에 잘 듣지 않는다. 넓은 기간이 느리면 알림 담당과 색인을 의논한다(알림 테이블의 열이나 색인을 이 태스크에서 고치지 않는다).
- 시험은 DB에 직접 넣어 만든다 — 검증 데이터는 `ground_truth`에 INSERT하고, 알림은 시험 준비 계정으로 `alert.alerts` 테이블에 INSERT한다(`status`는 `NEW` — 뷰에는 넣을 수 없다). 서비스는 그것을 `report_service` 계정으로 뷰에서 읽는다. G14a-T-002의 적기 API를 거치지 않는다. 기대하는 규칙은 테이블에 있는 번호(`R-002` 등)를 쓴다.
- `purpose` 값은 `eval` · `dev` · `demo`다. G-01 명세의 CHECK도 같은 값이다(ADR-166).
- 400 검사(기간 없음 · 거꾸로 · 미래 · 형식 · 시간대)와 `detection_rate`가 `null`인 경우는 G21d-T-001이 맡는다. 401 `UNAUTHORIZED`는 게이트웨이가 돌려준다(G02d-T-001).
- 큰 명세(스키마 · 토픽 · 알림 필드 · 권한)는 고치지 않는다. 고쳐야 하면 스토리 명세의 정하지 못한 것에 적는다
- 인수조건은 고치지 않는다. 틀려 보이면 스토리 담당에게
- 이틀 안에 끝나는 크기다. 넘을 것 같으면 쪼갠다

## [확인 명령]
```
(빌드는 레포 루트에서 `./gradlew :services:report:test`(Windows `.\gradlew.bat :services:report:test`). 인수조건은 컴포즈 파일이 있는 자리에서 `docker compose --profile test run --rm test pytest -k <이름>`으로 돌린다. 돌릴 테스트:)
test_gt_score_counts_detected
test_gt_wrong_rule_is_not_detected
test_gt_wrong_target_is_not_detected
test_gt_detected_ignores_verdict
```
