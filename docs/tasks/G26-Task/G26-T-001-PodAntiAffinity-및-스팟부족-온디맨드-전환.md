
1. G26-T-001-PodAntiAffinity-및-스팟부족-온디맨드-전환.md

작성

담당: 황인찬 · 목표: G-26 · 에픽: RQ-39 서비스 독립성(장애 격리) · 브랜치: 인프라-G26-T-001-PodAntiAffinity-및-스팟부족-온디맨드-전환 · 스프린트: S4 · 선행: G-03 · G-10

만드는 곳 → PR 보내는 곳: feature/G-26 → feature/G-26
커밋: 제목 [G26-T-001] PodAntiAffinity 및 스팟 부족 온디맨드 전환, 본문 끝 스토리: G-26
PR을 합칠 때의 커밋 메시지 끝에 refs #일감번호 (Redmine)

[배경]

G-26은 스팟 인스턴스 부족이나 노드 장애가 발생해도 서비스가 계속 동작하도록 Kubernetes 클러스터의 노드 및 파드 배치를 구성하는 스토리다.

다음 규칙을 지킨다.

- 스팟 노드는 r6i, r5, r8i-flex xlarge 각 1대씩 총 3대를 사용한다.
- 온디맨드 노드는 기본 0대이며 스팟이 부족하면 수동으로 추가한다.
- 스팟이 2대만 확보되면 ops_spot_wait_minutes분 뒤 온디맨드 1대를 추가한다.
- 온디맨드 인스턴스는 r6i.xlarge를 사용한다.
- 리허설 및 발표 기간 3일은 노드 3대를 유지한다.
- 작업 노드는 가용 영역 d 하나에 배치한다.
- 서비스 파드는 노드 한 대에 집중되지 않도록 분산한다.
- 노드 1대를 비운 뒤에도 서비스가 동작하고 이벤트 유실이 없어야 한다.
- 이벤트 유실은 건수가 아닌 이벤트 식별자로 확인한다.

[목표]

Kubernetes Pod Anti-Affinity와 노드 그룹 구성을 적용하고 스팟 인스턴스 부족 시 온디맨드 노드를 추가하여 노드 1대 장애에도 서비스가 유지되는 환경을 구축한다.

[수용 기준]

- [ ]test_ops_spot_shortfall_filled_by_ondemand — 스팟이 2대만 확보된 상태에서 ops_spot_wait_minutes분이 지나면 온디맨드 1대를 추가하여 노드 3대와 파드 전체가 Ready 상태가 된다.
- [ ]test_ops_one_node_loss_keeps_service — 노드 3대에서 서비스가 실행 중일 때 노드 1대를 비워도 조회가 계속되고 보낸 이벤트 식별자가 Elasticsearch 또는 DLQ(정규화 전·후) 중 한 곳에 모두 존재한다.
- [ ]동일한 이벤트 식별자는 중복으로 세지 않는다.
- [ ]서비스 파드가 특정 노드에 집중되지 않도록 Anti-Affinity 또는 동등한 분산 정책을 적용한다.
- [ ]스팟 노드와 온디맨드 노드의 구성이 설계서와 일치한다.
- [ ]온디맨드 노드가 추가된 후 필요한 파드가 정상적으로 스케줄링된다.
- [ ]노드 1대 비우기 전후 조회 상태를 기록한다.
- [ ]노드 장애 전후 이벤트 식별자 대조 결과를 보관한다.
- [ ]내 단위 테스트 통과
- [ ]자동 검사 통과

[제약]

- 수정 허용:
  - infra/terraform/eks/
  - infra/terraform/node-groups/
  - infra/k8s/
  - infra/k8s/affinity/
  - tests/resilience/
- EKS 클러스터 자체의 기본 구성은 G-03 담당과 협의한다.
- 백업 및 복원 구현은 G-10 범위이므로 변경하지 않는다.
- 온디맨드 노드는 기본 0대로 유지한다.
- ops_spot_wait_minutes는 이름 붙은 값으로 관리한다.
- 파드 분산 정책은 실제 서비스의 복제 수 및 자원 요청량을 고려한다.
- 단일 노드에 모든 핵심 파드가 배치되는 구성을 허용하지 않는다.
- 이벤트 유실 검증에 raw 토픽을 사용하지 않는다.
- 테스트용 이벤트 식별자는 서로 달라야 한다.
- 이틀 안에 끝나는 크기로 작업한다.

[확인 명령]

```bash

# 노드 구성 확인
kubectl get nodes -o wide

# 노드 그룹 및 인스턴스 구성 확인
kubectl get nodes \
  -L eks.amazonaws.com/capacityType

# 파드 배치 확인
kubectl get pods -A -o wide

# 파드 분산 설정 확인
kubectl describe pods -A

# 스팟 노드 부족 상황 검증
# 스팟 2대 확보 상태 구성
# ops_spot_wait_minutes 경과 확인
# 온디맨드 노드 추가 여부 확인

# 노드 1대 비우기
kubectl drain <NODE_NAME> \
  --ignore-daemonsets \
  --delete-emptydir-data

# 파드 복구 상태 확인
kubectl get pods -A -o wide

# 서비스 조회 상태 확인
# 사전에 확정한 조회 기준으로 연속 요청 검증

# 이벤트 식별자 대조
# 시험 도구의 입력 식별자 목록과
# Elasticsearch 및 DLQ 식별자 목록 비교

# 변경 사항 검사
git diff --check
```
