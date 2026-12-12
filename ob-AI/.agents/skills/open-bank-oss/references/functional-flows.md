# Functional Banking Flows (End-to-End)

Use this reference to trace how business capabilities flow across edges, microservices, Temporal workflows, Kafka outbox events, and Postgres tables.

## 1. Account Opening & Customer 360
- **UI / BFF**: `openbank-admin-ui` (`/accounts`, `/accounts/new`, `/parties`, `/customer-360`) -> `openbank-account-service` + `openbank-party-service` + `openbank-balance-service`.
- **Flow**:
  1. Party is created/verified in `openbank-party-service` (`parties`) and identity-deduped via `openbank-pid-service` (EUDI OpenID4VP/OpenID4VCI) or `openbank-onboarding-service` (`onboarding_records`, `business_onboarding_records`).
  2. Account is created via `POST /api/v1/accounts` (`openbank-account-service`: `accounts`, `account_pockets` with Czech mod-11 BBAN IBAN).
  3. Multi-currency pockets (ADR-0024) and balance projections are maintained in `openbank-balance-service` (`balances`, `balance_holds`, `balance_movement`).
  4. GDPR Art. 17 right-to-erasure emits `PARTY_ERASED` across `kyc-service`, `aml-service`, `notification-service`, `card-issuance-service`, and `delegation-service`.

## 2. Payments & Clearing (Intra-bank, SEPA, SEPA Instant, Domestic, SWIFT, Standing Orders)
- **UI / BFF**: `/payments`, `/sepa-instant`, `/swift`, `/standing-orders`, `/clearing`, `/settlements` (`/api/sepa-payments`, `/api/domestic-payments`, `/api/settlements/[id]`).
- **Pre-execution Gates**:
  1. **Verification of Payee (VoP)** (ADR-0171): `openbank-vop-service` (`vop_verification`) checks payee name vs. creditor IBAN before SCT / SCT Inst submission.
  2. **Synchronous Sanctions & AML Gate** (ADR-0032): `openbank-sanctions-service` (`pg_trgm` fuzzy matching against OFAC/UN/HM/PEP lists) and `openbank-aml-service` (`aml_cases`, `aml_monitoring_hit`) screen the payment.
  3. **Fraud Velocity Check**: `openbank-fraud-service` (`velocity_aggregates`, `fraud_scores`, `fraud_hold`, ONNX shadow model).
- **Execution & Settlement**:
  - **Intra-bank**: `openbank-transaction-service` (`transactions`, `payment_sagas`) orchestrates Temporal workflow -> posts double-entry `journal_entries` + `journal_lines` in `openbank-ledger-service` -> updates `openbank-balance-service`.
  - **Interbank Rails**: `openbank-sepa-payment` (`sepa_payments`), `openbank-sepa-instant` (`sct_inst_payments`, 10s window), `openbank-domestic-payment` (`domestic_payments`), `openbank-swift-service` (`swift_messages`), `openbank-sdd-service` (`sdd_mandate`), `openbank-standing-order-service` (`standing_orders`).
  - **Clearing & Net Settlement**: `openbank-clearing-service` (`clearing_batches`, `clearing_items`, `settlement_positions`) + `openbank-clearing-simulator` + `openbank-settlement-service` (`settlements`, `settlement_operator_approvals`).
  - **FX**: `openbank-fx-service` (`fx_rates`, `fx_conversions`, `cnb_policy_rate`).

## 3. Double-Entry Ledger & Day-End Close
- **UI / BFF**: `/ledger`, `/day-end`, `/approvals` (`/api/closings/runs`, `/api/closings/runs/latest`, `/api/closings/runs/[runId]/failures`).
- **Flow**:
  - `openbank-ledger-service` is the golden source (`gl_accounts`, `journal_entries` partitioned by year, `journal_lines`, `ledger_accounting_day`, `ledger_closed_period`, `ledger_tieout_runs`).
  - Day-end close coordinates participation across `ledger`, `interest`, `billing`, `lending`, `statement`, and `treasury` (`*_close_job_run`, `*_close_required_job`).
  - `openbank-interest-service` accrues/capitalizes interest (`interest_accruals`, `interest_capitalizations`) and computes withholding tax (`withholding_tax`, `withholding_remittance`, ADR-0033).

## 4. Onboarding, KYC/KYB, AML & Sanctions Compliance
- **UI / BFF**: `/kyc`, `/aml`, `/sanctions`, `/business-onboarding`, `/identity-cases` (`/api/sanctions/screen`, `/api/sanctions/approvals`, `/api/context/aml-cases/[id]`).
- **Flow**:
  - KYC (`openbank-kyc-service`: `kyc_cases`) and KYB (`openbank-kyb-service`: `kyb_cases`, `kyb_representation_attestations`) enforce four-eyes checks.
  - AML (`openbank-aml-service`: `aml_cases`, `aml_case_disposition_proposal`, `aml_str`) supports propose -> approve disposition workflows.

## 5. Lending, Cards & Disputes
- **Lending (`/lending`, `/lending/applications/[id]`, `/lending/risk`, `/lending/compliance-packs`)**: `openbank-lending-service` (`loan_application`, `loan`, `collateral`, `installment`, `loan_provisioning`) with four-eyes KYC gate (ADR-0028) and Temporal workflows.
- **Cards (`/cards`, `/cards/capabilities`, `/cards/tokens`, `/cards/disputes`)**: `openbank-card-issuance-service` (`cards`) + `openbank-card-processing-service` (`card_authorizations`, `card_clearings`, `card_network_tokens`, `card_dispute_cases`) with OpenBao Transit PAN encryption (ADR-0262).
- **Disputes (`/disputes`)**: `openbank-dispute-service` (`disputes`, `complaints`, `dispute_evidence`, `dispute_timeline`) tracking PSD2 deadlines.

## 6. Open Banking (PSD2 / XS2A), Consent & Delegations
- **Endpoints**: `openbank-developer-portal` + `openbank-psd2-service` (Berlin Group NextGenPSD2 + Czech ČOBS).
- **Gating**: `openbank-tpp-registry-service` (`tpp_entries`) -> `openbank-consent-service` (`consents`, `consent_accounts`, `consent_scopes`, `suppressions`) -> `openbank-sca-service` (`sca_challenges`, `sca_device_decisions`, `sca_enrolled_devices`, decoupled approval, never auto-approve per ADR-0021).
- **Delegations & MCP Channel (`/delegations`, `/delegations/mcp-channel`)**: `openbank-delegation-service` (`delegation_grants`, `delegation_capabilities`, `mcp_spending_mandates`, `mcp_connect_requests`).

## 7. Treasury, Balance Sheet & Regulatory Reporting
- **UI**: `/treasury`, `/treasury/deals/new`, `/treasury/approvals`, `/treasury/nostro`, `/balance-sheet`, `/regulatory`.
- **Services**: `openbank-treasury-service` (`deals`, `deal_cash_flows`, `deal_journals`, `nostro_statements`, `nostro_breaks`, `counterparties`), `openbank-risk-engine`, `openbank-anacredit-service` (`credit_exposures`, `loan_exposure_facts`), `openbank-finrep-service` (`finrep_submission`), `openbank-tax-reporting-service` (`statutory_return`, `tax_filing`).

## 8. AI Operations, Copilot & Observability
- **UI**: `/devops`, `/finops`, `/iaops`, `/security`, `/system/tests`, `/observability`, `/temporal`.
- **Services**: `openbank-agent-service` (`agent_proposal`, `agent_kill_switch`), `openbank-copilot-service` (`conversation_history`, `help_passage_embedding`), `openbank-context-service` (`context_nodes`, `context_edges`), `openbank-flaky-test-hunter`, `openbank-devops-agent`, `openbank-finops-agent`.
