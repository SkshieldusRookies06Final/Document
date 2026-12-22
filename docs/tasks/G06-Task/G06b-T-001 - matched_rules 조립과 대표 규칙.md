# G06b-T-001 — matched_rules 조립과 대표 규칙

**담당:** 손인선 · **목표:** G-06b · **에픽:** RQ-11 단일 이벤트 탐지 엔진 · **브랜치:** `feature/G-06b-detect-engine`(스토리 브랜치) · **스프린트:** S? · 1~2일 · **선행:** G-06a 완료(걸린 규칙 수집본)

**커밋하는 곳:** 스토리 브랜치에 바로 커밋한다 — 태스크 브랜치 · 태스크 PR은 만들지 않는다(ADR-158) · **커밋:** 제목 `[G06b-T-001] matched_rules 조립과 대표 규칙`, 본문 끝 `스토리: G-06b` · `refs #일감번호`(Redmine 태스크 일감) — `깃허브_운영_규칙.md`(저장소 맨 위) 4 · 6절

## [배경]
(`docs/spec/G-06_DetectEngine.md` "탐지 결과와 탐지 결과 식별자" · "조건과 그룹 키" + ADR-130 · ADR 정렬 결정)
- G-06a가 넘긴 **"걸린 규칙 수집본"**(`event_id` + 걸린 규칙들의 `{rule_id, priority, group}`)을 받아 **`matched_rules` 배열**로 조립한다.
- 배열 **항목 = `{rule_id, priority, group}`**(ADR-130). **`rule_name`은 넣지 않는다**(이름은 알림 응답에서 `rule_id`로 붙인다 — ADR-152).
- **정렬 = 위험 등급 내림차순(P1 > P2 > P3) → 동률이면 `rule_id` 오름차순.** 이 2단 정렬이 **결정성**을 준다. **enum 타입은 쓰지 않는다**(정렬 정의로 충분).
- **맨 앞 = 대표 규칙** → 탐지 결과의 상위 `rule_id` · `priority` · `group`을 **대표 값**으로 채운다.
- 한 이벤트가 단건 규칙 여럿에 걸려도 **탐지 결과는 1건**(멀티 라벨을 배열로 보존).

## [목표]
걸린 규칙 수집본을 `{rule_id, priority, group}` 항목의 `matched_rules`로 조립하고, **위험 등급 내림차순 → `rule_id` 오름차순**으로 정렬해 **맨 앞을 대표 규칙**으로 삼아 상위 `rule_id`·`priority`·`group`을 채운다.

## [수용 기준]
- [ ] `test_detect_multi_rule_one_alert_array` — `docs/stories/G-06b.md` 인수조건 표의 테스트 (R-002(P1)과 시험용 단건 규칙(P2) 둘에 걸린 이벤트 1건 → 탐지 결과 1건 · `matched_rules` 2항목 · 맨 앞 R-002 · `rule_id` R-002 · `priority` P1)
- [ ] 그 테스트가 만드는 쪽을 깨면 실패하는 것을 한 번 봤다
- [ ] 내 단위 테스트 통과(항목 `{rule_id·priority·group}` · 정렬 위험등급↓→rule_id↑ · 대표=맨 앞 · 상위 필드=대표 값 · 이벤트당 1건)
- [ ] 자동 검사 통과

## [제약]
- 수정 허용: `spark/detect-job/src/main/scala/detect/`(이 태스크가 두는 `MatchedRules.scala` — 조립·2단 정렬·대표 선정) · `spark/detect-job/src/test/scala/detect/DetectMatchedRulesSpec.scala` · `spark/detect-job/src/test/scala/detect/DetectRuleLoadSpec.scala` · `spark/detect-job/src/test/scala/detect/DetectRuleErrorSpec.scala`(`group` 모양을 `{그룹 키 필드: 값}`으로 맞추며 G-06a 테스트의 `group` 확인 줄만 바꾼다 — 2026-12-22) · `spark/build.sbt`(의존성 추가가 필요할 때만)
- `group`은 `{그룹 키 필드: 값}` 객체다(02-3 예시 `{"cloud_account": "123456789012"}`). 2026-12-22까지의 G-06a 구현은 `{"name", "value"}`였다 — 이 태스크에서 맞춘다.
- 항목에 **`rule_name`을 넣지 않는다**. 정렬에 **enum 타입을 쓰지 않는다**(정렬 정의로 결정성 확보)
- **`detection_id` 계산은 B-T-002**, **`alerts.new` emit은 B-T-003** — 여기서 하지 않는다
- **중복 제거는 G-07**(알림 쪽) — 이 태스크 범위 아님

## [확인 명령]
```
# 레포 루트에서 spark/로 들어가 실행한다(WSL2 · Linux)
cd spark && sbt "detectJob / testOnly *DetectMatchedRulesSpec"
```
