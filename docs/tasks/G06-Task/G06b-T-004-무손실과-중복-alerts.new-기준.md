# G06b-T-004 — 무손실과 중복 허용 (alerts.new 기준)

**담당:** 손인선 · **목표:** G-06b · **에픽:** RQ-11 단일 이벤트 탐지 엔진 · **브랜치:** `feature/G-06b-detect-engine`(스토리 브랜치) · **스프린트:** S? · 1~2일 · **선행:** B-T-003(탐지 결과 emit)

**커밋하는 곳:** 스토리 브랜치에 바로 커밋한다 — 태스크 브랜치 · 태스크 PR은 만들지 않는다(ADR-158) · **커밋:** 제목 `[G06b-T-004] 무손실과 중복`, 본문 끝 `스토리: G-06b` · `refs #일감번호`(Redmine 태스크 일감) — `깃허브_운영_규칙.md`(저장소 맨 위) 4 · 6절

## [배경]
(`docs/spec/G-06_DetectEngine.md` 중복 제거 정리 + ADR 무손실 결정)
- 탐지는 **이벤트별 무상태**로 emit하고 **자체 중복 제거를 하지 않는다**. **중복 제거는 알림 처리(G-07)의 `detection_id` 고유 제약**이 맡는다(무손실 — 워터마크/지각 버림 없음).
- 그래서 이 태스크는 **`alerts.new`에 나가는 것까지**를 본다. DB `alerts`에 **저장 1건**인 것은 **G-07a의 `test_alert_same_detection_id_saved_once`**가 본다(탐지가 저장까지 보면 G-06b가 G-07을 기다리고 G-07a가 G-06b를 기다리는 순환이 된다 — 2026-12-14 정리).
- 같은 `event_id`가 **재전송**돼 두 번 들어오면 탐지는 두 번 다 대조해 `alerts.new`에 **2건(같은 `detection_id`)**을 쓴다. 알림 토픽에 쓴 뒤 실패해 같은 탐지 결과가 두 번 써져도 마찬가지다.
- 장애·재시작 유실은 **체크포인트**(처리 후 Kafka 오프셋 커밋)로 막는다. 체크포인트는 **PVC**에 두고 `/tmp`에 두지 않는다.

## [목표]
탐지가 **무상태로 emit**하고 체크포인트가 처리 후 오프셋을 커밋해 **유실이 없음**을 보이고, 같은 `event_id`·재시도 배치에서 **`alerts.new`에 나가는 탐지 결과의 수와 `detection_id`**가 정해진 대로임을 검증한다.

## [수용 기준]
- [ ] `test_detect_duplicate_event_alerts_once` — `event_id` 같은 R-002 이벤트 2건 → `alerts.new`에 `detection_id`가 **같은 탐지 결과 2건**
- [ ] `test_detect_duplicate_in_retried_batch_is_not_lost` — 쓰기 전 실패한 배치를 다시 돌리면 `alerts.new`에 **탐지 결과 1건**(유실 없음)
- [ ] 그 테스트들이 만드는 쪽을 깨면 실패하는 것을 한 번 봤다
- [ ] 내 단위 테스트 통과(탐지 무상태 · 체크포인트 처리 후 오프셋 커밋 · 같은 `detection_id`가 두 번 나가도 탐지 쪽에서 지우지 않음)
- [ ] 자동 검사 통과

## [제약]
- 수정 허용: `spark/detect-job/src/main/scala/detect/`(체크포인트 위치 설정 · emit `DetectJob.scala`) · `spark/detect-job/src/test/scala/detect/DetectNoLossSpec.scala` · `spark/build.sbt`(의존성 추가가 필요할 때만) — **체크포인트 PVC 마운트 경로는 `infra/` 담당이 정한다**(코드는 그 경로를 설정으로 받고 `/tmp`를 쓰지 않는다)
- **탐지 쪽에 중복 제거 로직을 만들지 않는다**(G-07 소관). **워터마크/인-스트림 dedup을 쓰지 않는다**(무손실)
- **DB 저장 1건은 이 태스크가 보지 않는다.** `alerts` 테이블에 1행인지는 G-07a의 `test_alert_same_detection_id_saved_once`가 본다(알림 1행 · 이력 1줄 · DLQ 0건). 여기서 저장까지 돌리지 않는다
- 체크포인트 **PVC** · `/tmp` 금지. "중복 지우기 상태"가 아니라 **오프셋 복구용**이다
- 같은 `detection_id`가 두 번 나가는 것은 **정상**이다. 그것을 한 번만 저장하는 것이 G-07의 `detection_id` 고유 제약이다(2026-12-14)

## [확인 명령]
```
# 레포 루트에서 spark/로 들어가 실행한다(WSL2 · Linux)
cd spark && sbt "detectJob / testOnly *DetectNoLossSpec"
```
