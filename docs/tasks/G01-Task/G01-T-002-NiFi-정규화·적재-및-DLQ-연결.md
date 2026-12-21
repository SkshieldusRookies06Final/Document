
# G01-T-002 — NiFi 정규화·적재 및 DLQ 연결

담당: 황인찬 · 목표: G-01 · 에픽: RQ-32 토픽 기반 파이프라인 · 브랜치: `feature/G-01-skeleton` · 스프린트: S1 · 선행: G01-T-001

만드는 곳 → PR 보내는 곳: `feature/G-01-skeleton` → `develop` · 커밋: 제목 `[G01-T-002] 무엇을 하는지`, 본문 끝 `스토리: G-01` · PR을 합칠 때의 커밋 메시지 끝에 `refs #일감번호`(Redmine) — `깃허브_운영_규칙.md` 4 · 6절

## \[배경\]

NiFi가 Kafka의 raw 로그를 읽어 정규화하고 Elasticsearch에 적재하는 흐름을 구성한다.

- raw 토픽은 `logs.raw.trail`, `logs.raw.waf`, `logs.raw.juice`다.
- 정규화 결과는 `logs.normalized`로 전달한다.
- 정규화 실패는 정규화 전 DLQ로 전달한다.
- 적재 실패는 정규화 후 DLQ로 전달한다.

## \[목표\]

cloudtrail 견본 로그 한 건이 NiFi를 거쳐 Elasticsearch에 적재되도록 연결한다.

## \[수용 기준\]

- [ ]`test_ops_compose_skeleton_end_to_end`
- [ ]cloudtrail 견본 로그가 정규화된다.
- [ ]정규화 이벤트가 `logs.normalized`에 전달된다.
- [ ]정규화 실패 시 DLQ로 전달된다.
- [ ]Elasticsearch에서 견본 로그를 조회할 수 있다.
- [ ]그 테스트가 만드는 쪽을 깨면 실패하는 것을 한 번 봤다.
- [ ]내 단위 테스트 통과
- [ ]자동 검사 통과

## \[제약\]

- 수정 허용: `Z-Login/modern-nifi/pipelines/` · `Z-Login/modern-nifi/nifi-ctl.sh` · `Z-Login/modern-nifi/verify-nifi.sh` · `Z-Login/modern-nifi/README.md` · `Z-Login/modern-nifi/schema/` · `Z-Login/modern-nifi/verify-nifi-docker.sh`
- NiFi 버전은 2.13.0을 사용한다.
- 데이터 보강 자체는 구현하지 않는다(G-04 담당).
- 탐지 및 알림 기능은 구현하지 않는다.
- 이벤트 스키마를 임의로 변경하지 않는다.

## \[확인 명령\]

bash

```bash
docker compose up -d
docker compose ps
```


