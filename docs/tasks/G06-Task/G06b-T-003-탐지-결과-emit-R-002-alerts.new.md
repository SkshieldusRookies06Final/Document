# G06b-T-003 — 탐지 결과 emit (R-002 · alerts.new)

**담당:** 손인선 · **목표:** G-06b · **에픽:** RQ-11 단일 이벤트 탐지 엔진 · **브랜치:** `feature/G-06b-detect-engine`(스토리 브랜치) · **스프린트:** S? · 2일 · **선행:** B-T-002(detection_id 계산)

**커밋하는 곳:** 스토리 브랜치에 바로 커밋한다 — 태스크 브랜치 · 태스크 PR은 만들지 않는다(ADR-158) · **커밋:** 제목 `[G06b-T-003] 탐지 결과 emit(R-002)`, 본문 끝 `스토리: G-06b` · `refs #일감번호`(Redmine 태스크 일감) — `깃허브_운영_규칙.md`(저장소 맨 위) 4 · 6절

## [배경]
(`docs/spec/G-06_DetectEngine.md` · `02-2_Topics.md` · `02-3_Alert.md` + G-16 R-002)
- **탐지 결과 1건**을 `alerts.new`에 쓴다(걸린 규칙이 여럿이어도 1건). **메시지 키 = 대표 규칙 번호 + 그룹 키 값.**
- 탐지 결과 필드: `detection_id`(B-T-002) · 대표 `rule_id`·`priority`·`group`(B-T-001) · `matched_rules[]`(B-T-001) · `source_type` · `occurred_at`(근거 이벤트 `@timestamp`) · `detected_at`(쓰기 직전).
- 선택 필드 `http_method` · `url_path` · `url_query`는 aws_waf 한 건 규칙에서만 근거 이벤트의 값을 옮긴다. 이벤트에 없으면 싣지 않는다(ADR-167 · 알림 명세 02-3). `url_query`는 민감한 파라미터의 값만 `***`로 가린다(결정 기록 `../../adr/G-06_DetectEngine.md`).
- **R-002 루트 계정 사용**: cloudtrail · 행위 계정 종류가 Root · 그룹 키 AWS 계정 · **P1**. 걸린 이벤트 → 알림 1건.
- **그룹 키 필드 값이 이벤트에 없으면 빈 값**으로 싣는다(팀 결정 D-03).
- 위험 등급은 **대표 규칙(탐지 규칙 테이블) 값을 그대로** `priority`에 싣는다. 근거 이벤트의 **로그 소스 값**을 싣고 **근거 이벤트 식별자는 싣지 않는다**.

## [목표]
대표 규칙·`detection_id`·`matched_rules`를 담은 **탐지 결과 1건**을 `alerts.new`에 쓰되, **메시지 키 = 대표 규칙 번호 + 그룹 키 값**, R-002는 **P1·cloudtrail**, **그룹 키 값이 없으면 빈 값**으로 유지한다.

## [수용 기준]
- [ ] `test_detect_r002_root_use_alerts` — R-002 걸린 cloudtrail 이벤트 1건 → 알림 1건 · P1 · 로그 소스 값 cloudtrail · `detection_id` 16진수 64자
- [ ] `test_detect_blank_group_value_is_kept` — 그룹 키 필드(AWS 계정)가 빈 R-002 이벤트 2건 → 탐지 결과 2건 · 둘 다 그룹 키 값이 빈 값
- [ ] 그 테스트들이 만드는 쪽을 깨면 실패하는 것을 한 번 봤다
- [ ] 내 단위 테스트 통과(탐지 결과 1건 · 메시지 키=대표 규칙 번호+그룹 키 · 빈 그룹 키 값 유지 · priority=대표 규칙 값 · 로그 소스 값 실림 · 근거 식별자 미포함)
- [ ] 자동 검사 통과

## [제약]
- 수정 허용: `spark/detect-job/src/main/scala/detect/`(`alerts.new` emit `DetectJob.scala` · B-T-001의 `MatchedRules.scala` · B-T-002의 `DetectionId.scala`) · `spark/detect-job/src/test/scala/detect/DetectEmitSpec.scala` · `detected_at`을 UDF 밖으로 옮기며 바뀌는 기존 테스트 `DetectRuleErrorSpec.scala` · `DetectMatchedRulesSpec.scala` · `spark/build.sbt`(의존성 추가가 필요할 때만)
- **무상태 emit** — 탐지 쪽에서 자체 중복 제거를 하지 않는다. **중복 제거는 G-07**(B-T-004에서 엔드투엔드 검증)
- `matched_rules`·대표는 **B-T-001**, `detection_id`는 **B-T-002** — 여기서 다시 만들지 않고 가져다 쓴다
- 탐지 결과에 `rule_name` · `title`을 싣지 않는다(ADR-152). 규칙 이름은 알림 서비스가 응답에서 붙인다
- (Spark) `detected_at`(쓰기 직전 시각)은 **평가 UDF 밖에서** 붙인다(UDF는 순수·결정적 유지).

## [확인 명령]
```
# 레포 루트에서 spark/로 들어가 실행한다(WSL2 · Linux)
cd spark && sbt "detectJob / testOnly *DetectEmitSpec"
```
