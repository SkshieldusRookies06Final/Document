# G03-T-002 — LBC 설치 및 NLB 브로커 1대1 TLS 연동

**담당:** 윤동호 · **목표:** G-03 · **에픽:** RQ-32 토픽 기반 파이프라인 · **브랜치:** `feature/G-03-cloud-skeleton` · **스프린트:** S1 (2일) · **선행:** G03-T-001

**만드는 곳 → PR 보내는 곳:** `feature/G-03-cloud-skeleton` → `develop` ·
**커밋:** 제목 `[G03-T-002] LBC 3.6.3 설치 및 NLB-Kafka 브로커 1:1 TLS 연동`, 본문 끝 `스토리: G-03` · PR을 합칠 때의 커밋 메시지 끝에 `refs #일감번호`(Redmine) — `깃허브_운영_규칙.md`(저장소 맨 위) 4 · 6절

## [배경]
- **수집 엔드포인트 NLB (1:1 매핑):** AWS Load Balancer Controller 3.6.3(Helm + 노드 역할)이 NLB 1대에 TCP 리스너 3개(`collect_port` 5140 → 브로커 0, 5141 → 브로커 1, 5142 → 브로커 2)를 생성한다.
- **NLB 상태 검사와 주소:** 상태 검사는 따로 포트를 두지 않고 `5140~5142`를 그대로 본다. NLB 생성 완료 후 확보된 DNS 주소를 브로커의 `KAFKA_ADVERTISED_LISTENERS`와 관제 대상 EC2 설정에 주입한다.
- **수집 연결 보안:** 바깥 리스너(`SSL`)는 자체 서명 브로커 인증서 시크릿으로 TLS를 종단하며 평문 접속을 거부한다. NLB 보안 그룹 인바운드는 관제 대상 EC2의 IP에서 오는 `5140~5142` 포트만 허용한다.
- **토픽 초기화:** 자동 생성을 끄고(`auto.create.topics.enable=false`) 토픽 여덟을 복제 수 3, 파티션 3으로 만든다.
  토픽은 `logs.raw.trail`, `logs.raw.waf`, `logs.raw.juice`, `logs.normalized`, `alerts.new`, `logs.dlq.pre-normalize`, `logs.dlq.post-normalize`, `rules.changed`다.

## [목표]
AWS Load Balancer Controller 3.6.3과 NLB를 배포해 Kafka 브로커 3대의 TLS 바깥 리스너(`5140~5142`)를 1:1 연결하고, 관제 대상 EC2에서 보낸 견본 로그가 클러스터 내부 Elasticsearch 조회까지 도달하게 만든다.

## [수용 기준]
- [ ] `test_ops_fresh_apply_brings_up_all` (수집 → 정규화 → 적재 E2E 및 토픽 8종 확인 완료)
- [ ] 그 테스트가 만드는 쪽을 깨면 실패하는 것을 한 번 봤다
- [ ] 내 단위 테스트 통과 (평문 접속 거절 및 허용 IP 외 NLB 차단 확인 포함)
- [ ] 토픽 여덟의 복제가 3, 보관이 24시간이고 자동 생성이 꺼져 있다
- [ ] 브로커 디스크가 15GB이고, 키스토어와 비밀번호가 시크릿으로만 들어 있다
- [ ] 브로커 쪽 보안 그룹이 NLB에서 오는 수집 포트만 받는다
- [ ] 자동 검사 통과

## [제약]
- 수정 허용: `k8s/kafka/` · `k8s/nifi/` · `k8s/data/` · `k8s/spark/` · `k8s/images/` · `k8s/scripts/` · `k8s/tests/` · `k8s/secrets.env.example` · `k8s/README.md` · `docs/tasks/G03-Task/`
- 큰 명세(스키마 · 토픽 · 알림 필드 · 권한)는 고치지 않는다. 고쳐야 하면 스토리 명세의 정하지 못한 것에 적는다
- 인수조건은 고치지 않는다. 틀려 보이면 스토리 담당에게
- 이틀 안에 끝나는 크기다. 넘을 것 같으면 쪼갠다

## [확인 명령]
```bash
kubectl get pods -n zerolog-data && \
kubectl exec -n zerolog-data kafka-0 -- /opt/kafka/bin/kafka-topics.sh --bootstrap-server localhost:9092 --list && \
kubectl exec -n zerolog-data elasticsearch-0 -- curl -s "http://localhost:9200/_cat/indices?v" && \
k8s/tests/test_ops_fresh_apply_brings_up_all.sh
```
