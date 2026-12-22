# G25b-T-001 — ConsoleLogin 견본 이벤트 — R-102 시험용 틀과 변형

**담당:** (가져간 사람) · **목표:** G-25b · **에픽:** RQ-14 임계치 기반 탐지 엔진(Threshold) · **브랜치:** `feature/G-25b-threshold`(스토리 브랜치) · **스프린트:** S? (R3) · **선행:** 없음

**커밋하는 곳:** 스토리 브랜치에 바로 커밋한다 — 태스크 브랜치 · 태스크 PR은 만들지 않는다(ADR-158) · **커밋:** 제목 `[G25b-T-001] 무엇을 하는지`, 본문 끝 `스토리: G-25b` · `refs #일감번호`(Redmine 태스크 일감) — `깃허브_운영_규칙.md`(저장소 맨 위) 4 · 6절

> 스토리 명세는 Ready다. 가져간 사람이 담당 칸을 채우고 Redmine 일감을 연다.

## [배경]
정본은 스토리 명세 `docs/spec/G-25_Threshold.md`의 [R-102 콘솔 로그인 실패 반복 (G-25b)](../../spec/G-25_Threshold.md#r-102-콘솔-로그인-실패-반복-g-25b)과 [건수 세기 엔진 (G-25a)](../../spec/G-25_Threshold.md#건수-세기-엔진-g-25a)이다. 이 태스크에 닿는 것:

- 견본의 모양(정규화 이벤트 + 원본 `raw`) · 보안 기준(실제 계정 ID · 접근 키를 쓰지 않는다) · 두는 곳은 [G16a-T-001](../G16-Task/G16a-T-001-CloudTrail-견본-이벤트.md)과 같다
- 콘솔 로그인 실패는 `event_name` ConsoleLogin · `action` failure다(G-04 명세 "cloudtrail 원본을 이벤트 필드로 옮기기")
  - 원본에는 `errorCode`가 없고 `errorMessage`("Failed authentication")와 `responseElements.ConsoleLogin`("Failure")이 있다
- 성공은 `responseElements.ConsoleLogin`("Success") · `action` success다
- R-102 시험은 같은 모양의 이벤트를 여러 건 쓴다. 그래서 한 건짜리 견본 틀을 두고, 시험이 `event_id` · `@timestamp` · `src_ip` · `user`만 바꿔 여러 건을 만든다(G25a-T-003과 같은 방식)
- 시각은 모두 창 하나(01:00:00.000 ~ 01:04:59.999 UTC) 안에 둔다. 창 경계를 보는 시험만 01:04:59와 01:05:00에 나눠 둔다(창 길이 `detect_r102_window_seconds` 300)
- 견본 틀:

| 틀 | 쓰는 곳 |
|---|---|
| ConsoleLogin 실패 | 인수조건 두 행 · 개발 테스트 |
| ConsoleLogin 성공 | `test_detect_r102_below_threshold_no_alert` · 개발 테스트(실패 5 → 성공 1 → 실패 5) |
| ConsoleLogin이 아닌 이벤트의 failure(예: DryRun으로 거절된 호출) | 개발 테스트 |
| 나머지 조건은 맞고 `source_type`만 cloudtrail이 아닌 이벤트 | 개발 테스트 |

- 바꿔 넣을 `src_ip` 값: IPv4(문서용 주소, 예: `192.0.2.10` · `198.51.100.20`) · IPv6 문자열 · IP가 아닌 문자열 · null · 빈 문자열 · 공백뿐

## [목표]
R-102의 인수조건과 개발 테스트가 쓸 ConsoleLogin 견본 틀이 G-04의 옮기기 규칙과 G16a-T-001의 형식대로 준비돼 있다.

## [수용 기준]
- [ ] 인수조건 행이 없다 — 이 태스크가 닫는 행은 없다. G25b-T-002의 행이 이 견본을 쓴다
- [ ] 견본 틀 넷과 `src_ip` 변형 값이 있다
- [ ] 실패 틀의 원본이 G-04의 규칙대로 failure로 옮겨지는 모양이다(`errorCode` 없음 · `responseElements.ConsoleLogin` "Failure") — 스토리 담당이 리뷰에서 대조
- [ ] 실제 계정 ID · 접근 키가 견본에 없다
- [ ] 올리기 전에 로컬에서 같은 검사 통과(자동 검사는 스토리 PR에서 돈다)

## [제약]
- 수정 허용: 견본 파일 `spark/detect-job/src/test/resources/samples/cloudtrail/g25b-*`(두는 곳은 G16a-T-001과 같다)
- 큰 명세(스키마 · 토픽 · 알림 필드 · 권한)와 다른 담당의 엔진(G-06 · G-25a) · 정규화(G-04) · 리플레이(G-15)는 고치지 않는다. 고쳐야 하면 그 담당에게 말하고 스토리 명세의 정하지 못한 것에 적는다
- 인수조건은 고치지 않는다. 틀려 보이면 스토리 담당에게
- 이틀 안에 끝나는 크기다. 넘을 것 같으면 쪼갠다

## [확인 명령]
```
(이 태스크의 행은 없다. 견본 틀을 리뷰에서 대조한다)
```
