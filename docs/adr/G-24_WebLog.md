# G-24 결정과 이유 — Juice Shop 서버의 접속 로그를 Fluent Bit가 초 단위로 보낸다

> 스토리 명세 [`../spec/G-24_WebLog.md`](../spec/G-24_WebLog.md)의 [결정과 이유](../spec/G-24_WebLog.md#결정과-이유)이다. 2026-12-08에 결정 기록을 `docs/adr/` 폴더에 모으면서 옮겼다. 이 스토리에서 담당이 정한 것만 적는다 — 기본 설계서 · 스토리 명세 [이 기능이 하는 일](../spec/G-24_WebLog.md#이-기능이-하는-일)이 정한 것은 적지 않는다.

<!-- 담당이 채운다. 이 스토리에서 내가 정한 것과 왜 그렇게 정했는지. 최소 세 행 — 리뷰에서 한 행을 골라 말로 설명한다. -->
| 정한 것 | 다른 선택지 | 이렇게 정한 이유 |
|---|---|---|
| Fluent Bit 5.2.1 `tail` 입력에서 `Path_Key`와 `Offset_Key`를 활성화하고, 이벤트 식별자(`event_id`)는 `source_type + "\n" + file_path + "\n" + offset + "\n" + raw_line`의 SHA-256으로 산출하며 Fluent Bit가 주입하는 `@timestamp`는 해시 대상에서 제외한다. | 로그 본문 문자열만으로 해시하거나 Fluent Bit가 자동 삽입하는 `@timestamp`를 포함해 해시 | 본문만 해시하면 동일 시각·동일 경로의 정상 중복 요청이 덮어써져 유실되고, 반대로 재전송 시마다 변하는 수집 시각(`@timestamp`)을 포함하면 재전송 중복 제거(`event_id` 멱등성)가 깨지기 때문 |
| Fluent Bit `kafka` 출력 플러그인에 `rdkafka.request.required.acks=all`, 시한 없는 재전송(`Retry_Limit no_limits` · `rdkafka.message.timeout.ms=0`), 디스크 버퍼(`storage.type filesystem`)를 쓴다. 오프셋 `DB`는 컨테이너와 함께 비운다. | 메모리 버퍼(`storage.type memory`)만 사용하거나 `acks=1` 설정 · 횟수를 정한 재전송(`rdkafka.retries=10`)과 남겨 두는 `DB` | 브로커 일시 장애나 네트워크 단절 시에도 확인(`ack`)받지 못한 로그를 디스크에 안전하게 보류했다가 복구 즉시 재전송하여 0건 유실을 보장하기 위해. 횟수나 시한이 있으면 오래 꺼졌을 때 버린다. `DB`를 남기면 확인 전에 넘어간 줄을 다시 뜬 뒤 잃는다 |
| 로컬 컴포즈 검증에서는 Kafka 바깥 리스너 평문 접속을 허용하되, 클라우드 환경의 Fluent Bit 설정은 처음부터 `rdkafka.security.protocol=SSL`과 브로커 고정 인증서(`rdkafka.ssl.ca.location`)를 강제한다. | R2 초기에는 평문 리스너로 연동한 뒤 추후 TLS로 전환 | 관제 대상 VPC와 관제 시스템 VPC가 피어링 없이 인터넷 구간을 통해 통신하므로, 초기 배포 시점부터 전송 구간 암호화와 브로커 인증서 검증(TH-15)을 누락 없이 적용하기 위해 |
| web 이벤트의 `@timestamp`는 로그 줄의 시각이다. | Fluent Bit이 읽은 시각 | 이벤트 스키마는 일어난 시각을 요구한다. 읽은 시각은 다시 읽으면 달라져 같은 이벤트가 다른 날짜 색인에 또 들어간다 |
| web은 NiFi 처리기 둘(`ConsumeKafka juice` · `Normalize web`)로 따로 읽고, 검사 · 발행 · DLQ는 같이 쓴다. 소비자 그룹은 `nifi-normalize-web`이다. | 공통 ExecuteScript에 web 갈래를 더한다 | 레코드 모양과 식별자 계산이 다른 로그와 다르다. G-13 · G-04가 같은 스크립트를 고치고 있어 섞이지 않게 한다 |
