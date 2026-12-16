# G06a-T-003 — 결측 필드 처리 (on_missing)

**담당:** 손인선 · **목표:** G-06a · **에픽:** RQ-12 탐지 규칙 DB 저장 · **브랜치:** `feature/G-06a-detect-engine`(스토리 브랜치) · **스프린트:** S? · 1~2일 · **선행:** T-002(조건 평가기)

**커밋하는 곳:** 스토리 브랜치에 바로 커밋한다 — 태스크 브랜치 · 태스크 PR은 만들지 않는다(ADR-158) · **커밋:** 제목 `[T-003] 결측 필드 처리(on_missing)`, 본문 끝 `스토리: G-06a` · `refs #일감번호`(Redmine 태스크 일감) — `깃허브_운영_규칙.md`(저장소 맨 위) 4 · 6절

## [배경]
(`docs/spec/G-06_DetectEngine.md` "조건과 그룹 키" · "실패와 DLQ" + ADR on_missing 결정)
- 규칙이 쓰는 값이 이벤트에 없으면 그 규칙 행의 `on_missing`을 따른다.
- (ADR) `on_missing` 허용값은 **`skip`만**이고 **미지정도 `skip`**이다. 지원 안 하는 값은 **형식 틀린 규칙 행**으로 그 규칙만 제외(`error`는 보류).
- **필드 없음 = `skip`(정상 처리, 알림·DLQ 모두 없음)**. 평가 오류(타입 불일치 → DLQ)와는 **다르다**(그건 T-004).

## [목표]
조건이 보는 필드가 이벤트에 없으면 그 규칙 행의 `on_missing`(= `skip`, 미지정도 `skip`)대로 **그 규칙을 건너뛴다**. 알림도 DLQ도 만들지 않는다.

## [수용 기준]
- [ ] `test_detect_on_missing_skip` — `docs/stories/G-06a.md` 인수조건 표의 테스트
- [ ] 그 테스트가 만드는 쪽을 깨면 실패하는 것을 한 번 봤다
- [ ] 내 단위 테스트 통과(미지정→`skip` · `skip` 명시 · 지원 안 하는 값→규칙 제외)
- [ ] 자동 검사 통과

## [제약]
- 수정 허용: `spark/detect-job/src/main/scala/detect/`(결측 가드 — `ConditionEvaluator.scala` · `on_missing` 허용 값 검사 `DetectRule.scala`) · `spark/detect-job/src/test/scala/detect/DetectOnMissingSpec.scala` · `spark/build.sbt`(의존성 추가가 필요할 때만)
- `on_missing`은 **`skip`만** 구현(`error` 등은 보류)
- **평가 오류 → DLQ**는 **T-004**에서 다룬다(결측과 오류를 섞지 않는다)
- (Spark) Spark가 null 필드 값을 그대로 UDF에 넘기므로 **null 안전 처리**한다(필드 null·없음 → `skip`, 델리게이트 호출 전 가드).

## [확인 명령]
```
# 레포 루트에서 spark/로 들어가 실행한다(Windows · Linux 공통)
cd spark && sbt "detectJob / testOnly *DetectOnMissingSpec"
```
