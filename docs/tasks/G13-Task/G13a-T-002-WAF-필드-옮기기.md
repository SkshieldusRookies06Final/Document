# G13a-T-002 — WAF 원본을 이벤트 필드로 옮기기

**담당:** 이원구 · **목표:** G-13a · **에픽:** RQ-2 AWS WAF 로그 수집 · **브랜치:** `feature/G-13a-collect-waf`(스토리 브랜치) · **스프린트:** (계획 회의에 맞춰 적기) · **선행:** G04a-T-003 · G04a-T-004

**커밋하는 곳:** 스토리 브랜치에 바로 커밋한다 — 태스크 브랜치 · 태스크 PR은 만들지 않는다(ADR-158) · **커밋:** 제목 `[G13a-T-002] 무엇을 하는지`(번호는 스토리마다 001부터), 본문 끝 `스토리: G-13a` · `refs #일감번호`(Redmine 태스크 일감) — `깃허브_운영_규칙.md` 4 · 6절

> 초안이다. 실제 WAF 로그는 G-12가 선 뒤(12/29 이후)에 나오므로 견본으로 만든다.

## [배경]
정본은 스토리 명세 `docs/spec/G-13_CollectWaf.md`다. 이 태스크에 닿는 것:

- 로그 소스는 읽은 토픽으로 정한다(`logs.raw.waf` → aws_waf)
- `event_id`는 `source_type` + 줄바꿈 + `raw`의 SHA-256 16진수다(G04a-T-003의 것을 쓴다)
- `@timestamp` ← `timestamp`(밀리초)를 ISO 8601 UTC로 · `host` ← `webaclId`의 웹 ACL 이름(`Login-acl` — G-04 자산 표 · G-12) · `cloud_account` · `cloud_region` ← `webaclId`의 계정 · 리전
- `action` ← ALLOW는 allow, BLOCK은 deny, 그 밖은 비움 · `event_name` ← `terminatingRuleId`
- `src_ip` · `http_method` · `url_path` · `url_query` ← `httpRequest`의 `clientIp` · `httpMethod` · `uri` · `args`
- `rule_labels` ← `labels`의 `name` 목록. 세기(Count)로 걸린 표시도 남긴다
- `user_agent` ← `httpRequest.headers`에서 `name`이 `User-Agent`인 항목의 `value`(여러 개면 첫 번째, 없으면 null)
- `http_headers` ← 모든 헤더를 소문자 `이름: 값` 한 줄로 적어 `\n`으로 이어 붙인 문자열(값 안의 `\r` · `\n`은 공백으로, 헤더가 없으면 null. `Authorization`도 그대로. 02-1 [필드](../../spec/02-1_EventSchema.md#필드-evt-fields))
- `message` ← `{http_method} {url_path} · {src_ip} · {host} · {action}`(빈 값은 `-`)
- `httpRequest.country`는 옮기지 않는다. `user` · `user_type` · `dst_ip` · `dst_port`는 비운다
- 차단 IP 표시는 G-13c가 맡는다

## [목표]
NiFi 정규화가 AWS WAF 견본 100건을 aws_waf 정규화 이벤트로 바꾸고, Count에 걸린 요청의 표시를 남긴다.

## [수용 기준]
- [ ] 시험에 쓸 AWS WAF 견본 100건을 만든다(ALLOW · BLOCK · Count를 섞는다)
- [ ] `test_collect_awswaf_sample_normalizes`
- [ ] `test_collect_waf_count_keeps_label`
- [ ] 그 테스트가 만드는 쪽을 깨면 실패하는 것을 한 번 봤다
- [ ] 내 단위 테스트 통과
- [ ] 올리기 전에 로컬에서 같은 검사 통과(자동 검사는 스토리 PR에서 돈다)

## [제약]
- 수정 허용: `collect/nifi/` · `tests/acceptance/`
- 큰 명세(스키마 · 토픽 · 알림 필드 · 권한)는 고치지 않는다. 고쳐야 하면 스토리 명세의 정하지 못한 것에 적는다
- 인수조건은 고치지 않는다. 틀려 보이면 스토리 담당에게
- 이틀 안에 끝나는 크기다. 넘을 것 같으면 쪼갠다
- 견본은 AWS WAF 로그 형식에 맞춰 만들고(`httpRequest.headers`에 `User-Agent`를 넣는다), 실제 기록이 나오면 다시 맞춰 본다

## [확인 명령]
```
(빌드 도구가 정해지면 명령을 적는다. 돌릴 테스트:)
test_collect_awswaf_sample_normalizes
test_collect_waf_count_keeps_label
```
