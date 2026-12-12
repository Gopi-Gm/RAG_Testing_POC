# Database Schemas & Flyway Inventory

Each `openbank-*` microservice owns an isolated Postgres database (ADR-0009); cross-service SQL joins are forbidden. Schema changes require Flyway migrations in `<service>/src/main/resources/db/migration/V*.sql`.

## Key Database Conventions
- **Outbox tables**: Nearly every service has a `<svc>_outbox` table written in the same transaction as domain state changes.
- **Pooled sequences**: Tables use Hibernate `<table>_seq` with `increment_by 50`.
- **Explicit `@Column(name = ...)`**: Most services do not use snake_case implicit naming; multi-word Kotlin properties must declare `@Column(name = "snake_case")`.
- **Partitioned tables**: High-volume tables (`journal_entries`, `transactions`) are year-partitioned (`_2024`, `_2025`, `_2026`, `_2027`, `_2028`, `_default`).
- **Analytics**: `openbank-analytics-sink` feeds ClickHouse from Kafka events (not Postgres CDC).

## Verified Core Tables by Service (from Flyway `V*.sql`)

| Service | Core Tables |
|---|---|
| `openbank-account-service` | `accounts`, `account_pockets`, `account_balances`, `account_authorizations`, `account_idempotency`, `account_outbox`, `fee_schedules`, `technical_accounts`, `savings_withdrawal_proposals` |
| `openbank-ledger-service` | `gl_accounts`, `accounting_class_gl_map`, `journal_entries` (`_2024`..`_2028`, `_default`), `journal_lines`, `ledger_accounting_day`, `ledger_closed_period`, `ledger_tieout_runs`, `ledger_restriction`, `ledger_outbox` |
| `openbank-balance-service` | `balances`, `balance_holds`, `balance_movement`, `balance_reconciliation`, `ledger_projection_event`, `balance_outbox` |
| `openbank-transaction-service` | `transactions` (`_2025`..`_2028`, `_default`), `payment_sagas`, `transaction_idempotency_keys`, `merchant_catalog`, `transaction_outbox` |
| `openbank-party-service` | `parties`, `party_documents`, `party_document_files`, `party_mandates`, `party_aml_profiles`, `party_payees`, `party_marketing_consent`, `party_outbox` |
| `openbank-onboarding-service` | `onboarding_records`, `business_onboarding_records`, `onboarding_device_enrolments` |
| `openbank-kyc-service` | `kyc_cases`, `kyc_screening_triggers`, `kyc_outbox` |
| `openbank-kyb-service` | `kyb_cases`, `kyb_monitored_subjects`, `kyb_monitoring_findings`, `kyb_registry_extracts`, `kyb_representation_attestations`, `kyb_outbox` |
| `openbank-aml-service` | `aml_cases`, `aml_case_disposition_proposal`, `aml_monitoring_evaluation`, `aml_monitoring_hit`, `aml_booked_movement`, `aml_str`, `aml_str_case`, `aml_erased_party`, `aml_outbox` |
| `openbank-sanctions-service` | `sanctions_monitoring_findings`, `sanctions_monitoring_pending`, `sanctions_monitoring_state`, `sanctions_outbox` |
| `openbank-fraud-service` | `fraud_scores`, `fraud_hold`, `fraud_threshold_set`, `velocity_aggregates`, `payee_history`, `fraud_outbox` |
| `openbank-sepa-payment` | `sepa_payments`, `sepa_payment_outbox` |
| `openbank-sepa-instant` | `sct_inst_payments`, `sct_inst_outbox` |
| `openbank-domestic-payment` | `domestic_payments`, `business_payment_batch_drafts`, `domestic_delegated_spend_bindings`, `domestic_payment_outbox` |
| `openbank-swift-service` | `swift_messages`, `swift_institution_transfers`, `swift_institution_transfer_claims`, `swift_outbox` |
| `openbank-sdd-service` | `sdd_mandate`, `sdd_outbox` |
| `openbank-standing-order-service` | `standing_orders`, `standing_order_outbox` |
| `openbank-clearing-service` | `clearing_batches`, `clearing_items`, `settlement_positions`, `clearing_outbox` |
| `openbank-settlement-service` | `settlements`, `settlement_operator_approvals`, `settlement_outbox` |
| `openbank-fx-service` | `fx_rates`, `fx_conversions`, `cnb_policy_rate`, `fx_outbox` |
| `openbank-vop-service` | `vop_verification` |
| `openbank-card-issuance-service` | `cards`, `card_category_rules`, `card_delegation_projection`, `card_outbox` |
| `openbank-card-processing-service` | `card_authorizations`, `card_clearings`, `card_network_tokens`, `card_dispute_cases`, `card_dispute_evidence`, `card_outbox` |
| `openbank-dispute-service` | `disputes`, `complaints`, `dispute_evidence`, `dispute_timeline`, `dispute_outbox` |
| `openbank-lending-service` | `loan_application`, `loan`, `collateral`, `installment`, `loan_provisioning`, `loan_decline_review`, `compliance_pack_activation`, `lending_outbox` |
| `openbank-interest-service` | `interest_rate_configs`, `interest_accruals`, `interest_capitalizations`, `withholding_tax`, `withholding_remittance`, `account_rate_revision_pins`, `interest_outbox` |
| `openbank-billing-service` | `assessed_fee`, `billing_cycle_assessment`, `billing_account_pin`, `billing_close_job_run`, `billing_outbox` |
| `openbank-consent-service` | `consents`, `consent_accounts`, `consent_scopes`, `suppressions`, `consent_outbox` |
| `openbank-sca-service` | `sca_challenges`, `sca_enrolled_devices`, `sca_device_decisions`, `sca_operator_approvals`, `sca_outbox` |
| `openbank-tpp-registry-service` | `tpp_entries`, `eba_sync_state`, `tpp_outbox` |
| `openbank-delegation-service` | `delegation_grants`, `delegation_capabilities`, `delegation_portfolios`, `approval_requests`, `approval_signatures`, `mcp_spending_mandates`, `mcp_connect_requests`, `trusted_payees`, `delegation_outbox` |
| `openbank-treasury-service` | `deals`, `deal_cash_flows`, `deal_journals`, `deal_posting_intent`, `counterparties`, `nostro_statements`, `nostro_breaks`, `portfolio_holdings`, `treasury_outbox` |
| `openbank-anacredit-service` | `credit_exposures`, `loan_exposure_facts`, `loan_stage_projection` |
| `openbank-finrep-service` | `finrep_submission`, `finrep_submission_attempt` |
| `openbank-tax-reporting-service` | `statutory_return`, `statutory_return_line`, `tax_filing`, `gsft_delivery`, `ceu_register_fact` |
| `openbank-audit-service` | `audit_entries`, `audit_anchor`, `session_logs`, `party_merge_index`, `audit_outbox` |
| `openbank-notification-service` | `notifications`, `notification_preferences`, `device_tokens`, `managed_notification_templates`, `notification_outbox` |
| `openbank-agent-service` | `agent_proposal`, `agent_kill_switch`, `agent_merge_record`, `agent_audit_outbox` |
| `openbank-copilot-service` | `conversation_history`, `help_passage_embedding` |
| `openbank-mcp-service` | `agent_session`, `mcp_hosted_bank_grants`, `mcp_hosted_vendor_tokens`, `mcp_audit_outbox` |
| `openbank-context-service` | `context_nodes`, `context_edges`, `context_case_assignments`, `context_aml_case_evidence`, `context_read_audit` |
