
1. G11a-T-001-GitHub-Actions-OIDC-경로별-CI-CD-구축.md

작성

담당: 황인찬 · 목표: G-11a · 에픽: RQ-43 자동 배포 · 브랜치: `feature/G-11a-deploy` · 스프린트: S2 · 선행: G-03 · G-08a

만드는 곳 → PR 보내는 곳: `feature/G-11a-deploy` → `develop`
커밋: 제목 [G11a-T-001] GitHub Actions OIDC 경로별 CI/CD 구축, 본문 끝 스토리: G-11a
PR을 합칠 때의 커밋 메시지 끝에 refs #일감번호 (Redmine)

[배경]

G-11a는 코드 저장소의 `main` 브랜치에 변경이 들어가면 사람의 개입 없이 빌드 및 ECR 이미지 푸시까지 수행하고, 실제 클러스터(EKS) 배포는 `infra` 저장소의 PR로 진행하도록 역할을 분리한 자동 배포 파이프라인을 만드는 스토리다(ADR-161).

다음 규칙을 지킨다.

- Git-flow 브랜치를 사용한다.
- 자동 배포는 main에 변경이 들어갈 때만 실행한다.
- develop 브랜치에 들어가는 변경은 배포하지 않는다.
- 모든 PR에서 자동 검사를 실행한다.
- 테스트가 실패한 변경은 배포하지 않는다.
- fork에서 생성된 PR에는 비밀 값이 전달되지 않도록 한다.
- 배포 대상은 게이트웨이, 인증, 알림, 이벤트 검색, 보고·검증 서비스 및 ML 서비스다. 화면과 탐지 작업의 이미지도 같은 길로 만든다.
- ECR에는 운영 시간(평일 09:30~17:20, 휴강일 제외)에만 올린다.
- AWS 인증은 GitHub Actions OIDC를 사용한다.
- EKS 클러스터는 평일 09:30~17:30 운영되며 매일 새로 생성된다.
- 배포 후 자동 되돌리기는 범위에서 제외한다.

[목표]

GitHub Actions를 이용해 모든 PR의 자동 검사와 main 병합 시 서비스별 빌드·컨테이너 이미지 ECR 저장·EKS 자동 배포가 수행되는 CI/CD 파이프라인을 구축한다.

[수용 기준]

- [ ]test_ops_merge_triggers_deploy — main에 변경이 들어가면 빌드, 이미지 저장, 배포가 사람의 개입 없이 완료된다.
- [ ]test_ops_failed_check_blocks_deploy — 테스트가 실패한 변경은 main에 병합되거나 배포되지 않는다.
- [ ]모든 PR에서 자동 검사가 실행된다.
- [ ]develop 브랜치에서는 배포 작업이 실행되지 않는다.
- [ ]fork PR에서는 AWS 비밀 값 및 배포 권한이 전달되지 않는다.
- [ ]GitHub Actions에서 AWS OIDC 인증을 사용한다.
- [ ]서비스별 이미지 빌드 및 ECR 저장 경로가 구분된다.
- [ ]EKS 배포 대상 서비스가 모두 파이프라인에 포함된다.
- [ ]내 단위 테스트 및 파이프라인 검증 통과
- [ ]자동 검사 통과

[제약]

- 수정 허용:
  - `.github/workflows/` — backend · frontend · ml · infra 저장소
  - `scripts/ci/` — backend · frontend · ml 저장소(이미지를 찾고 만드는 스크립트)
  - `spark/docker/` — backend 저장소(탐지 작업을 이미지로 묶는 설정)
  - `terraform/github-oidc/` — infra 저장소(이미지를 올리는 AWS 역할)
- 탐지 담당의 `spark/build.sbt`는 고치지 않는다.
- 기존 서비스 API, DB 스키마, Kafka 토픽, 알림 필드 등 큰 명세는 변경하지 않는다.
- AWS 인증 정보를 GitHub Secrets에 장기 자격 증명으로 저장하지 않는다.
- fork PR에서 AWS 인증 및 배포 권한을 사용하지 않는다.
- develop 브랜치의 배포를 허용하지 않는다.
- main 병합 전 필수 검사가 통과하도록 브랜치 보호 또는 동등한 검사 게이트를 적용한다.
- EKS 클러스터가 없는 시간대의 배포 처리 방식과 접속 권한은 스토리 담당과 협의해 확정한다.
- Ingress 및 수집 엔드포인트의 NLB 리소스를 배포 과정에서 불필요하게 재생성하지 않는다.
- 이틀 안에 끝나는 크기로 작업한다. 초과할 경우 태스크를 분리한다.

[확인 명령]

```bash

# 워크플로 파일 확인
find .github/workflows -type f

# GitHub Actions 워크플로 문법 및 정적 검사
yamllint .github/workflows/

# 변경 파일 확인
git diff --check

# 테스트 및 빌드
./gradlew test
./gradlew build

# 이미지 스크립트 시험과 빌드 검증(합치지 않은 브랜치는 뒤에 origin/feature/… 를 붙인다)
bash scripts/ci/test_images.sh
bash scripts/ci/images.sh list
bash scripts/ci/images.sh build <이름>

# GitHub Actions 실행 결과 확인
# PR 검사 성공 여부
# main 병합 시 코드 저장소(빌드·ECR 저장) 및 infra 저장소 PR(EKS 배포) 성공 여부
# develop 및 fork PR의 배포 미실행 여부 확인

```
