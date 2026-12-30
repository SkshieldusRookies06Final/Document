
2. G24-T-002 web 로그 정규화 및 event_id 구현

작성

G24-T-002 web 로그소스 NiFi 정규화 및 event_id 구현

목표: G-24

- 파트: 수집 · 정규화 파트
- 담당: 황인찬
- 선행: G-04a · G-05a · G24-T-001
- 브랜치: `feature/G-24-web-log`
- 만드는 곳 → PR 보내는 곳: `feature/G-24-web-log` → `develop`
- 수정 허용: `collect/nifi/` · `collect/fluent-bit/` · `tests/acceptance/`
- 닫는 인수조건:
  - test_collect_web_same_line_twice_is_two_events

1. 작업 목표

Kafka의 logs.raw.juice 토픽에 들어온 Juice Shop 웹 접속 로그를 NiFi에서 읽고 공통 이벤트 스키마에 맞게 정규화한다.

동일한 내용의 로그가 서로 다른 파일 오프셋에 기록되더라도 서로 다른 이벤트로 식별할 수 있도록 event_id를 생성한다.

2. 구현 범위

2.1 Raw 토픽 소비

- NiFi가 logs.raw.juice를 소비한다.
- Fluent Bit가 생성한 JSON 레코드를 읽는다.
- 원본 로그 줄을 raw 필드로 보존한다.
- 파일 경로와 오프셋을 식별자 생성에 사용한다.
- 이벤트의 시각은 로그 줄에서 꺼낸다. Fluent Bit의 @timestamp(읽은 시각)는 줄을 읽지 못할 때만 쓴다.

2.2 Web 로그 정규화

web 로그 소스의 정규화 규칙을 정의하고 구현한다.
정규화 결과는 필수 필드 8개와 선택 필드 2개(`action`, `src_ip`)로 구성한다.

| 필드 | 구분 | 내용 |
|---|---|---|
| event_id | 필수 | SHA-256 16진수 문자열 |
| @timestamp | 필수 | 로그 줄의 시각(UTC) |
| event_count | 필수 | 이벤트 건수 |
| ingested_at | 필수 | 정규화 토픽 투입 직전 UTC 시각 |
| source_type | 필수 | `web` |
| host | 필수 | 로그 발생 호스트 |
| message | 필수 | 로그 메시지 |
| raw | 필수 | 원본 로그 줄 |
| action | 선택 | 이벤트 행위 (allow, deny, success, failure) |
| src_ip | 선택 | 요청을 보낸 클라이언트 IP 주소 |

- 필수 필드 8개는 항상 포함한다.
- 선택 필드(`action`, `src_ip`)는 원본 로그에서 추출할 수 있을 때만 채운다. 추출할 수 없으면 공통 단계가 `null`로 채운다. 빈 문자열은 넣지 않는다.
- 위 표에 없는 스키마 필드는 공통 단계가 `null`로 채운다. 스키마에 없는 필드는 보내지 않는다.
- 선택 필드는 `event_id` 해시 계산 입력에 포함하지 않는다.


2.3 이벤트 식별자 생성

다음 문자열을 순서대로 결합하여 SHA-256 해시를 생성한다.

```text

source_type
+
줄바꿈
+
파일 경로
+
줄바꿈
+
오프셋
+
줄바꿈
+
로그 줄
```

- source_type은 web이다.
- 파일 경로는 Fluent Bit의 Path_Key 값이다.
- 오프셋은 Fluent Bit의 Offset_Key 값이다.
- 로그 줄은 원본 raw 값이다.
- @timestamp는 식별자 계산에 포함하지 않는다.

최종 결과는 SHA-256 16진수 문자열이다.

2.4 중복 및 재전송 처리

- 같은 파일 경로 · 오프셋 · 로그 줄이면 동일한 event_id를 생성한다.
- 같은 내용이라도 오프셋이 다르면 다른 event_id를 생성한다.
- 브로커 재전송으로 동일 이벤트가 들어오더라도 동일한 식별자를 유지한다.
- 정규화 실패 메시지는 정규화 전 DLQ 처리 규칙을 따른다.

3. 로그인 실패 이벤트 처리

HTTP Method, Request Path, Response Status를 조합하여 로그인 실패 여부를 판별하고 `action` 필드에 반영한다.

- **로그인 요청 판별 조건:** HTTP Method가 `POST`이고, Request Path가 `/rest/user/login`인 요청
- **로그인 실패 (`action: "failure"`):** 위 로그인 요청 조건을 만족하면서 Response Status가 `401`인 경우
- **로그인 성공 (`action: "success"`):** 위 로그인 요청 조건을 만족하면서 Response Status가 `200`인 경우
- **일반 HTTP 오류와 구분:**
  - `/rest/user/login`이 아닌 다른 경로의 `401` 응답은 로그인 실패로 분류하지 않는다.
  - 일반적인 `4xx`·`5xx` 응답 및 로그인 요청의 `403` 응답은 별도 정책 확정 전까지 로그인 실패로 자동 분류하지 않는다.
  - Method, Path, Status를 파싱할 수 없는 경우 `action`을 추정하여 채우지 않는다.
- **R-101(G-25a) 연계 데이터 계약:** 탐지 규칙이 바로 소비할 수 있도록 `action` (`failure`), `src_ip`, `@timestamp`, `event_id`를 정규화 스키마 규격대로 제공한다.

4. 검증 방법

테스트 A: 동일 내용의 로그 두 줄 처리

1. Juice Shop 접속 로그 파일에 동일한 내용의 로그 두 줄을 연속으로 기록한다.
2. 두 줄의 파일 경로가 같도록 한다.
3. 두 줄의 오프셋이 다르도록 한다.
4. Fluent Bit가 두 레코드를 Kafka로 전송하도록 한다.
5. NiFi가 두 레코드를 정규화하도록 한다.
6. Elasticsearch에서 두 이벤트를 조회한다.
7. event_id를 비교한다.

통과 기준:

- 정규화 이벤트가 2건 생성된다.
- 두 이벤트의 event_id가 서로 다르다.

테스트 B: 재전송 시 식별자 일관성

1. 동일한 Raw 레코드를 두 번 전달한다.
2. NiFi에서 각각 정규화한다.
3. 생성된 event_id를 비교한다.

통과 기준: 동일한 Raw 레코드에 대해 동일한 event_id가 생성된다.


테스트 C: 로그인 실패 및 선택 필드(`action`, `src_ip`) 정규화

1. `POST /rest/user/login` + `401` 로그와 `200` 로그를 각각 `logs.raw.juice`에 발행한다.
2. 다른 경로(예: `GET /rest/products`)의 `401` 로그와 `src_ip`가 없는 로그를 함께 발행한다.
3. NiFi 정규화 결과(`logs.normalized`)의 필드를 확인한다.

통과 기준:
- `POST /rest/user/login` + `401` → `action="failure"` 포함
- `POST /rest/user/login` + `200` → `action="success"` 포함
- 타 경로 `401` → `action="failure"` 미분류
- `src_ip` 미존재 로그 → `src_ip`가 `null`(빈 문자열 아님), 필드는 스키마의 26개

5. 산출물

- NiFi web 로그 소비 및 정규화 흐름
- web 로그 정규화 규칙 문서
- SHA-256 이벤트 식별자 생성 구현
- 로그인 실패 정규화 규칙
- 동일 내용 로그 두 줄 검증 결과
- 재전송 시 식별자 일관성 검증 결과

6. 완료 조건

- test_collect_web_same_line_twice_is_two_events 통과
- 이벤트 스키마 필수 필드 8개 및 선택 필드 2개(action, src_ip) 규격 준수
- 동일 로그 재전송 시 식별자 일관성 확인
- 구현 및 테스트 결과를 PR에 포함한다.

