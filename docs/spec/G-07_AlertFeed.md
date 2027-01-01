# G-07 새 알림이 관제 메인에 바로 뜬다
> 트리: 하위 · 상위: 02_DevSpec.md — 이 문서는 기본 설계서(`02_DevSpec.md`) 아래의 스토리 명세다. 기본 설계서가 정한 것을 따르고, 새로 정하지 않는다.
스토리 담당: 윤동호(G-07a · G-07b, 12/16 김영서에게서 넘겨받음) · 김영서(G-07c · G-07d · G-07e, 12/17 윤동호에게서 넘겨받음) · 파트: 백엔드 파트(알림 처리 작업의 저장 — WBS 4.3.1) · 프론트 파트 · 릴리즈 R2 · 우선순위 필수 · 인수조건: 초안 24행 · 에픽: 스토리마다 다르다 — G-07a RQ-9 · G-07b RQ-9 · G-07c RQ-16 · G-07d RQ-16 · G-07e RQ-18(아래 스토리 표)

**한눈에**

- 하는 일: 알림 처리 작업이 탐지 결과를 PostgreSQL에 알림으로 저장하고, 알림 서비스가 목록 · 요약 · 스트림으로 관제 메인에 보인다.
- 스토리는 다섯이다: G-07a(저장) · G-07b(저장 실패와 다시 시작) · G-07c(목록과 요약) · G-07d(목록의 오류) · G-07e(스트림).
- 문서 상태: [이 기능이 하는 일](#이-기능이-하는-일)과 [테스트](#테스트)는 초안이다. [엔드포인트](#엔드포인트) · [규칙](#규칙) · [예외](#예외) · [화면 상태](#화면-상태)와 [결정과 이유](#결정과-이유)는 담당이 채웠다. 명세는 Ready다(Definition of Ready). 태스크 16개는 스토리 파일의 태스크 표와 `docs/tasks/G07-Task/`에 있다.
- 검수할 때 볼 것:
  - [알림 테이블 (`alerts`)](#알림-테이블-alerts)과 [알림 응답 모양](#알림-응답-모양)이 G-19 · G-20 · G-21 · G-27 · G-36 · `02-3_Alert.md`와 맞는가.
  - [스트림 (`GET /alerts/stream`)](#스트림-get-alertsstream)의 인증(fetch + `Authorization` 헤더)이 G-02의 게이트웨이 규칙과 맞는가.
  - 더한 인수조건 두 행(`test_alert_invalid_message_goes_to_dlq` · `test_alert_invalid_priority_filter_is_400`)과 Given · Then을 구체화한 세 행의 뜻이 바뀌지 않았는가.
  - 스토리 다섯이 "저장"과 "목록 · 요약 · 스트림"으로 갈린 선이 맞는가(스토리 나눔은 초안이다).

[이 기능이 하는 일](#이-기능이-하는-일)과 [테스트](#테스트)는 이 스토리를 고른 계획 회의에서 팀이 같이 읽고 확정한다. 확정한 뒤에 바꿔야 하면 정하지 못한 것에 적고 계획 회의에서 정한다.

참고 초안은 `docs/drafts/02-8_AlertHandling.md`다. 기본 설계서의 옛 판 기준이라 그 뒤의 결정은 들어 있지 않다. 그대로 옮기지 않는다.
초안에 남은 옛 내용은 아래와 같다. 다르면 이 문서가 맞다.

- 종결 요청과 관리자 승인 · 승인 대기 · admin
- Redis 미종결 알림 키와 스트림 티켓
- 백엔드가 알림 토픽을 읽는 것
- 알림 메시지의 `kind`

**스토리.** 이 명세는 스토리 다섯 개로 나눈다(ADR-121). 스토리 하나는 한 사람이 이삼일에 닫는 크기(인수조건 다섯 행 이하)다.

- 백로그(`GOALS.md`)의 행과 Redmine의 스토리 일감은 이 명세를 나눈 스토리 하나하나다.
- 이 문서([이 기능이 하는 일](#이-기능이-하는-일) · [엔드포인트](#엔드포인트) · [규칙](#규칙) · [예외](#예외) · [화면 상태](#화면-상태)와 [결정과 이유](#결정과-이유) · 정하지 못한 것)는 나눈 스토리들이 같이 쓴다.
- 스토리마다의 인수조건과 태스크 표는 스토리 파일 `../stories/G-번호.md`에 있다(ADR-123).
- 스토리는 그 파일의 인수조건이 전부 통과하면 닫힌다. 태스크는 스토리 번호를 가리킨다.
- G-07이라고만 적은 곳은 나눈 스토리 전부를 가리킨다.
- "먼저" 칸은 그 스토리의 인수조건을 돌리기 전에 닫혀 있어야 하는 스토리다(정본은 `../ORDER.md` [스토리마다 먼저 있어야 하는 것](../ORDER.md#스토리마다-먼저-있어야-하는-것)).
- 스토리 나눔은 초안이다. 이 스토리를 고른 계획 회의에서 확인한다.

| 스토리 | 무엇 | 에픽 | 관련 RQ | [테스트](#테스트) 행 | 선행 스토리 |
|---|---|---|---|---|---|
| G-07a | 알림 처리 작업이 탐지 결과 한 건을 알림 한 건으로 저장한다 | RQ-9 관계형 데이터 저장(PostgreSQL) | 없음 | 6 | G-06b |
| G-07b | 알림 저장이 실패하거나 잡이 다시 떠도 알림을 잃지 않는다 | RQ-9 관계형 데이터 저장(PostgreSQL) | RQ-6 | 4 | G-07a |
| G-07c | 관제 메인의 알림 목록이 위험 등급 순으로 보인다 | RQ-16 관제 대시보드 | RQ-13 · RQ-15 · RQ-45 | 9 | G-07a · G-02d |
| G-07d | 잘못된 알림 목록 조회는 오류로 알린다 | RQ-16 관제 대시보드 | 없음 | 4 | G-07c |
| G-07e | 새 알림이 새로 고침 없이 목록에 뜬다 | RQ-18 실시간 알림 표시 | 없음 | 1 | G-07c |

## 따르는 정의의 내용
기본 설계서와 공통 명세(이벤트 스키마 · 토픽 명세 · 알림 명세)에서 이 문서가 쓰는 용어와 정의의 내용이다. 다른 문서를 찾아가지 않아도 된다. 스토리 파일(`../stories/G-07*.md`)의 "이 스토리를 만드는 데 필요한 것"을 모았다. 정본과 다르면 정본이 맞다.

**용어.**

| 용어 | 뜻 | 쓰는 스토리 |
|---|---|---|
| 탐지 작업 · 알림 처리 작업 | 따로 도는 작업 둘. 탐지 작업은 Spark에서 돌며 규칙에 걸린 이벤트마다 탐지 결과를 알림 토픽에 쓴다. 알림 처리 작업은 알림 서비스 안에서 그것을 읽어 알림으로 PostgreSQL에 저장한다(ADR-176) | G-07a · G-07b |
| 탐지 결과 | 탐지 작업이 규칙에 걸린 이벤트 한 건(건수를 세는 규칙은 기준을 넘은 것 하나)으로 만든 하나. 알림 토픽의 메시지 하나이고 알림 한 건이 된다 | G-07a |
| 탐지 결과 | 탐지 작업이 규칙에 걸린 이벤트 한 건으로 만든 하나. 알림 토픽의 메시지 하나이고 알림 한 건이 된다 | G-07b |
| 탐지 결과 | 탐지 작업이 알림 토픽에 쓴 메시지 하나. 알림 한 건이 된다 | G-07e |
| 알림 | 탐지 규칙이 만든 처리 대상 한 건. 탐지 결과는 토픽의 메시지이고, 알림은 알림 처리 작업이 그것을 PostgreSQL에 저장한 한 건이다 | G-07a |
| 알림 | 탐지 결과를 알림 처리 작업이 PostgreSQL에 저장한 한 건 | G-07b |
| 알림 | 탐지 규칙이 만든 처리 대상 한 건. 요원이 열면 확인되고, 확인한 알림을 판정과 메모로 종결한다 | G-07c |
| 알림 | 탐지 규칙이 만든 처리 대상 한 건. 알림 처리 작업이 PostgreSQL에 저장한다 | G-07d |
| 알림 | 알림 처리 작업이 탐지 결과를 PostgreSQL에 저장한 한 건 | G-07e |
| 미종결 알림 | 종결되지 않은 알림(NEW · ACK). 같은 규칙 · 같은 그룹 키 값이 또 걸리면 새 알림이 된다 | G-07a |
| 미종결 알림 | 종결되지 않은 알림(NEW · ACK) | G-07c · G-07d |
| 위험 등급 | 규칙에 적어 둔 위험의 크기. P1 · P2 · P3. 규칙마다 정하고 점수로 다시 계산하지 않는다 | G-07a |
| 위험 등급 | 규칙에 적어 둔 위험의 크기. P1 · P2 · P3 | G-07c |
| 상태 변경 이력 | 알림의 상태나 담당 요원이 바뀔 때마다 한 줄씩 남는 기록(알림 번호 · 이전 상태 · 다음 상태 · 메모 · 바꾼 사람 · 시각) | G-07a |
| 상태 변경 이력 | 알림의 상태나 담당 요원이 바뀔 때마다 한 줄씩 남는 기록. 알림 처리 작업은 알림을 만들 때 한 줄을 쓴다 | G-07b |
| 담당 요원 | 알림을 확인한(상세를 연) 요원. 알림 테이블의 `assignee_id`(사용자 식별자)이고 NEW에서는 비어 있다 | G-07a · G-07c |
| ACK(확인) | 요원이 알림 상세를 열면 저절로 일어나는 전이(NEW→ACK). 연 요원이 담당 요원이 된다 | G-07c |
| 정탐 확률 | 알림 서비스가 알림을 저장한 뒤 기다리지 않고 요청해 ML 서비스가 알림 하나마다 계산한, 그 알림이 정탐일 확률(ADR-177). 위험 등급 · 정탐 비율 · 탐지 성능 평가와는 다른 값이다 | G-07c |
| 정탐 확률 | 알림 서비스가 알림을 저장한 뒤 기다리지 않고 요청해 ML 서비스가 알림 하나마다 계산한, 그 알림이 정탐일 확률(ADR-177). 알림이 먼저 저장되고 확률은 뒤에 붙는다 | G-07e |
| 게이트웨이 · 서비스 | 게이트웨이(Spring Cloud)는 화면의 요청을 받아 토큰을 확인하고 맡은 서비스로 보낸다. 알림 서비스는 그 뒤의 서비스 넷 가운데 하나다 | G-07d |
| 알림 처리 작업 | 알림 서비스 안에서 도는 작업. 소비자 그룹 `alert-save`로 알림 토픽(`alerts.new`)의 탐지 결과를 읽어 알림으로 PostgreSQL에 저장한다(ADR-176) | G-07e |

**지켜야 하는 정의.** 이 문서 [이 기능이 하는 일](#이-기능이-하는-일)에 있는 것은 뺐다.

| 무엇 | 내용 | 정본 | 쓰는 스토리 |
|---|---|---|---|
| `alerts.new` | 알림 토픽. 탐지 작업이 쓰고 알림 처리 작업이 읽는다. ML 서비스는 읽지 않는다(ADR-177). 메시지 하나가 탐지 결과 하나다. 메시지 키는 규칙 번호 + 그룹 키 값이다 | 토픽 명세 [토픽](02-2_Topics.md#토픽-topic-list) · [정규화 토픽과 알림 토픽](02-2_Topics.md#정규화-토픽과-알림-토픽) | G-07a |
| `alerts.new` | 알림 토픽. 탐지 작업이 쓰고 알림 처리 작업이 읽어 저장한다. 메시지 하나가 탐지 결과 하나다 | 토픽 명세 [토픽](02-2_Topics.md#토픽-topic-list) · [정규화 토픽과 알림 토픽](02-2_Topics.md#정규화-토픽과-알림-토픽) | G-07b |
| `alerts.new` | 알림 토픽. 탐지 작업이 쓰고 알림 처리 작업이 읽어 저장한다 | 토픽 명세 [토픽](02-2_Topics.md#토픽-topic-list) | G-07e |
| 알림 메시지 필드 | JSON 객체 하나에 필드 13개다. 필수 9개는 `detection_id` · `rule_id` · `engine`(simple · threshold) · `source_type` · `priority` · `group`(object, 그룹 키의 이름과 값) · `matched_rules`(array, 걸린 규칙 목록) · `occurred_at` · `detected_at` | 알림 명세 [필드](02-3_Alert.md#필드-alert-fields) | G-07a |
| 알림 메시지 필드(필수 아님) | `response` · `http_method` · `url_path` · `url_query`(저장하지 않는다 — ADR-167) | 알림 명세 [필드](02-3_Alert.md#필드-alert-fields) | G-07a |
| `detection_id` | 문자열 · 필수. SHA-256 16진수 64자. 탐지 작업이 계산한다. 한 건 규칙은 정렬한 걸린 규칙 번호 목록(`matched_rules`)과 근거 이벤트의 `event_id`, 건수 규칙(R-101 ~ R-104)은 `rule_id` · 그룹 키 값 · 시간 창의 시작으로 계산한다. 같은 값은 같은 탐지 결과다 | 알림 명세 [필드](02-3_Alert.md#필드-alert-fields) · [`detection_id`](02-3_Alert.md#detection_id) | G-07a |
| `detection_id` | 문자열 · 필수 · SHA-256 16진수 64자. 알림 테이블에 고유 제약이 있어 같은 값은 한 행이다 | 알림 명세 [필드](02-3_Alert.md#필드-alert-fields) · [`detection_id`](02-3_Alert.md#detection_id) | G-07b |
| `occurred_at` · `detected_at` | 문자열 · 필수 · ISO 8601 UTC. `occurred_at`은 발생 시각(한 건 규칙은 근거 이벤트의 `@timestamp`, 건수 규칙은 기준에 닿은 이벤트의 `@timestamp`)이고 `detected_at`은 엔진이 탐지한 시각이다 | 알림 명세 [필드](02-3_Alert.md#필드-alert-fields) | G-07a |
| `priority` | P1 · P2 · P3. 탐지 규칙 테이블에 적은 값을 그대로 쓴다. 로그 소스로 정하지 않고 점수로 다시 계산하지 않는다 | 알림 명세 [필드](02-3_Alert.md#필드-alert-fields) · [위험 등급](02-3_Alert.md#위험-등급-alert-priority) | G-07a |
| `priority` | P1 · P2 · P3. 탐지 규칙 테이블에 적은 값을 그대로 쓴다 | 알림 명세 [필드](02-3_Alert.md#필드-alert-fields) · [위험 등급](02-3_Alert.md#위험-등급-alert-priority) | G-07c |
| `response` | 권장 대응의 이름. 알림 처리 작업은 메시지의 값을 그대로 쓰고 비어도 된다 | 알림 명세 [필드](02-3_Alert.md#필드-alert-fields) · 스토리 명세 [알림 테이블의 약속](#알림-테이블의-약속) | G-07a |
| 알림 상태 | NEW · ACK · CLOSED. 미종결 알림은 NEW · ACK다. 알림 처리 작업은 만들 때 NEW로만 쓴다 | 기본 설계서 [상태](02_DevSpec.md#상태-st-alert) · 스토리 명세 [알림 테이블의 약속](#알림-테이블의-약속) | G-07a |
| T1 (신규)→NEW | 알림 처리 작업이 탐지 결과 1건을 받으면 알림 행 생성과 상태 변경 이력 한 줄을 한 트랜잭션으로 쓴다. 바꾼 사람은 시스템이다. `detection_id`가 이미 있는 행이면 알림도 상태 변경 이력도 쓰지 않는다 | 기본 설계서 [전이표](02_DevSpec.md#전이표) | G-07a |
| T1 (신규)→NEW | 알림 행 생성과 상태 변경 이력 한 줄을 한 트랜잭션으로 쓴다(바꾼 사람은 시스템). `detection_id`가 이미 있는 행이면 알림도 상태 변경 이력도 쓰지 않는다 | 기본 설계서 [전이표](02_DevSpec.md#전이표) | G-07b |
| 알림 테이블 | PostgreSQL에 두고 이 스토리가 만든다. `detection_id` 고유 제약과 `assignee_id` · `ml_probability` 열이 약속이다. 알림 처리 작업은 행을 만들고, 알림 서비스는 상태를 바꾸고 ML 서비스가 돌려준 값으로 정탐 확률 열을 쓴다(ADR-176 · ADR-177) | 기본 설계서 [알림 테이블에서 만난다](02_DevSpec.md#알림-테이블에서-만난다) · [PostgreSQL에 두는 것](02_DevSpec.md#postgresql에-두는-것) · [테이블 넷 — 탐지 규칙 · 자산 · GeoIP · 차단 IP 목록](02_DevSpec.md#테이블-넷--탐지-규칙--자산--geoip--차단-ip-목록) | G-07a |
| 상태 변경 이력 테이블 | 알림과 따로 둔 테이블에 한 줄씩 쓴다 — 알림 번호 · 이전 상태 · 다음 상태 · 메모 · 바꾼 사람 · 시각 | 스토리 명세 [알림 테이블의 약속](#알림-테이블의-약속) | G-07a |
| 보관 | 알림과 알림 상태 변경 이력은 PostgreSQL에 두고 지우지 않는다 | 기본 설계서 [저장](02_DevSpec.md#저장-store) · [PostgreSQL에 두는 것](02_DevSpec.md#postgresql에-두는-것) | G-07a |
| pipeline 행위자 | 알림 처리 작업은 알림 서비스 안에서 알림 행을 만들고 그때의 상태 변경 이력 한 줄을 쓴다. DB 계정은 `alert_service`다(ADR-176) | 기본 설계서 [행위자 행렬](02_DevSpec.md#행위자-행렬) · [행위자 행렬에 붙는 것](02_DevSpec.md#행위자-행렬에-붙는-것) | G-07a |
| 정규화 후 DLQ | 적재 · 탐지 · 알림 저장 실패가 가는 DLQ다. 알림 처리 작업도 쓴다. 이름은 `logs.dlq.post-normalize`다 | 토픽 명세 [토픽](02-2_Topics.md#토픽-topic-list) · [처리 실패 메시지 — DLQ](02-2_Topics.md#처리-실패-메시지--dlq-topic-dlq) | G-07a |
| 정규화 후 DLQ | 적재 · 탐지 · 알림 저장 실패가 가는 DLQ. 알림 처리 작업이 쓰고 사람이 본다. 값은 원본(알림 저장 단계는 탐지 결과 메시지) + 실패한 단계 + 사유 코드, 키는 로그 소스 값이다. 이름은 `logs.dlq.post-normalize`다 | 토픽 명세 [토픽](02-2_Topics.md#토픽-topic-list) · [처리 실패 메시지 — DLQ](02-2_Topics.md#처리-실패-메시지--dlq-topic-dlq) | G-07b |
| `logs.normalized` | 정규화 이벤트 토픽. NiFi 정규화가 쓰고 NiFi 적재와 탐지 작업이 읽는다 | 토픽 명세 [토픽](02-2_Topics.md#토픽-topic-list) | G-07b |
| 처리에 실패한 메시지 | 버리지 않는다. 실패한 단계와 사유 코드를 붙여 DLQ로 보내고 다음 메시지로 넘어간다. 멈추지 않는다 | 기본 설계서 [공통 기본값](02_DevSpec.md#공통-기본값) · 토픽 명세 [처리 실패 메시지 — DLQ](02-2_Topics.md#처리-실패-메시지--dlq-topic-dlq) | G-07b |
| `ALERT_INVALID` | 알림 저장 단계(알림 처리 작업)의 사유 코드. 탐지 결과 메시지의 형식이 맞지 않는다(필수 필드가 없거나 허용 값이 아니다). 다시 시도하지 않는다 | 토픽 명세 [처리 실패 메시지 — DLQ](02-2_Topics.md#처리-실패-메시지--dlq-topic-dlq) | G-07b |
| `ALERT_SAVE_FAILED` | 알림 저장 단계(알림 처리 작업)의 사유 코드. 알림과 상태 변경 이력의 저장을 `alert_save_retry`번 다시 시도해도 실패했다. 알림 서비스 안의 알림 처리 작업이 낸다(ADR-176) | 토픽 명세 [처리 실패 메시지 — DLQ](02-2_Topics.md#처리-실패-메시지--dlq-topic-dlq) | G-07b |
| 읽은 위치 | 탐지 작업의 체크포인트(Kafka 오프셋)는 EBS(PVC)에 둔다. 알림 처리 작업이 읽은 위치는 Kafka의 소비자 그룹 오프셋이다. 둘 다 S3에 두지 않고 클러스터와 함께 지운다 | 기본 설계서 [저장](02_DevSpec.md#저장-store) · [오프셋과 체크포인트](02_DevSpec.md#오프셋과-체크포인트) | G-07b |
| `alert_save_retry` | 3(요구사항 정의서). 간격 1 · 2 · 4초(G-07 담당 확인) | 스토리 명세 [정해진 값](#정해진-값) | G-07b |
| `GET /alerts` | 알림 목록. analyst가 부르고 알림 서비스가 맡는다. 성공 200. NEW와, 부른 요원이 담당 요원인 ACK를 주고 CLOSED는 모두에게 준다. 다른 요원이 담당인 ACK는 주지 않는다. 알림마다 `ml_probability`와 `assignee_id`를 싣는다 | 스토리 명세 [엔드포인트](#엔드포인트) · 기본 설계서 [API 목록](02_DevSpec.md#api-목록) | G-07c |
| `GET /alerts/summary` | 위험 등급별 · 상태별 미종결 알림 수와 최근 시간 창의 등급별 발생량을 준다. 담당 요원과 상관없이 전체를 센다. analyst · 성공 200 | 스토리 명세 [엔드포인트](#엔드포인트) · 기본 설계서 [API 목록](02_DevSpec.md#api-목록) | G-07c |
| 보이는 사람 | NEW는 모든 요원, ACK는 담당 요원(`assignee_id`)만, CLOSED는 담당 요원과 상관없이 모두다 | 스토리 명세 [누구에게 보이는가](#누구에게-보이는가) · 기본 설계서 [화면 목록](02_DevSpec.md#화면-목록) | G-07c |
| 두지 않는 것 | 다른 요원이 담당인 알림을 보는 거르기(전체 보기) · `GET /alerts`의 쿼리 `scope` · 확인 뒤 미종결 알림의 색 구분 | 기본 설계서 [화면 목록](02_DevSpec.md#화면-목록) · [API 목록](02_DevSpec.md#api-목록) | G-07c |
| 알림의 순서 | 위험 등급이 높은 것부터, 같은 등급 안에서는 발생 시각(`occurred_at`)이 늦은 것부터다(G-07 담당 확인). 정탐 확률은 순서에 쓰지 않는다 | 기본 설계서 [공통 기본값](02_DevSpec.md#공통-기본값) · 알림 명세 [위험 등급](02-3_Alert.md#위험-등급-alert-priority) | G-07c |
| `ml_probability` | 알림 행의 열이자 응답 필드. 0 이상 1 이하 실수. 계산 전이거나 ML 서비스가 멈춰 있거나 건수 규칙의 알림이면 비어 있다(null). 채우는 것은 G-36이다 | 기본 설계서 [낱말의 세부](02_DevSpec.md#낱말의-세부) · 알림 명세 [이 메시지에 두지 않는 것](02-3_Alert.md#이-메시지에-두지-않는-것) | G-07c |
| `assignee_id` | 담당 요원의 사용자 식별자. 알림 행의 열이자 알림 응답의 필드다. NEW에서는 비어 있다 | 알림 명세 [이 메시지에 두지 않는 것](02-3_Alert.md#이-메시지에-두지-않는-것) | G-07c |
| `rule_name` | 알림 응답의 필드. 알림 행에는 없다. 알림 서비스가 `rule_id`로 탐지 규칙 테이블의 `name`을 읽어 붙이고, 규칙 행이 없으면 `rule_id`를 싣는다(ADR-152) | 알림 명세 [알림 응답 모양](02-3_Alert.md#알림-응답-모양) | G-07c · G-07e |
| 목록 응답 상한 | 한 번에 100건 | 기본 설계서 [공통 기본값](02_DevSpec.md#공통-기본값) | G-07c |
| 경로와 인증 | 모든 API는 게이트웨이의 `/api` 아래로 들어온다. `Authorization: Bearer <토큰>`을 게이트웨이가 확인하고 사용자 정보를 붙여 알림 서비스로 보낸다 | 기본 설계서 [공통 기본값](02_DevSpec.md#공통-기본값) · [API 목록](02_DevSpec.md#api-목록) | G-07c |
| 시각 | UTC · ISO 8601. 화면에서만 한국 시각으로 바꾼다 | 기본 설계서 [공통 기본값](02_DevSpec.md#공통-기본값) | G-07c |
| Spring 서비스와 토픽 | Spring 서비스 가운데 토픽을 읽는 것은 알림 서비스의 알림 처리 작업 하나다(ADR-176). 목록 · 요약 · 스트림은 알림을 PostgreSQL에서 조회한다 | 기본 설계서 [토픽으로만 잇는다](02_DevSpec.md#토픽으로만-잇는다) | G-07c · G-07e |
| `alert_summary_window_minutes` | 60. 요약의 "최근" 시간 창이다 | 스토리 명세 [정해진 값](#정해진-값) | G-07c |
| 400 `INVALID_PARAM` | 허용 값이 아니거나 필수 값이 빠졌다. 이 스토리에서는 상태 거르기에 허용 값(NEW · ACK · CLOSED)이 아닌 값을 준 때다 | 기본 설계서 [오류 코드](02_DevSpec.md#오류-코드-err) · 스토리 명세 [목록 · 요약 · 스트림](#목록--요약--스트림) | G-07d |
| 401 `UNAUTHORIZED` | 토큰이 없거나 만료됐다. 목록과 스트림 둘 다다 | 기본 설계서 [오류 코드](02_DevSpec.md#오류-코드-err) | G-07d |
| 503 `STORE_UNAVAILABLE` | 저장소에 닿지 못한다. 이 스토리에서는 PostgreSQL이 내려가 있을 때다 | 기본 설계서 [오류 코드](02_DevSpec.md#오류-코드-err) | G-07d |
| 오류 코드의 쓰임 | API가 돌려주는 오류 코드는 기본 설계서 [오류 코드](02_DevSpec.md#오류-코드-err) 표의 것만 쓴다 | 기본 설계서 [오류 코드](02_DevSpec.md#오류-코드-err) | G-07d |
| 오류 응답 형식 | `{ "code": "...", "message": "..." }` | 기본 설계서 [공통 기본값](02_DevSpec.md#공통-기본값) | G-07d |
| 인증 | 가입 · 로그인 말고는 전부 `Authorization: Bearer <토큰>`이다. 알림 스트림도 같다 | 기본 설계서 [공통 기본값](02_DevSpec.md#공통-기본값) | G-07d |
| `GET /alerts` · `GET /alerts/stream` | 둘 다 analyst가 부르고 알림 서비스가 맡는다. 성공 200. 스트림은 서버가 보내는 이벤트(SSE)다 | 스토리 명세 [엔드포인트](#엔드포인트) · 기본 설계서 [공통 기본값](02_DevSpec.md#공통-기본값) · [API 목록](02_DevSpec.md#api-목록) | G-07d |
| 스트림 티켓 | 단기 티켓(`POST /alerts/stream-ticket` · 30초 · 1회용)은 두지 않는다 | 스토리 명세 [목록 · 요약 · 스트림](#목록--요약--스트림) · 기본 설계서 [API 목록](02_DevSpec.md#api-목록) | G-07d |
| 스트림 티켓 | 단기 티켓(`POST /alerts/stream-ticket`)은 두지 않는다 | 기본 설계서 [공통 기본값](02_DevSpec.md#공통-기본값) · [API 목록](02_DevSpec.md#api-목록) | G-07e |
| 서비스 사이의 신원 | 게이트웨이가 토큰을 확인한 뒤 사용자 정보를 붙여 서비스로 넘긴다. 화면의 요청은 게이트웨이에서 오는 것만 받는다 | 기본 설계서 [공통 기본값](02_DevSpec.md#공통-기본값) | G-07d |
| TH-18 | 스트림 인증 값이 접근 로그나 브라우저 기록에 남아 재사용되는 위협이다. 스트림도 `Authorization` 헤더로 인증하고 토큰을 쿼리에 싣지 않아 막는다 | 기본 설계서 [위협 모델](02_DevSpec.md#위협-모델) | G-07d · G-07e |
| `GET /alerts/stream` | 새 알림을 밀어 준다(SSE). analyst가 부르고 알림 서비스가 맡는다. 성공 200. 다른 API처럼 `Authorization: Bearer <토큰>`으로 인증한다 | 스토리 명세 [엔드포인트](#엔드포인트) · 기본 설계서 [공통 기본값](02_DevSpec.md#공통-기본값) · [API 목록](02_DevSpec.md#api-목록) | G-07e |
| 화면 전달 목표 | 알림을 탐지한 뒤 3초(`alert_stream_target_seconds`) 안에 목록에 보인다. 재는 법은 스트림으로 받은 시각 − 메시지의 `detected_at`이다 | 기본 설계서 [비기능 목표](02_DevSpec.md#비기능-목표-nfr) | G-07e |
| 화면 전달에 드는 것 | 알림 처리 작업의 저장과, 알림 서비스가 PostgreSQL에서 새 알림을 읽어 내는 시간이 들어간다. 정탐 확률은 넣지 않는다. 알림이 먼저 뜨고 확률은 뒤에 붙는다 | 기본 설계서 [탐지 지연 · 화면 전달 · 검색 응답 · 서비스 독립성](02_DevSpec.md#탐지-지연--화면-전달--검색-응답--서비스-독립성) | G-07e |
| `alert_stream_target_seconds` | 3. 화면 전달 목표의 이름이다. 재지 않은 초기값이라 바꾸면 팀에 알린다 | 스토리 명세 [정해진 값](#정해진-값) | G-07e |
| `detected_at` | 문자열 · 필수 · ISO 8601 UTC. 엔진이 탐지한 시각이고 알림 메시지의 필드다 | 알림 명세 [필드](02-3_Alert.md#필드-alert-fields) | G-07e |
| 정탐 확률과 스트림 | 확률이 나중에 붙어도 알림 스트림으로 다시 밀지 않는다. 목록 · 상세를 다시 조회할 때 보인다 | 기본 설계서 [낱말의 세부](02_DevSpec.md#낱말의-세부) · [화면 목록](02_DevSpec.md#화면-목록) | G-07e |
| 화면과 API의 연결 | HTTPS. ALB에서 끝내고 ALB 뒤는 클러스터 안의 평문이다 | 기본 설계서 [공통 기본값](02_DevSpec.md#공통-기본값) | G-07e |

## 이 기능이 하는 일
**스토리.** 관제 요원은 관제 메인에서 새 알림을 새로 고침 없이 받고, 위험 등급이 높은 것부터 목록으로 본다. 확인된 알림은 담당 요원에게만 보인다.

| 항목 | 내용 |
|---|---|
| 범위 | 알림 테이블 · 알림 처리 작업의 저장 · 목록 · 요약 · 스트림 · 관제 메인 화면의 알림 목록(아래 "범위의 세부") |
| 범위 밖 | 상세와 확인 · 종결(G-19) · 알림 그룹핑 — 미종결 알림 하나의 DB 제약 · 건수 더하기 · 닫힌 행 · 종결과 더하기가 겹칠 때(G-20, 고도화) · 정탐 확률 계산(G-36) |
| 먼저 있어야 하는 것 | G-06 · G-02 |
| 지켜야 하는 정의 | [따르는 정의의 내용](#따르는-정의의-내용)의 두 표(용어 · 지켜야 하는 정의)에 내용을 그대로 적었다 |

**범위의 세부.** 맡는 쪽은 둘이다. 알림 처리 작업이 저장을 맡고, 알림 서비스가 목록 · 요약 · 스트림을 맡는다.
알림 처리 작업(WBS 4.3.1)은 백엔드 파트가 맡는다(ADR-176). 알림 토픽에 쓰는 탐지 작업은 스트림 · 탐지 파트다.

- 알림 테이블(담당 요원 열 `assignee_id` · `detection_id` 고유 제약 포함)
- 알림 처리 작업의 저장(알림 토픽 → PostgreSQL). 탐지 결과 한 건에 알림 한 건이고 같은 `detection_id`는 한 번만이다.
- 알림 처리 작업의 읽은 위치와 다시 시작 · PostgreSQL 장애 때의 동작
- 알림을 저장한 뒤 ML 서비스에 정탐 확률을 요청하는 것(ADR-177)
- 보고·검증 서비스가 읽는 뷰 둘(`alert.report_alerts_v` · `alert.report_alert_history_v` — ADR-175)
- 저장 실패 때 다시 시도와 정규화 후 DLQ
- 목록(위험 등급 순 · 상태 · 등급 · 로그 소스로 거르기 · 담당 요원 기준으로 보이기) · 요약
- 스트림과 그 인증
- 관제 메인 화면의 알림 목록
- 알림 테이블의 정탐 확률 열과 목록의 정탐 확률(비어 있을 수 있다 — 계산은 G-36)

### 알림 처리 작업의 저장
- 알림은 알림 서비스 안의 알림 처리 작업이 알림 토픽을 읽어 PostgreSQL에 저장한다(ADR-176).
- 알림 처리 작업은 알림을 DB에 넣고 정탐 확률을 요청하는 데까지 맡는다. 조회 · 화면 전달 · 상태 변경은 알림 서비스의 API가 한다.
- 알림 토픽을 읽는 것은 알림 처리 작업 하나다. ML 서비스와 다른 Spring 서비스는 읽지 않는다(ADR-177).
- 알림 처리 작업은 탐지 결과 한 건으로 알림 한 건(NEW)을 만든다.
- 같은 규칙 · 같은 대상의 미종결 알림이 있어도 새 알림을 만든다.
- 미종결 알림에 건수를 더하는 알림 그룹핑(부분 고유 색인 · `INSERT … ON CONFLICT`)은 고도화이고 G-20이 정한다.

탐지 결과 식별자 `detection_id`(알림 필드(알림 명세 [필드](02-3_Alert.md#필드-alert-fields)) · RQ-10):

- 알림 행에 같이 저장한다.
- 같은 `detection_id`는 한 번만 저장한다. 알림 테이블의 `detection_id` 열에 고유 제약을 둔다.
- 이미 있으면 아무것도 쓰지 않는다. 상태 변경 이력도 쓰지 않는다.
- 제약 이름은 `uq_alerts_detection_id`다. 문장은 [알림 처리 작업](#알림-처리-작업)에 있다.
- 탐지 작업이 배치를 다시 돌리거나 알림 처리 작업이 커밋한 오프셋부터 다시 읽어 같은 탐지 결과가 또 와도 알림은 하나다.
- [테스트](#테스트)의 `test_alert_same_detection_id_saved_once`가 본다.

필드의 이름과 형식(`02-3_Alert.md`):

| 필드 | 형식 |
|---|---|
| `occurred_at` | 발생 시각. ISO 8601 UTC |
| `detection_id` | SHA-256 16진수 64자 |

- 한 건 규칙의 `detection_id`는 정렬한 걸린 규칙 번호 목록(`matched_rules`)과 근거 이벤트의 `event_id`로 계산한다.
- 임계치 규칙(R-101 ~ R-104)의 `detection_id`는 `rule_id` · 그룹 키 값 · 시간 창의 시작으로 계산한다.
- 이름이나 형식을 바꾸려면 이 스토리의 담당이 바꾸고 `02-3_Alert.md`와 관련 문서를 같이 고친다.
- 임계치 규칙의 `occurred_at`은 기준에 닿은 이벤트의 `@timestamp`다(ADR-165). 알림 처리 작업은 받은 값을 그대로 담는다.

### 목록 · 요약 · 스트림
목록:

- 기본 순서는 위험 등급이 높은 것(P1)부터다. 같은 등급 안에서는 발생 시각이 늦은 것부터다(G-07 담당 확인).
- 상태 · 위험 등급 · 로그 소스로 거른다. 기본은 미종결 알림(NEW · ACK) · 모든 등급 · 모든 로그 소스다.
- 상태 거르기의 허용 값은 NEW · ACK · CLOSED다. 로그 소스 거르기의 허용 값은 cloudtrail · aws_waf · web이다(G-07 결정 32).
- 알림마다 정탐 확률을 함께 준다. 아직 계산되지 않았으면 빈 값이다(RQ-45 — 채우는 것은 G-36). 정탐 확률은 목록의 순서를 바꾸지 않는다.

요약:

- 위험 등급별 · 상태별 미종결 알림 수와 최근 `alert_summary_window_minutes` 동안 등급별로 생긴 알림 수를 준다.
- 담당 요원과 상관없이 전체를 센다.

스트림:

- 스트림은 알림 서비스가 맡는다. 알림 서비스가 PostgreSQL에서 새로 생긴 알림을 읽어 보낸다.
- 알림 서비스는 `alert_stream_poll_seconds`마다 PostgreSQL을 조회해 새 알림을 찾는다([스트림 (`GET /alerts/stream`)](#스트림-get-alertsstream)).
- 화면 전달 목표 `alert_stream_target_seconds`(3초, 비기능 목표 — 기본 설계서 [비기능 목표](02_DevSpec.md#비기능-목표-nfr)) 안에 알림 처리 작업의 저장과 이 읽기가 들어가야 한다.
- 정탐 확률이 나중에 붙은 알림은 알림 스트림으로 다시 밀지 않는다. 목록 · 상세를 다시 조회할 때 보인다(G-36과 같은 문장).
- 그래서 확률이 바뀐 알림을 찾을 일이 없다. 필수 범위에서는 알림 처리 작업이 만든 행을 고치지 않으므로 건수가 바뀐 알림을 찾을 일도 없다.
- 확인된 알림이 다른 요원의 목록에서 빠지는 것은 스트림으로 밀지 않는다. 다음 조회 때 빠진다.
- 그 사이 다른 요원이 그 알림을 열면 확인이 409 `INVALID_TRANSITION`이다. 먼저 처리된 요원이 담당 요원이다(ADR-119 · G-19).

스트림 인증:

- 알림 스트림(`GET /alerts/stream`, 서버가 보내는 이벤트)도 다른 API처럼 `Authorization: Bearer <토큰>`으로 인증한다. 게이트웨이가 확인한다.
- 화면은 브라우저의 EventSource가 아니라 fetch로 스트림에 연결한다. EventSource는 이 헤더를 붙이지 못한다.
- 토큰을 쿼리에 싣지 않는다(TH-18).
- 단기 티켓(`POST /alerts/stream-ticket` · 30초 · 1회용)은 두지 않는다(RQ-18 · ADR-118).

### 누구에게 보이는가
| 알림의 상태 | 목록에서 보는 사람 |
|---|---|
| 새 알림(NEW) | 모든 요원 |
| 확인된 알림(ACK) | 담당 요원(`assignee_id`)만 |
| 종결한 알림(CLOSED) | 담당 요원과 상관없이 모두 |

- 다른 요원이 맡은 ACK 알림을 목록에서 보는 길은 없다. 전체 보기는 두지 않는다(RQ-16 · `../adr/00_공통_결정기록.md` ADR-118).
- 확인한 뒤 종결하지 않은 알림의 색 구분은 두지 않는다(RQ-16 · ADR-118).
- ACK가 담당 요원에게만 보이는 것은 [테스트](#테스트)의 `test_alert_list_shows_acked_only_to_assignee`가 본다.
- 종결한 알림이 모두에게 보이는 것은 [테스트](#테스트)의 `test_alert_list_closed_visible_to_all`이 본다.
- 담당 요원을 적는 것은 G-19다. 알림을 열면 확인되고 연 요원이 담당 요원이 된다.

### 알림 테이블의 약속
알림 테이블을 직접 쓰는 것은 알림 서비스 하나다(ADR-176). 그 안의 알림 처리 작업과 API가 자기 열만 고친다.

- 알림 처리 작업이 행을 만든다.
- 알림 서비스의 API가 읽고 상태를 바꾼다. 알림 처리 작업이 요청해 ML 서비스가 돌려준 정탐 확률도 저장한다(ADR-177).
- 다른 서비스는 이 테이블을 쓰지 않는다. 읽는 예외는 보고·검증 서비스의 뷰 둘([보고·검증 서비스가 읽는 뷰](#보고검증-서비스가-읽는-뷰) — ADR-175)과 학습 데이터 내보내기(`ml_export`)다.

- 정본은 알림 명세 [알림 테이블](02-3_Alert.md#알림-테이블-alert-table)이다. 아래 표는 그 내용을 이 스토리의 말로 적은 것이다. 다르면 알림 명세가 맞다.
- G-19 · G-20 · G-21 · G-27 · G-31 · G-36이 따른다. 알림 그룹핑(G-20 — 고도화)을 넣을 때 열과 제약을 더한다.

| 무엇 | 약속 |
|---|---|
| 알림 처리 작업이 쓰는 열 | 알림 필드(알림 명세 [필드](02-3_Alert.md#필드-alert-fields))의 값(아래 "알림 처리 작업이 쓰는 열")이다. 상태는 만들 때 NEW로만 쓴다 |
| 알림 서비스가 쓰는 열 | 상태(NEW · ACK · CLOSED) · 판정 · 담당 요원(`assignee_id`) · 고친 시각 · 정탐 확률(ML 서비스가 돌려준 값). 알림 처리 작업이 쓰는 열은 고치지 않는다 |
| 정탐 확률 열 | `ml_probability` — 0 이상 1 이하 실수. 알림 서비스가 행을 만든 뒤 ML 서비스에 요청하고, 돌려받은 값을 그 행에 저장한다. 비어 있을 수 있다(null — 계산 전 · ML 서비스가 멈춤 · 건수 규칙의 알림) |
| 서로 건드리지 않는 것 | 알림 처리 작업과 API는 자기 열만 고친다(아래 "서로 건드리지 않는 것") |
| 상태 변경 이력 | 따로 둔 테이블에 한 줄씩 — 알림 번호 · 이전 상태 · 다음 상태 · 메모 · 바꾼 사람 · 시각. 알림 처리 작업은 알림을 만들 때 한 줄을 쓴다(바꾼 사람은 시스템) |
| 테이블을 만드는 쪽 | 한쪽에서만 만든다(스키마 파일 하나 — [스키마 파일](#스키마-파일)) |

알림 처리 작업이 쓰는 열:

- 탐지 결과 식별자(`detection_id` — 고유 제약, 같은 값은 한 행)
- 규칙 번호 · 엔진 · 로그 소스 · 위험 등급(규칙 이름과 제목은 저장하지 않는다 — ADR-152)
- 그룹 키의 이름과 값 · 걸린 규칙 목록(`matched_rules`)
- 발생 시각 · 탐지한 시각
- 권장 대응(`response` — 메시지의 값을 그대로 쓰고, 비어도 된다)

알림 서비스가 쓰는 열:

- 판정은 정탐 · 오탐 · 정상 행위다. 종결 전에는 비어 있다.
- 담당 요원(`assignee_id`)은 사용자 식별자를 가리킨다. NEW에서는 비어 있다. 알림을 열어 확인할 때 연 요원을 적는다(G-19).

서로 건드리지 않는 것:

- 알림 처리 작업은 상태와 판정을 고치지 않고, 만든 행의 메시지 열을 다시 고치지 않는다.
- 알림 서비스는 알림 처리 작업이 쓰는 열을 고치지 않는다.
- 알림 처리 작업은 행을 만들 때 정탐 확률을 비워 둔다.
- 알림 서비스는 ML 서비스가 돌려준 정탐 확률을 그대로 저장한다. 스스로 계산하거나 고치지 않는다.
- 정탐 확률을 저장할 때 상태 · 판정 · 고친 시각 · 상태 변경 이력은 바꾸지 않는다.

근거:

- 알림과 상태 변경 이력을 한 문장으로 쓰는 것은 로컬 재검증에서 확인했다(`37_로컬_재검증_결과.md` 5절 · PostgreSQL 10.13).
- PostgreSQL 17에서도 같은 문장이 돌았다(G-01 [PostgreSQL 스키마 — 초기화 파일과 차례](G-01_Skeleton.md#postgresql-스키마--초기화-파일과-차례)).
- 그때의 부분 고유 색인과 더하기 확인은 G-20 [이 기능이 하는 일](G-20_OpenAlert.md#이-기능이-하는-일)에 있다.
- 그때의 열 이름과 타입은 검증용이고 이 표의 약속이 아니다.
- 알림 서비스의 종결 API와 저장 실패 때의 다시 시도 · DLQ는 돌리지 않았다.

### 알림 저장 실패
- 알림 처리 작업은 알림을 만들 때 알림과 상태 변경 이력 한 줄을 한 트랜잭션으로 저장한다.
- 롤백된 뒤 건너뛰면 그 알림은 PostgreSQL에서 사라진다. 그래서 아래처럼 한다.

| 상황 | 하는 일 |
|---|---|
| 저장이 실패했다 | `alert_save_retry`번(1 · 2 · 4초 간격) 다시 시도한다 |
| 그래도 실패했다 | 알림 메시지를 정규화 후 DLQ로 보내고(사유 `ALERT_SAVE_FAILED`, DLQ(토픽 명세 [처리 실패 메시지 — DLQ](02-2_Topics.md#처리-실패-메시지--dlq-topic-dlq))) 다음 메시지로 넘어간다 |

- 알림 토픽의 소비는 멈추지 않는다.
- 정규화 후 DLQ의 이름은 `logs.dlq.post-normalize`다(토픽 명세 [토픽](02-2_Topics.md#토픽-topic-list)).

확인한 것:

- 로컬 검증 21번: 이력 INSERT를 막으면 알림도 0행으로 롤백된다. 백엔드 알림 서비스가 알림 토픽을 읽어 저장하던 구성으로 돌린 것이다.
- 로컬 재검증(`37_로컬_재검증_결과.md` 5절): 알림과 이력을 한 문장으로 쓰는 알림 처리 작업의 문장에서도 이력 저장을 막으면 알림이 0행이다.

### 알림 처리 작업의 다시 시작과 장애
- 알림 처리 작업은 메시지 하나를 끝낼 때마다 그 오프셋을 소비자 그룹에 커밋한다. 체크포인트 파일은 두지 않는다(ADR-176).
- 알림 서비스를 다시 시작하면 커밋한 다음 메시지부터 이어 읽는다.
- 알림 서비스가 멈춘 동안의 탐지 결과는 알림 토픽에 남아 있어, 다시 뜨면 이어서 저장한다. 저녁 종료로 Kafka를 지울 때까지 저장하지 못한 것은 남지 않는다.
- 마지막으로 저장한 메시지를 다시 읽어도 `detection_id`가 같아 한 번만 저장된다.
- PostgreSQL이 잠깐 내려가면 다시 시도(`alert_save_retry`)로 버틴다.
- 그래도 실패하면 정규화 후 DLQ로 보내고 다음 메시지로 넘어간다.

### 정해진 값
인수조건이 가리키는 이름이다. 재지 않은 값이라 만들면서 바꿀 수 있다. 바꾸면 팀에 알린다.

| 이름 | 값 |
|---|---|
| `alert_summary_window_minutes` | 60 — 요약의 "최근" 시간 창 |
| `alert_save_retry` | 3(요구사항 정의서). 간격 1 · 2 · 4초 |
| `alert_stream_target_seconds` | 3 — 화면 전달 목표 |
| `alert_stream_poll_seconds` | 1 — 알림 서비스가 새 알림을 찾는 주기 |
| `alert_stream_heartbeat_seconds` | 15 — 알림이 없을 때 스트림에 빈 줄을 보내는 주기 |
| `alert_stream_reconnect_seconds` | 3 — 스트림이 끊긴 화면이 다시 연결하기까지 기다리는 시간 |
| `ml_predict_timeout_seconds` | 3 — 정탐 확률 요청의 응답을 기다리는 한도. 다시 시도하지 않는다(ADR-178) |

- `alert_summary_window_minutes`는 요약 행(`test_alert_summary_counts_by_priority`)이 최근 창의 경계로 쓴다.
- `alert_stream_target_seconds`는 비기능 목표(기본 설계서 [비기능 목표](02_DevSpec.md#비기능-목표-nfr))의 화면 전달 목표 3초의 이름이다.
- `alert_stream_heartbeat_seconds`는 ALB의 유휴 연결 시간(기본 60초)보다 짧아야 한다.

## 엔드포인트
응답 본문의 모양은 [알림 응답 모양](#알림-응답-모양)과 [규칙](#규칙)의 엔드포인트마다의 절에 있다.

| 엔드포인트 | 하는 일 | 부를 수 있는 사람 | 성공 응답 |
|---|---|---|---|
| `GET /alerts` | 알림 목록. 상태 · 위험 등급 · 로그 소스로 거른다. 위험 등급 → 발생 시각 순 | analyst | 200 |
| `GET /alerts/summary` | 위험 등급별 · 상태별 미종결 알림 수와 최근 시간 창의 등급별 발생량(담당 요원과 상관없이 전체를 센다) | analyst | 200 |
| `GET /alerts/stream` | 새 알림을 밀어 준다(서버가 보내는 이벤트). `Authorization: Bearer <토큰>`으로 인증한다 | analyst | 200 |

`GET /alerts`가 주는 것:

- NEW와, 부른 요원이 담당 요원인 ACK를 준다. CLOSED는 모두에게 준다.
- 다른 요원이 담당 요원인 ACK는 주지 않는다.
- 알림마다 정탐 확률 `ml_probability`(비어 있을 수 있다)와 담당 요원 `assignee_id`를 준다.

`GET /alerts/stream`이 미는 것:

- 새 알림(`alert.created`)만 민다.
- 정탐 확률이 나중에 붙은 알림과 확인 · 종결된 알림은 밀지 않는다. 목록 · 상세를 다시 조회할 때 보인다.

## 규칙
### 알림 테이블 (`alerts`)
- 열 · 타입 · 제약 · 판정 값 · 상태와 열의 관계 · 색인은 알림 명세 [알림 테이블](02-3_Alert.md#알림-테이블-alert-table)의 [알림 (`alerts`)](02-3_Alert.md#알림-alerts)에 있다.
- 이 스토리는 그 정의를 [스키마 파일](#스키마-파일)의 SQL로 만든다.
- 열을 더하거나 바꾸면 알림 명세를 먼저 고치고 알림 처리 작업 · 알림 서비스 · 학습 데이터 내보내기의 담당에게 알린다(ADR-127).

### 상태 변경 이력 테이블 (`alert_history`)
- 열과 규칙은 알림 명세 [알림 테이블](02-3_Alert.md#알림-테이블-alert-table)의 [상태 변경 이력 (`alert_history`)](02-3_Alert.md#상태-변경-이력-alert_history)에 있다.
- 알림 처리 작업이 쓴 줄(T1)의 `changed_by`는 `SYSTEM`이다.
- 요원별 종결 수(G-27)는 `to_status`가 CLOSED인 줄을 `changed_by`로 센다.

### 스키마 파일
- 두 테이블은 PostgreSQL 초기화 폴더의 `data/postgres-init/04_alerts.sql` 하나로 만든다. 이 스토리의 담당이 고친다.
- 폴더 · 파일 차례 · 매일의 복원은 G-01 [PostgreSQL 스키마 — 초기화 파일과 차례](G-01_Skeleton.md#postgresql-스키마--초기화-파일과-차례)에 있다.
- 이 파일을 고치는 PR은 알림 서비스(알림 처리 작업 포함)를 만드는 사람 가운데 한 명 이상이 승인한다. 뷰 둘을 바꾸면 G-21 · G-27 · G-28 담당에게 알린다.
- 서비스마다의 권한은 G-01 [서비스마다의 DB 계정](G-01_Skeleton.md#서비스마다의-db-계정)이 준다.
  - 알림 서비스 `alert_service`: 두 테이블 INSERT · SELECT · 두 시퀀스 USAGE · `detect.detect_rules`의 SELECT(`id`, `name`). `ON CONFLICT`가 `detection_id`를 읽는다.
  - 같은 계정의 `alerts` UPDATE는 `status` · `assignee_id` · `verdict` · `updated_at` · `ml_probability` 열에만 준다.
  - 알림 처리 작업과 API가 같은 계정이라, 자기 열만 고치는 것은 코드가 지킨다(위 "서로 건드리지 않는 것").
  - 알림 서비스가 `detect.detect_rules`를 읽는 것은 응답의 `rule_name`을 붙일 때뿐이다(ADR-152).
  - 보고·검증 서비스 `report_service`: 뷰 둘의 SELECT만. 두 테이블에는 권한이 없다(ADR-175).
  - ML 서비스는 DB 계정이 없다(ADR-177).

`04_alerts.sql`(스키마 `alert`는 `00_schemas.sql`이 먼저 만든다 — ADR-173):

```sql
CREATE TABLE IF NOT EXISTS alert.alerts (
  id             bigserial         PRIMARY KEY,
  detection_id   char(64)          NOT NULL,
  rule_id        text              NOT NULL,
  engine         text              NOT NULL CHECK (engine IN ('simple','threshold')),
  source_type    text              NOT NULL CHECK (source_type IN ('cloudtrail','aws_waf','web')),
  priority       text              NOT NULL CHECK (priority IN ('P1','P2','P3')),
  group_key      jsonb             NOT NULL,
  matched_rules  jsonb             NOT NULL,
  occurred_at    timestamptz       NOT NULL,
  detected_at    timestamptz       NOT NULL,
  response       text,
  created_at     timestamptz       NOT NULL DEFAULT now(),
  status         text              NOT NULL DEFAULT 'NEW' CHECK (status IN ('NEW','ACK','CLOSED')),
  verdict        text              CHECK (verdict IN ('TRUE_POSITIVE','FALSE_POSITIVE','BENIGN')),
  assignee_id    text,
  updated_at     timestamptz       NOT NULL DEFAULT now(),
  ml_probability double precision  CHECK (ml_probability BETWEEN 0 AND 1),
  CONSTRAINT uq_alerts_detection_id UNIQUE (detection_id),
  CONSTRAINT ck_alerts_status_columns CHECK (
       (status = 'NEW'    AND assignee_id IS NULL     AND verdict IS NULL)
    OR (status = 'ACK'    AND assignee_id IS NOT NULL AND verdict IS NULL)
    OR (status = 'CLOSED' AND assignee_id IS NOT NULL AND verdict IS NOT NULL))
);
CREATE INDEX IF NOT EXISTS ix_alerts_list    ON alert.alerts (status, priority, occurred_at DESC);
CREATE INDEX IF NOT EXISTS ix_alerts_created ON alert.alerts (created_at);
CREATE TABLE IF NOT EXISTS alert.alert_history (
  id          bigserial    PRIMARY KEY,
  alert_id    bigint       NOT NULL REFERENCES alert.alerts (id),
  from_status text         CHECK (from_status IN ('NEW','ACK','CLOSED')),
  to_status   text         NOT NULL CHECK (to_status IN ('NEW','ACK','CLOSED')),
  memo        text,
  changed_by  text         NOT NULL,
  changed_at  timestamptz  NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ix_alert_history_alert ON alert.alert_history (alert_id);
CREATE OR REPLACE VIEW alert.report_alerts_v AS
  SELECT id, detection_id, rule_id, source_type, priority, group_key, matched_rules,
         occurred_at, detected_at, status, verdict
  FROM alert.alerts;
CREATE OR REPLACE VIEW alert.report_alert_history_v AS
  SELECT alert_id, from_status, to_status, changed_by, changed_at
  FROM alert.alert_history;
```

- 두 테이블과 색인은 PostgreSQL 17(`postgres:17-alpine`) 컨테이너에서 돌려 봤다. 뷰 둘과 위의 두 계정 권한은 `backend` `develop`의 초기화 파일 여덟으로 확인했다.
  - `alert_service`는 저장 · 확인 · 정탐 확률 쓰기가 되고, 다른 열 고치기 · 지우기 · 이력 고치기는 막힌다.
  - `report_service`는 뷰 둘을 읽고, 두 테이블은 읽지 못한다.
  - 같은 `detection_id`를 두 번 저장하면 둘째는 0행이다.
  - 두 요원이 같이 확인하면 `WHERE status = 'NEW'`로 한 쪽만 바뀐다.
  - 담당 요원 없이 ACK로, 판정 없이 CLOSED로 바꾸면 CHECK 제약이 막는다.
- `alert_history`의 `alert_id` 색인은 상세 화면이 이력을 찾을 때 쓴다(G-19).

### 알림 처리 작업
- 알림 서비스(Spring) 안의 Kafka 소비자다. 탐지 작업과 따로 돈다(ADR-176).
- `alerts.new`를 소비자 그룹 `alert-save` 하나로 읽는다(Spring 설정 `spring.kafka.consumer.group-id`). 이름은 하는 일(알림 저장)을 따르고 DLQ 단계 `alert_save`와 맞춘다.
- 그룹에 커밋한 오프셋이 없으면(처음 뜰 때) `alerts.new`의 처음부터 읽는다. Kafka가 매일 새로 만들어지기 때문이다.
- 메시지 하나를 끝내면(저장 · 중복 · DLQ) 그 오프셋을 커밋한다.
- 알림 처리 작업은 알림 서비스와 같은 코드 · 이미지로 따로 띄운 Deployment에서 돈다. 파드는 하나이고, 배포는 옛 파드를 내린 뒤 새 파드를 올린다(`Recreate`).
- 목록 · 요약 · 스트림을 맡는 알림 서비스 파드에서는 알림 처리 작업을 켜지 않는다. 그 파드는 여럿이어도 되고 무중단 배포(G-11)를 따른다.
- 배포나 노드 장애로 알림 처리 작업의 파드가 바뀌는 동안 저장이 잠깐 멈춘다. 탐지 결과는 토픽에 남아 다시 뜨면 이어 저장한다.
- 노드 장애면 쿠버네티스가 그 노드를 잃은 것으로 보고 파드를 옮길 때까지(기본 약 5분) 저장이 멈춘다. 그동안의 알림은 화면 전달 목표 3초(`alert_stream_target_seconds`)를 넘겨도 된다. 이것은 목표의 예외로 둔다(팀장 결정 2026-12-19).
- 메시지를 하나씩, PostgreSQL 연결 하나로 저장한다. 두 건을 동시에 쓰지 않는다.
- 그래서 알림 번호(`id`)가 커지는 순서가 곧 커밋 순서다. 스트림이 이것에 기댄다([스트림 (`GET /alerts/stream`)](#스트림-get-alertsstream)).

메시지 하나를 다루는 순서:

| 순서 | 하는 일 | 결과 |
|---|---|---|
| 1 | 메시지의 형식을 본다(아래 "보는 형식") | 맞지 않으면 다시 시도하지 않고 정규화 후 DLQ로 보낸다(`ALERT_INVALID`). 다음 메시지로 간다 |
| 2 | 저장 문장을 돌린다(아래 "저장 문장") | 성공하면 5로 간다. `detection_id`가 이미 있으면 아무것도 쓰지 않고 성공이다(5는 하지 않는다) |
| 3 | 2가 실패했다 | 1 · 2 · 4초 뒤에 2를 다시 돌린다(`alert_save_retry`번) |
| 4 | 다시 시도도 모두 실패했다 | 정규화 후 DLQ로 보낸다(`ALERT_SAVE_FAILED`). 다음 메시지로 간다 |
| 5 | 2에서 새 알림을 만들었고 `engine`이 simple이다 | ML 서비스의 계산 API에 정탐 확률을 요청한다(아래 "정탐 확률 요청"). 응답을 기다리지 않고 다음 메시지로 간다 |

보는 형식:

- JSON 객체이고 필수 필드 9개(알림 명세 [필드](02-3_Alert.md#필드-alert-fields))가 모두 있다. 문자열 필드는 빈 값이 아니다.
- `detection_id`는 소문자 16진수 64자다.
- `engine` · `source_type` · `priority`는 허용 값이다.
- `occurred_at` · `detected_at`은 ISO 8601 시각으로 읽힌다.
- `group`은 객체이고 `matched_rules`는 배열이다.
- 메시지에 더 있는 필드는 무시한다.

저장 문장 — 알림과 상태 변경 이력을 한 문장(한 트랜잭션)으로 쓴다:

```sql
WITH ins AS (
  INSERT INTO alerts (detection_id, rule_id, engine, source_type, priority,
                      group_key, matched_rules, occurred_at, detected_at, response)
  VALUES (?, ?, ?, ?, ?, ?::jsonb, ?::jsonb, ?, ?, ?)
  ON CONFLICT ON CONSTRAINT uq_alerts_detection_id DO NOTHING
  RETURNING id
)
INSERT INTO alert_history (alert_id, from_status, to_status, changed_by)
SELECT id, NULL, 'NEW', 'SYSTEM' FROM ins
RETURNING alert_id;
```

- 이력 INSERT가 실패하면 알림도 남지 않는다(`37_로컬_재검증_결과.md` 5절).
- `detection_id`가 이미 있으면 `ins`가 빈 결과라 이력도 쓰지 않는다. 돌려받는 행도 없어 정탐 확률을 요청하지 않는다.

정탐 확률 요청(ADR-177 · ADR-178):

- ML 서비스의 `POST /predict`를 부른다. 요청 본문은 받은 메시지의 JSON을 고치지 않고 그대로 보낸다. `http_method` · `url_path` · `url_query`도 그 안에 있다. 이 셋은 알림 테이블에 두지 않는다(ADR-167).
- 응답은 200과 `{"probability": 0.87}` 꼴이다. 값이 0 이상 1 이하 실수가 아니면 실패로 본다.
- `ml_predict_timeout_seconds`(3초) 안에 응답이 오지 않으면 실패로 본다. 다시 시도하지 않는다.
- 건수를 세는 규칙(`engine`이 threshold)의 알림은 요청하지 않는다. 그 알림의 정탐 확률은 늘 비어 있다(ADR-168).
- 응답이 오면 알림 서비스가 돌려받은 `alert_id`의 행에 `ml_probability`만 고친다(알림 서비스가 쓰는 열). 상태 · 판정 · 고친 시각 · 상태 변경 이력은 바꾸지 않는다.
- 요청이 실패하거나 ML 서비스가 멈춰 있으면 정탐 확률은 비어 있다. 로그는 Warn이고 알림 저장에는 영향이 없다.
- ML 서비스가 멈춘 동안 생긴 알림의 정탐 확률은 비어 있고, 다시 뜬 뒤에도 채우지 않는다(ADR-177).
- ML 서비스의 클러스터 안 주소와 포트는 `ml_service_url`(`http://ml-service:8000` — G-36)이다. 알림 서비스는 설정 값으로 받는다.

DLQ로 보낼 때:

- 값은 원본(받은 탐지 결과 메시지 그대로) + 실패한 단계(알림 저장 — `stage`는 `alert_save`) + 사유 코드다. 모양은 토픽 명세 [처리 실패 메시지 — DLQ](02-2_Topics.md#처리-실패-메시지--dlq-topic-dlq)를 따른다.
- 키는 메시지의 `source_type`이다. 읽지 못했으면 키를 비운다.
- DLQ로 보내는 것까지 실패하면 그 메시지의 오프셋을 커밋하지 않고 그 메시지부터 다시 읽는다. 이미 저장한 탐지 결과는 `detection_id`로 걸러진다.
- 로그는 DLQ로 보낼 때 Error, 다시 시도할 때 Warn이다. 메시지마다 저장 · 중복 · DLQ 가운데 무엇이었는지 Info로 남긴다.

### DLQ로 간 알림을 다시 넣기
- 사람이 정규화 후 DLQ의 메시지를 보고 원인을 푼 뒤, 원본(탐지 결과)을 `alerts.new`에 그대로 다시 넣는다(Kafka 콘솔 생산자).
- 저장된 적이 없는 탐지 결과면 새 알림이 된다. 이미 저장된 탐지 결과였으면 `detection_id`로 걸러져 알림이 늘지 않는다.
- 다시 넣는 것은 사유가 `ALERT_SAVE_FAILED`인 메시지뿐이다.
- `ALERT_INVALID`는 다시 넣어도 또 DLQ로 간다. 그 메시지를 만든 탐지 작업(G-06)을 고친다.

### 알림 응답 모양
- 목록 · 스트림 · 상세(G-19)는 알림 하나를 알림 명세 [알림 테이블](02-3_Alert.md#알림-테이블-alert-table)의 [알림 응답 모양](02-3_Alert.md#알림-응답-모양)으로 싣는다.
- 비어 있는 값은 `null`로 싣고, 시각은 UTC(`Z`)다. `group`은 테이블의 `group_key`다.
- `rule_name`은 알림 서비스가 `rule_id`로 탐지 규칙 테이블의 `name`을 읽어 붙인다. 규칙 행이 없으면 `rule_id`를 싣는다(ADR-152).

### 목록 (`GET /alerts`)
| 쿼리 | 허용 값 | 없으면 |
|---|---|---|
| `status` | NEW · ACK · CLOSED. 여러 번 줄 수 있다(`?status=NEW&status=CLOSED`) | NEW · ACK |
| `priority` | P1 · P2 · P3. 여러 번 줄 수 있다 | 셋 다 |
| `source_type` | cloudtrail · aws_waf · web. 여러 번 줄 수 있다(`?source_type=aws_waf&source_type=web`) | 셋 다 |

- 값은 대문자 그대로 비교한다. 허용 값이 아니거나 빈 값이면 400 `INVALID_PARAM`이다.
- 모르는 쿼리는 무시한다.
- 거른 알림 가운데 NEW · CLOSED는 모두 준다. ACK는 `assignee_id`가 요청한 요원(`X-User-Id`)인 것만 준다.
- 순서는 `priority` 오름차순(P1이 먼저) → `occurred_at`이 늦은 것 먼저 → `id`가 큰 것 먼저다. 마지막 `id`는 발생 시각까지 같을 때 순서를 하나로 정한다.
- 팀 활동의 알림(매일의 기동과 종료가 규칙에 걸린 알림)도 같은 순서로 보인다. 따로 모으거나 접지 않고, 요원이 정상 행위로 종결한다(TH-10 — 규칙에 행위 계정 예외를 두지 않는다).
- 앞 100건(목록 응답 상한)만 준다. 쪽 넘기기는 두지 않는다. 넘는 알림은 거르기를 좁혀 본다.
- 알림 서비스는 `X-User-Id`가 없는 요청(게이트웨이를 거치지 않은 요청)을 401 `UNAUTHORIZED`로 거절한다. 요약 · 스트림도 같다. 알림 처리 작업은 요청을 받지 않으므로 이 헤더와 상관없다.

응답 200:

```json
{ "items": [ "<알림 응답 모양>", "…" ], "total": 340 }
```

- `total`은 거르기와 보이는 범위를 적용하고, 100건 상한을 적용하기 전의 수다.

### 요약 (`GET /alerts/summary`)
쿼리는 없다. 응답 200:

```json
{
  "open_by_priority": { "P1": 2, "P2": 3, "P3": 0 },
  "open_by_status": { "NEW": 4, "ACK": 1 },
  "closed_by_priority": { "P1": 7, "P2": 2, "P3": 0 },
  "recent_by_priority": { "P1": 5, "P2": 1, "P3": 0 },
  "window_minutes": 60
}
```

- `open_by_priority` · `open_by_status`는 미종결 알림(NEW · ACK)을 담당 요원과 상관없이 모두 센다.
- `closed_by_priority`는 종결 알림(CLOSED)을 담당 요원과 상관없이 등급별로 모두 센다(G-07 결정 33).
- `recent_by_priority`는 지금부터 `alert_summary_window_minutes`분 안에 저장된(`created_at`) 알림을 상태와 상관없이 센다.
- 0건인 등급 · 상태도 0으로 싣는다.

### 스트림 (`GET /alerts/stream`)
연결:

- 화면은 fetch로 `GET /api/alerts/stream`을 부르고 `Authorization: Bearer <토큰>`과 `Accept: text/event-stream`을 붙인다.
- 게이트웨이는 다른 경로와 같이 토큰을 본다. 없거나 틀리거나 지났으면 401 `UNAUTHORIZED`이고 알림 서비스로 보내지 않는다.
- 게이트웨이의 이 경로에는 응답 시간 제한을 두지 않는다. G-02가 만든 라우팅 설정 파일에 이 스토리가 한 줄을 더한다.
- 토큰은 연결할 때만 본다. 연결한 뒤 토큰이 지나도 끊지 않는다. 로그아웃하면 화면이 연결을 닫는다.

알림 서비스가 새 알림을 찾는 법:

- 파드마다 커서(마지막으로 본 알림 번호) 하나를 둔다. 파드가 뜰 때 `max(id)`로 정한다.
- `alert_stream_poll_seconds`마다 `id`가 커서보다 큰 알림을 `id` 순으로 읽어, 그 파드에 연결된 모든 스트림에 보내고 커서를 옮긴다.
- 알림 처리 작업이 하나씩 차례로 쓰므로, 번호가 작은 알림이 나중에 커밋되는 일은 없다([알림 처리 작업](#알림-처리-작업)).
- 연결된 스트림이 없어도 커서는 옮긴다.
- PostgreSQL에 닿지 못하면 Warn 로그를 남기고 다음 주기에 다시 읽는다. 커서는 그대로라 빠지는 알림이 없다.
- 파드가 뜰 때 PostgreSQL에 닿지 못하면 닿을 때까지 주기마다 `max(id)`를 다시 읽는다.

보내는 것:

| SSE 줄 | 내용 |
|---|---|
| `event: alert.created` | 새 알림 하나 |
| `id: <알림 번호>` | 그 알림의 `id` |
| `data: <JSON 한 줄>` | [알림 응답 모양](#알림-응답-모양) |
| `: ping` | 주석 줄. 알림이 없어도 `alert_stream_heartbeat_seconds`마다 보낸다. ALB가 유휴 연결을 60초 뒤에 끊지 않게 한다 |

- 새 알림은 모두 NEW라 모든 요원에게 보인다. 그래서 연결한 모든 화면에 같은 알림을 보낸다.
- `Last-Event-ID`로 이어 받기는 하지 않는다. 다시 연결한 화면은 목록을 다시 조회한다([화면 상태](#화면-상태)).
- 스트림은 새 알림만 민다. 제출 그림 `로그_한_건이_알림이_되기까지.svg`는 바뀐 알림도 미는 것으로 그려져 있어 G-07 담당이 고친다. 다르면 이 문서가 맞다.

화면 전달 목표를 재는 법:

- `alert_stream_target_seconds`와 비교하는 값은 "스트림으로 받은 시각 − 메시지의 `detected_at`"이다.
- 이 값에는 알림 토픽 · 알림 처리 작업의 저장 · 알림 서비스의 조회 주기 · 보내기가 모두 들어간다.
- 조회 주기가 1초라 어림은 1초 남짓이다(재지 않은 값).
- 로컬 시험은 한 기계의 시계로 잰다.

### 보고·검증 서비스가 읽는 뷰
보고·검증 서비스는 알림과 상태 변경 이력을 `alert` 스키마의 읽기 전용 뷰 둘로 읽는다(ADR-175). 알림 서비스에는 다른 서비스가 부르는 내부 API가 없다(ADR-177).

| 뷰 | 원본 테이블 | 읽는 쪽 |
|---|---|---|
| `alert.report_alerts_v` | `alert.alerts` | 보고·검증 서비스(G-21 · G-27 · G-28) |
| `alert.report_alert_history_v` | `alert.alert_history` | 보고·검증 서비스(G-27) |

- 뷰는 [스키마 파일](#스키마-파일)의 `04_alerts.sql`이 만든다.
- 테이블의 열이 바뀌어도 뷰의 열 이름과 타입은 그대로 둔다. 바꿔야 하면 G-21 · G-27 · G-28 담당에게 먼저 알린다.
- 뷰는 화면용 목록(`GET /alerts`)의 100건 상한과 보이는 범위를 쓰지 않는다. 기간과 세는 기준은 읽는 쪽이 정한다(`G-27_ReportStats.md` [세는 기준](G-27_ReportStats.md#세는-기준)).
- 알림 뷰의 열은 `id` · `detection_id` · `rule_id` · `source_type` · `priority` · `group_key` · `matched_rules` · `occurred_at` · `detected_at` · `status` · `verdict`다.
- 이력 뷰의 열은 `alert_id` · `from_status` · `to_status` · `changed_by` · `changed_at`다.
- 담당 요원 · 정탐 확률 · 메모 같은 열은 넣지 않는다. 열이 모자라면 G-07 담당에게 알리고 더한다(ADR-175).

## 예외
| 상황 | 응답 (상태 코드 · 오류 코드) | 바뀌는 것 |
|---|---|---|
| 목록 — `status` · `priority` · `source_type`이 허용 값이 아니거나 빈 값이다 | 400 `INVALID_PARAM` | 없음 |
| 목록 · 요약 · 스트림 — 토큰이 없다 · 서명이 틀렸다 · 지났다 | 401 `UNAUTHORIZED`(게이트웨이가 돌려준다) | 없음 |
| 목록 · 요약 · 스트림 — `X-User-Id`가 없다(게이트웨이를 거치지 않은 요청) | 401 `UNAUTHORIZED` | 없음 |
| 목록 · 요약 — PostgreSQL에 닿지 못한다 | 503 `STORE_UNAVAILABLE` | 없음 |
| 스트림 — 연결 중에 PostgreSQL에 닿지 못한다 | 연결을 끊지 않는다. `: ping`은 계속 간다 | 없음. 닿으면 커서부터 이어 보낸다 |
| 알림 처리 작업 — 메시지의 형식이 맞지 않는다 | 해당 없음(API가 아니다) | 정규화 후 DLQ 1건 `ALERT_INVALID` · 알림 0행 |
| 알림 처리 작업 — `alert_save_retry`번 다시 시도해도 저장이 실패했다 | 해당 없음 | 정규화 후 DLQ 1건 `ALERT_SAVE_FAILED` · 알림 0행 |
| 알림 처리 작업 — 같은 `detection_id`가 또 왔다 | 해당 없음(오류가 아니다) | 없음 |
| 알림 처리 작업 — DLQ로 보내지 못했다 | 해당 없음 | 그 메시지의 오프셋을 커밋하지 않고 그 메시지부터 다시 읽는다 |
| 알림 처리 작업 — 정탐 확률 요청이 실패했다 · ML 서비스가 멈춰 있다 | 해당 없음 | 알림은 저장된다 · `ml_probability`는 비어 있다 |
| 알림 처리 작업 — 파드가 있던 노드가 죽었다 | 해당 없음 | 파드가 다른 노드에 다시 뜰 때까지 저장이 멈춘다(기본 약 5분). 탐지 결과는 토픽에 남아 다시 뜨면 이어 저장한다 · 그동안의 알림은 화면 전달 목표 3초의 예외다 |

## 화면 상태
SCR-002(관제 메인)의 알림 목록과 요약이다. 상세 · 확인 · 종결은 G-19, 정탐 확률을 보이는 법은 G-36이 정한다.

| 상태 | 보이는 것 |
|---|---|
| 로딩 | 목록 자리에 빈 행의 틀을 보인다. 요약의 숫자는 "-"다 |
| 정상 | 한 행에 위험 등급 · 규칙 이름 · 로그 소스 · 발생 시각(한국 시각) · 상태 · 정탐 확률을 보인다. 등급 칸에는 미종결 목록이면 등급별 미종결 수, 종결 목록이면 등급별 종결 수를, 상태 칸에는 상태별 미종결 수를 보인다(G-07 결정 33). 같은 등급 안에서는 내가 확인한 알림(ACK)을 위에 두고, 그 안에서는 서버가 준 순서 그대로다(G-07 결정 34) |
| 정상 — 100건을 넘는다 | 상태 칸 옆에 "N건 중 100건 표시". 상태 칸이 없는 종결 목록에서는 등급 칸 아래에 보인다 |
| 정상 — 새 알림이 왔다 | 순서에 맞는 자리에 넣고 잠깐 강조한다. 요약은 다시 조회한다 |
| 빈 결과 | "조건에 맞는 알림이 없습니다" |
| 에러 — 400 `INVALID_PARAM` | 화면의 거르기는 허용 값만 보내므로 나지 않는다. 나면 서버의 `message`를 목록 자리에 보인다 |
| 에러 — 401 `UNAUTHORIZED` | 토큰을 버리고 가입 · 로그인 화면(SCR-001)으로 간다(G-02) |
| 에러 — 503 · 연결 실패 | "알림을 불러오지 못했습니다"와 다시 시도 버튼. 이미 보이던 목록은 지우지 않는다 |
| 스트림이 끊겼다 | 목록 위에 "실시간 연결이 끊겼습니다. 다시 연결하는 중입니다" |

새 알림을 넣는 법:

- 지금의 거르기(상태 · 위험 등급 · 로그 소스)에 맞지 않는 알림은 넣지 않는다.
- 같은 `id`가 이미 목록에 있으면 넣지 않는다.
- 넣은 뒤 100건을 넘으면 맨 뒤를 뺀다.

스트림을 다루는 순서:

1. 관제 메인을 열면 스트림부터 연결한다.
2. 연결이 열리면 목록과 요약을 조회한다. 그래서 연결 전에 생긴 알림도 빠지지 않는다.
3. 끊기면 `alert_stream_reconnect_seconds` 뒤에 다시 연결하고 2를 되풀이한다.
4. 스트림 연결이 401이면 토큰을 버리고 가입 · 로그인 화면으로 간다.
5. 로그아웃하면 스트림을 닫는다.

- 정탐 확률이 비어 있으면 "-"다(G-36).
- 확인된 알림이 다른 요원의 화면에서 빠지는 것은 다음 조회 때다.

## 결정과 이유
이 스토리의 결정과 이유는 [`../adr/G-07_AlertFeed.md`](../adr/G-07_AlertFeed.md)에 적는다.

## 테스트
인수조건은 스토리 파일(`../stories/`)에 있다(ADR-123). 다른 문서가 이 스토리의 "[테스트](#테스트)"이라고 적은 곳은 아래 스토리 파일들의 인수조건 표를 뜻한다.

- 스토리 파일의 인수조건이 전부 통과해야 그 스토리가 닫힌다.
- 담당이 [예외](#예외)에 예외를 더하면 그 예외의 행을 해당 스토리 파일에 더한다.

| 스토리 | 스토리 파일 | 인수조건 행 |
|---|---|---|
| G-07a 알림 처리 작업이 탐지 결과 한 건을 알림 한 건으로 저장한다 | [`../stories/G-07a.md`](../stories/G-07a.md) | 6 |
| G-07b 알림 저장이 실패하거나 잡이 다시 떠도 알림을 잃지 않는다 | [`../stories/G-07b.md`](../stories/G-07b.md) | 4 |
| G-07c 관제 메인의 알림 목록이 위험 등급 순으로 보인다 | [`../stories/G-07c.md`](../stories/G-07c.md) | 9 |
| G-07d 잘못된 알림 목록 조회는 오류로 알린다 | [`../stories/G-07d.md`](../stories/G-07d.md) | 4 |
| G-07e 새 알림이 새로 고침 없이 목록에 뜬다 | [`../stories/G-07e.md`](../stories/G-07e.md) | 1 |

행을 읽을 때 알아 둘 것:

- `test_alert_same_target_open_alert_still_creates_row`는 미종결 알림이 있어도 새 행인 것을 본다.
  - 종결 뒤의 새 행은 G-20의 `test_detect_new_alert_after_close`가 본다.
  - 건수 더하기를 보는 `test_alert_update_changes_count_only`는 G-20에 있다.
- `test_detect_restart_resumes_from_checkpoint` · `test_detect_db_outage_reprocesses_batch`는 이름이 `test_detect_`로 시작하지만 이 스토리(G-07b)의 행이다.
- `test_alert_save_failure_goes_to_dlq`의 두 건은 `detection_id`가 서로 다르다. 같으면 둘째 건을 쓰지 않는다.
- `test_alert_new_message_creates_row`의 Then은 상태 변경 이력 1줄(바꾼 사람은 시스템)도 본다.
- G-07a의 정탐 확률 행 셋은 진짜 ML 서비스 대신 흉내 서버를 쓴다. 진짜 ML 서비스와 이어 보는 것은 G-36의 행이다.
  - `test_alert_probability_saved_after_alert_created` · `test_alert_threshold_alert_not_sent_to_ml` · `test_alert_ml_failure_leaves_probability_empty`
- 목록 순서 행과 정탐 확률 행(`test_alert_list_includes_probability_field`)의 Given은 새 알림(NEW)이다. ACK이면 담당 요원에 따라 목록에서 빠질 수 있다.
- 목록 순서 행이 보는 순서는 위험 등급 다음에 발생 시각(`occurred_at`)이다.
- `test_alert_summary_counts_by_priority`는 Given에 요원 B가 담당 요원인 ACK가 있고 When이 요원 A다. 요약이 담당 요원과 상관없이 전체를 세는지 본다. 같은 행이 상태별 수와 최근 창의 발생량도 본다.
- `test_alert_requires_token`은 목록과 인증 없는 스트림 연결 두 번을 본다.
- `test_alert_stream_delivers_within_target`의 Then은 "3초" 대신 이름 `alert_stream_target_seconds`를 쓴다. 재는 값은 스트림으로 받은 시각 − 메시지의 `detected_at`이다([스트림 (`GET /alerts/stream`)](#스트림-get-alertsstream)).
- `test_alert_invalid_message_goes_to_dlq`는 형식이 틀린 메시지가 다시 시도 없이 DLQ로 가고, 뒤의 정상 메시지는 저장되는지 본다.
- `test_detect_db_outage_reprocesses_batch`는 이름과 달리 메시지 단위의 다시 시도를 본다. 다른 문서가 이 이름을 가리키므로 이름은 그대로 둔다.
- 상태 값으로 거르기는 `test_alert_list_closed_visible_to_all`(CLOSED로 거른다)이 본다.

## 태스크
태스크 표는 스토리 파일에 있다(ADR-123). 태스크는 스토리 파일의 스토리 번호를 가리킨다.

- `../stories/G-07a.md` · `../stories/G-07b.md` · `../stories/G-07c.md` · `../stories/G-07d.md` · `../stories/G-07e.md`

## 정하지 못한 것
<!-- 기본 설계서나 공통 인터페이스 명세에 답이 없어 못 정한 것 · [이 기능이 하는 일](#이-기능이-하는-일)과 [테스트](#테스트)를 고쳐야 하는 것 · 다른 스토리와 겹치는 것. 한 줄에 하나. 없으면 "없음". -->
- 없음
