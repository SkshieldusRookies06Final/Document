2. G11b-T-001-ReadinessGate-및-무중단-롤아웃-검증.md

작성

담당: 황인찬 · 목표: G-11b · 에픽: RQ-42 무중단 배포 · 브랜치: 인프라-G11b-T-001-ReadinessGate-및-무중단-롤아웃-검증 · 스프린트: S2 · 선행: G-11a

만드는 곳 → PR 보내는 곳: feature/G-11b → feature/G-11b
커밋: 제목 [G11b-T-001] ReadinessGate 및 무중단 롤아웃 검증, 본문 끝 스토리: G-11b
PR을 합칠 때의 커밋 메시지 끝에 refs #일감번호 (Redmine)

[배경]

G-11b는 새 버전의 이벤트 검색 서비스를 배포하는 동안에도 조회 요청이 끊기지 않도록 무중단 롤아웃을 구현하는 스토리다.

다음 규칙을 지킨다.

- G-11a의 자동 배포 파이프라인을 기반으로 한다.
- 무중단 배포 검증 대상은 이벤트 검색 서비스다.
- 조회 API는 게이트웨이의 /api 아래에 연결되는 GET /events다.
- 조회 요청에는 Authorization: Bearer <토큰> 인증이 필요하다.
- 조회 요청을 일정 간격으로 보내면서 배포를 진행한다.
- 배포 중 실패한 조회 요청은 0건이어야 한다.
- 새 파드가 정상적으로 준비된 후 기존 파드를 종료한다.
- ALB 대상 등록 및 해제 과정에서 요청이 끊기지 않도록 해야 한다.
- 배포 후 자동 되돌리기는 범위에서 제외한다.

[목표]

Kubernetes Readiness Probe와 RollingUpdate 전략을 적용하여 이벤트 검색 서비스의 파드를 하나씩 교체하고, 새 버전 배포 중에도 GET /events 조회 요청 실패가 발생하지 않음을 검증한다.

[수용 기준]

- [ ]test_ops_deploy_has_no_failed_request — 일정 간격으로 GET /events 조회를 보내는 상태에서 이벤트 검색 서비스의 새 버전을 배포해도 실패한 요청이 0건이다.
- [ ]Kubernetes Readiness Probe가 정상 응답을 확인한 파드만 서비스 트래픽을 받는다.
- [ ]새 파드가 Ready 상태가 되기 전에 기존 파드가 종료되지 않는다.
- [ ]RollingUpdate 방식으로 파드가 순차 교체된다.
- [ ]기존 파드 종료 시 진행 중인 요청을 처리할 수 있도록 종료 유예 시간을 적용한다.
- [ ]ALB 대상 등록 및 해제 과정에서 조회 요청 실패가 발생하지 않는다.
- [ ]인증 토큰을 포함한 GET /events 요청으로 배포 중 지속적인 조회 검증이 가능하다.
- [ ]배포 전후 이벤트 검색 API의 응답이 정상적으로 유지된다.
- [ ]내 단위 테스트 및 배포 검증 통과
- [ ]자동 검사 통과

[제약]

- 수정 허용:
  - infra/k8s/
  - 이벤트 검색 서비스의 Deployment 설정
  - 이벤트 검색 서비스의 Readiness Probe 설정
  - 이벤트 검색 서비스의 종료 유예 및 롤아웃 관련 설정
  - tests/deploy/
  - 무중단 배포 검증 스크립트
- 배포 검증 대상은 이벤트 검색 서비스로 한정한다.
- 조회 API는 기존 GET /events를 사용한다.
- 인증 방식과 API 명세를 변경하지 않는다.
- 기존 Ingress 및 ALB 리소스를 불필요하게 재생성하지 않는다.
- Readiness Probe가 실제 서비스 준비 상태를 확인하도록 구성한다.
- RollingUpdate의 최대 추가 파드 수 및 사용 불가 파드 수는 담당이 정한다.
- ALB 대상 등록·해제 대기와 조회 간격은 스토리 담당과 협의해 확정한다.
- 실패한 요청 0건을 실제 배포 중 조회 테스트로 확인한다.
- 이틀 안에 끝나는 크기로 작업한다. 초과할 경우 태스크를 분리한다.

[확인 명령]

```bash

# Kubernetes 배포 설정 검증
kubectl apply --dry-run=client -f infra/k8s/

# Deployment 설정 확인
kubectl describe deployment event-search

# 롤아웃 상태 확인
kubectl rollout status deployment/event-search

# 파드 준비 상태 확인
kubectl get pods -l app=event-search

# Readiness Probe 상태 확인
kubectl describe pods -l app=event-search

# 새 버전 롤아웃 실행
kubectl set image deployment/event-search \
  event-search=<ECR_IMAGE_URI>

# 배포 중 API 조회 검증
# Authorization: Bearer <토큰>
# GET /api/events

# 조회 실패 건수 확인
# 배포 시작부터 완료까지 실패한 요청이 0건인지 확인

# 최종 설정 및 변경 사항 확인
git diff --check


```