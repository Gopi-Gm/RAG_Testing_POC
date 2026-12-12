# Exact SQL Column Definitions & Types (Core Tables)

Verified directly from Flyway `V1__*.sql` / `V10__*.sql` migrations across core `openbank-*` microservices.

## 1. `openbank-account-service`
- **`accounts`** (`V1__init_accounts.sql`, `V10__account_search_trgm.sql`):
  - `id` `UUID NOT NULL DEFAULT gen_random_uuid()` (PK)
  - `account_number` `VARCHAR(34) NOT NULL` (UNIQUE; GIN `pg_trgm` index)
  - `account_type` `VARCHAR(20) NOT NULL` (`CURRENT`, `SAVINGS`, `NOSTRO`, `GL_ASSET`, `GL_LIABILITY`, `GL_INCOME`, `GL_EXPENSE`)
  - `party_id` `UUID NOT NULL`, `product_id` `UUID NOT NULL`
  - `currency_code` `CHAR(3) NOT NULL` (`char_length = 3`)
  - `status` `VARCHAR(25) NOT NULL DEFAULT 'ACTIVE'` (`PENDING_ACTIVATION`, `ACTIVE`, `DORMANT`, `FROZEN`, `CLOSED`)
  - `opened_at` `TIMESTAMPTZ NOT NULL DEFAULT now()`, `closed_at` `TIMESTAMPTZ`, `version` `BIGINT NOT NULL DEFAULT 0`, `created_at` `TIMESTAMPTZ`, `updated_at` `TIMESTAMPTZ`
- **`account_balances`** (`V1__init_accounts.sql`):
  - `account_id` `UUID` (PK, FK -> `accounts(id)`), `available_balance` `NUMERIC(20,6) DEFAULT 0`, `current_balance` `NUMERIC(20,6) DEFAULT 0`, `reserved_balance` `NUMERIC(20,6) DEFAULT 0` (`>= 0`), `pending_balance` `NUMERIC(20,6) DEFAULT 0` (`>= 0`), `currency_code` `CHAR(3) NOT NULL`, `last_updated_at` `TIMESTAMPTZ`, `version` `BIGINT DEFAULT 0`

## 2. `openbank-ledger-service`
- **`gl_accounts`** (`V1__init_ledger.sql`):
  - `id` `UUID` (PK), `code` `VARCHAR(20) NOT NULL` (UNIQUE), `name` `VARCHAR(200) NOT NULL`, `type` `VARCHAR(20) NOT NULL` (`ASSET`, `LIABILITY`, `EQUITY`, `INCOME`, `EXPENSE`), `currency_code` `CHAR(3) NOT NULL`, `parent_id` `UUID` (FK -> `gl_accounts(id)`), `is_leaf` `BOOLEAN DEFAULT true`, `is_enabled` `BOOLEAN DEFAULT true`, `created_at` `TIMESTAMPTZ`
- **`journal_entries`** (`V1__init_ledger.sql`, `PARTITION BY RANGE (entry_date)`):
  - `id` `UUID`, `entry_number` `BIGINT DEFAULT nextval('journal_entry_number_seq')`, `transaction_id` `UUID NOT NULL`, `entry_date` `DATE NOT NULL`, `value_date` `DATE NOT NULL`, `description` `VARCHAR(500)`, `status` `VARCHAR(20) DEFAULT 'PENDING'` (`PENDING`, `POSTED`, `REVERSED`), `created_at` `TIMESTAMPTZ`, `created_by` `UUID NOT NULL`, `version` `BIGINT DEFAULT 0` (PK `(id, entry_date)`)

## 3. `openbank-balance-service`
- **`balances`** (`V1__init.sql`):
  - `id` `BIGSERIAL` (PK), `account_id` `UUID NOT NULL`, `currency` `CHAR(3) NOT NULL` (UNIQUE `(account_id, currency)`), `booked_amount` `NUMERIC(19,4) DEFAULT 0`, `available_amount` `NUMERIC(19,4) DEFAULT 0`, `reserved_amount` `NUMERIC(19,4) DEFAULT 0`, `pending_amount` `NUMERIC(19,4) DEFAULT 0`, `updated_at` `TIMESTAMPTZ`, `version` `BIGINT DEFAULT 0`

## 4. `openbank-transaction-service`
- **`transactions`** (`V1__init_transactions.sql`, partitioned by `booking_date`):
  - `id` `UUID`, `reference_number` `VARCHAR(50) NOT NULL`, `type` `VARCHAR(20) NOT NULL` (`DEBIT`, `CREDIT`, `TRANSFER`, `FEE`, `INTEREST`, `REVERSAL`, `ADJUSTMENT`), `source_account_id` `UUID`, `target_account_id` `UUID`, `amount` `NUMERIC(20,6) NOT NULL` (`> 0`), `currency_code` `CHAR(3) NOT NULL`, `fx_rate` `NUMERIC(20,10)`, `base_amount` `NUMERIC(20,6) NOT NULL`, `base_currency_code` `CHAR(3) NOT NULL`, `status` `VARCHAR(20) DEFAULT 'PENDING'` (`PENDING`, `PROCESSING`, `COMPLETED`, `FAILED`, `REVERSED`), `description` `VARCHAR(500)`, `value_date` `DATE NOT NULL`, `booking_date` `DATE NOT NULL`, `initiated_at` `TIMESTAMPTZ`, `completed_at` `TIMESTAMPTZ`, `failed_at` `TIMESTAMPTZ`, `failure_reason` `VARCHAR(500)`, `idempotency_key` `VARCHAR(100) NOT NULL`, `version` `BIGINT DEFAULT 0`

## 5. `openbank-party-service`
- **`parties`** (`V1__create_parties.sql`):
  - `id` `BIGSERIAL` (PK), `party_id` `UUID NOT NULL UNIQUE`, `party_type` `VARCHAR(20) NOT NULL`, `status` `VARCHAR(20) DEFAULT 'PENDING_KYC'`, `legal_name` `VARCHAR(255) NOT NULL`, `trading_name` `VARCHAR(255)`, `date_of_birth` `VARCHAR(10)`, `nationality` `VARCHAR(3)`, `tax_id` `VARCHAR(50)`, `registration_number` `VARCHAR(100)`, `email` `VARCHAR(255) NOT NULL UNIQUE`, `phone` `VARCHAR(30)`, `address_line1`/`2` `VARCHAR(255)`, `address_city` `VARCHAR(100)`, `address_postal_code` `VARCHAR(20)`, `address_country_code` `CHAR(2)`, `kyc_status` `VARCHAR(20) DEFAULT 'NOT_STARTED'`, `created_at` `TIMESTAMPTZ`, `updated_at` `TIMESTAMPTZ`
- **`party_documents`** (`V1__create_parties.sql`):
  - `id` `BIGSERIAL` (PK), `document_id` `UUID NOT NULL UNIQUE`, `party_id` `UUID NOT NULL` (FK -> `parties(party_id)`), `document_type` `VARCHAR(30) NOT NULL`, `document_number` `VARCHAR(100) NOT NULL`, `issuing_country` `CHAR(2) NOT NULL`, `expiry_date` `VARCHAR(10)`, `verified_at` `TIMESTAMPTZ`, `created_at` `TIMESTAMPTZ`

## 6. `openbank-sepa-payment` & `openbank-sepa-instant`
- **`sepa_payments`** (`V1__create_sepa_payments.sql`):
  - `id` `BIGSERIAL` (PK), `payment_id` `UUID NOT NULL UNIQUE`, `idempotency_key` `VARCHAR(128) NOT NULL UNIQUE`, `payment_type` `VARCHAR(32) NOT NULL`, `status` `VARCHAR(32) NOT NULL`, `debtor_account_id` `UUID NOT NULL`, `debtor_iban` `VARCHAR(34) NOT NULL`, `debtor_name` `VARCHAR(255) NOT NULL`, `creditor_iban` `VARCHAR(34) NOT NULL`, `creditor_name` `VARCHAR(255) NOT NULL`, `creditor_bic` `VARCHAR(11)`, `amount` `NUMERIC(20,6) NOT NULL`, `currency` `VARCHAR(3) NOT NULL`, `remittance_info` `VARCHAR(280)`, `end_to_end_id` `VARCHAR(64) NOT NULL`, `reject_reason` `VARCHAR(64)`, `reject_detail` `TEXT`, `submitted_at` `TIMESTAMPTZ`, `completed_at` `TIMESTAMPTZ`, `created_at` `TIMESTAMPTZ`, `updated_at` `TIMESTAMPTZ`
- **`sct_inst_payments`** (`V1__create_sct_inst_payments.sql`):
  - Same core payment fields (`currency` defaults to `'EUR'`), plus `execution_timeout_at` `TIMESTAMPTZ`, `settled_at` `TIMESTAMPTZ`, `recalled_at` `TIMESTAMPTZ`, `recall_reason` `VARCHAR(64)`

## 7. Compliance (`aml`, `sanctions`, `kyc`)
- **`aml_cases`** (`V1__create_aml_cases.sql`):
  - `id` `BIGSERIAL` (PK), `case_id` `UUID NOT NULL UNIQUE`, `idempotency_key` `VARCHAR(128) NOT NULL UNIQUE`, `party_id` `UUID NOT NULL`, `account_id` `UUID`, `transaction_id` `UUID`, `customer_reference` `VARCHAR(128) NOT NULL`, `screening_type` `VARCHAR(64) NOT NULL`, `risk_level` `VARCHAR(32) NOT NULL`, `status` `VARCHAR(32) NOT NULL`, `alert_code` `VARCHAR(64) NOT NULL`, `alert_detail` `TEXT`, `matched_entity` `VARCHAR(255)`, `decision_reason` `TEXT`, `assigned_analyst` `VARCHAR(128)`, `decided_by` `VARCHAR(128)`, `screened_at` `TIMESTAMPTZ NOT NULL`, `decided_at` `TIMESTAMPTZ`
- **`sanctions_checks`** (`V1__create_sanctions.sql`):
  - `id` `UUID` (PK), `idempotency_key` `VARCHAR(255) NOT NULL UNIQUE`, `entity_type` `VARCHAR(20) NOT NULL`, `name` `VARCHAR(255) NOT NULL`, `aliases` `JSONB DEFAULT '[]'`, `date_of_birth` `VARCHAR(10)`, `nationality` `CHAR(2)`, `identifiers` `JSONB DEFAULT '{}'`, `status` `VARCHAR(20) DEFAULT 'CLEAR'`, `matches` `JSONB DEFAULT '[]'`, `overall_score` `DOUBLE PRECISION DEFAULT 0.0`, `checked_lists` `JSONB DEFAULT '[]'`, `reviewed_by` `VARCHAR(100)`, `review_note` `TEXT`, `checked_at` `TIMESTAMPTZ`, `reviewed_at` `TIMESTAMPTZ`
- **`kyc_cases`** (`V1__create_kyc.sql`):
  - `id` `BIGSERIAL` (PK), `case_id` `UUID NOT NULL UNIQUE`, `party_id` `UUID NOT NULL`, `status` `VARCHAR(30) DEFAULT 'OPEN'`, `risk_level` `VARCHAR(20) DEFAULT 'MEDIUM'`, `assigned_to` `VARCHAR(100)`, `checks_json` `TEXT DEFAULT '[]'`, `notes` `TEXT`, `reviewed_by` `VARCHAR(100)`, `reviewed_at` `TIMESTAMPTZ`, `expires_at` `TIMESTAMPTZ`

## 8. Lending, Cards & PSD2 Consent
- **`loan_application`** (`V1__init_lending.sql`):
  - `id` `UUID` (PK), `party_id` `UUID NOT NULL`, `requested_amount` `NUMERIC(20,2) NOT NULL`, `currency` `CHAR(3) NOT NULL`, `nominal_annual_rate` `NUMERIC(10,6) NOT NULL`, `term_periods` `INTEGER NOT NULL`, `periods_per_year` `INTEGER DEFAULT 12`, `method` `amortization_method DEFAULT 'ANNUITY'` (`ANNUITY`, `EQUAL_PRINCIPAL`, `BULLET`), `first_due_date` `DATE NOT NULL`, `status` `application_status DEFAULT 'PROPOSED'` (`PROPOSED`, `APPROVED`, `REJECTED`, `DISBURSED`), `proposed_by` `VARCHAR(128) NOT NULL`, `decided_by` `VARCHAR(128)`, `decision_reason` `TEXT`
- **`loan`** (`V1__init_lending.sql`):
  - `id` `UUID` (PK), `application_id` `UUID NOT NULL` (FK -> `loan_application(id)`), `party_id` `UUID NOT NULL`, `principal` `NUMERIC(20,2) NOT NULL`, `currency` `CHAR(3) NOT NULL`, `nominal_annual_rate` `NUMERIC(10,6) NOT NULL`, `term_periods` `INTEGER NOT NULL`, `periods_per_year` `INTEGER DEFAULT 12`, `method` `amortization_method`, `first_due_date` `DATE NOT NULL`, `status` `loan_status DEFAULT 'ACTIVE'`, `disbursed_at` `TIMESTAMPTZ`, `version` `BIGINT DEFAULT 0`
- **`cards`** (`V1__create_cards.sql`, `V10__card_delegation_grant_link.sql`):
  - `id` `UUID` (PK), `idempotency_key` `VARCHAR(255) NOT NULL UNIQUE`, `party_id` `UUID NOT NULL`, `account_id` `UUID NOT NULL`, `product_code` `VARCHAR(50) NOT NULL`, `card_type` `VARCHAR(20) NOT NULL`, `network` `VARCHAR(20) NOT NULL`, `masked_pan` `VARCHAR(25) NOT NULL`, `cardholder_name` `VARCHAR(100) NOT NULL`, `embossed_name` `VARCHAR(26) NOT NULL`, `expiry_date` `DATE NOT NULL`, `status` `VARCHAR(20) DEFAULT 'PENDING'`, `daily_limit_minor_units` `BIGINT DEFAULT 500000`, `monthly_limit_minor_units` `BIGINT DEFAULT 5000000`, `currency` `CHAR(3) DEFAULT 'CZK'`, `delegation_grant_id` `UUID`
- **`consents`** (`V1__init_consent.sql`):
  - `id` `UUID` (PK), `party_id` `UUID NOT NULL`, `grantee_id` `VARCHAR(255) NOT NULL`, `grantee_type` `VARCHAR(50) NOT NULL`, `grantee_name` `VARCHAR(255) NOT NULL`, `status` `VARCHAR(50) DEFAULT 'PENDING_SCA'`, `valid_from` `TIMESTAMPTZ NOT NULL`, `valid_to` `TIMESTAMPTZ NOT NULL` (`valid_to > valid_from`), `sca_session_id` `UUID`, `redirect_uri` `TEXT`, `tpp_transaction_id` `VARCHAR(255)`, `revoked_at` `TIMESTAMPTZ`, `revoked_reason` `TEXT`
  - Child tables: `consent_scopes(consent_id, scope)`, `consent_accounts(consent_id, iban)`
