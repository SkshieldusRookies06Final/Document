# 주인 표 — 사실마다 정의가 있는 스토리 하나

이 문서는 `tools/check-owners.mjs --write`가 만든다. 손으로 고치지 않는다 — 사실을 더하거나 주인을 바꾸려면 `tools/owners-facts.json`을 고치고 다시 만든다. 이름 붙인 값은 스토리 명세 "이 기능이 하는 일"의 정해진 값 표에서 읽는다.

- **주인**은 그 사실의 정의가 스토리 명세 "이 기능이 하는 일"에 있는 스토리다. 다른 문서가 그 사실을 가리킬 때는 주인을 가리킨다.
- **보는 행**은 스토리 파일의 인수조건(스토리 명세 "테스트")에서 그 사실을 관찰하는 행이다. "행이 있다"는 뜻으로는 그 스토리를 가리켜도 된다.
- 줄 번호는 만든 때의 것이다. 문서를 고치면 다시 만든다(`node tools/check-owners.mjs --write`).
- 검사: `node tools/check-owners.mjs` — 주인을 벗어난 가리킴 · 가리킨 자리에 낱말이 없는 줄 · 정의가 둘인 값을 찾는다.

## 사실 (24행)

| 사실 | 주인 스토리(정의 줄) | 보는 행이 있는 스토리 |
|---|---|---|
| 미종결 알림 하나의 DB 제약(부분 고유 색인) | G-20 — `G-20_OpenAlert.md:114` | 없음 — G-20 정하지 못한 것(제약 자체를 보는 행이 없다) |
| 없으면 새 알림(종결된 뒤 포함) | G-20 — `G-20_OpenAlert.md:97` | G-20(`test_detect_new_alert_after_close`) |
| 미종결 알림에 건수 더하기 | G-20 — `G-20_OpenAlert.md:95` | G-20(`test_detect_repeat_merges_into_open_alert` · `test_detect_update_keeps_first_source_after_restart` · `test_detect_acked_alert_still_merges` · `test_alert_update_changes_count_only`) |
| 닫힌 행에는 건수를 더하지 않는다(더하기와 종결의 조건) | G-20 — `G-20_OpenAlert.md:127` | 종결과 더하기가 겹칠 때를 보는 행은 G-20에 있다 |
| 처음 로그 소스 지키기 | G-20 — `G-20_OpenAlert.md:96` | G-20(`test_detect_update_keeps_first_source_after_restart`) |
| 알림 처리 작업 체크포인트 | G-07 — `G-07_AlertFeed.md:294` | G-07(`test_detect_restart_resumes_from_checkpoint`) |
| 탐지 작업 체크포인트를 두는 곳 | G-06 — `G-06_DetectEngine.md:249` | G-07(`test_detect_restart_resumes_from_checkpoint`) |
| 바깥 리스너 TLS와 인증서 고정 | G-03 — `G-03_CloudSkeleton.md:130` | G-13(`test_collect_plain_connection_is_rejected`) |
| 수집 엔드포인트 주소 제한 | G-03 — `G-03_CloudSkeleton.md:143` | G-13(`test_collect_rejects_unlisted_sender`) |
| 토픽 일곱 만들기(클라우드) | G-03 — `G-03_CloudSkeleton.md:164` (같이: G-01) | G-03(`test_ops_fresh_apply_brings_up_all`) |
| 관제 대상 VPC와 관제 대상 EC2 | G-03 — `G-03_CloudSkeleton.md:202` | 없음 — G-03 정하지 못한 것(보는 행이 없는 "이 기능이 하는 일"의 규칙) |
| Juice Shop 컨테이너와 그 격리 | G-12 — `G-12_TargetVpc.md:112` | 없음 — 넣지 않기로 했다(2026-12-03 결정, G-12의 "테스트" 아래) |
| Juice Shop 앞 ALB | G-12 — `G-12_TargetVpc.md:73` | G-12(`test_ops_target_webacl_blocks_only_blocklist` · `test_ops_target_request_is_logged`) |
| 웹 ACL(차단 목록만 차단 · 관리형 규칙은 세기) | G-12 — `G-12_TargetVpc.md:59` | G-12(`test_ops_target_webacl_blocks_only_blocklist`) |
| 차단 목록(웹 ACL의 주소 집합)과 규칙 이름 약속 | G-12 — `G-12_TargetVpc.md:91` | G-12(`test_ops_target_webacl_blocks_only_blocklist`) |
| AWS WAF 로그를 로그 그룹으로 내보내기 | G-12 — `G-12_TargetVpc.md:99` | G-12(`test_ops_target_request_is_logged`) |
| 오프셋의 형식 | G-04 — `G-04_CollectCloudTrail.md:150` | G-23(`test_collect_position_same_ms_not_resent` · `test_collect_late_arrival_not_skipped`) |
| 오프셋의 S3 저장과 이어 읽기 | G-23 — `G-23_NoLoss.md:161` | G-23(`test_collect_agent_resumes_after_server_recreated`) |
| 색인 고르기(한국 날짜 색인으로 기간을 고른다) | G-08 — `G-08_Search.md:139` (같이: G-05) | 따로 없음 |
| PostgreSQL 테이블 넷의 스키마(탐지 규칙 · 자산 · GeoIP · 차단 IP 목록) | G-01 — `G-01_Skeleton.md:112` | G-01(`test_ops_compose_creates_tables_and_auth_service`) — 테이블이 있는지만 본다 — 칸을 쓰는 행은 G-06 · G-04 · G-31에 있다 |
| 탐지 규칙 테이블의 칸(D-01의 여덟 이름) | G-06 — `G-06_DetectEngine.md:134` (같이: G-01) | G-06(`test_detect_new_rule_row_needs_no_code_change`) · G-16(`test_detect_invalid_rule_row_is_excluded`) |
| 데이터 보강(자산 · 출발지 국가 · 차단 IP 목록) | G-04 — `G-04_CollectCloudTrail.md:116` | G-04(`test_normalize_enriches_asset_geo_blocklist`) |
| 알림의 정탐 확률 열(ML 서비스만 쓴다) | G-36 — `G-36_MLProbability.md:94` (같이: G-07) | G-07(`test_alert_list_includes_probability_field`) · G-19(`test_alert_detail_includes_probability`) · G-36(`test_ml_probability_filled_after_alert_saved` · `test_ml_writes_probability_only`) |
| 담당 요원(알림을 연 요원 · `assignee_id`) | G-19 — `G-19_AlertReview.md:138` (같이: G-07) | G-07(`test_alert_list_shows_acked_only_to_assignee`) · G-19(`test_alert_reopen_by_assignee_adds_no_history`) |

## 주인이 없는 사실 (4행)

| 사실 | 주인 | 열려 있는 곳 | 메모 |
|---|---|---|---|
| CloudTrail 추적 · 그것을 받는 로그 그룹 · 추적용 S3 버킷을 만드는 묶음 | 없음 — 계획 회의에서 정한다 | G-03 정하지 못한 것 · G-04 정하지 못한 것 | 어느 스토리의 범위 칸에도 없다. G-10은 이름과 보관 기간만 정하지 못한 것에 둔다 |
| 관제 대상 EC2의 인스턴스 메타데이터 보호(IMDSv2 · 홉 한도)를 쓸지와 거는 Terraform | 없음 — 계획 회의에서 정한다 | G-12 정하지 못한 것 | 쓸지는 G-12 정하지 못한 것에 있고, 그 EC2는 G-03이 세운다 |
| 수집 에이전트의 체크포인트 파일을 두는 S3 버킷 | 없음 — 계획 회의에서 정한다 | G-03 정하지 못한 것 | 버킷을 정하지 않았다 |
| 이미지 저장소(ECR)를 종료 때 남기는지 | 없음 — 계획 회의에서 정한다 | G-03 정하지 못한 것 | 적은 문서가 없다 |

## 이름 붙인 값 (48행)

정의는 정해진 값 표가 있는 스토리다. 표가 여러 스토리에 있으면 "정의는 G-xx"라고 적힌 쪽이 주인이다.

| 이름 | 값 | 정의 스토리(표의 줄) | 쓰는 곳 | 인수조건 행이 쓰는 스토리 |
|---|---|---|---|---|
| `alert_save_retry` | 3 | G-07(R2) — `G-07_AlertFeed.md:306` | 01_PRD.md · 02-2_Topics.md · G-20 | G-07 |
| `alert_stream_target_seconds` | 3 | G-07(R2) — `G-07_AlertFeed.md:307` | 02_DevSpec.md · GOALS.md | G-07 |
| `alert_summary_window_minutes` | 미정 — 담당이 정한다 | G-07(R2) — `G-07_AlertFeed.md:305` | — | 없음 |
| `asset_criticality` | string / 선택 | G-04(R2) — `G-04_CollectCloudTrail.md:220` | 01_PRD.md · 02-1_EventSchema.md · 02_DevSpec.md · G-01 · G-05 · README.md | G-04 |
| `asset_name` | string / 선택 | G-04(R2) — `G-04_CollectCloudTrail.md:219` | 01_PRD.md · 02-1_EventSchema.md · 02_DevSpec.md · G-05 · README.md | G-04 |
| `auth_fail_limit` | 미정 — 담당이 정한다 | G-22(R3) — `G-22_Accounts.md:71` | — | G-22 |
| `auth_lock_minutes` | 15 | G-22(R3) — `G-22_Accounts.md:72` | — | G-22 |
| `auth_password_min` | 미정 — 담당이 정한다 | G-02(R1) — `G-02_Login.md:160` | G-22 | G-02 |
| `auth_token_minutes` | 60 | G-02(R1) — `G-02_Login.md:159` | GOALS.md | G-02 |
| `collect_alarm_minutes` | 미정 — 담당이 정한다. 이 시간 동안 확인이 없으면 경고 | G-04(R2) — `G-04_CollectCloudTrail.md:268` | G-23 | 없음 |
| `collect_batch_max_bytes` | 미정 — 담당이 정한다. ADR-113 | G-13(R2) — `G-13_CollectWaf.md:217` | 02_DevSpec.md | 없음 |
| `collect_blocklist_label` | soc:blocklist | G-13(R2) — `G-13_CollectWaf.md:219` | G-17 | G-13 · G-17 |
| `collect_blocklist_rule_prefix` | soc-blocklist | G-13(R2) — `G-13_CollectWaf.md:218` | G-03 · G-12 · G-17 | G-12 |
| `collect_lookback_seconds` | 미정 — 담당이 정한다. 오프셋의 형식이 되돌아보는 구간. 정의는 이 스 | G-04(R2) — `G-04_CollectCloudTrail.md:265` | 02_DevSpec.md · G-23 | G-23 |
| `collect_poll_seconds` | 5 | G-04(R2) — `G-04_CollectCloudTrail.md:264` | G-23 | G-23 |
| `collect_port` | 5140 | G-03(R1) — `G-03_CloudSkeleton.md:256` | G-04 · G-13 · G-15 · G-23 · G-24 | G-04 · G-13 |
| `collect_position_save_seconds` | 미정 — 담당이 정한다 | G-23(R2) — `G-23_NoLoss.md:196` | — | 없음 |
| `collect_retry_max_seconds` | 60 | G-04(R2) — `G-04_CollectCloudTrail.md:267` | G-23 | 없음 |
| `collect_send_timeout_seconds` | 미정 — 담당이 정한다. 확인을 기다리는 시간. 정의는 이 스토리 | G-04(R2) — `G-04_CollectCloudTrail.md:266` | G-13 · G-23 | G-04 · G-13 |
| `detect_admin_policy` | `arn:aws:iam::aws:policy/AdministratorAc | G-16(R3) — `G-16_CloudTrailRules.md:131` | — | G-16 |
| `detect_dedup_watermark` | 1 hour | G-06(R2) — `G-06_DetectEngine.md:262` | 02-1_EventSchema.md · 02_DevSpec.md | 없음 |
| `detect_r001_awswaf_prefixes` | 아래 앞부분 일곱 | G-17(R3) — `G-17_WebRules.md:156` | G-18 · G-21 | G-18 |
| `detect_r002_ports` | 22 · 3389 · 3306 · 5432 · 6379 · 9092 ·  | G-16(R3) — `G-16_CloudTrailRules.md:130` | — | 없음 |
| `detect_r101_count` | 10 | G-25(R3) — `G-25_Threshold.md:105` | — | G-25 |
| `detect_r101_window_seconds` | 300 | G-25(R3) — `G-25_Threshold.md:104` | — | G-25 |
| `detection_id` | SHA-256 16진수 64자 | G-07(R2) — `G-07_AlertFeed.md:179` | 01_PRD.md · 02-2_Topics.md · 02-3_Alert.md · 02_DevSpec.md · G-06 · G-10 · G-20 · G-21 · G-23 · G-25 · G-36 · README.md · sprints/S1.md | G-06 · G-07 |
| `gotestwaf_max_rps` | 2 | G-18(R3) — `G-18_GoTestWaf.md:209` | — | G-18 |
| `gotestwaf_random_delay_ms` | 미정 — 담당이 정한다 | G-18(R3) — `G-18_GoTestWaf.md:207` | — | G-18 |
| `gotestwaf_send_delay_ms` | 미정 — 담당이 정한다 | G-18(R3) — `G-18_GoTestWaf.md:206` | — | G-18 |
| `gotestwaf_target` | Juice Shop 앞 ALB의 공개 주소 | G-18(R3) — `G-18_GoTestWaf.md:205` | — | G-18 |
| `gotestwaf_workers` | 미정 — 담당이 정한다 | G-18(R3) — `G-18_GoTestWaf.md:208` | — | G-18 |
| `gt_late_entry_seconds` | 미정 — 담당이 정한다 | G-14(R3) — `G-14_GroundTruthLog.md:172` | 02_DevSpec.md · GOALS.md | G-14 |
| `gt_margin_seconds` | 미정 — 담당이 정한다 | G-21(R3) — `G-21_Score.md:215` | G-18 · GOALS.md | G-21 |
| `load_index_pattern` | 이름 형식은 미정 — 담당이 정한다. 날짜는 `@timestamp`를 한 | G-05(R2) — `G-05_Load.md:93` | G-08 | 없음 |
| `load_retention_days` | 7 | G-05(R2) — `G-05_Load.md:92` | GOALS.md | G-05 |
| `occurred_at` | 발생 시각. ISO 8601 UTC | G-07(R2) — `G-07_AlertFeed.md:178` | 02-2_Topics.md · 02-3_Alert.md · 02_DevSpec.md · G-21 · G-27 · README.md | G-21 |
| `ops_spot_wait_minutes` | 미정 — 담당이 정한다 | G-26(R4) — `G-26_Resilience.md:87` | — | G-26 |
| `replay_account_prefix` | 미정 — 담당이 정한다 | G-15(R3) — `G-15_Replay.md:194` | — | G-15 |
| `replay_actor_prefix` | replay- | G-15(R3) — `G-15_Replay.md:193` | — | G-15 |
| `report_bucket_minutes` | 미정 — 담당이 정한다 | G-27(R4) — `G-27_ReportStats.md:129` | — | G-27 |
| `report_max_range_days` | 7 | G-27(R4) — `G-27_ReportStats.md:128` | GOALS.md | G-27 |
| `response_block_hours` | 24 | G-31(R4) — `G-31_BlockAddress.md:162` | 01_PRD.md · 02_DevSpec.md · G-10 | G-31 |
| `search_max_range_days` | 7 | G-08(R2) — `G-08_Search.md:150` | 02_DevSpec.md · G-19 | G-08 |
| `search_page_max` | 100 | G-08(R2) — `G-08_Search.md:151` | GOALS.md | G-08 |
| `signup_block_minutes` | 15 | G-02(R1) — `G-02_Login.md:162` | 02_DevSpec.md | 없음 |
| `signup_fail_limit` | 5 | G-02(R1) — `G-02_Login.md:161` | 02_DevSpec.md | 없음 |
| `skeleton_visible_seconds` | 60 | G-01(R1) — `G-01_Skeleton.md:132` | G-03 · GOALS.md | G-01 · G-03 |
| `web_arrive_seconds` | 5 | G-24(R2) — `G-24_WebLog.md:144` | — | G-24 |
