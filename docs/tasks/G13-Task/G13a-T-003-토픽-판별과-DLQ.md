# G13a-T-003 — 토픽으로 로그 소스 가리기와 DLQ 확인

**담당:** 이원구 · **목표:** G-13a · **에픽:** RQ-2 AWS WAF 로그 수집 · **브랜치:** `feature/G-13a-collect-waf`(스토리 브랜치) · **스프린트:** (계획 회의에 맞춰 적기) · **선행:** G13a-T-002 · G04b-T-001 · G04b-T-002

**커밋하는 곳:** 스토리 브랜치에 바로 커밋한다 — 태스크 브랜치 · 태스크 PR은 만들지 않는다(ADR-158) · **커밋:** 제목 `[G13a-T-003] 무엇을 하는지`(번호는 스토리마다 001부터), 본문 끝 `스토리: G-13a` · `refs #일감번호`(Redmine 태스크 일감) — `깃허브_운영_규칙.md` 4 · 6절

> 초안이다. G-04b의 DLQ 갈래에 aws_waf를 잇는다.

## [배경]
정본은 스토리 명세 `docs/spec/G-13_CollectWaf.md`다. 이 태스크에 닿는 것:

- 정규화는 읽은 토픽으로 로그 소스를 정한다. 헤더와 메시지 키는 붙어 있어도 보지 않는다
- 다른 로그 소스의 본문은 정규화 전 DLQ로 간다. JSON이면 `MISSING_REQUIRED`, JSON이 아니면 `PARSE_ERROR`다
- `@timestamp`나 `host`를 만들 수 없으면 `MISSING_REQUIRED`다
- DLQ의 메시지 키는 로그 소스 값(aws_waf)이다. 정규화 토픽에는 넣지 않는다
- 정규화 전 DLQ의 이름은 `logs.dlq.pre-normalize`다([02-2 토픽](../../spec/02-2_Topics.md)에 정해져 있다. G-01 담당 황인찬)

## [목표]
헤더 · 키와 상관없이 토픽대로 로그 소스를 정하고, 잘못 들어온 본문은 사유와 함께 DLQ에 남긴다.

## [수용 기준]
- [ ] `test_collect_topic_sets_source`
- [ ] `test_collect_wrong_topic_body_goes_to_dlq`
- [ ] 그 테스트가 만드는 쪽을 깨면 실패하는 것을 한 번 봤다
- [ ] 내 단위 테스트 통과
- [ ] 올리기 전에 로컬에서 같은 검사 통과(자동 검사는 스토리 PR에서 돈다)

## [제약]
- 수정 허용: `collect/nifi/` · `tests/acceptance/`
- 큰 명세(스키마 · 토픽 · 알림 필드 · 권한)는 고치지 않는다. 고쳐야 하면 스토리 명세의 정하지 못한 것에 적는다
- 인수조건은 고치지 않는다. 틀려 보이면 스토리 담당에게
- 이틀 안에 끝나는 크기다. 넘을 것 같으면 쪼갠다

## [확인 명령]
```
(빌드 도구가 정해지면 명령을 적는다. 돌릴 테스트:)
test_collect_topic_sets_source
test_collect_wrong_topic_body_goes_to_dlq
```
