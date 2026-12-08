# 02-2 Kafka 토픽
> 트리: 부품 · 상위: 02_DevSpec.md
> 참조: [[TERM]] [[EVT-Source]]

## 1. 토픽 {#TOPIC-List}
| 토픽 | 생산 | 소비 | 메시지 값 | 메시지 키 |
|---|---|---|---|---|
| `logs.raw.trail` | 수집 · 정규화 파트(수집 에이전트) · 수집 · 정규화 파트와 스트림 · 탐지 파트(재생 스크립트 — WBS 5.1.2, `G-15_Replay.md`)(둘 다 수집 포트로 직접 넣는다) | 수집 · 정규화 파트(NiFi 정규화) | [[TERM]]의 원본 로그 한 건의 바이트 그대로. 발생원은 cloudtrail이다 — 토픽이 말한다. 받은 시각은 Kafka 레코드 타임스탬프에 둔다 | 두지 않는다 |
| `logs.raw.waf` | 수집 · 정규화 파트(수집 에이전트) | 수집 · 정규화 파트(NiFi 정규화) | 위와 같다. 발생원은 aws_waf다 | 두지 않는다 |
| `logs.raw.juice` | 수집 · 정규화 파트(Fluent Bit) | 수집 · 정규화 파트(NiFi 정규화) | Fluent Bit kafka 출력의 레코드 하나(읽은 시각 · 파일 경로 · 읽은 위치 · 로그 줄 — `G-24_WebLog.md`). 발생원은 web이다 | 두지 않는다 |
| `logs.normalized` | 수집 · 정규화 파트(NiFi 정규화) | 수집 · 정규화 파트(NiFi 적재) · 스트림 · 탐지 파트(탐지 잡) | [[TERM]]의 정규화 이벤트 하나 | 출발지, 없으면 로그를 낸 자원 |
| `alerts.new` | 스트림 · 탐지 파트(탐지 잡) | 스트림 · 탐지 파트 · 백엔드 파트(알림 잡 — WBS 4.4.1) · ML 파트(ML 서비스 — 정탐 확률 계산. 알림 잡과 다른 소비자 그룹으로 따로 읽는다) | [[TERM]]의 탐지 결과 하나 — 규칙에 걸린 이벤트 한 건마다 하나(건수를 세는 규칙은 기준을 넘을 때 하나). 규칙 · 묶는 기준 값 · 위험 레벨 · 발생 시각(`occurred_at`) · 탐지 결과 식별자(`detection_id`)를 싣는다([[ALERT-Fields]]). 알림 잡은 한 건을 알림 한 건으로 저장하고, 탐지 결과 식별자가 같은 것은 한 번만 저장한다(2026-12-07 · 2026-12-08 — 묶기는 고도화, `G-20_OpenAlert.md`) | 규칙 번호 + 묶는 기준 값 |
| 정규화 전 DLQ(이름 미정) | 수집 · 정규화 파트(NiFi 정규화) | 사람이 본다 | 원본 + 실패한 단계 + 사유 코드(정규화 실패 — `PARSE_ERROR` · `MISSING_REQUIRED` · `INVALID_VALUE`) | 발생원 값 |
| 정규화 후 DLQ(이름 미정) | 수집 · 정규화 파트(NiFi 적재) · 스트림 · 탐지 파트(탐지 잡 · 알림 잡) · 백엔드 파트(알림 잡 — WBS 4.4.1) | 사람이 본다 | 원본(알림 저장 단계는 탐지 결과 메시지) + 실패한 단계 + 사유 코드(적재 · 탐지 · 알림 저장 실패 — `INDEX_REJECTED` · `RULE_ERROR` · `ALERT_SAVE_FAILED`) | 발생원 값 |

토픽은 이 일곱뿐이다(원본 셋 · 정규화 · 알림 · DLQ 둘 — 정규화 전 · 후. 2026-12-08 `../adr/00_공통_결정기록.md` ADR-118 — 그 전에는 DLQ 하나(`logs.dlq`)로 여섯이었다). 두 DLQ 토픽의 이름은 미정이다 — 토픽을 처음 만드는 `G-01_Skeleton.md`(로컬 컴포즈) 담당이 정하고 이 표에 적는다(`G-03_CloudSkeleton.md`는 같은 이름으로 클라우드에 만든다). 원본 토픽은 v0.26(2026-12-06 팀 결정)에 발생원마다 하나씩 셋으로 나눴다 — 그 전에는 `logs.raw` 하나였다. 요청 · 결과 토픽(`ml.requests` · `ml.results`)은 만들지 않는다. 2차 탐지(규칙이 놓친 것을 ML이 찾는 것)는 2026-12-04(v0.23)에 뺐다. 2026-12-07에 더한 정탐 확률의 ML 서비스는 `alerts.new`만 따로 읽어 계산한 값을 PostgreSQL의 알림 행에 쓴다 — 결과를 토픽으로 내지 않는다(`G-36_MLProbability.md`).

v0.31(2026-12-08, 사용자 결정): ML 서비스가 `logs.normalized`의 이벤트 전부도 읽는다(`../adr/00_공통_결정기록.md` ADR-116). `alerts.new`를 따로 읽는 것과 결과를 알림 행에 쓰는 것은 그대로다 — 토픽은 여섯 그대로다. 제출 문서(시스템 아키텍처 정의서의 토픽 표 — ML 서비스는 알림 토픽만)와 달랐다 — 제출 문서 v1.2(시스템 아키텍처 정의서 · 요구사항 정의서)에 반영했다(2026-12-08, 판 번호는 그대로). 재검토에서 3절의 인수조건 집계 수를 216행으로 고쳤다. 재검토 뒤 파트를 WBS v1.2에 맞췄다(`logs.normalized` · `alerts.new`의 소비 칸 — "ML 담당"을 WBS 5.2.5의 수행 "ML 파트"로). 팀원 의견 수정본 반영(ADR-118): ML 서비스는 `alerts.new`만 읽는다 — 위 ADR-116 문장과 `logs.normalized`의 ML 소비자 그룹을 지웠고, DLQ를 정규화 전 · 후 둘로 나눠 토픽은 일곱이다(이름은 미정 — G-01 담당). 스토리 쪽 행이 바뀌어 3절의 인수조건 집계 수는 214행이다. 재검토 3 반영(ADR-119): 담당 파트를 WBS대로 적었다 — 재생 스크립트(`logs.raw.trail`의 생산)는 수집 · 정규화 파트와 스트림 · 탐지 파트(WBS 5.1.2), 알림 잡(`alerts.new`의 소비 · 정규화 후 DLQ의 생산)은 스트림 · 탐지 파트와 백엔드 파트(WBS 4.4.1)다. 3절의 인수조건 집계 수는 215행이다.

**발생원은 토픽으로 가린다(v0.26).** 발생원 값([[EVT-Source]])마다 원본 토픽이 하나다 — cloudtrail은 `logs.raw.trail`, aws_waf는 `logs.raw.waf`, web은 `logs.raw.juice`. 보내는 쪽은 자기 발생원의 토픽에만 넣는다. 정규화는 읽은 토픽으로 발생원을 정하고, 레코드 헤더와 메시지 키는 붙어 있어도 보지 않는다. v0.25까지의 "헤더 `X-Log-Source`를 먼저 보고 없으면 메시지 키" 규칙과 DLQ 사유 `UNKNOWN_SOURCE`는 없앴다. 다른 발생원의 본문이 들어오면 그 토픽의 발생원으로 정규화하다 실패해 DLQ로 간다 — JSON이면 `MISSING_REQUIRED`, JSON이 아니면 `PARSE_ERROR`다(2026-12-06 로컬 재검증, `38_v0.26_변경기록_1206.md` 3절). 원본 토픽에 메시지 키를 두지 않는 이유: 발생원은 토픽이 말하고, 키를 발생원 값으로 고정하면 한 토픽의 메시지가 모두 한 파티션에 몰린다.

원본 토픽과 정규화 토픽에는 같은 로그가 두 번 들어 있을 수 있다. 보내는 쪽이 브로커의 확인(ack)을 받지 못한 건을 다시 보내기 때문이다. 토픽에서는 지우지 않고 적재와 탐지가 `event_id`로 가린다(`02-1_EventSchema.md` [[EVT-Id]]).
원본 토픽에는 보내는 쪽 셋이 관제 대상 VPC에서 인터넷 · 수집 포트(NLB)를 거쳐 직접 넣는다(v0.22, 데이터 흐름도 v3). NiFi에는 수신 흐름이 없고 원본 토픽을 소비자로 읽는다. 그래서 NiFi가 내려가 있어도 원본은 토픽에 쌓이고, NiFi가 돌아오면 그 자리부터 읽는다. 바깥에서 닿는 리스너와 클러스터 안의 리스너는 따로 둔다(`G-03_CloudSkeleton.md`).

바깥 리스너에는 계정 인증(SASL)과 토픽별 권한(ACL)을 넣지 않는다(2026-12-05 팀 결정). 접근 제한은 NLB 보안 그룹 하나라, 허용한 주소(수집 에이전트 서버)에서는 일곱 토픽 모두에 쓰고 읽을 수 있다 — 남는 위험이다(기본 설계서 TH-5). 그래서 "쓰기 권한이 없다"는 오류는 생기지 않는다.

원본 토픽의 값을 원본 바이트 그대로 두는 이유(2026-12-03 로컬 검증 반영): `event_id`는 원본 바이트로 계산하므로 값에 다른 것을 덧붙이면 계산할 때 다시 떼어 내야 한다. 발생원은 토픽이, 받은 시각은 레코드 타임스탬프가 말한다(v0.26 — 그 전에는 발생원을 키와 헤더에 두었다).

정규화 토픽의 키를 출발지로 두는 이유: 같은 출발지의 이벤트가 같은 파티션에 순서대로 들어가야 건수를 세는 탐지가 정확하다.

| 설정 | 값 | 비고 |
|---|---|---|
| 복제 수 | 3 | 브로커 3대(Kafka 4.3.2 · KRaft — 버전의 정본은 기본 설계서 §4.3). 보내는 쪽은 `acks=all`로 확인을 받는다 |
| 보관 | 24시간 | 디스크가 브로커마다 15GB이고 클러스터를 매일 지운다. 오래 두는 것은 검색 저장소가 맡는다 |
| 토픽 자동 생성 | 끔(`auto.create.topics.enable=false`) | 일곱 토픽은 기동 절차가 만든다(2026-12-08 ADR-118 — DLQ를 둘로 나눴다. 만드는 일은 `G-03_CloudSkeleton.md`의 범위다 — v0.27). 켜 두면 보내는 쪽이 토픽 이름을 틀리게 적어도 오류 없이 새 토픽이 생기고 로그가 거기에 쌓여 사라진 것처럼 보인다. 꺼 두어야 "없는 토픽" 오류가 나고 보내는 쪽이 경보를 낸다(`G-23_NoLoss.md`). 2026-12-05 검수에서 더했다 `[초안 — 인프라 · 수집 담당 확인]` |
| 파티션 수 · 소비자 그룹 이름 | 정하지 않았다 | 스트림 · 탐지 파트가 정해 이 표에 더한다. 바꾸면 전후 처리량을 적는다. `alerts.new`를 읽는 ML 서비스의 소비자 그룹 이름은 ML 담당이 정한다(알림 잡의 그룹과 달라야 한다). |

## 2. 처리 실패 메시지 — DLQ {#TOPIC-DLQ}
정규화 · 적재 · 탐지 · 알림 저장에 실패한 메시지는 DLQ로 보내고 다음 메시지로 넘어간다. 멈추지 않는다. DLQ는 둘이다 — 정규화 실패(원본을 읽거나 바꾸지 못함)는 정규화 전 DLQ로, 적재 · 탐지 · 알림 저장 실패는 정규화 후 DLQ로 보낸다(2026-12-08 — ADR-118. 두 토픽의 이름은 미정 — 1절). 사유 코드와 메시지 모양은 그대로다.

| 사유 코드 | 단계 | 뜻 |
|---|---|---|
| `PARSE_ERROR` | 정규화 | 원본을 읽을 수 없다 |
| `MISSING_REQUIRED` | 정규화 | 필수 필드를 채울 수 없다. 다른 발생원의 본문이 잘못된 토픽에 들어온 경우도 대개 이 사유다(v0.26) |
| `INVALID_VALUE` | 정규화 | 허용 값이 아니다 |
| `INDEX_REJECTED` | 적재 | 검색 저장소가 문서를 거부했다 |
| `RULE_ERROR` | 탐지 | 규칙을 평가하다 오류가 났다 |
| `ALERT_SAVE_FAILED` | 알림 저장(알림 잡) | 알림과 처리 이력의 저장을 `alert_save_retry`번 다시 시도해도 실패했다(`G-07_AlertFeed.md`) |

`UNKNOWN_SOURCE`와 `ALERT_SAVE_FAILED`는 2026-12-03 로컬 검증을 반영해 더했다(변경 기록 `27_검증_반영_변경기록_1203.md` C-01 · C-06). 2026-12-05(v0.22)에 데이터 흐름도 v3에 맞춰 둘의 단계를 옮겼다 — `UNKNOWN_SOURCE`는 NiFi 수신(ListenHTTP)이 없어져 정규화가 가리고, `ALERT_SAVE_FAILED`는 백엔드가 아니라 Spark 알림 잡이 낸다. 알림 저장이 롤백된 뒤 건너뛰면 알림이 PostgreSQL에서 사라지므로 DLQ에 남긴다(`32_v3_반영_변경기록_1205.md` V-02 · V-05). 2026-12-05(v0.25)에 로컬 재검증(`37_로컬_재검증_결과.md`)을 반영해 `UNKNOWN_SOURCE`의 조건을 "헤더가 없으면 메시지 키를 본다"로 고쳤다 — Fluent Bit의 kafka 출력이 레코드 헤더를 붙이지 못한다. 2026-12-06(v0.26)에 `UNKNOWN_SOURCE`를 없앴다 — 발생원을 토픽으로 가리므로 모르는 발생원이 생기지 않는다. 사유 코드는 일곱 → 여섯이다.

## 3. 테스트
아래 세 이름은 스토리 명세 9절의 행으로 닫는다(v0.27 — `41_전체_검증_결과_1206.md`의 지적). 같은 이름의 행은 스토리 명세에 없고 인수조건 집계(215행 — 2026-12-08 ADR-119 반영. ADR-118 반영 때 214행, v0.31 재검토에서 216행, 그 전에는 206행이라 적었다)에도 들어가지 않는다. 짝은 이름 목록 아래 표에 있다.

test_normalized_topic_carries_schema_events_only
test_failed_message_goes_to_dlq_with_reason
test_pipeline_continues_after_failed_message

| 이 문서의 이름 | 닫는 스토리 행 |
|---|---|
| test_normalized_topic_carries_schema_events_only | `test_collect_cloudtrail_sample_normalizes`(G-04) — 정규화 토픽의 건이 전부 스키마 검사를 통과한다. `test_collect_awswaf_sample_normalizes`(G-13)는 건수 · 발생원 값 · DLQ 0건만 본다(v0.28 — 발생원 값을 더해 적었다. 스키마 검사는 Then에 없다) |
| test_failed_message_goes_to_dlq_with_reason | 사유마다 한 행 — `test_collect_broken_json_goes_to_dlq` · `test_collect_missing_required_goes_to_dlq` · `test_collect_invalid_value_goes_to_dlq`(G-04) · `test_collect_wrong_topic_body_goes_to_dlq`(G-13) · `test_load_unknown_field_is_rejected`(G-05 — `INDEX_REJECTED`. v0.28에서 더했다. 사유 여섯 가운데 이 짝이 빠져 있었다) · `test_detect_rule_error_goes_to_dlq`(G-06) · `test_alert_save_failure_goes_to_dlq`(G-07) |
| test_pipeline_continues_after_failed_message | `test_collect_broken_json_goes_to_dlq`(G-04 — 깨진 한 건 뒤의 정상 한 건이 정규화 토픽에 간다) · `test_detect_rule_error_goes_to_dlq`(G-06) · `test_alert_save_failure_goes_to_dlq`(G-07 — 둘째 건이 저장된다) |
