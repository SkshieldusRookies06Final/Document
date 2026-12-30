# G06a-T-004 — 평가 오류를 정규화 후 DLQ로 (RULE_ERROR)

**담당:** 손인선 · **목표:** G-06a · **에픽:** RQ-12 탐지 규칙 DB 저장 · **브랜치:** `feature/G-06a-detect-engine`(스토리 브랜치) · **스프린트:** S? · 1~2일 · **선행:** T-002(조건 평가기)

**커밋하는 곳:** 스토리 브랜치에 바로 커밋한다 — 태스크 브랜치 · 태스크 PR은 만들지 않는다(ADR-158) · **커밋:** 제목 `[G06a-T-004] 평가 오류를 DLQ로(RULE_ERROR)`, 본문 끝 `스토리: G-06a` · `refs #일감번호`(Redmine 태스크 일감) — `깃허브_운영_규칙.md`(저장소 맨 위) 4 · 6절

## [배경]
(`docs/spec/G-06_DetectEngine.md` "실패와 DLQ" + ADR 평가 오류 결정)
- 규칙을 평가하다 오류가 나면 그 이벤트를 **정규화 후 DLQ**에 `RULE_ERROR`로 보내고 **다음 이벤트로** 넘어간다(멈추지 않는다).
- (ADR) **오류 = 필드는 있으나 타입이 안 맞음**(`contains`/`prefix`인데 문자열/목록이 아님 등) **+ 조건이 `raw`를 보는 규칙에서 `raw`가 JSON으로 읽히지 않음**. **필드 없음은 오류가 아니라 `on_missing`=skip**(T-003).
- **공통 DLQ 형식(바꾸려면 G-01·팀)**: 값 = **원본(탐지 단계는 정규화 이벤트)** + **실패한 단계(탐지)** + **사유 코드 `RULE_ERROR`** + **`detail`(실패한 규칙 번호와 까닭 — ADR-182)**, **키 = `source_type`**(cloudtrail·aws_waf·web).
- 규칙에 **안 걸린** 이벤트와 규칙 **DB 불통**은 DLQ로 보내지 않는다(후자는 경보만 — T-001).

## [목표]
조건 평가 중 오류가 나는 이벤트 — 타입이 안 맞는 값이거나, 조건이 `raw`를 보는 규칙에서 `raw`가 JSON으로 읽히지 않는 경우 — 를 정규화 후 DLQ에 `RULE_ERROR`(원본=정규화 이벤트 · 단계=탐지 · 키=`source_type`)로 보내고 다음 이벤트로 넘어가며, 같은 배치의 정상 이벤트는 계속 처리한다.

## [수용 기준]
- [ ] `test_detect_rule_error_goes_to_dlq` — `docs/stories/G-06a.md` 인수조건 표의 테스트 (타입 안 맞는 이벤트 1 + 정상 1 → DLQ 1건 `RULE_ERROR` · 정상 이벤트 알림 1건)
- [ ] 그 테스트가 만드는 쪽을 깨면 실패하는 것을 한 번 봤다
- [ ] 내 단위 테스트 통과(오류 → DLQ 형식 준수 · 다음 이벤트 계속 · **`raw`가 JSON이 아닌 이벤트 → `RULE_ERROR` DLQ 1건** · `raw` 파싱 실패를 `on_missing`으로 건너뛰지 않는다)
- [ ] 자동 검사 통과

## [제약]
- 수정 허용: `spark/detect-job/src/main/scala/detect/`(오류·사유를 출력 컬럼으로 내는 평가 `ConditionEvaluator.scala` · `alerts.new`와 DLQ 분기 `DetectJob.scala`) · `spark/detect-job/src/test/scala/detect/DetectRuleErrorSpec.scala` · `spark/build.sbt`(의존성 추가가 필요할 때만)
- DLQ 메시지 **형식은 공통 계약 준수**(원본·단계·사유 코드·`detail`·키). 형식 변경·필드 추가는 **G-01·팀** 안건
- **필드 없음(skip)**은 T-003, **DB 불통(경보)**은 T-001 — 여기서 섞지 않는다
- 여기서 보는 평가 오류는 **규칙이 필드 타입에 안 맞는 연산자를 쓴 경우**(라이브 편집 규칙 탓, 탐지에서만 드러남)와 **조건이 `raw`를 보는 규칙에서 `raw`가 JSON으로 읽히지 않는 경우**다. 뒤엣것은 이 태스크가 본다 — `raw`는 정규화가 만든 문자열 필드이고 그 **안쪽**을 엔진이 파싱하는 일이라, 이벤트 자체의 스키마·타입 오류(정규화 단계 소관 — 그쪽 DLQ)와 다르다.
- (Spark) DLQ 전송은 **UDF 안에서 하지 않는다**(부수효과 금지). UDF는 **오류·사유를 출력 컬럼으로** 내고, `foreachBatch`에서 **UDF 뒤에 `alerts.new` vs DLQ로 분기**해 쓴다.

## [확인 명령]
```
# 레포 루트에서 spark/로 들어가 실행한다(WSL2 · Linux)
cd spark && sbt "detectJob / testOnly *DetectRuleErrorSpec"
```
