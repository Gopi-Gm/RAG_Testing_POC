# Services & Bounded Contexts (`openbank-*`)

OpenBank comprises ~74 deployable modules (Kotlin/Quarkus microservices, AI agents, BFFs, and UIs). Each domain service owns its own Postgres database (ADR-0009) and communicates via synchronous REST or asynchronous Kafka events.

## 1. Bounded Contexts

| Context | Modules | Notes |
|---|---|---|
| **Ledger & Balances (Money Core)** | `openbank-ledger-service`, `openbank-balance-service`, `openbank-transaction-service`, `openbank-account-service` | Golden source double-entry ledger, multi-currency pockets, IBANs, posting/saga |
| **Party & Identity** | `openbank-party-service`, `openbank-pid-service`, `openbank-sca-service`, `openbank-consent-service` | Master party data, GDPR `PARTY_ERASED`, EUDI/PID (OpenID4VP/4VCI), SCA, consent |
| **Onboarding & FinCrime** | `openbank-onboarding-service`, `openbank-kyc-service`, `openbank-kyb-service`, `openbank-aml-service`, `openbank-sanctions-service`, `openbank-fraud-service` | Funnel projection, four-eyes KYC/KYB, `pg_trgm` sanctions screening, ONNX shadow fraud scoring |
| **Payment Rails & Clearing** | `openbank-sepa-payment`, `openbank-sepa-instant`, `openbank-domestic-payment`, `openbank-swift-service`, `openbank-sdd-service`, `openbank-standing-order-service`, `openbank-clearing-service`, `openbank-settlement-service`, `openbank-clearing-simulator`, `openbank-fx-service`, `openbank-vop-service` | ISO 20022 pipelines, Temporal payment workflows, Verification of Payee (VoP), FX |
| **Cards & Disputes** | `openbank-card-issuance-service`, `openbank-card-processing-service`, `openbank-dispute-service` | Scheme-agnostic card processing, PAN vault (OpenBao Transit), chargebacks |
| **Products & Servicing** | `openbank-product-catalog`, `openbank-products`, `openbank-interest-service`, `openbank-lending-service`, `openbank-statement-service`, `openbank-billing-service` | Catalog kernel, interest + withholding tax, lending, camt.053/MT940/PDF statements |
| **Treasury, Risk & Markets** | `openbank-treasury-service`, `openbank-risk-engine`, `openbank-markets`, `openbank-wealth-service`, `openbank-pension-service`, `openbank-pension-fund-service` | Treasury deals, GL posting, nostro, ALM/risk snapshots, wealth & pensions |
| **Open Banking (PSD2 / XS2A)** | `openbank-psd2-service`, `openbank-tpp-registry-service`, `openbank-developer-portal` | Berlin Group NextGenPSD2 + Czech ČOBS profile, TPP sandbox |
| **Regulatory Reporting** | `openbank-anacredit-service`, `openbank-finrep-service`, `openbank-tax-reporting-service` | AnaCredit, FINREP/COREP, tax reporting |
| **Engagement & Growth** | `openbank-engagement-service`, `openbank-campaign-service`, `openbank-loyalty-service`, `openbank-referral-service`, `openbank-incentive-service` | Decision-graph campaign journeys on Temporal, gamification |
| **Edges, Gateways & UI** | `openbank-admin-ui`, `openbank-customer-edge`, `openbank-api-gateway`, `openbank-document-service`, `openbank-document-renderer`, `openbank-notification-service`, `openbank-communication-service` | Next.js operator console, mobile BFF, Kong gateway, docs & notifications |
| **AI Agents & Auditors** | `openbank-agent-service`, `openbank-copilot-service`, `openbank-mcp-service`, `openbank-context-service`, `openbank-case-coordinator-agent`, `openbank-devops-agent`, `openbank-finops-agent`, `openbank-flaky-test-hunter`, `openbank-docs-truth-agent`, `openbank-governance-auditor`, `openbank-authz-policy-auditor`, `openbank-control-liveness-sentinel`, `openbank-regulatory-obligations-watcher`, `openbank-release-steward`, `openbank-security-scanner` | Policy-gated MCP tools, customer LLM copilot, autonomous ops/governance auditors |
| **Platform, Data & Clients** | `openbank-audit-service`, `openbank-analytics-sink`, `openbank-ap2-service`, `openbank-delegation-service`, `openbank-fetch-broker`, `openbank-legal-process-service`, `openbank-simulation`, `openbank-client-account`, `openbank-client-product-catalog`, `openbank-client-transaction` | Hash-chained audit, ClickHouse analytics sink, DST simulation, generated clients |

## 2. Shared Libraries (`openbank-libs*`)

- `openbank-libs` / `openbank-libs-domain` — Pure domain primitives (`Money`, IBAN, shared value objects).
- `openbank-libs-runtime` — Outbox base entity, idempotency, `NulByteGuards`, `GenericExceptionMapper`, API-version filter, authz.
- `openbank-libs-testing` — Shared test harnesses and Testcontainers helpers.
- `openbank-libs-temporal` — Temporal workflow/activity helpers.
- `openbank-libs-detekt-rules` — Custom static analysis rules enforced in CI.
- Domain-specific libs: `openbank-libs-finance`, `openbank-libs-fincrime`, `openbank-libs-iso20022`, `openbank-libs-legal`, `openbank-libs-lending`, `openbank-libs-market`, `openbank-libs-restriction`.
- `openbank-libs/governance/rules.yaml` — Authoritative machine-readable governance rules (including `money_path_services` list).
