# G03-T-003 — Ingress ALB 및 NetworkPolicy 격리

**담당:** 윤동호 · **목표:** G-03 · **에픽:** RQ-32 토픽 기반 파이프라인 · **브랜치:** `feature/G-03-cloud-skeleton` · **스프린트:** S1 (1일) · **선행:** G03-T-002

**만드는 곳 → PR 보내는 곳:** `feature/G-03-cloud-skeleton` → `develop` ·
**커밋:** 제목 `[G03-T-003] 관제 화면 ALB Ingress HTTPS 노출 및 VPC CNI NetworkPolicy 격리`, 본문 끝 `스토리: G-03` · PR을 합칠 때의 커밋 메시지 끝에 `refs #일감번호`(Redmine) — `깃허브_운영_규칙.md`(저장소 맨 위) 4 · 6절

## [배경]
- **관제 화면 ALB 및 서비스 격리:** 관제 화면과 게이트웨이만 ALB Ingress(ACM에 사전 등록한 자체 서명 인증서 적용, HTTPS 종단)로 노출한다. 인증 서비스 등 백엔드 서비스 넷은 `ClusterIP`와 VPC CNI `NetworkPolicy`로 게이트웨이 파드의 인바운드만 허용한다.
- **저장소 노출 차단 (TH-12):** Elasticsearch는 클러스터 내부(`ClusterIP`)로만 두고 외부 접근을 차단한다. 안에서는 NetworkPolicy로 앱 계층 · 데이터 계층 · 운영 작업의 파드만 저장소에 닿는다.

## [목표]
관제 화면과 게이트웨이를 HTTPS ALB Ingress로 노출하고, 백엔드 서비스 및 저장소가 게이트웨이 외 경로나 외부에서 직접 호출되지 않도록 NetworkPolicy 격리를 적용한다.

## [수용 기준]
- [ ] `test_ops_stores_not_reachable_from_outside`
- [ ] `test_ops_service_reachable_only_from_gateway`
- [ ] 그 테스트가 만드는 쪽을 깨면 실패하는 것을 한 번 봤다
- [ ] 내 단위 테스트 통과
- [ ] 자동 검사 통과

## [제약]
- 수정 허용: `k8s/app/` · `k8s/data/40-networkpolicy.yaml` · `k8s/tests/` · `docs/tasks/G03-Task/`
- 큰 명세(스키마 · 토픽 · 알림 필드 · 권한)는 고치지 않는다. 고쳐야 하면 스토리 명세의 정하지 못한 것에 적는다
- 인수조건은 고치지 않는다. 틀려 보이면 스토리 담당에게
- 이틀 안에 끝나는 크기다. 넘을 것 같으면 쪼갠다

## [확인 명령]
```bash
kubectl get ingress,networkpolicy -n zerolog-app && \
ALB_DNS=$(kubectl get ingress console -n zerolog-app -o jsonpath='{.status.loadBalancer.ingress[0].hostname}') && \
curl -skI "https://${ALB_DNS}" | head -n 5 && \
k8s/tests/test_ops_stores_not_reachable_from_outside.sh && \
k8s/tests/test_ops_service_reachable_only_from_gateway.sh
```
