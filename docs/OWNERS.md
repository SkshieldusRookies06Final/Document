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
| 알림 처리 작업이 읽은 위치 | G-07 — `G-07_AlertFeed.md:297` | G-07(`test_detect_restart_resumes_from_checkpoint`) |
| 탐지 작업 체크포인트를 두는 곳 | G-06 — `G-06_DetectEngine.md:396` | G-07(`test_detect_restart_resumes_from_checkpoint`) |
| 바깥 리스너 TLS와 인증서 고정 | G-03 — `G-03_CloudSkeleton.md:134` | G-13(`test_collect_plain_connection_is_rejected`) |
| 수집 엔드포인트 주소 제한 | G-03 — `G-03_CloudSkeleton.md:147` | G-13(`test_collect_rejects_unlisted_sender`) |
| 토픽 여덟 만들기(클라우드) | G-03 — `G-03_CloudSkeleton.md:168` (같이: G-01) | G-03(`test_ops_fresh_apply_brings_up_all`) |
| 관제 대상 VPC와 관제 대상 EC2 | G-03 — `G-03_CloudSkeleton.md:207` | 없음 — G-03 정하지 못한 것(보는 행이 없는 "이 기능이 하는 일"의 규칙) |
| Juice Shop 컨테이너와 그 격리 | G-12 — `G-12_TargetVpc.md:112` | 없음 — 넣지 않기로 했다(2026-12-03 결정, G-12의 "테스트" 아래) |
| Juice Shop 앞 ALB | G-12 — `G-12_TargetVpc.md:73` | G-12(`test_ops_target_webacl_blocks_only_blocklist` · `test_ops_target_request_is_logged`) |
| 웹 ACL(차단 목록만 차단 · 관리형 규칙은 세기) | G-12 — `G-12_TargetVpc.md:59` | G-12(`test_ops_target_webacl_blocks_only_blocklist`) |
| 차단 목록(웹 ACL의 주소 집합)과 규칙 이름 약속 | G-12 — `G-12_TargetVpc.md:91` | G-12(`test_ops_target_webacl_blocks_only_blocklist`) |
| AWS WAF 로그를 로그 그룹으로 내보내기 | G-12 — `G-12_TargetVpc.md:99` | G-12(`test_ops_target_request_is_logged`) |
| 오프셋의 형식 | G-04 — `G-04_CollectCloudTrail.md:147` | G-23(`test_collect_position_same_ms_not_resent` · `test_collect_late_arrival_not_skipped`) |
| 오프셋의 S3 저장과 이어 읽기 | G-23 — `G-23_NoLoss.md:159` | G-23(`test_collect_agent_resumes_after_server_recreated`) |
| 색인 고르기(한국 날짜 색인으로 기간을 고른다) | G-08 — `G-08_Search.md:139` (같이: G-05) | 따로 없음 |
| PostgreSQL 테이블 넷의 스키마(탐지 규칙 · 자산 · GeoIP · 차단 IP 목록) | G-01 — `G-01_Skeleton.md:112` | G-01(`test_ops_compose_creates_tables_and_auth_service`) — 테이블이 있는지만 본다 — 칸을 쓰는 행은 G-06 · G-04 · G-31에 있다 |
| 탐지 규칙 테이블의 칸(열 개) | G-06 — `G-06_DetectEngine.md:164` (같이: G-01) | G-06(`test_detect_new_rule_row_needs_no_code_change`) · G-16(`test_detect_invalid_rule_row_is_excluded`) |
| 데이터 보강(자산 · 출발지 국가 · 차단 IP 목록) | G-04 — `G-04_CollectCloudTrail.md:106` | G-04(`test_normalize_enriches_asset_geo_blocklist`) |
| 알림의 정탐 확률 열(ML 서비스가 넘기고 알림 서비스가 저장한다) | G-36 — `G-36_MLProbability.md:97` (같이: G-07) | G-07(`test_alert_probability_saved_after_alert_created` · `test_alert_threshold_alert_not_sent_to_ml` · `test_alert_ml_failure_leaves_probability_empty` · `test_alert_list_includes_probability_field`) · G-19(`test_alert_detail_includes_probability`) · G-36(`test_ml_probability_filled_after_alert_saved` · `test_ml_writes_probability_only` · `test_ml_bad_or_missing_row_is_skipped`) |
| 담당 요원(알림을 연 요원 · `assignee_id`) | G-19 — `G-19_AlertReview.md:140` (같이: G-07) | G-07(`test_alert_list_shows_acked_only_to_assignee`) · G-19(`test_alert_reopen_by_assignee_adds_no_history` · `test_alert_close_by_non_assignee_is_409`) |

## 주인이 없는 사실 (0행)

| 사실 | 주인 | 열려 있는 곳 | 메모 |
|---|---|---|---|

## 이름 붙인 값 (79행)

정의는 정해진 값 표가 있는 스토리다. 표가 여러 스토리에 있으면 "정의는 G-xx"라고 적힌 쪽이 주인이다.

| 이름 | 값 | 정의 스토리(표의 줄) | 쓰는 곳 | 인수조건 행이 쓰는 스토리 |
|---|---|---|---|---|
| `alert_evidence_window_minutes` | 30 — 근거를 여는 시간 구간의 반폭 | G-19(R3) — `G-19_AlertReview.md:191` | 02-3_Alert.md · 02_DevSpec.md | 없음 |
| `alert_save_retry` | 3 | G-07(R2) — `G-07_AlertFeed.md:310` | 01_PRD.md · 02-2_Topics.md · G-20 | G-07 |
| `alert_stream_heartbeat_seconds` | 15 — 알림이 없을 때 스트림에 빈 줄을 보내는 주기 | G-07(R2) — `G-07_AlertFeed.md:313` | — | 없음 |
| `alert_stream_poll_seconds` | 1 — 알림 서비스가 새 알림을 찾는 주기 | G-07(R2) — `G-07_AlertFeed.md:312` | — | 없음 |
| `alert_stream_reconnect_seconds` | 3 — 스트림이 끊긴 화면이 다시 연결하기까지 기다리는 시간 | G-07(R2) — `G-07_AlertFeed.md:314` | — | 없음 |
| `alert_stream_target_seconds` | 3 — 화면 전달 목표 | G-07(R2) — `G-07_AlertFeed.md:311` | 02_DevSpec.md · GOALS.md | G-07 |
| `alert_summary_window_minutes` | 60 — 요약의 "최근" 시간 창 | G-07(R2) — `G-07_AlertFeed.md:309` | — | G-07 |
| `asset_criticality` | string / 선택 | G-04(R2) — `G-04_CollectCloudTrail.md:248` | 01_PRD.md · 02-1_EventSchema.md · 02_DevSpec.md · G-01 · G-05 · README.md | G-04 |
| `asset_name` | string / 선택 | G-04(R2) — `G-04_CollectCloudTrail.md:247` | 01_PRD.md · 02-1_EventSchema.md · 02_DevSpec.md · G-05 · README.md | G-04 |
| `auth_audit` | INSERT / 넣기만 한다. 고치거나 지우지 않고 읽지도 못한다 | G-02(R1) — `G-02_Login.md:140` | 02_DevSpec.md · DB_ERD.md · G-01 · G-22 | 없음 |
| `auth_fail_limit` | 5 | G-22(R3) — `G-22_Accounts.md:71` | — | G-22 |
| `auth_lock_minutes` | 15 | G-22(R3) — `G-22_Accounts.md:72` | — | G-22 |
| `auth_password_max` | 64 | G-02(R1) — `G-02_Login.md:245` | — | 없음 |
| `auth_password_min` | 8 | G-02(R1) — `G-02_Login.md:244` | G-22 | G-02 |
| `auth_token_minutes` | 60 | G-02(R1) — `G-02_Login.md:243` | GOALS.md | G-02 |
| `auth_username_max` | 20 | G-02(R1) — `G-02_Login.md:247` | — | 없음 |
| `auth_username_min` | 4 | G-02(R1) — `G-02_Login.md:246` | — | 없음 |
| `collect_alarm_minutes` | 5 | G-04(R2) — `G-04_CollectCloudTrail.md:335` | G-23 | 없음 |
| `collect_batch_max_bytes` | 1048576 | G-13(R2) — `G-13_CollectWaf.md:219` | 02_DevSpec.md · G-04 | 없음 |
| `collect_blocklist_cache_seconds` | 10 | G-04(R2) — `G-04_CollectCloudTrail.md:339` | 02_DevSpec.md · G-13 | 없음 |
| `collect_blocklist_label` | `soc:blocklist` | G-13(R2) — `G-13_CollectWaf.md:221` | G-04 · G-17_WebRules.md | G-04 · G-13 · G-17_WebRules.md |
| `collect_blocklist_rule_prefix` | `soc-blocklist` | G-13(R2) — `G-13_CollectWaf.md:220` | G-03 · G-12 · G-17_WebRules.md | G-12 |
| `collect_count_log_seconds` | 60 | G-04(R2) — `G-04_CollectCloudTrail.md:336` | — | 없음 |
| `collect_lookback_seconds` | 900 | G-04(R2) — `G-04_CollectCloudTrail.md:332` | 02_DevSpec.md · G-23 · README.md | G-23 |
| `collect_poll_seconds` | 5 | G-04(R2) — `G-04_CollectCloudTrail.md:331` | G-23 | G-04 · G-23 |
| `collect_port` | 5140 | G-03(R1) — `G-03_CloudSkeleton.md:262` | G-04 · G-13 · G-15 · G-16 · G-23 · G-24 | G-04 · G-13 · G-16 |
| `collect_position_save_seconds` | 미정 — 담당이 정한다 | G-23(R2) — `G-23_NoLoss.md:194` | — | 없음 |
| `collect_retry_max_seconds` | 60 | G-04(R2) — `G-04_CollectCloudTrail.md:334` | G-23 | 없음 |
| `collect_send_timeout_seconds` | 30 | G-04(R2) — `G-04_CollectCloudTrail.md:333` | G-13 · G-23 | G-04 · G-13 |
| `detect_admin_policy` | `arn:aws:iam::aws:policy/AdministratorAc | G-16(R3) — `G-16_CloudTrailRules.md:147` | G-06 | G-16 |
| `detect_r001_ports` | 22 · 3389 · 3306 · 5432 · 6379 · 9092 ·  | G-16(R3) — `G-16_CloudTrailRules.md:146` | G-06 | 없음 |
| `detect_r101_count` | 10 | G-25(R3) — `G-25_Threshold.md:130` | — | G-25 |
| `detect_r101_window_seconds` | 300 | G-25(R3) — `G-25_Threshold.md:129` | — | G-25 |
| `detect_r102_count` | 10 | G-25(R3) — `G-25_Threshold.md:132` | — | G-25 |
| `detect_r102_window_seconds` | 300 | G-25(R3) — `G-25_Threshold.md:131` | G-15 | G-25 |
| `detect_r103_count` | 10 | G-25(R3) — `G-25_Threshold.md:134` | — | G-25 |
| `detect_r103_window_seconds` | 300 | G-25(R3) — `G-25_Threshold.md:133` | — | G-25 |
| `detect_r104_count` | 3 | G-25(R3) — `G-25_Threshold.md:136` | — | G-25 |
| `detect_r104_window_seconds` | 300 | G-25(R3) — `G-25_Threshold.md:135` | — | G-25 |
| `detect_rules_changed_unexpected` | 규칙 변경 토픽에 약속한 모양 | G-06(R2) — `G-06_DetectEngine.md:413` | — | 없음 |
| `detect_rules_db_unreachable` | 규칙 DB에 닿지 못할 때 내는 경보 이름. 그동안에는 직전에 읽은 규칙 | G-06(R2) — `G-06_DetectEngine.md:412` | — | 없음 |
| `detection_id` | SHA-256 16진수 64자 | G-07(R2) — `G-07_AlertFeed.md:181` | 01_PRD.md · 02-1_EventSchema.md · 02-2_Topics.md · 02-3_Alert.md · 02_DevSpec.md · G-01 · G-06 · G-10 · G-20 · G-21 · G-23 · G-25 · G-36 · README.md · GOALS.md | G-06 · G-07 · G-25 |
| `employee_key` | SELECT · INSERT · UPDATE / 기동할 때 키 행 하나를 | G-02(R1) — `G-02_Login.md:138` | 02_DevSpec.md · DB_ERD.md · G-01 | G-02 |
| `gotestwaf_max_rps` | 2 | G-18(R3) — `G-18_GoTestWaf.md:211` | — | G-18 |
| `gotestwaf_random_delay_ms` | 미정 — 담당이 정한다 | G-18(R3) — `G-18_GoTestWaf.md:209` | — | G-18 |
| `gotestwaf_send_delay_ms` | 미정 — 담당이 정한다 | G-18(R3) — `G-18_GoTestWaf.md:208` | — | G-18 |
| `gotestwaf_target` | Juice Shop 앞 ALB의 공개 주소 | G-18(R3) — `G-18_GoTestWaf.md:207` | — | G-18 |
| `gotestwaf_workers` | 미정 — 담당이 정한다 | G-18(R3) — `G-18_GoTestWaf.md:210` | — | G-18 |
| `gt_late_entry_seconds` | 600 | G-14(R3) — `G-14_GroundTruthLog.md:173` | 02_DevSpec.md · G-21 · GOALS.md | G-14 |
| `gt_margin_seconds` | 60초 | G-21(R3) — `G-21_Score.md:292` | G-14 · G-15 · G-18 · GOALS.md | G-21 |
| `host_value` | `asset_name` / `asset_criticality` | G-04(R2) — `G-04_CollectCloudTrail.md:276` | 02_DevSpec.md | 없음 |
| `ip_permission` | `{"cidrs": [대역, …], "ports": [포트, …]}` / | G-06(R2) — `G-06_DetectEngine.md:221` | — | 없음 |
| `load_alarm_minutes` | 5 | G-05(R2) — `G-05_Load.md:84` | — | 없음 |
| `load_cleanup_time` | 13:00 | G-05(R2) — `G-05_Load.md:83` | G-08 | 없음 |
| `load_index_pattern` | `events-yyyy.MM.dd` | G-05(R2) — `G-05_Load.md:85` | G-08 | G-05 |
| `load_retention_days` | 7. 색인 이름의 날짜와 한국 시각의 오늘이 벌어진 날수로 센다 | G-05(R2) — `G-05_Load.md:82` | G-19 · GOALS.md | G-05 |
| `ml_predict_timeout_seconds` | 3 — 정탐 확률 요청의 응답을 기다리는 한도. 다시 시도하지 않는다 | G-07(R2) — `G-07_AlertFeed.md:315` | G-36 | G-07 |
| `ml_service_url` | `http://ml-service:8000` | G-36(R3) — `G-36_MLProbability.md:139` | 02_DevSpec.md · G-07 | 없음 |
| `not_in` | 스칼라 목록 | G-06(R2) — `G-06_DetectEngine.md:218` | — | G-06 |
| `not_regex` | 정규식 문자열 | G-06(R2) — `G-06_DetectEngine.md:219` | — | 없음 |
| `occurred_at` | 발생 시각. ISO 8601 UTC | G-07(R2) — `G-07_AlertFeed.md:180` | 02-2_Topics.md · 02-3_Alert.md · 02_DevSpec.md · G-15 · G-19 · G-21 · G-25 · G-27 · G-28 · README.md | G-21 · G-25 |
| `ops_spot_wait_minutes` | 미정 — 담당이 정한다 | G-26(R4) — `G-26_Resilience.md:89` | — | G-26 |
| `replay_account_prefix` | 99 | G-15(R3) — `G-15_Replay.md:265` | — | G-15 |
| `replay_actor_prefix` | replay-atk- | G-15(R3) — `G-15_Replay.md:263` | G-19 | G-15 |
| `replay_control_account_prefix` | 98 | G-15(R3) — `G-15_Replay.md:266` | — | G-15 |
| `replay_control_actor_prefix` | replay-ctrl- | G-15(R3) — `G-15_Replay.md:264` | — | G-15 |
| `replay_resume_limit` | 1시간. 저장한 파일로 다시 시작할 수 있는 시간. 리플레이를 시작한 시 | G-15(R3) — `G-15_Replay.md:267` | — | G-15 |
| `report_bucket_minutes` | 60 — 요청으로 바꾸지 않는다 | G-27(R4) — `G-27_ReportStats.md:137` | — | G-27 |
| `report_llm_timeout_seconds` | 30 — LLM 응답을 기다리는 상한 | G-28(R4) — `G-28_ReportDraft.md:99` | — | 없음 |
| `report_max_range_days` | 7 | G-27(R4) — `G-27_ReportStats.md:136` | G-28 · GOALS.md | G-27 |
| `response_block_hours` | 24 | G-31(R4) — `G-31_BlockAddress.md:171` | 01_PRD.md · 02_DevSpec.md · G-10 | G-31 |
| `search_max_range_days` | 7 | G-08(R2) — `G-08_Search.md:150` | 02_DevSpec.md · G-19 · G-30 | G-08 |
| `search_page_max` | 20 — 한 쪽의 건수. 요청으로 바꾸지 않는다. 목록 응답 상한 | G-08(R2) — `G-08_Search.md:151` | GOALS.md | G-08 |
| `search_result_window` | 10000 — 쪽을 넘겨 닿을 수 있는 건수의 상한 | G-08(R2) — `G-08_Search.md:152` | — | G-08 |
| `signup_attempts` | SELECT · INSERT · UPDATE / 틀린 횟수를 세고 0으로 | G-02(R1) — `G-02_Login.md:139` | 02_DevSpec.md · DB_ERD.md · G-01 | 없음 |
| `signup_block_minutes` | 15 | G-02(R1) — `G-02_Login.md:249` | 02_DevSpec.md | 없음 |
| `signup_fail_limit` | 5 | G-02(R1) — `G-02_Login.md:248` | 02_DevSpec.md · GOALS.md | G-02 |
| `skeleton_visible_seconds` | 60 | G-01(R1) — `G-01_Skeleton.md:132` | G-03 · GOALS.md | G-01 · G-03 |
| `web_arrive_seconds` | 5 | G-24(R2) — `G-24_WebLog.md:144` | — | G-24 |
