# G06a-T-002 — 조건 평가기 (연산자 equal·in·contains·prefix + 권한 항목 검사)

**담당:** 손인선 · **목표:** G-06a · **에픽:** RQ-12 탐지 규칙 DB 저장 · **브랜치:** `feature/G-06a-detect-engine`(스토리 브랜치) · **스프린트:** S? · 2일 · **선행:** T-001(규칙 로딩)

**커밋하는 곳:** 스토리 브랜치에 바로 커밋한다 — 태스크 브랜치 · 태스크 PR은 만들지 않는다(ADR-158) · **커밋:** 제목 `[T-002] 조건 평가기`, 본문 끝 `스토리: G-06a` · `refs #일감번호`(Redmine 태스크 일감) — `깃허브_운영_규칙.md`(저장소 맨 위) 4 · 6절

## [배경]
(`docs/spec/G-06_DetectEngine.md` "조건과 그룹 키" · "탐지 결과와 탐지 결과 식별자" + ADR 연산자 결정)
- 조건이 여러 줄이면 **전부 맞아야 일치**다(AND). '하나라도 맞으면'(OR) · '아니다'(NOT)는 지원하지 않는다.
- 같은 필드의 값이 여럿 가운데 하나인 경우는 `in`으로 적는다.
- 목록 값 필드(걸린 규칙 표시 `rule_labels`)를 위한 연산자를 하나 둔다 — 목록 가운데 하나라도 적어 둔 **앞부분으로 시작하면 일치**(`prefix`).
- (ADR) 값 하나용 연산자는 `equal` · `in` · `contains` 셋을 구현한다(나머지 둘은 보류). 목록용은 `prefix`. 여기에 더해 **원본 `raw`를 JSON으로 파싱해 같은 `ipPermissions` 항목 안에서 CIDR과 관리 포트를 함께 검사하는 범용 항목 검사 연산자**를 하나 둔다(R-001 대응 · 2026-12-14 협의 답변 B안 — R-001 전용 분기가 아니고, 관리 포트는 G-16의 `detect_r001_ports`를 그대로 참조하고, `items[]`가 없으면 `requestParameters` 아래 `fromPort` · `toPort` · `ipProtocol` · `cidrIp`를 항목 하나로 보는 옛 호출 방식도 같은 검사로 처리한다).
- **`raw` 안쪽 경로로 꺼낸 값에 `equal`을 거는 비교**를 둔다 — R-004는 `raw.requestParameters.policyArn`을 꺼내 `equal`로 **정확히 같은지**만 본다(`contains`로 보면 `AdministratorAccess-Amplify` 같은 비슷한 이름에도 걸린다 — G-16 · 2026-12-14 협의 답변).
- 규칙은 자기 `source_types`의 이벤트만 본다(cloudtrail · aws_waf · web).
- **구현 언어 Scala(Java 금지 — 팀 결정 D-12).**
- **멀티 라벨 기반**: 이 평가기는 **(규칙 × 이벤트) 한 쌍이 맞는지 보는 per-rule 매처**다. 엔진(T-001 루프)이 **이벤트마다 모든 규칙에 대어 볼 때 호출**되며, **처음 맞은 규칙에서 멈추지 않는다.** 걸린 규칙을 모아 `matched_rules`·대표 규칙으로 만드는 것은 **G-06b**.

## [목표]
`condition` JSON을 해석해 값 하나용 `equal`·`in`·`contains`와 목록용 `prefix`, 원본 `raw`의 **중첩 경로로 꺼낸 값에 `equal`**(R-004의 `policyArn`), 그리고 원본 `raw`의 같은 `ipPermissions` 항목 안에서 CIDR과 관리 포트를 함께 검사하는 범용 항목 검사 연산자로 (규칙, 이벤트) 한 쌍의 일치 여부를 판정하고(여러 줄은 전부 AND), 규칙의 `source_types`로 먼저 걸러 대상 이벤트만 본다.

## [수용 기준]
- [ ] `test_detect_condition_requires_all_lines` · `test_detect_list_operator_matches_prefix` — `docs/stories/G-06a.md` 인수조건 표의 테스트
- [ ] 그 테스트가 만드는 쪽을 깨면 실패하는 것을 한 번 봤다
- [ ] 내 단위 테스트 통과(`equal`·`in`·`contains`·`prefix` 각각 · 여러 줄 AND · `source_types` 거르기 · 권한 항목 검사 — 같은 항목이면 일치 · 항목이 다르면 불일치 · 옛 호출 방식도 같은 검사 · **`raw` 경로 `equal` — `requestParameters.policyArn`이 같은 값이면 일치 · `AdministratorAccess-Amplify`처럼 비슷한 이름이면 불일치 · `raw`가 JSON으로 읽히지 않으면 평가 오류로 넘김**)
- [ ] 자동 검사 통과

## [제약]
- 수정 허용: `spark/detect-job/src/main/scala/detect/`(조건 평가 `ConditionEvaluator.scala` · 연산자 델리게이트) · `spark/detect-job/src/test/scala/detect/DetectConditionSpec.scala` · `spark/build.sbt`(의존성 추가가 필요할 때만)
- 연산자는 `equal`·`in`·`contains`·`prefix`, 권한 항목 검사 연산자 하나, `raw` 중첩 경로 `equal` 하나만 구현한다. **보류한 값 하나용 2개는 구현하지 않는다**
- 이 태스크는 **per-rule 매처(일치 여부 판정)**까지다. **모든 규칙에 대어 보는 루프·걸린 규칙 수집**은 T-001, `matched_rules` 배열 조립·대표 규칙은 **G-06b** — 여기서 하지 않는다
- `on_missing`(조건 필드가 없을 때)은 **T-003**, 평가 오류→DLQ는 **T-004**에서 다룬다
- (구현) 평가는 **per-row UDF 인터프리터(연산자 델리게이트)**로 한다(ADR). 성능 병목이 측정되면 표현식 컴파일로 이주.
- (Spark) 평가 UDF는 **순수·결정적**이어야 한다(랜덤·외부 상태·현재시각 금지 — 재시도 안전). `detected_at` 등 시각은 UDF 밖(emit)에서 붙인다.
- (Spark) UDF 반환은 **복합 타입**(걸린 규칙별 `{rule_id, priority, group}` 배열 + 오류·사유)으로 스키마를 정의한다.

## [확인 명령]
```
# 레포 루트에서 spark/로 들어가 실행한다(Windows · Linux 공통)
cd spark && sbt "detectJob / testOnly *DetectConditionSpec"
```
