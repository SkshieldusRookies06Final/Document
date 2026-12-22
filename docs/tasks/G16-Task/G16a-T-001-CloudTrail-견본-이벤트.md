# G16a-T-001 — CloudTrail 견본 이벤트 — R-001 · R-004의 인수조건과 개발 테스트용

**담당:** (가져간 사람) · **목표:** G-16a · **에픽:** RQ-11 단일 이벤트 탐지 · **브랜치:** `feature/G-16a-cloudtrail-rules`(스토리 브랜치) · **스프린트:** S? (R3) · **선행:** 없음

**커밋하는 곳:** 스토리 브랜치에 바로 커밋한다 — 태스크 브랜치 · 태스크 PR은 만들지 않는다(ADR-158) · **커밋:** 제목 `[G16a-T-001] 무엇을 하는지`, 본문 끝 `스토리: G-16a` · `refs #일감번호`(Redmine 태스크 일감) — `깃허브_운영_규칙.md`(저장소 맨 위) 4 · 6절

> 스토리 명세는 Ready다. 가져간 사람이 담당 칸을 채우고 Redmine 일감을 연다.

## [배경]
정본은 스토리 명세 `docs/spec/G-16_CloudTrailRules.md`다. 이 태스크에 닿는 것:

- 인수조건의 Given은 정규화된 cloudtrail 이벤트다. 이벤트 스키마(`02-1_EventSchema.md`)의 필드와 원본(`raw`)을 함께 담는다
- 필드는 G-04의 "cloudtrail 원본을 이벤트 필드로 옮기기"를 따른다. 행위 계정은 `user`(역할을 빌린 기록은 세션 이름까지 든 `arn` 그대로), 포트는 `dst_port`다. 원본 `raw`는 CloudTrail 기록 한 건의 모양이다
- R-001은 원본의 권한 항목(`requestParameters.ipPermissions.items[]`)을 본다. 권한 항목 없이 `requestParameters` 바로 아래에 포트 · 대역을 둔 옛 호출 방식도 있다([규칙](../../spec/G-16_CloudTrailRules.md#규칙))
- R-004는 원본의 `requestParameters.policyArn`을 본다
- 견본마다 행위 계정을 서로 다르게 둔다(알림 수와 대상을 세기 위해)
- 인수조건용 R-001 견본 6건(이벤트 이름은 모두 `AuthorizeSecurityGroupIngress`):

| 견본 | 쓰는 행 | 기대 |
|---|---|---|
| 권한 항목 방식 · 포트 22 · `0.0.0.0/0` | `test_detect_r001_admin_port_open_to_world_alerts` | 알림 |
| 옛 호출 방식 · 포트 22 · `0.0.0.0/0` | 위와 같다 | 알림 |
| 권한 항목 방식 · 포트 `collect_port`(5140) · `0.0.0.0/0` | 위와 같다 | 알림 |
| 포트 443 · `0.0.0.0/0` | `test_detect_r001_web_port_no_alert` | 없음 |
| 한 권한 항목에 포트 22 · 사설 대역 | `test_detect_r001_private_cidr_no_alert` | 없음 |
| 한 호출에 권한 항목 둘: 포트 22 · 사설 대역 / 포트 443 · `0.0.0.0/0` | 위와 같다 | 없음 |

- 인수조건용 R-004 견본 6건:

| 견본 | 쓰는 행 | 기대 |
|---|---|---|
| `AttachUserPolicy` · `detect_admin_policy` | `test_detect_r004_admin_policy_attached_alerts` | 알림 |
| `AttachRolePolicy` · `detect_admin_policy` | 위와 같다 | 알림 |
| `AttachGroupPolicy` · `detect_admin_policy` | 위와 같다 | 알림 |
| `AttachUserPolicy` · 읽기 전용 정책 | `test_detect_r004_readonly_or_detach_no_alert` | 없음 |
| `DetachUserPolicy` · `detect_admin_policy` | 위와 같다 | 없음 |
| `AttachUserPolicy` · `arn:aws:iam::aws:policy/AdministratorAccess-Amplify` | 위와 같다 | 없음 |

- 개발 테스트용 R-001 견본([테스트](../../spec/G-16_CloudTrailRules.md#테스트) — 새 인수조건 행은 두지 않는다):

| 견본 | 기대 |
|---|---|
| 포트 22 · `::/0`(IPv6 전체 개방) | 알림 |
| 포트 범위가 관리 포트와 겹침(예: 20~25 · `0.0.0.0/0`) | 알림 |
| 포트 범위가 관리 포트와 안 겹침(예: 8000~8100 · `0.0.0.0/0`) | 없음 |
| 모든 프로토콜(`-1`) · `0.0.0.0/0` | 알림(포트를 보지 않는다) |
| 모든 프로토콜(`-1`) · 사설 대역 | 없음 |
| ICMP 항목 · `0.0.0.0/0`(타입 · 코드가 22처럼 보여도) | 없음 |
| ICMPv6 항목 · `::/0` | 없음 |
| 포트 5141 · `0.0.0.0/0` · 포트 5142 · `0.0.0.0/0` | 알림 각 1건 |

- 값은 이름으로 맞춘다: `detect_r001_ports`(22 · 3389 · 3306 · 5432 · 6379 · 9092 · 9200 · 5140 · 5141 · 5142) · `detect_admin_policy`(`arn:aws:iam::aws:policy/AdministratorAccess`) — [정해진 값](../../spec/G-16_CloudTrailRules.md#정해진-값)
- 견본은 계정 ID · 접근 키 같은 실제 값 대신 만든 값을 쓴다. 실제 클라우드 기록에서 옮기면 계정 ID와 키를 가린다
- 이 태스크는 G-06의 조건 JSON을 기다리지 않는다. 견본은 이벤트 모양만 따르기 때문이다
- 견본은 `spark/detect-job/src/test/resources/samples/cloudtrail/`에 둔다(Ready 확인 때 정함 — Backend 스토리 브랜치에 커밋하고 detect-job 시험이 클래스패스로 읽는다. G16b-T-001 · G25b-T-001도 같은 폴더에 둔다)

## [목표]
R-001 · R-004의 인수조건 다섯 행과 개발 테스트가 쓸 cloudtrail 견본 이벤트가 이벤트 스키마와 G-04의 필드대로 준비돼 있다.

## [수용 기준]
- [ ] 인수조건 행이 없다 — 이 태스크가 닫는 행은 없다. G16a-T-002 · T-003의 행이 이 견본을 쓴다
- [ ] 인수조건용 견본 12건(R-001 6 · R-004 6)과 개발 테스트용 R-001 견본 9건이 있다
- [ ] 견본마다 이벤트 스키마의 필수 8개 필드가 있고, `user` · `dst_port` 등이 G-04의 옮기기 표와 맞는다(스토리 담당이 리뷰에서 대조)
- [ ] 실제 계정 ID · 접근 키가 견본에 없다
- [ ] 올리기 전에 로컬에서 같은 검사 통과(자동 검사는 스토리 PR에서 돈다)

## [제약]
- 수정 허용: 견본 파일 `spark/detect-job/src/test/resources/samples/cloudtrail/g16a-*`(견본 NDJSON 셋과 기대 결과 JSON 하나 — Ready 확인 때 확정)
- 큰 명세(스키마 · 토픽 · 알림 필드 · 권한)와 다른 담당의 엔진(G-06 · G-25)은 고치지 않는다. 고쳐야 하면 그 담당에게 말하고 스토리 명세의 정하지 못한 것에 적는다
- 인수조건은 고치지 않는다. 틀려 보이면 스토리 담당에게
- 이틀 안에 끝나는 크기다. 넘을 것 같으면 쪼갠다

## [확인 명령]
```
(이 태스크의 행은 없다. 견본과 표를 리뷰에서 대조한다)
```
