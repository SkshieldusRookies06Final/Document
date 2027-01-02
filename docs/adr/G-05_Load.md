# G-05 결정과 이유 — 넣은 만큼 쌓이고 저장 구조가 설계대로다

> 스토리 명세 [`../spec/G-05_Load.md`](../spec/G-05_Load.md)의 [결정과 이유](../spec/G-05_Load.md#결정과-이유)이다. 2026-12-08에 결정 기록을 `docs/adr/` 폴더에 모으면서 옮겼다. 이 스토리에서 담당이 정한 것만 적는다 — 기본 설계서 · 스토리 명세 [이 기능이 하는 일](../spec/G-05_Load.md#이-기능이-하는-일)이 정한 것은 적지 않는다.

<!-- 담당이 채운다. 이 스토리에서 내가 정한 것과 왜 그렇게 정했는지. 최소 세 행 — 리뷰에서 한 행을 골라 말로 설명한다. -->
| 정한 것 | 다른 선택지 | 이렇게 정한 이유 |
|---|---|---|
| (2026-12-04) 적재(PutElasticsearchRecord)의 `Retain Record Path ID Field`를 true로 둔다 | 기본값 false | false면 문서 ID로 쓴 `event_id`가 문서 본문(_source)에서 빠져 스키마 필드가 사라진다(로컬 검증) |
| (2026-12-10) 유실 대조에 토픽의 끝 오프셋을 쓰지 않는다. 정규화 토픽의 건수가 필요하면 메시지를 읽어 `event_id`를 모아 센다 | 끝 오프셋으로 건수를 센다 | 트랜잭션의 커밋 표시와 재전송한 건이 오프셋을 차지해 끝 오프셋은 고유 건수가 아니다(로컬 재검증: 끝 오프셋 68 · 메시지 60 · 고유 식별자 40) |
| (2026-12-10) `load_retention_days`보다 오래된 색인은 매일 도는 스크립트가 지운다 | 색인 수명 관리(ILM) · 새 AWS 자원 | Elasticsearch 7.10.0-oss에는 ILM이 없다(X-Pack 기능). 스크립트는 새 AWS 자원이 필요 없다 |
| (2026-12-10) 새로 고침 간격(`refresh_interval`)을 색인 설정에 1초로 직접 적는다 | 적지 않고 기본값을 쓴다 | 적지 않으면 30초 동안 검색이 없던 색인은 새로 고침을 쉬어, 넣은 문서가 검색에 늦게 보인다(Elasticsearch 7.10 공식 문서) |
| (2026-12-12) `raw`의 색인 타입은 `text` · `index: false`다 | ① `keyword` · `index: false` ② `keyword` · `index: false` · `doc_values: false` ③ `object` · `enabled: false` | Elasticsearch 7.10.0-oss에 올려 확인했다. ①은 32,766바이트가 넘는 값을 거부한다(HTTP 400). 팀 데이터에서 가장 큰 CloudTrail 원본이 66,385바이트라 그런 원본이 정규화 후 DLQ로 간다. ②는 들어가지만 설정 하나를 빠뜨리면 ①이 된다. ③은 문자열이 아닌 값도 그대로 받아 타입이 틀린 이벤트를 막지 못한다 |
| (2026-12-12) 색인 이름은 PartitionRecord로 색인마다 이벤트를 묶어 FlowFile 속성으로 넘긴다. `@timestamp`는 `yyyy-MM-dd'T'HH:mm:ss[.SSS]X`로, 시간대를 `UTC`로 지정해 읽어 한국 시각의 날짜로 바꾼다 | 이름: ① 이벤트에 보조 필드를 더해 `Index Record Path`로 넘긴다 ② `Index Record Path`에 계산식을 바로 적는다. 형식: ③ 시간대를 지정하지 않는다 ④ 밀리초를 빼고 적는다 | NiFi 2.13.0과 Elasticsearch 7.10.0-oss를 이어 확인했다. ①도 들어가지만, 거부된 이벤트를 DLQ에 남길 때 보조 필드가 섞인다. ②는 계산한 값을 비우지 못해 오류가 난다. ③은 서버 시간대가 한국이면 9시간 어긋난다. ④는 밀리초가 있는 시각이 날짜로 바뀌지 않아 색인 이름이 틀린다 |
| (2026-12-12) Elasticsearch 연결의 `Suppress Null and Empty Values`를 기본값 `always-suppress`로 둔다 | 끈다(`never-suppress`) | NiFi는 같이 읽은 이벤트들의 필드를 합쳐 하나의 스키마로 본다. 끄면 표에 없는 필드가 든 이벤트 하나 때문에 나머지에도 그 필드가 null로 붙고, 색인 틀은 null이어도 거부해 정상 이벤트까지 모두 `INDEX_REJECTED`가 된다(NiFi 2.13.0과 Elasticsearch 7.10.0-oss로 확인) |
| (2026-12-12) Elasticsearch에 넣지 못한 이벤트는 PutElasticsearchRecord의 `failure` · `retry`를 자기 자신에게 되돌려 횟수 제한 없이 다시 넣는다. `load_alarm_minutes`(5분) 넘게 넣지 못하면 Warn 로그를 남긴다 | ① 정한 횟수만 다시 넣고 DLQ로 보낸다 ② `retry`만 되돌리고 `failure`는 DLQ로 보낸다 | ①은 장애가 길어지면 정상 이벤트가 DLQ로 가고, 사람이 다시 넣어야 한다. ②는 연결이 안 될 때 이벤트가 `failure`로 나와 장애 동안의 정상 이벤트가 모두 DLQ로 간다. NiFi 2.13.0과 Elasticsearch 7.10.0-oss로 확인했다(100건이 다시 켠 뒤 모두 들어감, 대기 줄을 3개로 줄여 꽉 채워도 다시 흐름) |
| (2026-12-12) Elasticsearch가 400이 아닌 코드(429 · 503)로 받지 못한 이벤트는 RetryFlowFile로 쉬게 한 뒤 되돌리고, 돌아가는 연결에는 대기 줄 한도를 두지 않는다 | ① 쉬지 않고 바로 되돌린다 ② 돌아가는 연결에도 한도를 둔다 | ①은 바쁜 Elasticsearch에 쉬지 않고 다시 보낸다. ②는 줄이 모두 차면 서로 막힌다. NiFi 2.13.0과 Elasticsearch 7.10.0-oss에서 쓰기를 잠갔다 풀어 보니 한도가 있으면 100초 동안 15건 중 0건, 없으면 2초 만에 61건이 모두 들어갔다. 한도가 없으면 오래 잠겼을 때 NiFi 저장소(3GB)를 채우므로 `load_alarm_minutes` 경고로 알린다 |
| (2026-12-12) 색인 이름이 날짜 모양이 아닌 이벤트(`@timestamp`가 없거나 날짜로 읽을 수 없음)는 넣기 전에 막아 `INDEX_REJECTED`로 정규화 후 DLQ에 보낸다 | ① 그대로 넣는다 ② 사유 코드를 새로 만든다 | ①은 Elasticsearch 7.10.0-oss가 거부하지 않고 `events-` 색인에 넣어, 날짜로 찾는 검색에서 빠지고 색인 정리도 지우지 않는다. ②는 공통 명세의 사유 코드 일곱을 바꿔야 한다. 정규화가 먼저 거르므로(G-04 · G-13) 거의 생기지 않는 일이라 적재 단계의 코드를 같이 쓴다 |
| (2026-12-12) ConsumeKafka의 `Processing Strategy`를 `RECORD`로 둔다. 읽을 수 없는 메시지(`parse failure`)는 `INDEX_REJECTED`로 정규화 후 DLQ에 보내고 메시지 키는 비운다 | ① 기본값 `FLOW_FILE`로 한 건씩 읽는다 ② 사유를 `PARSE_ERROR`로 한다 | ①도 깨진 메시지를 가르지만 이벤트마다 Elasticsearch에 한 번씩 요청한다. Kafka 4.3.2 · NiFi 2.13.0 · Elasticsearch 7.10.0-oss를 이어 확인했다(다섯 건 가운데 깨진 한 건만 따로 나옴). ②는 공통 명세에서 정규화 단계의 사유다. 키를 비우는 것은 로그 소스를 읽을 수 없어서다 |
| (2026-12-12) 색인 정리는 매일 13:00(`load_cleanup_time`)에 쿠버네티스 CronJob으로 돌고, 날짜 차이가 `load_retention_days`(7일)를 넘는 색인만 지운다 | 때: ① 아침 기동 절차에서 복원 바로 뒤 ② 저녁 백업 바로 전. 세는 법: ③ 색인 7개만 남긴다 | ①은 복원 뒤 건수 대조(G-10)가 어긋나 서비스가 열리지 않을 수 있다. ②는 실패했을 때 다시 돌릴 시간이 없다. ③은 하루의 늦은 이벤트가 7일이 되기 전에 지워지고, 이벤트 검색의 가장 긴 기간(7일, G-08)에서 첫날이 빠진다. 스크립트를 Elasticsearch 7.10.0-oss에서 돌려 확인했다(CronJob으로 돌리는 것은 구현할 때 확인한다) |
| (2026-12-12) 유실 대조에서 정규화 후 DLQ는 사유가 `INDEX_REJECTED`인 것만 센다 | 사유를 가리지 않고 모두 센다 | 탐지와 알림 저장의 실패도 같은 토픽에 있다. 적재와 탐지는 따로 읽으므로, 탐지에서 실패한 이벤트를 세면 적재에서 빠진 것을 있다고 본다 |
| (2026-12-18) 새 이벤트 필드의 색인 타입은 `user_agent` keyword · `http_headers` text다(ADR-174) | ① 둘 다 keyword ② 둘 다 text | `user_agent`는 같은 도구로 온 요청을 정확히 맞춰 보고 집계하는 값이라 keyword다. `http_headers`는 헤더 여러 줄을 `이름: 값`으로 이어 붙인 글이라(G-13) 정확히 일치로는 찾을 수 없어 text다. 표에 없으면 웹 이벤트가 모두 `INDEX_REJECTED`로 정규화 후 DLQ에 간다 |
| (2027-01-02) Elasticsearch가 거부한 이벤트를 DLQ에 남길 때 null 필드를 지우지 않는다. 거부된 이벤트를 쓰는 writer의 `Suppress Null Values`는 기본값 `never-suppress`다 | `always-suppress`로 null 필드를 지운다 | 정규화 이벤트는 필드 26개를 항상 싣고 값이 없으면 null이다(G-04). 지우면 `original`이 받은 메시지와 달라져 토픽 명세와 어긋난다. NiFi 2.13.0과 Elasticsearch 7.10.0-oss에서 잘못된 이벤트 48건을 보내 확인했다. 지우면 40건에서 필드가 빠졌고, 지우지 않으면 48건 모두 필드와 값이 받은 메시지와 같았다. 지우지 않아도 다른 이벤트의 필드가 섞인 것은 없었다. Elasticsearch 연결의 `Suppress Null and Empty Values`는 `always-suppress` 그대로다 |
| (2027-01-02) PartitionRecord의 `failure`로 나온 묶음은 한 건씩 나눠 두 번째 PartitionRecord에 한 번 더 넣고, 다시 실패한 이벤트만 `INDEX_REJECTED`로 정규화 후 DLQ에 보낸다 | ① 대기 줄에 그대로 둔다 ② 나눈 이벤트를 모두 DLQ로 보낸다 ③ 나눈 이벤트를 첫 번째 PartitionRecord로 되돌린다 | `failure`로는 나누지 못한 묶음이 그대로 나와 정상 이벤트가 섞여 있을 수 있다. ①은 줄이 한도에 차면 적재가 멈춘다. ②는 정상 이벤트까지 DLQ로 가고, DLQ는 24시간만 보관하고 클러스터를 매일 지우므로 검색에서 계속 빠진다. ③은 계속 실패하는 이벤트가 끝없이 돈다. NiFi 2.13.0에서 날짜 값과 계산식을 틀리게 해도 `failure`는 나오지 않아 드문 경우로 본다 |

## 다른 문서에 반영할 것
G-05 담당이 정한 것 가운데 다른 담당의 문서가 따라 고쳐야 하는 것이다(2026-12-10). 공통 문서는 팀장이 수합한다. 담당 칸은 스토리 파일에 적힌 스토리 담당이다. 스토리 담당이 없는 문서는 팀 공통이다.

| 문서 | 위치 | 담당 | 반영할 것 |
|---|---|---|---|
| G-30 명세 `G-30_Perf.md` · G-30a | 정하지 못한 것 | 황인찬 | 수집 지연을 잴 때 Elasticsearch를 조회하는 간격과, 재전송한 이벤트를 지연 측정에서 뺄지를 G-30 담당이 정한다(G-05 명세에서 넘김) |
| 토픽 명세 `02-2_Topics.md` | [토픽](../spec/02-2_Topics.md#토픽-topic-list) · [처리 실패 메시지 — DLQ](../spec/02-2_Topics.md#처리-실패-메시지--dlq-topic-dlq) | 팀 공통 | 정규화 후 DLQ의 메시지 키는 로그 소스 값이지만, 읽을 수 없는 메시지는 로그 소스를 몰라 비운다. `INDEX_REJECTED`는 Elasticsearch가 거부한 것에 더해, 색인을 고를 수 없거나 읽을 수 없어 넣기 전에 막은 것도 뜻한다. |
| `docs/OWNERS.md` | 값 표 | 팀 공통 | `load_alarm_minutes`(5) · `load_cleanup_time`(13:00)이 없다. 손으로 고치지 않고 `node tools/check-owners.mjs --write`로 다시 만든다 |
| G-23 · G-26 · G-30 · 이벤트 스키마 | 유실 대조 | 김정현(G-23) · 황인찬(G-26 · G-30) · 팀 공통(이벤트 스키마) | 정규화 후 DLQ에서는 사유가 `INDEX_REJECTED`인 것만 센다 |
| G-10 명세 `G-10_DailyCycle.md` | [종료 순서](../spec/G-10_DailyCycle.md#종료-순서) | 황인찬 | 저녁에 클러스터를 지우면 두 DLQ에 남은 실패 메시지도 사라진다. 지우기 전에 확인하거나 옮길지 G-10 담당이 정한다 |
| G-10 명세 `G-10_DailyCycle.md` | [아침 기동의 순서](../spec/G-10_DailyCycle.md#아침-기동의-순서) | 황인찬 | 건수 대조가 13:00까지 끝나지 않은 날은 색인 정리 CronJob을 멈춰 두고(`suspend`), 대조가 끝난 뒤 푼다. 평소에는 기동 절차에서 할 일이 없다 |
| `docs/REVIEW-NOTES.md` | 116행 | 팀 공통 | 정했다. Elasticsearch가 문서를 거부하면(400) 정규화 후 DLQ로 보내고, 내려가 있거나 바빠서 받지 못하면(429 · 503 등) DLQ로 보내지 않고 넣을 때까지 다시 넣는다 |
