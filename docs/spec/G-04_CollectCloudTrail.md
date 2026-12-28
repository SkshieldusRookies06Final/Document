# G-04 CloudTrail 로그가 수집되어 정규화된다
> 트리: 하위 · 상위: 02_DevSpec.md — 이 문서는 기본 설계서(`02_DevSpec.md`) 아래의 스토리 명세다. 기본 설계서가 정한 것을 따르고, 새로 정하지 않는다.
스토리 담당: 원종현(12/09 스토리 분배) · 파트: 수집 · 정규화 파트 · 릴리즈 R2 · 우선순위 필수 · 인수조건: 초안 12행 · 에픽: 스토리마다 다르다 — G-04a RQ-1 · G-04b RQ-6 · G-04c RQ-7(아래 스토리 표)

**한눈에**

- 하는 일: 수집 에이전트가 CloudTrail 로그를 raw 토픽 `logs.raw.trail`에 넣고, NiFi가 공통 형식의 이벤트로 정규화한다.
- 함께 맡는 것: 데이터 보강(자산 · 출발지 국가 · 차단 IP 목록) · 자산과 GeoIP 테이블의 초기 데이터 · 확인(ack)이 없을 때 재전송.
- 스토리: 셋이다(G-04a ~ G-04c · ADR-121). 인수조건은 모두 12행이다.
- 문서 상태: [이 기능이 하는 일](#이-기능이-하는-일)과 인수조건은 초안이다. [규칙](#규칙) · [예외](#예외)와 [결정과 이유](#결정과-이유)는 담당이 채운 초안이다. 이 스토리를 고른 계획 회의에서 확인한다.
- 검수할 때 볼 것:
  - 범위와 범위 밖이 G-23(S3 체크포인트 · 중단 후 재개) · G-13(AWS WAF · 차단 IP 표시) · G-03(TLS 리스너)과 겹치지 않는가.
  - G-23이 닫힐 때까지 아침마다 처음부터 다시 읽는 한계([G-23이 닫힐 때까지의 한계](#g-23이-닫힐-때까지의-한계))를 받아들이는가.

참고 초안은 `docs/drafts/02-4_Collect.md`다. 옛 내용이 남아 있으니 그대로 옮기지 않는다. 다르면 이 문서가 맞다.

- 초안에 남은 옛 내용: 바깥 리스너의 권한(ACL)을 "정하지 않았다"로 둔 줄 · AI 탐지를 말하는 줄.

**스토리.** 이 명세는 스토리 셋으로 나눈다(ADR-121). 스토리 하나는 한 사람이 이삼일에 닫는 크기(인수조건 다섯 행 이하)다. G-04a는 에이전트가 로그 그룹을 읽는 것을 확인하는 인수조건을 더해 여섯 행이다([결정과 이유](#결정과-이유)).

| 스토리 | 무엇 | 에픽 | 관련 RQ | [테스트](#테스트) 행 | 선행 스토리 |
|---|---|---|---|---|---|
| G-04a | CloudTrail 로그가 수집되어 정규화된다 | RQ-1 CloudTrail 수집 | RQ-5 | 6 | G-01 · G-03 |
| G-04b | 읽을 수 없는 원본은 사유와 함께 정규화 전 DLQ에 남는다 | RQ-6 처리 실패 로그 DLQ 보관 | 없음 | 3 | G-04a |
| G-04c | 정규화할 때 자산 · 국가 · 차단 IP 목록 정보가 붙는다 | RQ-7 정규화 데이터 보강(자산 · GeoIP · 차단 IP 목록) | 없음 | 3 | G-04a |

- 백로그(`GOALS.md`)의 행과 Redmine의 스토리 일감은 이 명세를 나눈 스토리 하나하나다.
- 이 문서([이 기능이 하는 일](#이-기능이-하는-일) · [엔드포인트](#엔드포인트) · [규칙](#규칙) · [예외](#예외) · [화면 상태](#화면-상태) · [결정과 이유](#결정과-이유) · 정하지 못한 것)는 나눈 스토리들이 같이 쓴다.
- 스토리마다의 인수조건과 태스크 표는 스토리 파일 `../stories/G-번호.md`에 있다(ADR-123).
- 스토리는 그 파일의 인수조건이 전부 통과하면 닫힌다. 태스크는 스토리 번호를 가리킨다.
- G-04라고만 적은 곳은 나눈 스토리 전부를 가리킨다.
- "선행 스토리" 칸은 그 스토리의 인수조건을 돌리기 전에 닫혀 있어야 하는 스토리다. 정본은 `../ORDER.md` [스토리마다 먼저 있어야 하는 것](../ORDER.md#스토리마다-먼저-있어야-하는-것)이다.
- 나눈 것은 초안이다. 이 스토리를 고른 계획 회의에서 확인한다.

## 따르는 정의의 내용
기본 설계서와 공통 명세(이벤트 스키마 · 토픽 명세 · 알림 명세)에서 이 문서가 쓰는 용어와 정의의 내용이다. 다른 문서를 찾아가지 않아도 된다. 스토리 파일(`../stories/G-04*.md`)의 "이 스토리를 만드는 데 필요한 것"을 모았다. 정본과 다르면 정본이 맞다.

**용어.**

| 용어 | 뜻 | 쓰는 스토리 |
|---|---|---|
| 수집 에이전트 | AWS의 로그 그룹을 읽어 한 건을 메시지 하나로 Kafka의 그 로그 소스 raw 토픽에 넣는 프로그램(Kafka 프로듀서). Python으로 직접 짜고 관제 대상 EC2에서 돈다 | G-04a |
| 수집 엔드포인트 | 관제 시스템이 밖에서 원본 로그를 받는 곳. NLB가 여는 Kafka 바깥 리스너의 포트다(브로커마다 하나). 허용한 주소에서만 닿는다 | G-04a |
| raw 토픽 | 로그 소스마다 하나씩 둔 Kafka 토픽 셋 — `logs.raw.trail`(cloudtrail) · `logs.raw.waf`(aws_waf) · `logs.raw.juice`(web). 로그 소스는 토픽으로 가린다 | G-04a · G-04b |
| 정규화 이벤트 | 원본 로그 한 건을 공통 스키마의 필드로 옮긴 JSON 하나. 원본 로그도 필드(`raw`) 하나로 함께 담고, 데이터 보강의 필드가 붙는다 | G-04a · G-04b · G-04c |
| 재전송 · 중복 | 확인(ack)을 받지 못한 건은 같은 내용으로 재전송한다. 그래서 같은 로그가 두 번 들어올 수 있다(적어도 한 번 전달). 이벤트 식별자가 같으면 같은 로그로 본다 | G-04a |
| 데이터 보강 | NiFi 정규화가 이벤트에 자산 · 출발지 국가 · 차단 IP 목록 표시를 붙이는 일. 값은 PostgreSQL에서 찾고 자주 찾는 값은 Redis에 캐시한다 | G-04b · G-04c |
| 차단 IP 목록 | PostgreSQL에 둔, 대응으로 차단한 주소의 목록. 정규화가 이 목록으로 차단 표시를 붙이고 차단한 주소의 재접근 규칙이 그 표시를 본다 | G-04c |

**지켜야 하는 정의.** 이 문서 [이 기능이 하는 일](#이-기능이-하는-일)에 있는 것은 뺐다.

| 무엇 | 내용 | 정본 | 쓰는 스토리 |
|---|---|---|---|
| `logs.raw.trail` | cloudtrail의 raw 토픽. 수집 에이전트(와 리플레이 스크립트 — G-15)가 수집 엔드포인트로 직접 넣고 NiFi 정규화가 읽는다. 값은 원본 로그 한 건의 바이트 그대로이고 메시지 키는 두지 않는다 | 토픽 명세 [토픽](02-2_Topics.md#토픽-topic-list) | G-04a |
| `logs.normalized` | 정규화 토픽. NiFi 정규화가 쓰고 NiFi 적재와 탐지 작업이 읽는다. 값은 정규화 이벤트 하나다. 메시지 키는 출발지(없으면 로그를 낸 자원)이고, 파티션을 고르는 해시 키일 뿐 이벤트를 가르는 식별자가 아니다(식별자는 `event_id`) | 토픽 명세 [토픽](02-2_Topics.md#토픽-topic-list) | G-04a |
| 정규화 전 DLQ | 정규화 실패(원본을 읽거나 바꾸지 못함)가 가는 토픽. NiFi 정규화가 쓰고 사람이 본다. 값은 JSON 객체 하나이고 실패한 단계(`stage`) · 사유 코드(`reason`) · 원본(`original`)을 담는다(ADR-145). 메시지 키는 로그 소스 값이다. 이름은 `logs.dlq.pre-normalize`다 | 토픽 명세 [토픽](02-2_Topics.md#토픽-topic-list) · [처리 실패 메시지 — DLQ](02-2_Topics.md#처리-실패-메시지--dlq-topic-dlq) | G-04a · G-04b |
| 로그 소스 | 읽은 토픽으로 정한다. `logs.raw.trail`이면 `source_type`은 cloudtrail이다. 레코드 헤더와 메시지 키는 붙어 있어도 보지 않는다. `UNKNOWN_SOURCE`는 없다 | 이벤트 스키마 [로그 소스](02-1_EventSchema.md#로그-소스-evt-source) · 토픽 명세 [raw 토픽](02-2_Topics.md#raw-토픽) | G-04a |
| 정규화 이벤트의 필드 | 26개이고 필수는 8개(`event_id` · `@timestamp` · `event_count` · `ingested_at` · `source_type` · `host` · `message` · `raw`)다. 표에 없는 필드는 보내지 않는다 | 이벤트 스키마 [필드](02-1_EventSchema.md#필드-evt-fields) | G-04a · G-04b |
| `event_id` | 문자열 · 필수. SHA-256의 16진수 문자열이다. cloudtrail은 `source_type` + 줄바꿈 + `raw`로 계산하고, `raw`에는 받은 원본 한 건의 바이트를 그대로 둔다. 같은 원본이면 같은 값이다 | 이벤트 스키마 [필드](02-1_EventSchema.md#필드-evt-fields) · [만드는 법](02-1_EventSchema.md#만드는-법) | G-04a |
| 같은 로그를 가르는 값 | cloudtrail은 원본 레코드마다 `eventID`가 달라, 내용이 비슷한 다른 기록도 다른 식별자를 갖는다 | 이벤트 스키마 [같은 로그를 가르는 값](02-1_EventSchema.md#같은-로그를-가르는-값) | G-04a |
| `@timestamp` · `ingested_at` · `event_count` | `@timestamp`는 원본 로그가 일어난 시각, `ingested_at`은 정규화 토픽에 넣기 직전의 시각이고 둘 다 ISO 8601 UTC다. `event_count`는 항상 1이다 | 이벤트 스키마 [필드](02-1_EventSchema.md#필드-evt-fields) | G-04a · G-04b |
| `src_ip` | 문자열 · 선택. 원본의 출발지 값(cloudtrail은 `sourceIPAddress`)을 문자열 그대로 담는다. IP가 아닌 값(AWS 서비스 이름 등)이 와도 비우지 않고 DLQ로 보내지 않는다(ADR-131) | 이벤트 스키마 [필드](02-1_EventSchema.md#필드-evt-fields) | G-04a |
| `dst_port` | 포트 범위 목록 · 선택 · 항목마다 시작 포트(`gte`)와 끝 포트(`lte`) · 0~65535. 보안 그룹에 인바운드를 더하는 계정 활동에서는 연 포트의 범위를 넣는다(권한 항목마다 범위 하나 — ADR-181). 스키마 파일은 배열인지만 본다 | 이벤트 스키마 [필드](02-1_EventSchema.md#필드-evt-fields) · [필드의 세부](02-1_EventSchema.md#필드의-세부) | G-04a |
| 수집 구간의 전송 | 메시지 하나가 원본 한 건이고 값에는 원본 바이트를 바꾸지 않고 넣는다. 한 건의 크기 상한은 두지 않는다. 자기 로그 소스의 토픽에만 넣고 레코드 헤더와 메시지 키는 두지 않는다 | 기본 설계서 [공통 기본값](02_DevSpec.md#공통-기본값) | G-04a |
| 확인과 재전송 | 확인(`acks=all`)을 받은 건까지만 오프셋을 넘긴다. 확인이 없으면 기다리는 시간을 1초에서 60초까지 늘리며 같은 건을 재전송한다 | 기본 설계서 [공통 기본값](02_DevSpec.md#공통-기본값) | G-04a |
| 수집 연결 | 클라우드에서는 TLS로 암호화하고 브로커의 인증서만 믿는다. 브로커마다(3대) 바깥 리스너의 포트가 따로 있다. 로컬에는 로드밸런서가 없어 Kafka 바깥 리스너에 바로 붙는다 | 기본 설계서 [수집 연결](02_DevSpec.md#수집-연결) · [개발 환경](02_DevSpec.md#개발-환경) | G-04a |
| 개발 환경 | CloudWatch Logs · S3는 LocalStack 4.14.0으로 흉내 낸다. 로컬(개발) 설정으로 띄우면, AWS 엔드포인트(에이전트가 쓰는 CloudWatch Logs · S3의 주소)가 LocalStack이 아닐 때 수집 에이전트는 시작하지 않는다(실제 AWS를 건드리지 않게 하는 안전장치) | 기본 설계서 [개발 환경](02_DevSpec.md#개발-환경) | G-04a |
| 처리에 실패한 메시지 | 버리지 않는다. 실패한 단계와 사유 코드를 붙여 DLQ로 보내고 다음 메시지로 넘어간다. 멈추지 않는다 | 기본 설계서 [공통 기본값](02_DevSpec.md#공통-기본값) · 토픽 명세 [처리 실패 메시지 — DLQ](02-2_Topics.md#처리-실패-메시지--dlq-topic-dlq) | G-04b |
| 정규화 후 DLQ | 적재 · 탐지 · 알림 저장 실패가 가는 토픽이다. 정규화 실패는 이리로 보내지 않는다 | 토픽 명세 [처리 실패 메시지 — DLQ](02-2_Topics.md#처리-실패-메시지--dlq-topic-dlq) | G-04b |
| `PARSE_ERROR` | 정규화 단계의 사유. 원본을 읽을 수 없다 | 토픽 명세 [처리 실패 메시지 — DLQ](02-2_Topics.md#처리-실패-메시지--dlq-topic-dlq) | G-04b |
| `MISSING_REQUIRED` | 정규화 단계의 사유. 필수 필드를 채울 수 없다 | 토픽 명세 [처리 실패 메시지 — DLQ](02-2_Topics.md#처리-실패-메시지--dlq-topic-dlq) | G-04b |
| `INVALID_VALUE` | 정규화 단계의 사유. 허용 값이 아니다 | 토픽 명세 [처리 실패 메시지 — DLQ](02-2_Topics.md#처리-실패-메시지--dlq-topic-dlq) | G-04b |
| 사유 코드는 일곱 | 정규화 셋에 `INDEX_REJECTED` · `RULE_ERROR` · `ALERT_INVALID` · `ALERT_SAVE_FAILED`를 더한 일곱뿐이다. `UNKNOWN_SOURCE`는 없다 | 토픽 명세 [처리 실패 메시지 — DLQ](02-2_Topics.md#처리-실패-메시지--dlq-topic-dlq) | G-04b |
| 허용 값이 있는 필드 | `action`은 allow · deny · success · failure(선택), `source_type`은 cloudtrail · aws_waf · web이다 | 이벤트 스키마 [필드](02-1_EventSchema.md#필드-evt-fields) · [로그 소스](02-1_EventSchema.md#로그-소스-evt-source) | G-04b |
| 데이터 보강이 안 되면 | 값이 없거나 조회가 실패하면 자산 · 국가 필드는 null로 두고(빈 문자열은 넣지 않는다) 차단 IP 표시는 붙이지 않는다. `rule_labels`에 이미 있는 표시(AWS WAF가 붙인 것)는 그대로 둔다. 정규화를 이어 간다. DLQ로 보내지 않는다. DLQ 사유 코드는 일곱뿐이고 보강 실패의 사유는 없다 | 기본 설계서 [공통 기본값](02_DevSpec.md#공통-기본값) · 토픽 명세 [처리 실패 메시지 — DLQ](02-2_Topics.md#처리-실패-메시지--dlq-topic-dlq) | G-04b · G-04c |
| 유실 대조의 DLQ | 보낸 이벤트 식별자는 Elasticsearch나 DLQ 둘 가운데 한 곳에 있어야 한다. DLQ에 있는 건의 `event_id`는 원본에서 계산한다 | 기본 설계서 [비기능 목표](02_DevSpec.md#비기능-목표-nfr) · 이벤트 스키마 [쓰는 곳](02-1_EventSchema.md#쓰는-곳) | G-04b |
| 서비스 로그 레벨 | 처리 실패로 DLQ로 보낼 때는 Error다. 원본 로그 내용과 비밀 값은 로그에 남기지 않는다 | 기본 설계서 [공통 기본값](02_DevSpec.md#공통-기본값) | G-04b |
| 보강 필드 | 자산(이름 · 중요도)은 `asset_name` · `asset_criticality`, 국가는 `src_country`, 차단 IP 목록 표시는 `rule_labels`에 둔다. 데이터 보강은 필수다(RQ-7) | 이벤트 스키마 [데이터 보강](02-1_EventSchema.md#데이터-보강) | G-04c |
| `asset_name` | 문자열 · 선택. 정규화가 자산 테이블(PostgreSQL)에서 찾아 붙이는 관제 대상 자원의 이름 | 이벤트 스키마 [필드](02-1_EventSchema.md#필드-evt-fields) | G-04c |
| `asset_criticality` | 문자열 · 선택. 자산 테이블의 중요도를 `asset_name`과 함께 붙인다. 글자 값이고 Elasticsearch 색인 타입은 keyword다. 알림의 위험 등급과 다른 값이다 | 이벤트 스키마 [필드](02-1_EventSchema.md#필드-evt-fields) · [필드의 세부](02-1_EventSchema.md#필드의-세부) | G-04c |
| `src_country` | 문자열 · 선택 · 국가 코드 두 글자. GeoIP에서 출발지 주소가 든 대역으로 찾아 붙인다. 찾지 못하거나 조회가 실패하면 null로 둔다 | 이벤트 스키마 [필드](02-1_EventSchema.md#필드-evt-fields) · [필드의 세부](02-1_EventSchema.md#필드의-세부) | G-04c |
| `rule_labels` | 배열 · 선택 · 문자열 목록. 웹 방화벽이 붙인 표시와 정규화가 붙이는 차단 IP 표시가 들어간다. 표시 값은 G-13이 정한다. 차단 IP 표시는 aws_waf의 deny 기록에만 붙는다(ADR-125) | 이벤트 스키마 [필드](02-1_EventSchema.md#필드-evt-fields) · [필드의 세부](02-1_EventSchema.md#필드의-세부) | G-04c |
| 차단 IP 표시의 값 | `collect_blocklist_label` = `soc:blocklist` | G-13 명세 [정해진 값](G-13_CollectWaf.md#정해진-값) | G-04c |
| 읽기만 한다 | NiFi 정규화는 자산 · GeoIP · 차단 IP 목록을 PostgreSQL에서 찾아 붙이고, 이 테이블들을 읽기만 한다 | 기본 설계서 [PostgreSQL에서 읽기만 하는 것](02_DevSpec.md#postgresql에서-읽기만-하는-것) | G-04c |
| 자산 테이블 | NiFi 정규화가 읽는다. 이름과 중요도를 초기 데이터로 넣는다. 등록 화면은 두지 않는다 | 기본 설계서 [테이블 넷 — 탐지 규칙 · 자산 · GeoIP · 차단 IP 목록](02_DevSpec.md#테이블-넷--탐지-규칙--자산--geoip--차단-ip-목록) | G-04c |
| GeoIP 테이블 | NiFi 정규화가 읽는다. GeoLite2 국가 CSV(대역과 국가)를 넣고 출발지 주소가 든 대역으로 찾는다. CSV를 받는 곳 · 갱신 주기는 이 스토리가 정한다(`Mantor` 저장소의 파일 · 갱신 없음 — G-04 명세 [데이터 보강 (RQ-7)](#데이터-보강-rq-7)) | 기본 설계서 [PostgreSQL에 두는 것](02_DevSpec.md#postgresql에-두는-것) · [테이블 넷 — 탐지 규칙 · 자산 · GeoIP · 차단 IP 목록](02_DevSpec.md#테이블-넷--탐지-규칙--자산--geoip--차단-ip-목록) | G-04c |
| 차단 IP 목록 테이블 | NiFi 정규화가 읽는다. 대응(G-31 — 고도화)이 차단할 때 알림 서비스가 적는다. 필수 범위에서는 시연용 차단 IP를 시연 당일 사람이 웹 ACL의 차단 목록과 이 테이블 두 곳에 같이 넣는다(G-13 [차단 IP 표시](G-13_CollectWaf.md#차단-ip-표시)) | 기본 설계서 [테이블 넷 — 탐지 규칙 · 자산 · GeoIP · 차단 IP 목록](02_DevSpec.md#테이블-넷--탐지-규칙--자산--geoip--차단-ip-목록) | G-04c |
| 테이블 넷의 공통 | 스키마는 G-01이 만든다. 지우지 않고 매일의 백업 · 복원에 들어간다. 초기 데이터를 넣는 작업은 다시 돌아도 결과가 같아야 한다 | 기본 설계서 [저장](02_DevSpec.md#저장-store) · [테이블 넷 — 탐지 규칙 · 자산 · GeoIP · 차단 IP 목록](02_DevSpec.md#테이블-넷--탐지-규칙--자산--geoip--차단-ip-목록) | G-04c |
| Redis | 8.2(ADR-134). NiFi 정규화의 데이터 보강 캐시이고 이것 말고는 쓰지 않는다. 백업하지 않고, 비면 PostgreSQL에서 다시 찾아 채운다. 비어 있어도 정규화 결과는 같아야 한다 | 기본 설계서 [구성요소와 버전](02_DevSpec.md#구성요소와-버전) · [저장](02_DevSpec.md#저장-store) · [Redis와 아침의 복원](02_DevSpec.md#redis와-아침의-복원) | G-04c |
| PostgreSQL | 17(ADR-134). 클러스터 안 StatefulSet이다 | 기본 설계서 [구성요소와 버전](02_DevSpec.md#구성요소와-버전) | G-04c |

## 이 기능이 하는 일
**스토리.** 관제 요원은 AWS 계정 활동이 공통 형식의 이벤트로 들어오는 것을 믿고 쓴다. 읽을 수 없는 원본은 사라지지 않고 사유와 함께 남는다.

| 항목 | 내용 |
|---|---|
| 범위 | 수집 에이전트 · raw 토픽 · NiFi 정규화(데이터 보강 포함) · 초기 데이터 넣기 · 정규화 전 DLQ · 스키마 검사 · 확인(ack)이 없을 때 재전송 · 보안 그룹 변경에서 연 포트 옮기기(아래 "범위의 세부") |
| 범위 밖 | AWS WAF · 오프셋을 S3에 남기기 · 중단 후 재개 · 늦게 들어온 로그 다시 읽기 · 설정을 고치면 풀리는 오류와 재전송해도 안 되는 오류의 처리 · raw 토픽이 없을 때(G-23 — WBS 4.6.3) · TLS 리스너와 수집 엔드포인트의 주소 제한을 만드는 일(G-03) · 보강에 쓰는 PostgreSQL 테이블의 스키마(G-01) · 차단 IP 표시의 값과 붙이는 로그 소스(G-13) · web 로그 소스의 정규화 규칙(G-24) · 원본 이벤트 그룹핑 |
| 먼저 있어야 하는 것 | G-01 · G-03 |
| 지켜야 하는 정의 | [따르는 정의의 내용](#따르는-정의의-내용)의 두 표(용어 · 지켜야 하는 정의)에 내용을 그대로 적었다 |

**범위의 세부.**

- 수집 에이전트(Python)가 CloudTrail 로그 그룹을 읽어 raw 토픽 `logs.raw.trail`에 넣는다.
- NiFi 정규화가 raw 토픽을 읽는다. 이벤트 식별자 만들기와 데이터 보강이 들어 있다.
- 데이터 보강은 자산 · 출발지 국가 · 차단 IP 목록을 PostgreSQL에서 찾아 붙이고 Redis에 캐시한다.
- 자산과 GeoIP 테이블에 초기 데이터를 넣는다.
- 정규화 결과를 스키마로 검사하고, 통과하지 못한 건은 정규화 전 DLQ로 보낸다.
- 브로커의 확인(ack)을 받은 건까지만 체크포인트를 갱신하고, 확인이 없으면 같은 건을 재전송한다(WBS 4.1.1).
- 수집 에이전트를 관제 대상 EC2에 설치하고 띄운다(ADR-126 — 쓰는 쪽이 만든다).
- CloudTrail 추적 · 추적의 기록을 받는 로그 그룹 · 추적용 S3 버킷을 Terraform으로 만든다(ADR-126 — 수집하는 쪽이 만든다). 로그 그룹 이름은 `soc-cloudtrail`이고 보관 기간은 7일이다(G-03 [Kafka · NiFi · 저장](G-03_CloudSkeleton.md#kafka--nifi--저장)).
- 추적은 모든 리전의 관리 이벤트(읽기 · 쓰기)와 글로벌 서비스 이벤트를 기록하는 다중 리전 추적 하나다. 모든 리전의 기록이 서울의 로그 그룹 `soc-cloudtrail` 하나로 모인다. 서울만 기록하면 다른 리전에 남는 IAM 기록과 콘솔 로그인이 빠져 관리자 권한 부여 규칙(G-16)과 R-102(G-25b)가 놓친다.
- 보안 그룹 변경에서 연 포트를 옮긴다.

먼저 있어야 하는 것에 G-03이 있는 이유: 첫 인수조건이 쓰는 `collect_port`와 바깥 리스너 TLS의 정의가 G-03에 있다.

### 보안 그룹 변경의 포트
관리 포트 전체 개방 규칙은 `dst_port`가 아니라 원본의 권한 항목(`ipPermissions`)을 본다(G-16).

- 보안 그룹에 인바운드를 더하는 기록(`eventName`이 `AuthorizeSecurityGroupIngress`)은 원본 권한 항목마다 연 포트의 범위를 이벤트 필드(이벤트 스키마 [필드](02-1_EventSchema.md#필드-evt-fields))의 목적지 포트에 목록으로 넣는다([규칙](#규칙)).
- 포트 하나만 열어도 시작과 끝이 같은 범위로 넣는다. 모든 프로토콜(`-1`)은 전체 포트(0~65535)로 넣는다.
- 포트 전체(0~65535 · 모든 프로토콜)를 인터넷 전체에 연 기록도 관리 포트 전체 개방 규칙이 잡는다. 이 규칙은 원본의 시작 포트와 끝 포트를 함께 보고, 모든 프로토콜(`-1`)이면 포트를 보지 않는다(G-16).

### 수집 에이전트와 raw 토픽
- 수집 에이전트는 Python으로 직접 짠다. boto3로 로그 그룹을 조회하고 Kafka 클라이언트(confluent-kafka 등)로 raw 토픽에 넣는다.
- 리플레이 스크립트(G-15)와 보내는 코드를 같이 쓴다.
- raw 토픽에 직접 넣는다(데이터 흐름도 v3). NiFi에 수신 흐름(ListenHTTP)은 없다.
- 로그 한 건이 메시지 하나이고, 값에는 원본 바이트를 그대로 넣는다. 그래서 줄을 나눌 일이 없다.
- 로그 소스는 토픽으로 알린다. CloudTrail은 `logs.raw.trail`이다.
- 레코드 헤더와 메시지 키는 두지 않는다(토픽 명세 [토픽](02-2_Topics.md#토픽-topic-list)).
- 읽을 로그 그룹의 이름과 넣을 raw 토픽은 로그 소스마다 짝으로 설정에 둔다. 이 스토리는 cloudtrail(`soc-cloudtrail` → `logs.raw.trail`)을 넣고, aws_waf는 G-13이 더한다.
- 한 건 크기 상한은 두지 않는다(ADR-118). 한 요청(프로듀서의 묶음)의 상한 `collect_batch_max_bytes`는 설정으로 받고 모든 로그 소스가 같이 쓴다. 값은 G-13이 정한다.
- 원본 이벤트는 합치지 않는다. 같은 것의 반복을 묶는 것은 탐지한 뒤 알림 단계에서만 한다(ADR-034) — 고도화(G-20).

### TLS
- 클라우드에서는 이 스토리(R2)부터 TLS로 보낸다. 바깥 리스너는 평문 연결을 받지 않는다.
- 인증서와 고정 방식의 정의는 G-03 [이 기능이 하는 일](G-03_CloudSkeleton.md#이-기능이-하는-일)에 있다.
- 평문 연결을 거절하는지와 주소 제한을 확인하는 인수조건은 G-13(R2)에 있다. G-13이 닫히기 전에는 확인하는 인수조건이 없다.
- 로컬에서 평문 리스너를 쓸지는 정하지 않았다(G-03 정하지 못한 것 "평문 리스너의 범위"). G-01의 로컬 견본은 자체 서명 인증서로 TLS를 쓴다.

### 오프셋
- 이 스토리에서는 오프셋을 서버 안의 체크포인트 파일에 둔다. S3에 남기는 일은 G-23(R2)이 한다.
- 체크포인트는 한 번 읽은 묶음(FilterLogEvents 한 번의 응답)을 다 보낸 뒤 `flush()`로 그 묶음의 확인을 모두 받고 나서 한 번 쓴다. 하나라도 확인을 못 받으면 쓰지 않고 그 묶음을 다시 보낸다. 그래서 확인이 순서대로 오지 않아도, 확인 못 받은 건을 보낸 것으로 적지 않는다. 다시 보낸 건은 `event_id`가 같아 Elasticsearch에서 하나로 합쳐진다(G-05).
- 체크포인트 파일은 임시 파일에 다 쓴 뒤 이름을 바꿔 덮는다. 쓰는 도중 꺼져도 파일은 예전 것이나 새것 가운데 하나다.
- 체크포인트 파일은 하나이고, 로그 소스마다 시각과 eventId 목록을 따로 둔다. 한 로그 소스를 보내도 다른 로그 소스의 시각은 바뀌지 않는다.
- 한 로그 소스가 재전송을 기다리는 동안에도 다른 로그 소스는 계속 읽고 보낸다.
- 오프셋의 형식은 "보낸 이벤트 가운데 가장 늦은 시각(ms) + 그 시각부터 `collect_lookback_seconds` 앞까지 보낸 eventId 목록"이다.
  - 시각은 보낸 로그 이벤트 가운데 가장 늦은 `timestamp`(ms)다. 들어오는 순서가 시각 순서가 아니라서, 맨 나중에 보낸 건의 시각이 아니다. 여기서 보냈다는 것은 브로커의 확인을 받았다는 뜻이다.
  - eventId는 CloudWatch Logs가 로그 이벤트마다 붙인 값이다. CloudTrail 원본의 `eventID`와 다르다(AWS WAF 로그에는 `eventID`가 없다).
- 다음 조회는 FilterLogEvents의 `startTime`을 "체크포인트의 시각 − `collect_lookback_seconds`"로 둔다. 체크포인트의 eventId 목록에 있는 로그는 건너뛴다. 로그 스트림이 여럿이어도 스트림을 지정하지 않고 로그 그룹 전체를 조회하고, 응답이 나뉘어 오면 `nextToken`으로 끝까지 이어 읽는다.
- CloudWatch Logs의 읽기 토큰(`nextToken`)은 체크포인트로 쓰지 않는다. 실제 AWS에서 만료될 수 있고, 로컬(LocalStack)의 토큰은 만료가 없어 확인할 수 없다.
- 체크포인트 파일이 없거나 파일에 그 로그 소스의 기록이 없으면 로그 그룹에 남아 있는 처음(보관 기간 7일)부터 읽는다. G-23이 닫힌 뒤에도 같다.
- 체크포인트를 S3에 남기는 것과 늦게 들어온 로그를 다시 읽는 것을 확인하는 인수조건은 G-23에 있다.

되돌아보는 구간을 두는 이유:

- 로그 그룹에 들어오는 순서는 이벤트 시각 순서가 아니다. CloudTrail은 평균 약 5분 늦게 들어오고 로그 스트림이 여럿이면 섞인다.
- 체크포인트의 시각부터만 읽으면 그보다 이른 시각으로 늦게 들어온 로그를 영원히 건너뛴다.
- 로그 소스끼리 시각을 같이 쓰면, 한쪽이 `collect_lookback_seconds`보다 오래 밀렸을 때 다른 쪽이 시각을 앞으로 옮겨 밀린 로그를 건너뛴다. 그래서 따로 둔다.
- `collect_lookback_seconds`보다 더 늦게 들어온 로그는 여전히 놓친다. 초기값은 900초이고([정해진 값](#정해진-값)), 클라우드 첫 주에 지연 분포를 재서 다시 본다.

### G-23이 닫힐 때까지의 한계
- G-23이 닫힐 때까지는 서버를 매일 지운다. 체크포인트 파일도 같이 사라져 아침마다 처음부터 다시 읽는다(G-10 [이 기능이 하는 일](G-10_DailyCycle.md#이-기능이-하는-일)).
- 겹친 건은 이벤트 식별자가 같아 한 문서가 된다(G-05).
- 다시 읽은 옛 이벤트는 탐지 작업이 다시 처리한다. 한계로 둔다(G-10 [수집 에이전트가 아침에 읽는 체크포인트](G-10_DailyCycle.md#수집-에이전트가-아침에-읽는-체크포인트)).
- 단건 규칙은 알림을 또 만들지 않는다. 탐지 결과 식별자가 같아 알림 테이블의 고유 제약으로 한 번만 저장된다(G-10 [수집 에이전트가 아침에 읽는 체크포인트](G-10_DailyCycle.md#수집-에이전트가-아침에-읽는-체크포인트)).
- 건수를 세는 규칙(R-101 · R-102)도 탐지 규칙 테이블이 그대로인 동안은 알림을 또 만들지 않는다.
- 시간 창이 `@timestamp`로 정하는 고정 창이라 다시 읽은 이벤트도 같은 창에 들어가 탐지 결과 식별자가 같다(G-25 [건수 세기 엔진](G-25_Threshold.md#건수-세기-엔진-g-25a) · G-10 [수집 에이전트가 아침에 읽는 체크포인트](G-10_DailyCycle.md#수집-에이전트가-아침에-읽는-체크포인트)).
- 이 한계는 오프셋을 S3에 남기는 G-23이 닫히면 없어진다.

### 확인(ack)과 재전송 (RQ-1 · WBS 4.1.1 · ADR-118)
- 수집 에이전트는 브로커의 확인(`acks=all`)을 받은 건까지만 오프셋(체크포인트)을 갱신한다.
- 프로듀서의 멱등 설정(`enable.idempotence`)을 켠다. 한 세션 안의 재전송은 브로커가 한 번만 쓴다.
- 재전송으로 생긴 중복은 이벤트 식별자가 같아 한 문서가 된다(G-05).
- `test_collect_no_ack_keeps_position`이 본다.

| 조건 | 결과 |
|---|---|
| 다시 보내면 풀리는 오류다(브로커 혼잡 · 리더 바뀜 · 연결 끊김) | 같은 건을 재전송한다 |
| `collect_send_timeout_seconds` 안에 확인이 없다 | 같은 건을 재전송한다 |
| 다시 보낼 때마다 | 기다리는 시간을 1초에서 `collect_retry_max_seconds`까지 두 배씩 늘린다 |
| `collect_alarm_minutes` 동안 확인이 없다 | 경고(Warn) 로그를 남긴다 |

- Kafka 응답 지연은 Warn이다(기본 설계서 [공통 기본값](02_DevSpec.md#공통-기본값) 서비스 로그 레벨 · 시스템 아키텍처 정의서 v1.2 로깅).
- 에이전트의 로그는 한 줄 JSON으로 표준 출력에 쓴다. 재전송마다의 Warn과 `collect_alarm_minutes` 동안 확인이 없을 때의 Warn은 레벨이 같아 종류 값(`retry` · `no_ack_alarm`)으로 가른다.
- `collect_count_log_seconds`마다 로그 소스별로 보낸 수와 못 보낸 수를 Info로 남긴다. 보낸 수는 브로커의 확인을 받은 건수이고, 못 보낸 수는 확인을 못 받아 재전송 중인 건수다.
- 에이전트의 로그는 관제 대상 EC2의 systemd 로그에 남고 `journalctl`로 본다. 아침 기동 직후와 시험 · 시연 때 그 작업을 하는 사람이 본다.
- 서버를 매일 지우므로 그날의 로그만 볼 수 있다. 유실은 G-23의 대조가 따로 본다.
- 같은 에이전트가 AWS WAF 로그도 보내므로 G-13도 확인(ack)과 재전송의 규칙과 값을 쓴다.
- 재전송은 각 수집 스토리(G-04 · G-13 · G-24)가 한다(WBS 4.1.1 · 4.6.2 · 4.6.4).
- G-23은 S3 체크포인트 · 중단 후 재개 · 늦게 온 로그 · 설정을 고치면 풀리는 오류와 재전송해도 안 되는 오류의 처리 · raw 토픽이 없을 때를 맡는다(WBS 4.6.3).

### 에이전트의 설치와 실행
수집 에이전트는 관제 대상 EC2에서 컨테이너 없이 systemd 서비스로 돈다.

- 서버를 매일 새로 만들므로 설치 스크립트 하나로 설치하고 띄운다. 스크립트와 systemd 설정 파일은 `backend` 저장소의 `collect/collector-agent/`에 둔다.
- 설치 스크립트는 Python과 라이브러리 설치 · 코드 복사 · 설정 파일 쓰기 · 서비스 시작을 한다. 다시 돌려도 결과가 같다.
- 설정에는 수집 엔드포인트의 주소(NLB)와 브로커 인증서의 경로가 들어간다(G-03).
- 아침 기동의 마지막에 돌린다. PostgreSQL을 복원하기 전에 로그가 들어오면 자산 이름과 국가가 빈다(G-10 [아침 기동의 순서](G-10_DailyCycle.md#아침-기동의-순서)).
- 비정상으로 끝나면 systemd가 다시 띄우고, 에이전트는 체크포인트부터 이어 읽는다.
- 저녁에는 `systemctl stop`으로 멈춘다. 이때는 다시 뜨지 않는다(G-10 [종료 순서](G-10_DailyCycle.md#종료-순서)).
- 에이전트의 설정 · 인증서 · 체크포인트 파일은 Juice Shop 컨테이너에 붙이는 로그 경로 밖에 둔다(G-12).

### 정규화 흐름
- 정규화는 `event_id`를 이벤트 스키마 [이벤트 식별자와 중복](02-1_EventSchema.md#이벤트-식별자와-중복-evt-id)대로 만든다.
- 정규화 · 적재는 NiFi 2.13.0의 흐름 둘이다(팀 결정 D-11).
- 정규화 흐름은 ConsumeKafka 하나로 raw 토픽을 읽고 정규화 토픽과 정규화 전 DLQ에 쓴다.
- 이 스토리(R2)에서는 `logs.raw.trail`만 읽는다. `logs.raw.waf`는 G-13이, `logs.raw.juice`는 G-24가 같은 ConsumeKafka에 더하고 그 정규화도 맡는다.
- 정규화 전 DLQ는 정규화 실패(원본을 읽거나 바꾸지 못함)가 가는 토픽이다. 이름은 `logs.dlq.pre-normalize`다(ADR-118).
- 로그 소스는 읽은 토픽으로 정한다. `kafka.topic` 속성으로 가른다(ConsumeKafka 하나에 토픽 셋을 주고 확인했다 — 로컬 재검증 `38_v0.26_변경기록_1206.md` 3절).
- `event_id`와 원본을 읽어 계산하는 필드(`user` · `action` · `message` · `dst_port` 등)는 ExecuteScript(Groovy)로 만든다. 값을 그대로 옮기는 필드는 JoltTransformJSON으로 옮긴다. 이벤트 스키마 검사는 그 뒤의 ExecuteScript(Groovy)로 한다.
- 헤더와 메시지 키는 보지 않는다. `UNKNOWN_SOURCE`는 없다.
- 원본의 출발지(`sourceIPAddress`)에 IP가 아닌 값(AWS 서비스 이름 등)이 와도 이벤트 필드(이벤트 스키마 [필드](02-1_EventSchema.md#필드-evt-fields))의 출발지에 원본 문자열 그대로 담는다(ADR-131). DLQ로 보내지 않는다. IP가 아니면 출발지 국가는 붙지 않는다. `test_collect_non_ip_source_kept_as_string`이 본다.
- 출발지와 행위 계정(`user`)이 둘 다 null인 기록도 저장한다. 출발지가 null인 것은 원본에 `sourceIPAddress`가 없을 때뿐이라 AWS가 쓴 기록에는 거의 없고, 정규화의 잘못 · 원본 형식의 변경 · 끼워 넣은 기록의 신호일 수 있다. 클라우드 첫 주에 둘 다 null인 기록의 건수를 세어 0인지 보고, 아니면 원본을 본다.
- 정규화는 Redis를 캐시로 쓴다(데이터 흐름도 v3의 "캐시 관리"). 캐시하는 것은 데이터 보강 값이다([데이터 보강 (RQ-7)](#데이터-보강-rq-7)).

**PublishKafka의 트랜잭션과 쓰지 못한 건.**

- 정규화 토픽과 정규화 전 DLQ에 쓰는 PublishKafka는 트랜잭션을 끈다(`Transactions Enabled` false).
- Kafka에 쓰지 못한 건(PublishKafka의 `failure`)은 버리지 않고, 성공할 때까지 같은 프로세서가 다시 쓴다. 두 번 들어간 건은 `event_id`가 같아 한 문서가 된다(G-05).
- 켜 두면 커밋 표시가 오프셋을 하나씩 차지해 토픽의 끝 오프셋이 메시지 수보다 커진다. 건수 대조는 끝 오프셋이 아니라 메시지를 읽어 모은 `event_id`로 한다(G-05).
- 로컬 재검증(`37_로컬_재검증_결과.md`)에서 켠 채로는 끝 오프셋 68 · 메시지 60이었다. 끈 뒤에는 3건에 오프셋 3이었다.

### 데이터 보강 (RQ-7)
**찾아 붙이는 것.**

- 정규화는 자산 · 출발지 국가를 PostgreSQL에서 찾아 붙이고, aws_waf의 deny 기록이고 출발지가 차단 IP 목록에 있으면 차단 IP 표시를 붙인다(ADR-125).
- 국가는 GeoIP 테이블(GeoLite2 국가 CSV를 넣은 것)에서 출발지 주소가 든 대역으로 찾는다. 출발지가 IP가 아니면(AWS 서비스 이름 등 — ADR-131) 찾지 않고 국가는 null이다.
- GeoIP 테이블의 칸은 `network`(cidr · 기본 키) · `country_code`(char(2) · 비우지 않음) 둘이다. `network`에 GiST 색인(연산자 클래스 `inet_ops`)을 두고 `network >>= 출발지` 로 찾는다.
- 초기 데이터를 넣는 작업이 GeoLite2 국가 CSV의 대역 파일(IPv4)과 국가 파일을 미리 합쳐 넣는다. 대역 줄의 국가 번호(`geoname_id`)로 국가 파일의 국가 코드(`country_iso_code`)를 찾는다.
- 국가 번호가 비거나 찾은 국가 코드가 비면(대륙만 있는 줄 — 아시아 · 유럽) 등록 국가 번호(`registered_country_geoname_id`)로 찾고, 그래도 없으면 그 줄은 넣지 않는다. 사설 주소처럼 표에 없는 출발지는 국가가 null이다.
- GeoLite2 국가 CSV는 팀 GitHub 조직의 `Mantor` 저장소(비공개) `docs/정규화/geoip/`의 두 파일(`GeoLite2-Country-Blocks-IPv4.csv` · `GeoLite2-Country-Locations-utf.csv`)을 그대로 쓴다. 갱신하지 않는다(프로젝트 동안 고정). MaxMind 계정과 키는 필요 없다. 국가를 보는 탐지 규칙이 없어 검색과 화면에만 쓰인다.
- 대역 파일이 IPv4뿐이라 출발지가 IPv6면 국가가 null이다. 두 파일은 `backend` 저장소의 `data/postgres-init/geoip/`에 두고, 초기 데이터를 넣는 작업이 PostgreSQL 컨테이너의 `/docker-entrypoint-initdb.d/geoip/`에서 읽는다. 클라우드에서 이 폴더를 컨테이너에 넣는 방법은 배포할 때 정한다.
- 국가는 로그 소스와 상관없이 GeoIP 테이블에서 찾는다. AWS WAF 원본의 국가 값(`httpRequest.country`)은 필드로 옮기지 않는다(`raw`에 남는다). 같은 출발지는 어느 로그 소스에서 오든 같은 국가다.
- 내부 여부 필드는 더하지 않는다. 내부 주소를 보는 탐지 규칙이 없고, 더하면 공통 스키마(이벤트 스키마 · G-05)를 바꿔야 한다. 출발지는 색인 타입 keyword라 대역으로 찾지 못한다(ADR-131).
- 자산은 이벤트의 `host` 값으로 자산 테이블에서 찾아 이름 · 중요도를 붙인다. 정확히 같은 값만 찾는다.
- `host`는 필수라 모든 로그 소스의 이벤트에 있다(cloudtrail은 일을 처리한 AWS 서비스 — [규칙](#규칙)). aws_waf의 `host`는 웹 ACL 이름(`Login-acl`)이고(G-13), web의 `host`는 G-24가 정한다. 로그 소스마다의 `host` 값이 자산 테이블의 키가 된다.
- 자산 테이블의 칸은 `host_value`(찾는 값 · 고유) · `asset_name` · `asset_criticality` 셋이다.
- 차단 IP 표시의 값은 G-13이 정한다(`collect_blocklist_label`).
- 테이블의 스키마는 G-01이 만든다.

**자산 보강 필드.**

| 필드 | 타입 | 필수 |
|---|---|---|
| `asset_name` | string | 선택 |
| `asset_criticality` | string | 선택 |

- 필드의 정의는 `02-1_EventSchema.md`에 있다. 자산 필드의 이름을 바꾸려면 G-04 담당이 바꾸고 `02-1_EventSchema.md`와 `seams/event-schema.json`을 같이 고친다.
- 중요도는 글자 값이다(ADR-108 — Elasticsearch 색인 타입 keyword).
- 중요도는 `high` · `medium` · `low` 가운데 하나다. 알림의 위험 등급(P1 · P2 · P3)과 다른 값이다.
- 캐시의 키와 만료 시간은 아래 "캐시"에 있다.
- 자산 테이블과 GeoIP 테이블의 칸(이름 · 타입 · 색인)은 이 스토리 담당이 정한다.
- 자산은 `host_value` · `asset_name` · `asset_criticality`(PostgreSQL 타입은 셋 다 text), GeoIP는 `network`(cidr) · `country_code`(char(2) · 비우지 않음)와 GiST 색인(연산자 클래스 `inet_ops`)이다.
- G-01이 이 칸으로 두 테이블(`assets` · `geoip`)을 만든다(G-01 [테이블 정의](G-01_Skeleton.md#테이블-정의)). NiFi 정규화는 읽기만 하는 계정 `nifi_enrich`로 읽는다.
- 차단 IP 목록 테이블(`blocked_ips`)의 칸은 G-01 [테이블 정의](G-01_Skeleton.md#테이블-정의)에 있다. 이 스토리는 주소 `ip`와 끝나는 시각 `ends_at`만 읽는다.

**초기 데이터.**

- 자산과 GeoIP 테이블의 초기 데이터는 이 스토리가 넣는다.
- 자산은 관제 대상 자원(이벤트의 `host` — AWS 서비스 · 웹 ACL · 서버 등)의 이름과 중요도다. 등록 화면은 두지 않는다.
- 초기 데이터를 넣는 작업은 여러 번 돌아도 결과가 같아야 한다. PostgreSQL을 매일 복원하기 때문이다.
- 초기 데이터를 넣는 작업은 PostgreSQL 초기화 폴더 `data/postgres-init/`의 `96_` 이후 파일이다(G-01 [PostgreSQL 스키마 — 초기화 파일과 차례](G-01_Skeleton.md#postgresql-스키마--초기화-파일과-차례) · ADR-138). 로컬과 클라우드가 같은 파일을 쓴다.
- 매일 아침 PostgreSQL이 빈 볼륨으로 처음 뜰 때 파일을 이름 차례로 돌린다. 그래서 초기 데이터를 넣는 작업은 복원(`90_restore.sh`) 뒤에 돈다.
- 초기화 파일이 실패하면 PostgreSQL 컨테이너가 멈춘다. 초기 데이터 파일은 `.sql`로 두고 맨 위에 `\set ON_ERROR_STOP off`를 적어, 이 파일의 오류로는 멈추지 않게 한다.
- 초기 데이터 넣기가 실패하면 트랜잭션이 취소되고 PostgreSQL 컨테이너의 로그에 오류가 남는다. 기동은 이어지고 테이블에는 복원한 값이 남는다.
- `test_normalize_seed_data_twice_keeps_row_count`가 본다.
- 자산 테이블의 칸 타입은 셋 다 text다. `host_value`는 기본 키, `asset_name` · `asset_criticality`는 비우지 않는다.
- 중요도가 `high` · `medium` · `low` 가운데 하나인지는 초기 데이터를 넣는 작업이 넣기 전에 검사하고, 다른 값이 있으면 넣기 실패로 다룬다(로그에 오류를 남기고 기동은 이어진다). 테이블은 이 값을 막지 않으므로 테이블을 직접 고칠 때는 고치는 사람이 세 값만 쓴다.
- 자산 테이블에는 없는 줄만 넣는다(`INSERT … ON CONFLICT DO NOTHING` — G-01 [매일의 복원과 차례](G-01_Skeleton.md#매일의-복원과-차례)). 복원된 줄은 그대로 두고, 초기 데이터 파일에 새로 더한 줄만 들어간다.
- 이미 있는 자산을 고치거나 지울 때는 관리 계정 `zerolog`로 테이블을 직접 고치고 초기 데이터 파일도 같이 고친다. 파일만 고치면 테이블에 반영되지 않는다. 테이블에서 고친 값은 매일의 백업 · 복원으로 이어진다.
- GeoIP 테이블은 비어 있을 때만 한 트랜잭션으로 넣는다. 파일이 바뀌지 않고 줄이 많아(약 29만) 매번 다시 넣지 않는다. 중간에 실패해도 반쯤 찬 테이블이 남지 않는다.
- 자산의 초기 데이터와 중요도의 기준(high: 탐지 규칙이 보거나 건드려지면 관제가 무너지는 것 · medium: 공격 경로가 될 수 있는 자원 · low: 매일 자동으로 쌓이는 운영 기록):

| `host_value` | `asset_name` | `asset_criticality` |
|---|---|---|
| `iam.amazonaws.com` | IAM | high |
| `cloudtrail.amazonaws.com` | CloudTrail | high |
| `logs.amazonaws.com` | CloudWatch Logs | high |
| `signin.amazonaws.com` | 콘솔 로그인 | high |
| `kms.amazonaws.com` | KMS | high |
| `sts.amazonaws.com` | STS | medium |
| `ec2.amazonaws.com` | EC2 | medium |
| `s3.amazonaws.com` | S3 | medium |
| `ecr.amazonaws.com` | ECR | low |
| `elasticloadbalancing.amazonaws.com` | ELB | low |
| `monitoring.amazonaws.com` | CloudWatch 지표 | low |
| `Login-acl` | 웹 ACL | high |
| Juice Shop의 `host`(G-24가 정한다) | Juice Shop | high |

- 표에 없는 `host`는 자산 필드가 null이다(분류하지 않음). low는 확인한 뒤 덜 중요하다고 둔 것이다. 어떤 서비스가 얼마나 기록을 내는지는 클라우드 첫 주에 보고 줄을 더한다.

**캐시.**

- 자주 찾는 값은 Redis에 캐시한다.
- Redis는 백업하지 않는다. 캐시가 비어도 정규화 결과는 같아야 한다. 비면 PostgreSQL에서 다시 찾아 채운다.
- 키는 `enrich:asset:{host}` · `enrich:geo:{출발지}` · `enrich:block:{출발지}`다. 찾지 못한 결과("없음")도 캐시한다. 대부분의 출발지는 차단 IP 목록에 없어, 캐시하지 않으면 이벤트마다 PostgreSQL을 조회한다. 차단 IP는 aws_waf의 deny 기록에서만 찾는다(ADR-125).
- 조회가 실패한 것은 캐시하지 않는다. "없음"으로 캐시하면 PostgreSQL이 돌아온 뒤에도 만료 시간 동안 값이 비어 있다.
- 만료 시간은 자산 1시간 · GeoIP 24시간 · 차단 IP `collect_blocklist_cache_seconds`([정해진 값](#정해진-값))다. Redis는 매일 비므로 자산 · GeoIP는 하루 안에서만 뜻이 있다.
- 차단 여부는 차단 IP 목록에서 끝나는 시각이 지나지 않은 행이 있는지로 본다(해제 뒤에도 행은 남는다 — G-31).
- 차단 직후 `collect_blocklist_cache_seconds` 동안은 그 출발지의 "없음"이 캐시에 남아 표시가 붙지 않는다. 그동안의 재접근은 차단한 주소의 재접근 규칙(G-17)이 놓친다. 그래서 차단 뒤 재접근으로 이 규칙을 확인하는 인수조건(G-31 `test_response_blocked_address_then_alerts_r010`)은 `collect_blocklist_cache_seconds`보다 오래 기다린 뒤 요청한다. 해제 직후 "차단"이 남는 동안은 AWS WAF가 이미 허용해 결과가 deny가 아니므로 이 규칙이 울리지 않는다.
- 차단할 때 알림 서비스가 캐시를 지우지 않는다. Redis는 정규화의 캐시이고 이것 말고는 쓰지 않는다(기본 설계서).

**찾지 못하거나 조회가 실패할 때.**

| 상황 | 결과 |
|---|---|
| 값을 찾지 못한다(목록에 없는 주소 · 출발지 없음) | 자산 · 국가 필드는 null로 둔다. 차단 IP 표시는 붙이지 않는다. 정규화를 이어 간다 |
| 조회가 실패한다(PostgreSQL · Redis가 내려감) | 찾지 못할 때와 같다 — 자산 · 국가 필드는 null로 둔다. 차단 IP 표시는 붙이지 않는다. 정규화를 이어 간다 |

- 차단 IP 표시는 `rule_labels` 안의 값 하나다. 필드 전체를 null로 두지 않고, 이미 있는 표시(AWS WAF가 붙인 것)는 그대로 둔다. 지우면 통과된 웹 공격 규칙(G-17)이 놓친다.
- Redis 응답 · PostgreSQL 연결 · PostgreSQL 응답은 각각 2초까지만 기다리고, 넘으면 조회 실패로 다룬다. Redis 조회가 실패하면 PostgreSQL에서 찾지 않는다. 값을 찾지 못할 때도 조회가 실패할 때도 DLQ로 보내지 않는다. DLQ 사유 코드는 DLQ(토픽 명세 [처리 실패 메시지 — DLQ](02-2_Topics.md#처리-실패-메시지--dlq-topic-dlq))의 일곱 가지뿐이다.
- 조회가 실패하는 동안은 차단 IP 표시가 빠져 차단한 주소의 재접근 규칙이 놓칠 수 있다.
- `test_normalize_lookup_failure_leaves_fields_blank`가 본다.

### 로컬에서 확인한 것
- 이 스토리의 인수조건 12행은 로컬에서 모두 통과했다(2026-12-25).
  - 버전: Kafka 4.3.2 · NiFi 2.13.0 · Redis 8.2 · PostgreSQL 17 · LocalStack 4.14.0
  - 수집 에이전트가 LocalStack의 로그 그룹을 읽어 raw 토픽에 넣는 것도 확인했다.
  - 시험은 로컬 Kafka의 평문 리스너(9092)로 넣었다. `collect_port`의 TLS 연결은 클라우드에서 확인한다.
- 차단 IP 표시는 단위 테스트로만 확인했다. 실제 AWS WAF 기록으로는 G-13의 정규화와 합친 뒤 확인한다.
- NiFi를 멈췄다 다시 띄운 뒤 이어 읽는 것은 로컬 재검증에서 확인했다(`37_로컬_재검증_결과.md` 2절 · 3절).

### 정해진 값
이 스토리가 정의하거나 인수조건 · 본문에서 쓰는 이름이다. 클라우드에서 재지 않은 값이라 만들면서 바꿀 수 있다. 바꾸면 팀에 알린다.

| 이름 | 값 |
|---|---|
| `collect_port` | 5140(수집 엔드포인트. 브로커 0의 바깥 리스너이고 브로커 n은 5140 + n이다. 모든 로그 소스가 같이 쓰고, 로그 소스는 토픽으로 구별한다. 정의는 G-03) |
| `collect_poll_seconds` | 5(로그 그룹을 조회하는 주기. 로컬 검증에서 쓴 값이라 초기값이다. 정의는 이 스토리. 이 스토리의 [테스트](#테스트)에서는 `test_collect_agent_reads_log_group`이 쓰고, G-23의 두 행도 쓴다) |
| `collect_lookback_seconds` | 900(오프셋의 형식이 되돌아보는 구간. 초기값이고 클라우드 첫 주에 AWS가 로그를 내놓기까지의 지연을 재서 다시 본다. 모든 로그 소스가 같이 쓴다. 정의는 이 스토리. 이 스토리의 [테스트](#테스트)는 쓰지 않고 G-23a의 행이 쓴다) |
| `collect_send_timeout_seconds` | 30(한 묶음을 보낸 뒤 확인을 기다리는 시간. 프로듀서의 `delivery.timeout.ms`도 이 값에 맞춘다 — 에이전트가 포기한 건을 클라이언트가 뒤에서 다시 보내지 않게. 정의는 이 스토리. `test_collect_no_ack_keeps_position`이 쓴다) |
| `collect_retry_max_seconds` | 60(재전송하는 간격의 상한. 1초에서 두 배씩 늘린다. 정의는 이 스토리. 간격은 로컬 검증 27번에서 확인했다) |
| `collect_alarm_minutes` | 5(이 시간 동안 확인이 없으면 경고(Warn) 로그. 재전송 한 번마다 남는 Warn과 따로다. 정의는 이 스토리. [테스트](#테스트)는 쓰지 않는다) |
| `collect_count_log_seconds` | 60(로그 소스별 보낸 수와 못 보낸 수를 로그로 남기는 주기. 정의는 이 스토리. [테스트](#테스트)는 쓰지 않는다) |
| `collect_batch_max_bytes` | 1048576(한 요청의 크기 상한. 정의는 G-13. [테스트](#테스트)는 쓰지 않는다) |
| `collect_blocklist_label` | `soc:blocklist`(차단 IP 표시의 값. 정의는 G-13. `test_normalize_enriches_asset_geo_blocklist`가 쓴다) |
| `collect_blocklist_cache_seconds` | 10(차단 IP 여부를 캐시에 두는 시간. 차단 직후 이 시간 동안은 표시가 붙지 않는다. 정의는 이 스토리. G-31의 `test_response_blocked_address_then_alerts_r010`가 이보다 오래 기다린다) |

## 엔드포인트
해당 없음 — 엔드포인트가 없는 스토리다.

## 규칙
<!-- 담당이 채운다. 언제 되고 언제 안 되는가. 지켜야 하는 정의를 대괄호 두 겹으로 가리키며 적는다. 숫자에는 이름을 붙인다(이름 하나에 값 하나). -->
- **보내는 단위:** 수집 에이전트는 CloudTrail 기록 한 건을 메시지 하나로 `logs.raw.trail`에 넣는다([수집 에이전트와 raw 토픽](#수집-에이전트와-raw-토픽)).
- **로그 소스 판별:** 읽은 토픽으로 정한다. 헤더와 메시지 키는 보지 않는다([정규화 흐름](#정규화-흐름)).
- **확인과 오프셋:** 브로커의 확인(`acks=all`)을 받은 건까지만 오프셋(체크포인트)을 갱신하고, 확인이 없으면 같은 건을 재전송한다([확인(ack)과 재전송](#확인ack과-재전송-rq-1--wbs-411--adr-118)).
- **차단 IP 표시:** aws_waf의 deny 기록에만 붙고 cloudtrail 기록에는 붙지 않는다([데이터 보강 (RQ-7)](#데이터-보강-rq-7)).
- **수집 연결:** 클라우드에서는 TLS로 보낸다. 로컬에서 평문 리스너를 쓸지는 정하지 않았다([TLS](#tls)).

**cloudtrail 원본을 이벤트 필드로 옮기기.** 필드의 정의는 이벤트 스키마 [필드](02-1_EventSchema.md#필드-evt-fields)다. `action`(결과)과 `message`(사람이 읽는 한 줄)는 이 절 아래의 "cloudtrail의 `action`" · "cloudtrail의 `message`" 문단, 출발지는 [정규화 흐름](#정규화-흐름), 보강 필드는 [데이터 보강 (RQ-7)](#데이터-보강-rq-7)에 있다.

| 필드 | 원본에서 | 값이 없거나 맞지 않으면 |
|---|---|---|
| `@timestamp` | `eventTime`(이미 ISO 8601 UTC) | 정규화 전 DLQ(`MISSING_REQUIRED` — 필수) |
| `host` | `eventSource`(그 일을 처리한 AWS 서비스 — 예: `iam.amazonaws.com`) | 정규화 전 DLQ(`MISSING_REQUIRED` — 필수) |
| `event_name` | `eventName` | null |
| `user_type` | `userIdentity.type` | null |
| `cloud_account` | `userIdentity.accountId`(그 일을 한 쪽의 계정) | 없거나 숫자 12자리가 아니면 null |
| `cloud_region` | `awsRegion` | null |
| `dst_port` | 보안 그룹에 인바운드를 더하는 기록(`eventName`이 `AuthorizeSecurityGroupIngress`)의 `requestParameters.ipPermissions.items[]`마다 `fromPort`를 `gte`, `toPort`를 `lte`로 — 원본 순서로, 같은 범위는 한 번만. 항목이 없으면 `requestParameters` 바로 아래의 `fromPort` · `toPort`로 범위 하나(옛 호출 방식). 모든 프로토콜(`ipProtocol` `-1`)은 `{"gte": 0, "lte": 65535}` | ICMP · 포트가 없는 항목 · 올바르지 않은 범위(0~65535를 벗어나거나 시작이 끝보다 큼)는 건너뛴다. 남는 것이 없으면 null |
| `user` | `userIdentity`에서 차례로 처음 값이 있는 것: `arn` → `invokedBy` → `userName` → `principalId` → `accountId` | 다 없으면 null |
| `http_method` · `url_path` · `url_query` · `user_agent` · `http_headers` · `dst_ip` | 넣지 않는다(웹 요청의 필드) | — |

- 정규화 이벤트에는 필드 26개를 항상 싣는다. 값이 없거나 넣지 않는 필드는 null이다.
- CloudTrail 원본에도 `userAgent`가 있지만 `user_agent`에 넣지 않는다. 이벤트 스키마에서 `user_agent`는 웹 요청의 User-Agent이고(ADR-174), CloudTrail 규칙(G-16)은 이 값을 보지 않는다. 원본 값은 `raw`에 남는다.
- `user`는 기록의 모양마다 값이 있는 칸이 다르다. IAM 사용자 · 역할 · 루트는 `arn`, AWS 서비스가 스스로 한 일은 `invokedBy`(예: `ec2.amazonaws.com`)에 남는다.
- 다른 계정에서 한 일은 `principalId`에 남는다. 콘솔 로그인에 실패한 IAM 사용자 기록은 `arn`이 없어 `userName`에 남는다. 없는 사용자면 `HIDDEN_DUE_TO_SECURITY_REASONS`다.
- 역할을 빌린 기록은 세션 이름까지 든 `arn`을 그대로 쓴다. 행위 계정으로 묶는 CloudTrail 규칙은 `user` 값으로 알림을 묶는다(G-16).
- 리플레이(G-15)가 행위 계정을 바꿀 때는 `user`를 고르는 순서(`arn` → `invokedBy` → `userName` → `principalId` → `accountId`)로 고른 칸을 바꿔야 한다.
- 한 기록이 포트를 여럿이나 범위로 열 수 있어 `dst_port`는 범위의 목록이다. 시작 포트만 넣으면 20~25번을 연 기록이 22번으로 검색할 때 빠진다. 모든 프로토콜(`-1`)은 원본에 포트 번호가 없어도 모든 포트를 연 것이라 전체 범위로 넣는다. ICMP의 숫자는 포트가 아니라 종류 번호라서 넣지 않는다. 관리 포트 전체 개방 규칙은 `dst_port`가 아니라 원본을 본다(G-16).
- 옛 호출 방식은 권한 항목 없이 `requestParameters` 바로 아래에 `ipProtocol` · `fromPort` · `toPort` · `cidrIp`를 둔다.
- 팀 통합 데이터의 인바운드 추가 기록 18건 가운데 2건이 옛 호출 방식이고, 2건 가운데 하나는 22번을 `0.0.0.0/0`에 연 기록이다. 관리 포트 전체 개방 규칙도 옛 호출 방식을 본다(G-16).
- 공통 스키마도 포트 범위의 목록이다(ADR-181). `seams/event-schema.json`은 배열인지만 보고 항목의 모양(`gte` · `lte`)과 0~65535는 보지 않는다.
- `cloud_account`에 받은 계정(`recipientAccountId`)을 쓰지 않는 것은, 관제하는 계정이 팀 계정 하나라 값이 모두 같아지기 때문이다. 받은 계정은 `raw`에 남는다.
- `userIdentity.accountId`가 없는 기록(AWS 서비스가 스스로 한 일 등)은 계정이 한 일이 아니므로 null이다. 숫자가 아닌 값(익명 접근의 `ANONYMOUS_PRINCIPAL` 등)도 null이다.
- 리플레이(G-15)가 계정 번호를 바꿀 때는 `userIdentity.accountId`를 바꿔야 루트 계정 사용 규칙(그룹 키 AWS 계정)의 대상이 실행마다 달라진다.

**cloudtrail의 `action`(결과).** 원본에는 결과 필드가 없어 정규화가 만든다(이벤트 스키마 [필드](02-1_EventSchema.md#필드-evt-fields) — cloudtrail은 success · failure).

- 원본에 `errorCode`가 있거나 `responseElements.ConsoleLogin`이 `"Failure"`이면 failure, 아니면 success다.
- 콘솔 로그인 실패는 `errorCode` 없이 `errorMessage`("Failed authentication")와 `responseElements.ConsoleLogin`("Failure")으로 남는다. `errorCode`만 보면 success가 되어 R-102(G-25b)가 울리지 않는다.
- EC2의 DryRun 호출(`errorCode` = `Client.DryRunOperation`)도 `action`이 failure가 된다. cloudtrail의 `action` failure를 보는 규칙은 R-102(콘솔 로그인)뿐이라 DryRun의 failure로 울리는 규칙은 없다.
- 실패한 콘솔 로그인 기록의 모양은 AWS 문서의 예시로 정했다. 클라우드 첫 주에 실제 실패 기록 한 건으로 확인한다.
- R-102의 조건은 `event_name`이 ConsoleLogin이고 `action`이 failure인 것이다(G-25b).

**cloudtrail의 `message`(사람이 읽는 한 줄).** 필수 필드다(이벤트 스키마 [필드](02-1_EventSchema.md#필드-evt-fields)). 이벤트 내용을 한 줄로 알아보는 칸이다(색인 타입 text — G-05).

- 형식은 `{eventName} · {user} · {sourceIPAddress} · {action}`이다. 결과가 failure이고 원본에 `errorCode`가 있으면 결과 뒤에 괄호로 붙인다 — `failure(AccessDenied)`.
- `sourceIPAddress` 칸에는 원본 값을 바꾸지 않고 넣는다. AWS 서비스 이름도 남는다(`src_ip`와 같은 값 — ADR-131).
- 값이 없는 칸은 `-`로 둔다. 칸의 자리를 고정해 두 번째 칸이 늘 행위 계정이 되게 한다.
- 요청과 응답의 내용(`requestParameters` · `responseElements`)은 넣지 않는다(기본 설계서 TH-7).
- 예: `ConsoleLogin · kim · 203.0.113.7 · failure` · `RunInstances · arn:aws:sts::123456789012:assumed-role/app/i-0abc · ec2.amazonaws.com · success`

**정규화 전 DLQ의 사유 — 읽지 못할 때 · 값이 없을 때 · 맞지 않을 때.** 사유의 정의는 토픽 명세 [처리 실패 메시지 — DLQ](02-2_Topics.md#처리-실패-메시지--dlq-topic-dlq)다.

- 원본을 읽을 수 없으면(JSON이 아니면) `PARSE_ERROR`, 필수 필드를 채울 원본 값이 없으면 `MISSING_REQUIRED`, 값은 있는데 형식이나 허용 값에 맞지 않으면 `INVALID_VALUE`다.
- cloudtrail에서 `INVALID_VALUE`가 나는 것은 `eventTime`이 있는데 시각(ISO 8601)이 아닐 때다.
- `action` · `source_type`은 정규화가 만든다. `cloud_account` · `dst_port`는 맞지 않으면 null로 두거나 건너뛴다("cloudtrail 원본을 이벤트 필드로 옮기기" 표). 출발지는 IP가 아니어도 원본 문자열로 담는다([정규화 흐름](#정규화-흐름)).
- 정규화는 메시지 하나를 CloudTrail 기록 한 건으로 본다. S3 파일 모양의 `Records` 묶음은 나누지 않는다. 맨 위에 `eventTime`이 없어 `MISSING_REQUIRED`로 간다. 수집 에이전트는 CloudWatch Logs의 로그 이벤트를 한 건씩, 리플레이(G-15)는 파일을 풀어 한 건씩 보낸다.
- 사유를 가르면 정규화 전 DLQ를 보는 사람이 원인을 바로 안다. 값이 없으면 대개 다른 로그 소스의 본문이 잘못 들어온 것이고(토픽 명세), 값이 맞지 않으면 원본이 망가졌거나 형식이 바뀐 것이다.

## 예외
<!-- 담당이 채운다. [규칙](#규칙)의 "안 되는 경우" 한 줄마다 한 행. -->
| 상황 | 응답 (상태 코드 · 오류 코드) | 바뀌는 것 |
|---|---|---|
| JSON이 아니다 | PARSE_ERROR | 정규화 전 DLQ 1건, 정규화 토픽 0건 |
| JSON이지만 `eventTime` · `eventSource` 가운데 하나라도 없다(`Records` 묶음 포함) | MISSING_REQUIRED | 정규화 전 DLQ 1건, 정규화 토픽 0건 |
| `eventTime`이 시각(ISO 8601)이 아니다 | INVALID_VALUE | 정규화 전 DLQ 1건, 정규화 토픽 0건 |
| 브로커의 확인이 없다 | 해당 없음 | 오프셋(체크포인트)을 갱신하지 않고 같은 건을 재전송, `collect_alarm_minutes` 동안 없으면 경고(Warn) 로그 |
| 출발지(`sourceIPAddress`)가 IP가 아니다 | 해당 없음 | `src_ip`에 원본 문자열을 담고 `src_country`는 null, DLQ 아님 |
| 데이터 보강 조회가 실패한다(PostgreSQL · Redis가 내려감) | 해당 없음 | `asset_name` · `asset_criticality` · `src_country`는 null, 차단 IP 표시 없음, 정규화를 이어 감, DLQ 아님 |

## 화면 상태
해당 없음 — 화면이 없는 스토리다.

## 결정과 이유
이 스토리의 결정과 이유는 [`../adr/G-04_CollectCloudTrail.md`](../adr/G-04_CollectCloudTrail.md)에 적는다.

## 테스트
인수조건은 스토리 파일(`../stories/`)에 있다(ADR-123). 다른 문서가 이 스토리의 "[테스트](#테스트)"라고 적은 곳은 아래 스토리 파일들의 인수조건 표를 뜻한다.

- 스토리 파일의 인수조건이 전부 통과해야 그 스토리가 닫힌다.
- 담당이 [예외](#예외)에 예외를 더하면 그 예외의 행을 해당 스토리 파일에 더한다.

| 스토리 | 스토리 파일 | 인수조건 행 |
|---|---|---|
| G-04a CloudTrail 로그가 수집되어 정규화된다 | [`../stories/G-04a.md`](../stories/G-04a.md) | 6 |
| G-04b 읽을 수 없는 원본은 사유와 함께 정규화 전 DLQ에 남는다 | [`../stories/G-04b.md`](../stories/G-04b.md) | 3 |
| G-04c 정규화할 때 자산 · 국가 · 차단 IP 목록 정보가 붙는다 | [`../stories/G-04c.md`](../stories/G-04c.md) | 3 |

행을 읽을 때 알아 둘 것:

- 12행 가운데 9행은 견본을 raw 토픽에 넣는 것으로 시작한다. 나머지 셋은 `test_normalize_seed_data_twice_keeps_row_count` · `test_collect_no_ack_keeps_position` · `test_collect_agent_reads_log_group`(LocalStack 로그 그룹에서 시작)이다.
- `test_collect_agent_reads_log_group`은 에이전트가 로그 그룹을 읽어 raw 토픽에 넣는 것까지 본다. 그 뒤의 정규화는 `test_collect_cloudtrail_sample_normalizes`가 본다.
- 정규화 실패를 확인하는 인수조건 셋(`test_collect_broken_json_goes_to_dlq` · `test_collect_missing_required_goes_to_dlq` · `test_collect_invalid_value_goes_to_dlq`)의 DLQ는 정규화 전 DLQ다.
- `test_normalize_enriches_asset_geo_blocklist`의 세부 값(자산 항목 · 국가 값)은 G-04 담당이 정한다. 이 행은 빈 캐시에서 시작한다.
- 차단 IP 표시는 aws_waf의 deny 기록에만 붙는다(ADR-125). 그래서 cloudtrail 기록을 쓰는 `test_normalize_enriches_asset_geo_blocklist`의 Then에는 표시가 없다.
- `test_normalize_lookup_failure_leaves_fields_blank`는 PostgreSQL만 내린다. Redis가 내려간 경우는 단위 테스트로 본다.
- `test_collect_cloudtrail_sample_normalizes`는 필드 값을 [규칙](#규칙)의 필드 표 · `action` · `message` 규칙과 견준다. 견본에는 `errorCode` 없이 실패한 콘솔 로그인과 `arn` 없이 `invokedBy`만 있는 AWS 서비스 기록을 넣는다. 둘이 틀리면 R-102(G-25b)와 행위 계정으로 묶는 CloudTrail 규칙(G-16)이 어긋난다. 행을 따로 두지 않은 것은 G-04a가 이미 여섯 행이라 더 늘리지 않으려는 것이다(ADR-121은 다섯 행 이하를 기준으로 삼는다).
- `test_collect_sg_ingress_port_is_extracted`는 포트를 20~25번으로 연 기록을 쓴다. 포트 하나만 연 기록은 시작과 끝이 같아, 끝 포트를 잘못 옮겨도 통과하기 때문이다(ADR-181).
- `test_collect_no_ack_keeps_position`은 오프셋이 바뀌지 않는 것과 같은 건을 재전송하는 것만 본다.
- `test_collect_invalid_value_goes_to_dlq`의 Given은 `eventTime`이 시각 형식이 아닌 원본이다. `action`은 원본에 없고 정규화가 만드는 값이라, cloudtrail에서 `INVALID_VALUE`가 나는 것은 이 경우다([규칙](#규칙)). `test_collect_missing_required_goes_to_dlq`(시각 값이 없음)와 짝을 이룬다.

## 태스크
태스크 표는 스토리 파일에 있다(ADR-123) — `../stories/G-04a.md` · `../stories/G-04b.md` · `../stories/G-04c.md`. 태스크는 스토리 파일의 스토리 번호를 가리킨다.

## 정하지 못한 것
<!-- 기본 설계서나 공통 인터페이스 명세에 답이 없어 못 정한 것 · [이 기능이 하는 일](#이-기능이-하는-일)과 [테스트](#테스트)를 고쳐야 하는 것 · 다른 스토리와 겹치는 것. 한 줄에 하나. 없으면 "없음". -->
먼저 정할 것 — 인수조건이 답을 기다리는 것은 없다.

- **Juice Shop 자산 줄의 `host` 값** — 자산 초기 데이터의 Juice Shop 줄([데이터 보강 (RQ-7)](#데이터-보강-rq-7))은 G-24가 `host`에 넣을 값을 정해야 채운다. 보강 인수조건은 cloudtrail 기록 하나로 보아 기다리지 않는다.
- **로그 그룹을 조회하는 호출 수** — `collect_poll_seconds`마다 조회하는 호출 수가 API 한도에 걸리지 않는지 확인하지 않았다. G-04 담당이 확인한다.
- **관제 대상 EC2에 접속하는 방법** — 설치 스크립트를 돌리고 `journalctl`을 보려면 서버에 접속해야 한다. G-03 담당이 정한다. 정해지면 코드와 인증서를 서버로 옮기는 방법을 G-04 담당이 설치 스크립트에 맞춘다.
- **확인하는 인수조건이 없는 [이 기능이 하는 일](#이-기능이-하는-일) 규칙** — 열셋이다. 헤더와 키를 두지 않음 · PublishKafka의 트랜잭션 끔 · Kafka에 쓰지 못한 건을 다시 씀 · 모든 프로토콜(`-1`)은 전체 포트로 · 옛 호출 방식의 포트 · 재전송하는 간격 늘리기 · 멱등 설정 · 경고 로그 · 묶음의 확인을 다 받은 뒤 체크포인트를 쓰고 이름을 바꿔 덮음 · 로그 소스마다 체크포인트의 시각을 따로 둠 · 건수 로그 · 비정상으로 끝나면 다시 띄움 · 출발지와 행위 계정이 둘 다 null이어도 저장. 인수조건을 더할지 G-04 담당이 정한다.
- **CloudTrail 추적의 S3 버킷을 매일 지우는지** — 추적 · 로그 그룹 · S3 버킷은 이 스토리가 만든다(ADR-126). 추적은 기록을 넣을 S3 버킷이 있어야 만들 수 있고, 로그 그룹으로도 보내는 것은 추적에 따로 켜는 설정이다. 매일 지우는 자원(G-10 [매일 지우는 것과 남기는 것](G-10_DailyCycle.md#매일-지우는-것과-남기는-것))에 넣을지 남길지는 G-10 담당과 정한다.
- **`collect_lookback_seconds`의 초기값 900** — 클라우드 첫 주에 AWS가 로그를 내놓기까지의 지연 분포를 로그 소스마다(CloudTrail · AWS WAF) 재서 다시 본다. 모자라면 같이 쓰는 이 값을 늘린다([정해진 값](#정해진-값)). G-04 담당이 정한다.
