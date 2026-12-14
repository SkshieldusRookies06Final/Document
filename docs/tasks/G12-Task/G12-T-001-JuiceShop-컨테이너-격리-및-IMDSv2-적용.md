
1. G12-T-001-JuiceShop-컨테이너-격리-및-IMDSv2-적용.md

작성

담당: 황인찬 · 목표: G-12 · 에픽: RQ-2 AWS WAF 로그 수집 · 브랜치: 인프라-G12-T-001-JuiceShop-컨테이너-격리-및-IMDSv2-적용 · 스프린트: S2 · 선행: G-03

만드는 곳 → PR 보내는 곳: feature/G-12 → feature/G-12
커밋: 제목 [G12-T-001] Juice Shop 컨테이너 격리 및 IMDSv2 적용, 본문 끝 스토리: G-12
PR을 합칠 때의 커밋 메시지 끝에 refs #일감번호 (Redmine)

[배경]

G-12는 관제 대상 EC2에 Juice Shop을 컨테이너로 실행하고, 그 앞에 ALB와 AWS WAF를 구성하는 스토리다.

관제 대상 EC2는 G-03에서 생성하며, 이 태스크에서는 EC2 자체를 생성하지 않고 Juice Shop 컨테이너와 보안 격리를 구성한다.

다음 규칙을 지킨다.

- Juice Shop은 Docker 컨테이너로 실행한다.
- Juice Shop 컨테이너는 호스트의 수집 인증서, 에이전트 설정, 체크포인트 파일에 접근할 수 없어야 한다.
- 컨테이너에 호스트의 민감한 경로를 볼륨 마운트하지 않는다.
- Fluent Bit가 Juice Shop 접속 로그를 읽을 수 있도록 로그 경로만 공유한다.
- 컨테이너에서 EC2 인스턴스 역할의 자격 증명 및 메타데이터에 접근할 수 없도록 한다.
- IMDSv2 적용 여부와 홉 제한은 G-03 담당자와 협의하여 확정한다.
- Juice Shop은 관리형 WAF 규칙이 Count인 환경에서 실행되므로 컨테이너 격리가 필수다.

[목표]

관제 대상 EC2에서 Juice Shop을 격리된 Docker 컨테이너로 실행하고 호스트의 민감한 파일 및 AWS 인스턴스 메타데이터에 접근하지 못하도록 구성한다.

[수용 기준]

- [ ]test_ops_target_request_is_logged — Juice Shop 컨테이너가 정상 실행되고 ALB를 통한 정상 요청에 200 응답을 반환할 수 있다.
- [ ]Juice Shop 컨테이너가 호스트의 수집 인증서에 접근할 수 없다.
- [ ]Juice Shop 컨테이너가 호스트의 에이전트 설정 파일에 접근할 수 없다.
- [ ]Juice Shop 컨테이너가 호스트의 체크포인트 파일에 접근할 수 없다.
- [ ]Juice Shop 로그 경로만 호스트와 공유한다.
- [ ]Fluent Bit가 공유된 Juice Shop 접속 로그를 읽을 수 있다.
- [ ]컨테이너에서 EC2 인스턴스 메타데이터 및 역할 자격 증명에 접근할 수 없다.
- [ ]IMDSv2 적용 및 홉 제한 설정을 G-03 담당자와 협의하고 문서화한다.
- [ ]내 단위 테스트 통과
- [ ]자동 검사 통과

[제약]

- 수정 허용:
  - infra/docker/
  - infra/docker-compose/
  - infra/terraform/ (Juice Shop 관련 보안 설정에 한함)
  - infra/systemd/ (컨테이너 실행 설정에 한함)
  - tests/infra/
- 관제 대상 EC2 자체와 VPC는 생성하지 않는다.
- 수집 에이전트, Fluent Bit 자체의 설치 및 설정은 변경하지 않는다.
- Juice Shop 컨테이너에 호스트의 민감한 파일을 마운트하지 않는다.
- 로그 공유 경로 이외의 불필요한 호스트 디렉터리 공유를 금지한다.
- 컨테이너는 최소 권한 원칙을 적용한다.
- AWS 인스턴스 역할 자격 증명을 컨테이너에 전달하지 않는다.
- IMDSv2 및 홉 제한의 최종 설정은 G-03 담당자와 협의한다.
- 컨테이너 격리 우회 가능성은 잔여 위험으로 기록한다.
- 이틀 안에 끝나는 크기로 작업한다.

[확인 명령]

```bash

# Docker 컨테이너 상태 확인
docker ps

# 컨테이너 설정 확인
docker inspect juice-shop

# 컨테이너 실행 로그 확인
docker logs juice-shop

# 컨테이너 내부에서 호스트 민감 파일 접근 여부 확인
docker exec juice-shop sh -c \
  'test ! -r /host-secrets'

# 컨테이너 로그 공유 경로 확인
docker exec juice-shop ls -la /var/log/juice-shop

# 호스트 로그 파일 생성 여부 확인
ls -la /var/log/juice-shop/

# 컨테이너의 메타데이터 접근 차단 여부 확인
# 테스트 환경에서 메타데이터 접근이 거부되는지 검증

# 컨테이너 보안 설정 확인
docker inspect juice-shop

# 변경 사항 검사
git diff --check

```
