

1\. G24-T-001-FluentBit 설정



작성



G24-T-001 Fluent Bit tail · Kafka SSL 및 디스크 버퍼 설정



목표: G-24



\- 파트: 수집 · 정규화 파트

\- 담당: 황인찬

\- 선행: G-12 · G-13a

\- 브랜치: feature/G24-T-001-fluentbit-kafka

\- 닫는 인수조건:

&#x20; - test\_collect\_web\_log\_arrives\_within\_5s

&#x20; - test\_collect\_web\_no\_ack\_resends\_after\_broker\_back



1\. 작업 목표



관제 대상 EC2에서 Fluent Bit 5.2.1이 Juice Shop의 웹 접속 로그 파일을 읽고 Kafka 수집 엔드포인트를 통해 logs.raw.juice 토픽으로 전송하도록 구성한다.



Kafka 브로커의 ACK를 받은 레코드까지만 체크포인트를 진행하며, 전송 실패 시 디스크 버퍼에 보관하고 재전송한다.



2\. 구현 범위



2.1 Fluent Bit 설치 및 입력 설정



\- Fluent Bit 버전은 5.2.1을 사용한다.

\- Tail Input으로 Juice Shop 접속 로그 파일을 읽는다.

\- Path\_Key와 Offset\_Key를 활성화한다.

\- 읽은 시각은 @timestamp로 기록한다.

\- 요청 본문은 수집하지 않는다.

\- Juice Shop 접속 로그 경로만 호스트와 공유한다.



2.2 Kafka 출력 설정



\- Kafka 출력 플러그인을 사용한다.

\- 대상 토픽은 logs.raw.juice다.

\- 출력 형식은 JSON이다.

\- Message\_Key와 레코드 헤더는 설정하지 않는다.

\- TLS를 활성화한다.

\- rdkafka.security.protocol은 SSL로 설정한다.

\- rdkafka.ssl.ca.location에는 고정한 브로커 인증서를 지정한다.

\- 브로커별 수집 포트는 collect\_port + broker\_index 규칙을 따른다.



2.3 재전송 및 디스크 버퍼



\- Kafka ACK를 받은 레코드까지만 체크포인트를 진행한다.

\- ACK가 없으면 같은 레코드를 재전송한다.

\- 전송이 중단되면 디스크 버퍼에 레코드를 보존한다.

\- Fluent Bit 오프셋 DB를 영속화한다.

\- 재전송 시 동일한 파일 경로 · 오프셋 · 로그 줄로 동일한 이벤트 식별자를 만들 수 있어야 한다.



3\. 설정 시 주의사항



\- 클라우드 환경에서는 처음부터 TLS를 사용한다.

\- 평문 Kafka 리스너는 로컬 컴포즈에서만 사용한다.

\- Kafka 출력에 json\_date\_key를 설정하지 않는다.

\- Kafka 출력의 timestamp\_key 기본값인 @timestamp를 유지한다.

\- 컨테이너에 호스트의 수집 인증서나 Fluent Bit 설정 파일을 공유하지 않는다.

\- 요청 본문을 접속 로그에 기록하지 않는다.



4\. 검증 방법



테스트 A: 5초 이내 수집



1\. Juice Shop을 실행한다.

2\. Fluent Bit가 정상 동작하는지 확인한다.

3\. Juice Shop에 정상 요청을 보낸다.

4\. logs.raw.juice에서 해당 로그를 확인한다.

5\. 요청 발생부터 raw 토픽 도착까지의 시간을 측정한다.



통과 기준: web\_arrive\_seconds인 5초 이내에 raw 토픽에 레코드가 도착한다.



테스트 B: 브로커 복구 후 재전송



1\. Fluent Bit를 실행한다.

2\. Kafka 브로커를 중지한다.

3\. Juice Shop에 요청하여 접속 로그를 생성한다.

4\. Fluent Bit가 로그를 버퍼에 보관하는지 확인한다.

5\. Kafka 브로커를 다시 실행한다.

6\. logs.raw.juice에 해당 로그가 도착하는지 확인한다.

7\. 정규화 이후 Elasticsearch에 이벤트 식별자가 존재하는지 확인한다.



통과 기준:



\- raw 토픽에 해당 로그가 1건 이상 존재한다.

\- Elasticsearch에 해당 이벤트 식별자가 1건 존재한다.

\- 유실된 이벤트가 0건이다.



5\. 산출물



\- Fluent Bit 설정 파일

\- Fluent Bit 오프셋 DB 및 디스크 버퍼 설정

\- Kafka TLS 연결 설정

\- 5초 이내 수집 테스트 결과

\- 브로커 장애 및 복구 테스트 결과



6\. 완료 조건



위 두 인수조건을 모두 통과하고 설정 및 테스트 결과를 PR에 포함한다.



