# API Contracts & JSON Request/Response Schemas

Verified directly from Kotlin REST DTOs (`AccountDtos.kt`, `SepaPaymentDtos.kt`), REST resources, and Next.js BFF handlers.

## 1. Standard Headers & Error Semantics
- **`Authorization: Bearer <jwt>`**: Required on all endpoints (Keycloak OIDC; no `@PermitAll` on money-path reads).
- **`Idempotency-Key: <string>`**: Required on mutating `POST` endpoints (e.g., `/api/v1/sepa-payments`). Missing/blank returns `400`; same key + different body returns `409 IDEMPOTENCY_KEY_REUSED`; concurrent in-flight returns `409 IDEMPOTENCY_REQUEST_IN_PROGRESS`; completed replay returns original status + `X-Idempotency-Replayed: true`.
- **`X-Customer-Party-Id: <uuid>`**: Sent by `openbank-customer-edge` for customer-scoped reads; non-owners receive `404` (never `403`, preventing account-existence enumeration).

## 2. Accounts API (`openbank-account-service`: `/api/v1/accounts`)

- **Open Account Request (`OpenAccountRequest`)**:
  ```json
  {
    "partyId": "UUID (required)",
    "productId": "UUID (required)",
    "accountType": "CURRENT | SAVINGS | NOSTRO | GL_ASSET | GL_LIABILITY | GL_INCOME | GL_EXPENSE",
    "currencyCode": "string (ISO-4217 3-char, e.g. CZK, EUR)",
    "legalName": "string (required for ADR-0032 sanctions screening)",
    "termsVersion": "string? (required for TERM_DEPOSIT)",
    "termsUrl": "string?",
    "termsEffectiveFrom": "LocalDate?",
    "passportGrantId": "UUID?"
  }
  ```
- **Account Response (`AccountResponse`)**:
  - `id` (`UUID`), `accountNumber` (`string`), `accountType` (`AccountType`), `partyId` (`UUID`), `productId` (`UUID`), `currencyCode` (`string`), `status` (`AccountStatus`), `openedAt` (`Instant`), `closedAt` (`Instant?`), `goalName` (`string?`), `goalTargetMinorUnits` (`Long?`), `goalTargetDate` (`LocalDate?`), `nickname` (`string?`), `termsVersion` (`string?`), `termsUrl` (`string?`), `termsEffectiveFrom` (`LocalDate?`), `productRevision` (`ProductRevisionPinResponse?`: `offeringId`, `productCode`, `revisionId`, `revisionNumber`, `contentHash?`, `irRevisionHash?`, `irVersion?`, `pinnedAt`), `bookingContext` (`AccountBookingContext?`), `standing` (`AccountStandingResponse`: `{ "mayDebit": boolean, "mayCredit": boolean, "reason": StandingReason? }`).
- **Other Account DTOs**:
  - `FreezeAccountRequest`: `{ "reason": "string" }`
  - `CloseAccountRequest`: `{ "reason": "string?" }`
  - `AddPocketRequest`: `{ "currencyCode": "string" }` -> `PocketResponse`: `{ id, accountId, currencyCode, isPrimary, status, openedAt, closedAt }`
  - `SavingsGoalRequest`: `{ "name": "string", "targetMinorUnits": 10000, "targetDate": "LocalDate?" }`
  - `RenameAccountRequest`: `{ "nickname": "string?" }`
  - `AccountBalanceResponse`: `{ accountId, availableBalance, currentBalance, reservedBalance, pendingBalance, currencyCode, ... }`

## 3. SEPA Payments API (`openbank-sepa-payment`: `/api/v1/sepa-payments`)

- **Create SEPA Payment (`CreateSepaPaymentRequest`)**:
  ```json
  {
    "type": "SepaPaymentType string (e.g. SCT)",
    "debtorAccountId": "UUID",
    "debtorIban": "string",
    "debtorName": "string",
    "creditorIban": "string",
    "creditorName": "string",
    "creditorBic": "string?",
    "amount": "BigDecimal",
    "currency": "EUR (SCT is euro-only; non-EUR returns 400 CURRENCY_NOT_ALLOWED)",
    "remittanceInfo": "string?",
    "endToEndId": "string?",
    "initiationOrigin": {
      "channel": "string?",
      "proposalId": "UUID?",
      "mcpClientId": "string?",
      "mandateId": "UUID?",
      "mandateRevision": "Long?"
    }
  }
  ```
  Note: `initiationOrigin` is accepted **only** from `service-account-openbank-edge`; any other caller providing it receives `403`.
- **SEPA Payment Response (`SepaPaymentResponse`)**:
  - `id` (`UUID`), `idempotencyKey` (`string`), `type` (`SepaPaymentType`), `status` (`SepaPaymentStatus`), `debtorAccountId` (`UUID`), `debtorIban` (`string`), `debtorName` (`string`), `creditorIban` (`string`), `creditorName` (`string`), `creditorBic` (`string?`), `amount` (`BigDecimal`), `currency` (`string`), `remittanceInfo` (`string?`), `endToEndId` (`string`), `rejectReason` (`SepaRejectReason?`), `rejectDetail` (`string?`), `submittedAt` (`Instant?`), `completedAt` (`Instant?`), `createdAt` (`Instant`), `updatedAt` (`Instant`).
- **Transition Status (`TransitionSepaPaymentStatusRequest`)**:
  - `{ "targetStatus": "string", "rejectReason": "string?", "rejectDetail": "string?" }`

## 4. Next.js BFF Routes (`openbank-admin-ui/src/app/api/`)
- **`/api/sepa-payments`** (`GET`, `POST`): Session-gated via `auth()`; attaches `Bearer ${session.user.accessToken}` and `Idempotency-Key` (defaults to `crypto.randomUUID()` if omitted); forwards to `${SEPA_SERVICE_URL}/api/v1/sepa-payments` with 8s timeout; returns `401` if unauthenticated, `502` on upstream/network failure.
- **`/api/sanctions/screen`** (`POST`): Forwards to `openbank-sanctions-service` **`/api/v3/sanctions/screen`** (not v1, which rejects `CZ_TERRORISTS` with `400`) with a 15s timeout.
