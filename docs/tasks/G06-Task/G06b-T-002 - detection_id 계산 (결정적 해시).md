# G06b-T-002 — detection_id 계산 (결정적 해시)

**담당:** 손인선 · **목표:** G-06b · **에픽:** RQ-11 단일 이벤트 탐지 엔진 · **브랜치:** `feature/G-06b-detect-engine`(스토리 브랜치) · **스프린트:** S? · 1일 · **선행:** B-T-001(matched_rules 조립)

**커밋하는 곳:** 스토리 브랜치에 바로 커밋한다 — 태스크 브랜치 · 태스크 PR은 만들지 않는다(ADR-158) · **커밋:** 제목 `[G06b-T-002] detection_id 계산`, 본문 끝 `스토리: G-06b` · `refs #일감번호`(Redmine 태스크 일감) — `깃허브_운영_규칙.md`(저장소 맨 위) 4 · 6절

## [배경]
(`docs/spec/G-06_DetectEngine.md` · `02-3_Alert.md` "detection_id" + ADR detection_id 바이트 형식 결정)
- `detection_id`는 **SHA-256 소문자 16진수 64자**다.
- 한 건 규칙의 입력 **바이트 형식**: `event_id` + `|` + 걸린 **`rule_id`들(번호 오름차순, `,`로 연결)**을 **UTF-8**로 이어 붙인다. 예: `"<event_id>|R-002,R-003"`.
- **룰 이름은 입력에 넣지 않는다.** 입력 길이는 가변이나 **출력은 항상 64자**.
- 같은 이벤트·같은 규칙 조합이면 **항상 같은 `detection_id`**(결정성) → G-07의 `detection_id` 고유가 중복을 거르고 ML/채점이 재현한다.
- 인수조건은 **계산식이 아니라 형식(16진수 64자)·결정성만** 본다 → 알고리즘은 본문 정의에 **고정**한다.

## [목표]
`matched_rules`의 `rule_id`들(번호 오름차순)과 근거 `event_id`로 **`event_id` + `|` + `rule_id`들(`,` 연결) → UTF-8 → SHA-256 소문자 16진수 64자**인 `detection_id`를 **결정적으로** 계산한다.

## [수용 기준]
- [ ] `test_detect_detection_id_is_deterministic` — `docs/stories/G-06b.md` 인수조건 표의 테스트 (체크포인트 비우고 다시 띄워도 같은 이벤트·규칙 조합이면 같은 `detection_id`, 다른 이벤트면 다름)
- [ ] 그 테스트가 만드는 쪽을 깨면 실패하는 것을 한 번 봤다
- [ ] 내 단위 테스트 통과(바이트 형식 고정 · `rule_id` 오름차순 정렬 · UTF-8 · 소문자 16진수 64자 · 결정성)
- [ ] 자동 검사 통과

## [제약]
- 수정 허용: `spark/detect-job/src/main/scala/detect/`(이 태스크가 두는 `DetectionId.scala` — SHA-256 계산) · `spark/detect-job/src/test/scala/detect/DetectionIdSpec.scala` · 계산 함수를 옮기며 이름이 바뀌는 기존 테스트 `DetectRuleLoadSpec.scala` · `DetectMatchedRulesSpec.scala` · `spark/build.sbt`(의존성 추가가 필요할 때만)
- 바이트 형식을 **고정**한다(`event_id` | `rule_id`들 오름차순 `,` 연결 · UTF-8 · SHA-256 소문자 hex). 룰 이름 **입력 금지**
- `matched_rules` 조립·대표는 **B-T-001**, `alerts.new` emit은 **B-T-003** — 여기서 하지 않는다
- threshold 규칙(R-101 등)의 `detection_id` 입력 형식은 **이 태스크 범위 아님**(한 건 규칙만)

## [확인 명령]
```
# 레포 루트에서 spark/로 들어가 실행한다(WSL2 · Linux)
cd spark && sbt "detectJob / testOnly *DetectionIdSpec"
```
