# G03-T-001 — VPC 2종 및 EKS Terraform 모듈

**담당:** 윤동호 · **목표:** G-03 · **에픽:** RQ-32 토픽 기반 파이프라인 · **브랜치:** `feature/G-03-cloud-skeleton` · **스프린트:** S1 (2일) · **선행:** G-01 · G-02d

**만드는 곳 → PR 보내는 곳:** `feature/G-03-cloud-skeleton` → `develop` ·
**커밋:** 제목 `[G03-T-001] VPC 2종 및 EKS 클러스터 Terraform 모듈 구성`, 본문 끝 `스토리: G-03` · PR을 합칠 때의 커밋 메시지 끝에 `refs #일감번호`(Redmine) — `깃허브_운영_규칙.md`(저장소 맨 위) 4 · 6절

## [배경]
- **네트워크 및 EKS 구성:** Terraform(`terraform/persistent` · `terraform/daily`)으로 관제 시스템 VPC(`10.0.0.0/16`)와 관제 대상 VPC(`10.1.0.0/16`)에 각각 IGW 1개씩 총 2개를 구성한다.
- **EKS:** EKS 1.35 클러스터와 관리형 스팟 노드 3대(AZ-d, xlarge — vCPU 4개 · 메모리 32GiB)를 배포한다.
- **수집 에이전트 IAM 최소 권한 (TH-8 · TH-22):** 관제 대상 EC2에 부여하는 수집 에이전트 역할은 대상 로그 그룹 조회(읽기)와 S3 체크포인트 파일 읽기·쓰기만 허용하며, `logs:PutLogEvents` 등 로그 그룹 쓰기 권한은 제외한다.

## [목표]
관제 시스템·관제 대상 VPC 2종, EKS 1.35 스팟 노드 그룹, 관제 대상 EC2 및 최소 권한 IAM 역할을 Terraform 코드로 배포하여 클러스터 기반을 완성한다.

## [수용 기준]
- [ ] `test_ops_fresh_apply_brings_up_all` (인프라 기반 준비 단계 충족)
- [ ] 그 테스트가 만드는 쪽을 깨면 실패하는 것을 한 번 봤다
- [ ] 내 단위 테스트 통과 (`terraform validate` 및 `terraform plan` 오류 0건)
- [ ] 노드가 3대이고 루트 디스크가 30GB다
- [ ] 관제 대상 VPC와 EC2가 있고, SSM으로 접속된다
- [ ] 수집 에이전트 역할의 수집 권한이 로그 그룹 읽기와 체크포인트 파일 하나뿐이다
- [ ] 자동 검사 통과

## [제약]
- 수정 허용: `terraform/` · `.gitignore` · `docs/tasks/G03-Task/`
- 큰 명세(스키마 · 토픽 · 알림 필드 · 권한)는 고치지 않는다. 고쳐야 하면 스토리 명세의 정하지 못한 것에 적는다
- 인수조건은 고치지 않는다. 틀려 보이면 스토리 담당에게
- 이틀 안에 끝나는 크기다. 넘을 것 같으면 쪼갠다

## [확인 명령]
```bash
terraform -chdir=terraform/persistent validate && \
terraform -chdir=terraform/daily validate && \
aws eks describe-cluster --name zerolog-eks --region ap-northeast-2 --query "cluster.{version:version,status:status}" && \
kubectl get nodes -o wide
```
