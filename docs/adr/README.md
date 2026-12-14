# 결정 기록 (ADR)

**한눈에**

- 하는 일: 설계에서 정한 것과 그 이유를 이 폴더에 모은다. 이 파일은 폴더의 안내다.
- 스토리 명세 "결정과 이유"(결정과 이유)의 내용도 이 폴더에 적는다.
- 검수할 때 볼 것:
  - 스토리별 결정 파일 32개가 표에 다 있고 파일 이름이 맞는가.
  - "적는 법"대로 공통 결정과 스토리 결정이 나뉘어 적히는가.

| 파일 | 담는 것 | 누가 적나 |
|---|---|---|
| [`00_공통_결정기록.md`](00_공통_결정기록.md) | 여러 스토리에 걸친 결정(ADR-001~). 날짜 · 결정 · 이유 · 상태. 끝에 아직 정하지 않은 것의 목록 | 계획 회의에서 정한 것을 적는다 |
| `G-xx_….md` (스토리마다 하나, 32개) | 그 스토리에서 담당이 정한 것 · 다른 선택지 · 이유(최소 세 행) | 스토리 담당 |

## 스토리별 결정

| 스토리 | 파일 |
|---|---|
| G-01 워킹 스켈레톤 — 로그 한 건이 수집 포트에서 검색 화면까지 간다 | [`G-01_Skeleton.md`](G-01_Skeleton.md) |
| G-02 사원인증키로 가입하고 로그인한 사람만 화면과 API를 쓴다 | [`G-02_Login.md`](G-02_Login.md) |
| G-03 EKS에서 견본 한 건이 끝까지 간다 | [`G-03_CloudSkeleton.md`](G-03_CloudSkeleton.md) |
| G-04 CloudTrail 로그가 수집되어 정규화된다 | [`G-04_CollectCloudTrail.md`](G-04_CollectCloudTrail.md) |
| G-05 넣은 만큼 쌓이고 저장 구조가 설계대로다 | [`G-05_Load.md`](G-05_Load.md) |
| G-06 탐지 엔진이 DB의 탐지 규칙을 읽어 첫 알림을 만든다 | [`G-06_DetectEngine.md`](G-06_DetectEngine.md) |
| G-07 새 알림이 관제 메인에 바로 뜬다 | [`G-07_AlertFeed.md`](G-07_AlertFeed.md) |
| G-08 요원이 기간과 조건으로 이벤트를 찾는다 | [`G-08_Search.md`](G-08_Search.md) |
| G-09 요원이 이벤트 한 건의 전체 필드와 원본을 본다 | [`G-09_EventDetail.md`](G-09_EventDetail.md) |
| G-10 매일 지우고 다시 만들어도 이벤트와 알림이 이어진다 | [`G-10_DailyCycle.md`](G-10_DailyCycle.md) |
| G-11 main에 들어가면 자동으로 배포되고 배포 중에도 끊기지 않는다 | [`G-11_Deploy.md`](G-11_Deploy.md) |
| G-12 Juice Shop과 웹 방화벽이 선다 | [`G-12_TargetVpc.md`](G-12_TargetVpc.md) |
| G-13 AWS WAF 로그가 같은 길로 암호화되어 들어온다 | [`G-13_CollectWaf.md`](G-13_CollectWaf.md) |
| G-14 공격을 일으킬 때 정답표에 적는다 | [`G-14_GroundTruthLog.md`](G-14_GroundTruthLog.md) |
| G-15 공개 공격 기록을 재생해 넣고, 재생마다 정답표에 한 줄이 남는다 | [`G-15_Replay.md`](G-15_Replay.md) |
| G-16 CloudTrail 규칙 넷이 계정 쪽 공격에 알림을 만들고 정상 사용에는 만들지 않는다 | [`G-16_CloudTrailRules.md`](G-16_CloudTrailRules.md) |
| G-17 WAF 규칙 둘이 통과된 웹 공격과 차단한 주소의 재접근에 알림을 만든다 | [`G-17_WebRules.md`](G-17_WebRules.md) |
| G-18 GoTestWAF로 실제 AWS WAF 공격 로그를 만들고, 통과된 웹 공격이 화면까지 간다 | [`G-18_GoTestWaf.md`](G-18_GoTestWaf.md) |
| G-19 요원이 알림을 열어 근거를 보고, 확인하고, 판정과 메모로 종결한다 | [`G-19_AlertReview.md`](G-19_AlertReview.md) |
| G-20 같은 공격은 알림 한 건으로 묶인다 | [`G-20_OpenAlert.md`](G-20_OpenAlert.md) |
| G-21 기간을 골라 정탐과 오탐을 센다 | [`G-21_Score.md`](G-21_Score.md) |
| G-22 틀린 비밀번호가 이어지면 계정이 잠긴다 | [`G-22_Accounts.md`](G-22_Accounts.md) |
| G-23 수집이 멈췄다 돌아도, 서버를 다시 만들어도 빠진 로그가 없다 | [`G-23_NoLoss.md`](G-23_NoLoss.md) |
| G-24 Juice Shop 서버의 접속 로그를 Fluent Bit가 초 단위로 보낸다 | [`G-24_WebLog.md`](G-24_WebLog.md) |
| G-25 건수를 세는 규칙이 돈다 | [`G-25_Threshold.md`](G-25_Threshold.md) |
| G-26 노드가 내려가거나 하나를 다시 배포해도 나머지는 돈다 | [`G-26_Resilience.md`](G-26_Resilience.md) |
| G-27 요원이 기간별 통계와 정탐 비율을 본다 | [`G-27_ReportStats.md`](G-27_ReportStats.md) |
| G-28 요원이 LLM이 쓴 보고서 초안을 받아 확인한다 | [`G-28_ReportDraft.md`](G-28_ReportDraft.md) |
| G-29 운영 상태가 한 화면에 보인다 | [`G-29_Monitor.md`](G-29_Monitor.md) |
| G-30 얼마나 받아내는지 숫자로 안다 | [`G-30_Perf.md`](G-30_Perf.md) |
| G-31 요원이 알림에서 출발지를 차단하고, 정해진 시간이 지나면 풀린다 | [`G-31_BlockAddress.md`](G-31_BlockAddress.md) |
| G-36 알림마다 ML이 계산한 정탐 확률이 붙고 관제 메인의 목록과 상세에 보인다 | [`G-36_MLProbability.md`](G-36_MLProbability.md) |

## 적는 법
- 공통 결정은 `00_공통_결정기록.md` 표의 맨 아래에 다음 번호로 더한다. 바뀐 결정은 지우지 않고, 옛 행 끝에 "(YYYY-MM-DD에 바뀌었다 — ADR-NNN)"을 단다.
- 새 행의 상태 칸은 `유효`로 적는다. 옛 행을 바꾸는 결정이면 옛 행의 상태 칸과 머리의 집계 · 주제별 찾아보기 · 대체 관계 표를 같이 고친다.
- 스토리 결정은 그 스토리 파일의 표에 더한다. "다른 선택지" 칸이 비면 결정이 아니다.
- 설계 문서 본문은 결정의 결과(지금 사실)만 적고, 이유와 경과는 여기 적는다.
