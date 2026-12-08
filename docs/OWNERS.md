# 주인 표 — 사실마다 정의가 있는 스토리 하나

이 문서는 `tools/check-owners.mjs --write`가 만든다. 손으로 고치지 않는다 — 사실을 더하거나 주인을 바꾸려면 `tools/owners-facts.json`을 고치고 다시 만든다. 이름 붙인 값은 스토리 명세 1절의 출발 값 표에서 읽는다.

- **주인**은 그 사실의 정의가 1절에 있는 스토리다. 다른 문서가 그 사실을 가리킬 때는 주인을 가리킨다.
- **보는 행**은 9절에서 그 사실을 관찰하는 행이다. "행이 있다"는 뜻으로는 그 스토리를 가리켜도 된다.
- 줄 번호는 만든 때의 것이다. 문서를 고치면 다시 만든다(`node tools/check-owners.mjs --write`).
- 검사: `node tools/check-owners.mjs` — 주인을 벗어난 가리킴 · 가리킨 자리에 낱말이 없는 줄 · 정의가 둘인 값을 찾는다.

## 1. 사실 (24행)

| 사실 | 주인 스토리(정의 줄) | 보는 행이 있는 스토리 | 옮긴 이력 |
|---|---|---|---|
| 열린 알림 하나의 DB 제약(부분 고유 색인) | G-20 — `G-20_OpenAlert.md:41` | 없음 — G-20 막힌 곳(제약 자체를 보는 행이 없다) | v0.27: G-20 → G-07 (43번 결정 ①). v0.29: G-07 → G-20 (묶기를 고도화로 내렸다 — 2026-12-07) |
| 없으면 새 알림(종결된 뒤 포함) | G-20 — `G-20_OpenAlert.md:40` | G-20(`test_detect_new_alert_after_close`) | v0.27: G-20 → G-07 (43번 결정 ①). v0.29: G-07 → G-20 (묶기를 고도화로 내렸다. 필수 범위의 알림 잡은 탐지 결과마다 새 알림을 만든다 — G-07) |
| 열린 알림에 건수 더하기 | G-20 — `G-20_OpenAlert.md:40` | G-20(`test_detect_repeat_merges_into_open_alert` · `test_detect_update_keeps_first_source_after_restart` · `test_detect_acked_alert_still_merges` · `test_alert_update_changes_count_only`) | v0.27: G-20 → G-07 (43번 결정 ①). v0.29: G-07 → G-20 (묶기를 고도화로 내렸다 — 2026-12-07) |
| 닫힌 행에는 건수를 더하지 않는다(더하기와 종결의 조건) | G-20 — `G-20_OpenAlert.md:42` | 종결과 더하기가 겹칠 때를 보는 행은 G-20에 있다 | v0.27: 약속은 G-07 1절 표. 겹칠 때의 세부는 G-20에 남았다. v0.29: 약속도 G-20으로 옮겼다(묶기를 고도화로 내렸다 — 2026-12-07) |
| 처음 발생원 지키기 | G-20 — `G-20_OpenAlert.md:40` | G-20(`test_detect_update_keeps_first_source_after_restart`) | 옮기지 않았다(G-20에 남았다). G-07의 더하기 문장이 지키는지는 G-07 막힌 곳 |
| 알림 잡 체크포인트 | G-07 — `G-07_AlertFeed.md:79` | G-07(`test_detect_restart_resumes_from_checkpoint`) | v0.27: G-20 1절에 적었다(그 전에는 기본 설계서 §7에만 있었다). v0.29: G-20 → G-07 (묶기가 아닌 행을 G-07 · G-19로 옮겼다 — 2026-12-07) |
| 탐지 잡 체크포인트를 두는 곳 | G-06 — `G-06_DetectEngine.md:71` | G-07(`test_detect_restart_resumes_from_checkpoint`) | 옮기지 않았다 |
| 바깥 리스너 TLS와 인증서 고정 | G-03 — `G-03_CloudSkeleton.md:47` | G-13(`test_collect_plain_connection_is_rejected`) | v0.27: G-13 → G-03 (43번 결정 ⑤) |
| 수집 포트 주소 제한 | G-03 — `G-03_CloudSkeleton.md:52` | G-13(`test_collect_rejects_unlisted_sender`) | v0.27: G-13 → G-03 (43번 결정 ⑤) |
| 토픽 일곱 만들기(클라우드) | G-03 — `G-03_CloudSkeleton.md:48` (같이: G-01) | G-03(`test_ops_fresh_apply_brings_up_all`) | v0.27: G-03의 범위에 적었다(43번 결정 ⑤). 로컬은 G-01의 컴포즈가 같은 일을 한다. 2026-12-08: 여섯 → 일곱(DLQ를 정규화 전 · 후 둘로 나눴다 — ADR-118. 두 DLQ 토픽의 이름은 G-01 담당이 정한다) |
| 관제 대상 VPC와 관제 대상 서버(EC2) | G-03 — `G-03_CloudSkeleton.md:58` | 없음 — G-03 막힌 곳(보는 행이 없는 1절 규칙) | v0.27: G-03 → G-12, 재검증에서 G-03으로 되돌렸다(43번 V-1) |
| Juice Shop 컨테이너와 그 격리 | G-12 — `G-12_TargetVpc.md:49` | 없음 — 넣지 않기로 했다(2026-12-03 결정, G-12 9절 아래) | v0.27: G-03 → G-12 (43번 P-13) |
| Juice Shop 앞 ALB | G-12 — `G-12_TargetVpc.md:41` | G-12(`test_ops_target_webacl_blocks_only_blocklist` · `test_ops_target_request_is_logged`) | v0.27: G-03 → G-12 (43번 P-13) |
| 웹 ACL(차단 목록만 차단 · 관리형 규칙은 세기) | G-12 — `G-12_TargetVpc.md:42` | G-12(`test_ops_target_webacl_blocks_only_blocklist`) | v0.27: G-03 → G-12 (43번 P-13) |
| 차단 목록(웹 ACL의 주소 집합)과 규칙 이름 약속 | G-12 — `G-12_TargetVpc.md:43` | G-12(`test_ops_target_webacl_blocks_only_blocklist`) | v0.27: 이름 약속 G-03 → G-12. v0.28: 차단 목록을 G-12의 범위 칸에 적었다(44번 SE-11). 값 `collect_blocklist_rule_prefix`의 정의는 G-13. v0.29: 정규화는 이 이름을 보지 않고 차단 주소 목록(PostgreSQL)으로 표시를 붙인다 — 이름 약속과 값은 G-13 막힌 곳의 답에 따라 지운다(2026-12-07) |
| AWS WAF 로그를 로그 그룹으로 내보내기 | G-12 — `G-12_TargetVpc.md:45` | G-12(`test_ops_target_request_is_logged`) | v0.27: G-03 → G-12 (v0.28에 G-03 범위 밖 칸에도 적었다 — 44번 SE-5) |
| 읽은 위치의 형식 | G-04 — `G-04_CollectCloudTrail.md:53` | G-23(`test_collect_position_same_ms_not_resent` · `test_collect_late_arrival_not_skipped`) | v0.28: G-23 → G-04 (44번 Y-08) |
| 읽은 위치의 S3 저장과 이어 읽기 | G-23 — `G-23_NoLoss.md:52` | G-23(`test_collect_agent_resumes_after_server_recreated`) | 옮기지 않았다. G-23이 닫힐 때까지는 서버 안의 파일이다(44번 Y-01) |
| 색인 고르기(한국 날짜 색인으로 기간을 고른다) | G-08 — `G-08_Search.md:46` (같이: G-05) | 따로 없음 | v0.27: G-08 막힌 곳 → G-08 1절(43번 R-2). 색인 이름 `load_index_pattern`의 정의는 G-05. Kibana 쪽은 G-05 막힌 곳에 남았다 |
| PostgreSQL 테이블 넷의 스키마(탐지 규칙 · 자산 · GeoIP · 차단 주소 목록) | G-01 — `G-01_Skeleton.md:51` | G-01(`test_ops_compose_creates_tables_and_auth_service`) — 테이블이 있는지만 본다 — 칸을 쓰는 행은 G-06 · G-04 · G-31에 있다 | v0.29: 새로 적었다(제출 WBS 3.1.3 — 2026-12-07). v0.31: 보는 행 `test_ops_compose_creates_tables_and_auth_service`(G-01)를 더했다(2026-12-08) |
| 탐지 규칙 테이블의 칸(D-01의 여덟 이름) | G-06 — `G-06_DetectEngine.md:43` (같이: G-01) | G-06(`test_detect_new_rule_row_needs_no_code_change`) · G-16(`test_detect_invalid_rule_row_is_excluded`) | v0.29: 규칙 파일의 칸 이름(D-01)을 탐지 규칙 테이블의 칸으로 옮겼다(2026-12-07). 테이블을 만드는 스키마는 G-01 |
| 정보 보강(자산 · 출발지 국가 · 차단 주소 목록) | G-04 — `G-04_CollectCloudTrail.md:38` | G-04(`test_normalize_enriches_asset_geo_blocklist`) | v0.29: 새로 적었다(제출 요구사항 RQ-7 — 2026-12-07). G-13에는 차단 목록 표시만 남았다 |
| 알림의 정탐 확률 열(ML 서비스만 쓴다) | G-36 — `G-36_MLProbability.md:36` (같이: G-07) | G-07(`test_alert_list_includes_probability_field`) · G-19(`test_alert_detail_includes_probability`) · G-36(`test_ml_probability_filled_after_alert_saved` · `test_ml_writes_probability_only`) | v0.29: 새로 적었다(제출 요구사항 RQ-45 — 2026-12-07). 알림 테이블의 열 약속은 G-07 1절 표에도 있다 |
| 담당 요원(알림을 연 요원 · `assignee_id`) | G-19 — `G-19_AlertReview.md:51` (같이: G-07) | G-07(`test_alert_list_shows_acked_only_to_assignee`) · G-19(`test_alert_reopen_by_assignee_adds_no_history`) | v0.30: 새로 적었다(제출 요구사항 RQ-16 · RQ-17 — 2026-12-08). 목록에서 누구에게 보이는지는 G-07 1절에 있다. 2026-12-08: 다른 요원이 맡은 ACK를 열면 담당이 바뀌던 규칙과 전체 보기(`scope`) 사실을 지웠다(ADR-118) |

## 2. 주인이 없는 사실 (4행)

| 사실 | 주인 | 열려 있는 곳 | 메모 |
|---|---|---|---|
| CloudTrail 추적 · 그것을 받는 로그 그룹 · 추적용 S3 버킷을 만드는 묶음 | 없음 — 계획 회의에서 정한다 | G-03 막힌 곳 · G-04 막힌 곳 | 어느 스토리의 범위 칸에도 없다. G-10은 이름과 보관 기간만 막힌 곳에 둔다(44번 SE-2) |
| 관제 대상 서버의 IMDSv2 · 홉 한도 1을 거는 Terraform | 없음 — 계획 회의에서 정한다 | G-12 막힌 곳 | 규칙은 G-12 1절에 있는데 그 EC2는 G-03이 세운다(44번 SE-4) |
| 수집 에이전트의 위치 파일을 두는 S3 버킷 | 없음 — 계획 회의에서 정한다 | G-03 막힌 곳 | 버킷을 정하지 않았다 |
| 이미지 저장소(ECR)를 종료 때 남기는지 | 없음 — 계획 회의에서 정한다 | G-03 막힌 곳 | 적은 문서가 없다 |

## 3. 이름 붙인 값 (44행)

정의는 출발 값 표가 있는 스토리다. 표가 여러 스토리에 있으면 "정의는 G-xx"라고 적힌 쪽이 주인이다.

| 이름 | 값 | 정의 스토리(표의 줄) | 쓰는 곳 | 9절 행이 쓰는 스토리 |
|---|---|---|---|---|
| `alert_save_retry` | 3 | G-07(R2) — `G-07_AlertFeed.md:86` | 01_PRD.md · 02-2_Topics.md | G-07 |
| `alert_stream_target_seconds` | 3 | G-07(R2) — `G-07_AlertFeed.md:87` | 02_DevSpec.md · GOALS.md | G-07 |
| `alert_summary_window_minutes` | 15 | G-07(R2) — `G-07_AlertFeed.md:85` | — | 없음 |
| `auth_fail_limit` | 5 | G-22(R3) — `G-22_Accounts.md:43` | — | G-22 |
| `auth_lock_minutes` | 15 | G-22(R3) — `G-22_Accounts.md:44` | — | G-22 |
| `auth_password_min` | 10 | G-02(R1) — `G-02_Login.md:62` | G-22 | G-02 |
| `auth_token_minutes` | 60 | G-02(R1) — `G-02_Login.md:61` | GOALS.md | G-02 |
| `collect_alarm_minutes` | 5 | G-04(R2) — `G-04_CollectCloudTrail.md:78` | G-23 | 없음 |
| `collect_batch_max_bytes` | 1048576 | G-13(R2) — `G-13_CollectWaf.md:77` | 02_DevSpec.md | 없음 |
| `collect_blocklist_label` | soc:blocklist | G-13(R2) — `G-13_CollectWaf.md:79` | G-17 | G-13 · G-17 |
| `collect_blocklist_rule_prefix` | soc-blocklist | G-13(R2) — `G-13_CollectWaf.md:78` | G-03 · G-12 · G-17 | G-12 |
| `collect_lookback_seconds` | 600 | G-04(R2) — `G-04_CollectCloudTrail.md:75` | 02_DevSpec.md · G-23 | 없음 |
| `collect_poll_seconds` | 5 | G-04(R2) — `G-04_CollectCloudTrail.md:74` | G-23 | G-23 |
| `collect_port` | 5140 | G-03(R1) — `G-03_CloudSkeleton.md:81` | G-04 · G-13 · G-15 · G-23 · G-24 | G-04 · G-13 |
| `collect_position_save_seconds` | 30 | G-23(R2) — `G-23_NoLoss.md:66` | — | 없음 |
| `collect_retry_max_seconds` | 60 | G-04(R2) — `G-04_CollectCloudTrail.md:77` | G-23 | 없음 |
| `collect_send_timeout_seconds` | 30 | G-04(R2) — `G-04_CollectCloudTrail.md:76` | G-13 · G-23 | G-04 · G-13 |
| `detect_admin_policy` | AdministratorAccess | G-16(R3) — `G-16_CloudTrailRules.md:58` | — | G-16 |
| `detect_dedup_watermark` | 1 hour | G-06(R2) — `G-06_DetectEngine.md:75` | 02-1_EventSchema.md · 02_DevSpec.md | 없음 |
| `detect_r001_awswaf_prefixes` | `awswaf:managed:aws:sql-database:SQLi` · | G-17(R3) — `G-17_WebRules.md:60` | G-18 · G-21 | G-18 |
| `detect_r002_ports` | 22 · 3389 · 3306 · 5432 · 6379 · 9092 ·  | G-16(R3) — `G-16_CloudTrailRules.md:57` | — | 없음 |
| `detect_r101_count` | 10 | G-25(R3) — `G-25_Threshold.md:52` | — | G-25 |
| `detect_r101_window_seconds` | 300 | G-25(R3) — `G-25_Threshold.md:51` | — | G-25 |
| `gotestwaf_max_rps` | 2 | G-18(R3) — `G-18_GoTestWaf.md:82` | — | G-18 |
| `gotestwaf_random_delay_ms` | 400 | G-18(R3) — `G-18_GoTestWaf.md:80` | — | G-18 |
| `gotestwaf_send_delay_ms` | 1000 | G-18(R3) — `G-18_GoTestWaf.md:79` | — | G-18 |
| `gotestwaf_target` | Juice Shop 앞 ALB의 공개 주소 | G-18(R3) — `G-18_GoTestWaf.md:78` | — | G-18 |
| `gotestwaf_workers` | 1 | G-18(R3) — `G-18_GoTestWaf.md:81` | — | G-18 |
| `gt_late_entry_seconds` | 600 | G-14(R3) — `G-14_GroundTruthLog.md:78` | 02_DevSpec.md · GOALS.md | G-14 |
| `gt_margin_seconds` | 60 | G-21(R3) — `G-21_Score.md:75` | G-18 · GOALS.md | G-21 |
| `load_index_pattern` | `events-YYYY.MM.DD` — 날짜는 `@timestamp`를  | G-05(R2) — `G-05_Load.md:44` | G-08 | 없음 |
| `load_retention_days` | 7 | G-05(R2) — `G-05_Load.md:43` | GOALS.md | G-05 |
| `ops_spot_wait_minutes` | 5 | G-26(R4) — `G-26_Resilience.md:42` | — | G-26 |
| `replay_account_prefix` | 9999 | G-15(R3) — `G-15_Replay.md:84` | — | G-15 |
| `replay_actor_prefix` | replay- | G-15(R3) — `G-15_Replay.md:83` | — | G-15 |
| `report_bucket_minutes` | 60 | G-27(R4) — `G-27_ReportStats.md:58` | — | G-27 |
| `report_max_range_days` | 7 | G-27(R4) — `G-27_ReportStats.md:57` | GOALS.md | G-27 |
| `response_block_hours` | 24 | G-31(R4) — `G-31_BlockAddress.md:60` | 01_PRD.md · 02_DevSpec.md · G-10 | G-31 |
| `search_max_range_days` | 7 | G-08(R2) — `G-08_Search.md:52` | 02_DevSpec.md · G-19 | G-08 |
| `search_page_max` | 100 | G-08(R2) — `G-08_Search.md:53` | GOALS.md | G-08 |
| `signup_block_minutes` | 15 | G-02(R1) — `G-02_Login.md:64` | 02_DevSpec.md | 없음 |
| `signup_fail_limit` | 5 | G-02(R1) — `G-02_Login.md:63` | 02_DevSpec.md | 없음 |
| `skeleton_visible_seconds` | 60 | G-01(R1) — `G-01_Skeleton.md:64` | G-03 · GOALS.md | G-01 · G-03 |
| `web_arrive_seconds` | 5 | G-24(R2) — `G-24_WebLog.md:64` | — | G-24 |
