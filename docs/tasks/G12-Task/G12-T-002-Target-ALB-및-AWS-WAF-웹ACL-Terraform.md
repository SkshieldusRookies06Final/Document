
2. G12-T-002-Target-ALB-및-AWS-WAF-웹ACL-Terraform.md

작성

담당: 황인찬 · 목표: G-12 · 에픽: RQ-2 AWS WAF 로그 수집 · 브랜치: 인프라-G12-T-002-Target-ALB-및-AWS-WAF-웹ACL-Terraform · 스프린트: S2 · 선행: G-03 · G12-T-001

만드는 곳 → PR 보내는 곳: feature/G-12 → feature/G-12
커밋: 제목 [G12-T-002] Target ALB 및 AWS WAF 웹 ACL Terraform, 본문 끝 스토리: G-12
PR을 합칠 때의 커밋 메시지 끝에 refs #일감번호 (Redmine)

[배경]

G-12는 관제 대상 EC2에서 실행하는 Juice Shop 앞에 ALB와 AWS WAF 웹 ACL을 구성하고 AWS WAF 로그를 CloudWatch Logs로 전달하는 스토리다.

ALB와 웹 ACL은 EKS Ingress 컨트롤러가 아닌 Terraform으로 생성한다.

다음 규칙을 지킨다.

- ALB는 관제 대상 VPC의 퍼블릭 서브넷 두 곳에 걸쳐 생성한다.
- ALB와 AWS WAF는 관제 대상 EC2 앞에 위치한다.
- AWS WAF 웹 ACL은 주소 차단 목록 규칙만 Block으로 동작한다.
- 관리형 규칙 그룹은 모두 Count로 동작한다.
- 주소 차단 목록 규칙 이름은 collect_blocklist_rule_prefix인 soc-blocklist로 시작한다.
- AWS WAF 로그는 별도 CloudWatch Logs 로그 그룹에 저장한다.
- 로그 보관 기간은 7일이다.
- 정상 요청을 보내면 HTTP 200 응답과 AWS WAF 통과 로그가 확인되어야 한다.
- ALB와 웹 ACL은 매일 17:20 백업 후 삭제하는 대상에 포함된다.

[목표]

Terraform으로 관제 대상 VPC의 ALB와 AWS WAF 웹 ACL을 구성하고, 주소 차단 목록만 Block으로 처리하며 관리형 규칙 그룹은 Count로 동작하도록 설정하고 AWS WAF 로그를 CloudWatch Logs에 저장한다.

[수용 기준]

- [ ]test_ops_target_webacl_blocks_only_blocklist — 웹 ACL을 조회했을 때 관리형 규칙 그룹은 모두 Count이고 Block 규칙은 collect_blocklist_rule_prefix로 시작하는 주소 차단 목록 규칙뿐이다.
- [ ]test_ops_target_request_is_logged — ALB 공개 주소로 정상 요청을 보내면 HTTP 200 응답을 받고 AWS WAF 로그 그룹에 해당 요청의 통과 기록이 남는다.
- [ ]ALB가 관제 대상 VPC의 퍼블릭 서브넷 두 곳에 배치된다.
- [ ]ALB의 Target Group이 Juice Shop이 실행되는 관제 대상 EC2를 가리킨다.
- [ ]AWS WAF 웹 ACL이 ALB에 연결된다.
- [ ]주소 차단 목록 IP Set이 생성된다.
- [ ]주소 차단 목록 규칙 이름이 soc-blocklist로 시작한다.
- [ ]제출 문서에서 정한 관리형 규칙 그룹 3개가 모두 Count로 설정된다.
- [ ]AWS WAF 로그가 지정한 CloudWatch Logs 로그 그룹에 저장된다.
- [ ]AWS WAF 로그 그룹 보관 기간이 7일이다.
- [ ]ALB 및 웹 ACL을 매일 삭제하는 종료 대상에 포함한다.
- [ ]Terraform plan 및 적용 검증 통과
- [ ]자동 검사 통과

[제약]

- 수정 허용:
  - infra/terraform/target-alb/
  - infra/terraform/target-waf/
  - infra/terraform/target-logging/
  - tests/infra/
- ALB와 AWS WAF는 Terraform으로 생성한다.
- EKS Ingress 컨트롤러를 이용해 ALB를 생성하지 않는다.
- 기존 관제 대상 VPC와 EC2는 재생성하지 않는다.
- AWS WAF에서 주소 차단 목록 규칙만 Block으로 설정한다.
- 관리형 규칙 그룹은 반드시 Count로 설정한다.
- 관리형 규칙 그룹 3개의 최종 구성은 스토리 담당이 확정한다.
- AWS WAF 로그 그룹 이름은 스토리 담당이 확정한다.
- 로그 보관 기간은 7일로 설정한다.
- ALB 공개 범위 및 HTTP·HTTPS 구성은 G-18 담당자와 협의해 확정한다.
- collect_blocklist_rule_prefix의 소유 및 유지 여부는 G-13 담당자와 협의한다.
- 매일 삭제 대상에 ALB와 웹 ACL을 포함한다.
- NLB 및 수집 엔드포인트 설정은 변경하지 않는다.
- 이틀 안에 끝나는 크기로 작업한다.

[확인 명령]

```bash

# Terraform 초기화
terraform init

# Terraform 형식 검사
terraform fmt -check -recursive

# Terraform 설정 검증
terraform validate

# 변경 계획 확인
terraform plan

# Terraform 적용
terraform apply

# ALB 상태 확인
aws elbv2 describe-load-balancers

# 웹 ACL 설정 확인
aws wafv2 get-web-acl \
  --scope REGIONAL \
  --id <WEB_ACL_ID> \
  --name <WEB_ACL_NAME> \
  --region <AWS_REGION>

# ALB에 웹 ACL이 연결되어 있는지 확인
aws wafv2 get-web-acl-for-resource \
  --resource-arn <ALB_ARN> \
  --region <AWS_REGION>

# 로그 그룹 보관 기간 확인
aws logs describe-log-groups \
  --log-group-name-prefix <WAF_LOG_GROUP>

# ALB 정상 응답 확인
curl -i https://<ALB_DNS_NAME>/

# AWS WAF 로그 유입 확인
aws logs filter-log-events \
  --log-group-name <WAF_LOG_GROUP>

# Terraform 변경 사항 검사
git diff --check

```
