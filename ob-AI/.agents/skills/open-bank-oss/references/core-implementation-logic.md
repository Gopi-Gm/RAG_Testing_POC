# Core Kotlin & TypeScript Implementation Logic

Verified implementation patterns from `AccountResource.kt`, `SepaPaymentResource.kt`, and `openbank-admin-ui` BFF routes.

## 1. Kotlin / Quarkus REST Resource Logic (`SepaPaymentResource.kt` & `AccountResource.kt`)

### Idempotent Mutation Pattern (`SepaPaymentResource.createPayment`)
1. **Nullable header guard**: `@HeaderParam("Idempotency-Key") idempotencyKey: String?` followed by `require(!idempotencyKey.isNullOrBlank()) { "Idempotency-Key header is required" }` (maps `IllegalArgumentException` -> `400`, avoiding Kotlin null-intrinsic `500`).
2. **Pre-reservation domain validation**:
   - `Money.parseInbound(amount, currency)` + `SctSchemeRules.requireSchemeCurrency(...)` runs **before** reserving the idempotency key so invalid amounts (`AMOUNT_SCALE_EXCEEDED`) or non-EUR currencies (`CURRENCY_NOT_ALLOWED`) return `400` without leaving an idempotency record or outbox event.
   - `initiationOrigin` is validated against `CUSTOMER_EDGE = "service-account-openbank-edge"` (`403` otherwise) before reservation.
3. **Atomic key reservation**:
   - Scope: `IdempotencyScope("sepa-payment", identity.principal.name)`
   - Fingerprint: `RequestFingerprints.of(objectMapper, "POST", "/api/v1/sepa-payments", request)`
   - `idempotencyStore.reserve(scope, idempotencyKey, requestHash, DEFAULT_IN_FLIGHT_TTL_SECONDS)`:
     - `ReserveResult.Replay` -> return stored status/body with `X-Idempotency-Replayed: true`.
     - `ReserveResult.Mismatch` -> throw `IdempotencyKeyReusedException()` (`409`).
     - `ReserveResult.InFlight` -> throw `IdempotencyRequestInProgressException()` (`409`).

### Coroutine Auth & IDOR Ownership Guard (`AccountResource`)
- **Identity in `suspend` functions**: Inject CDI request-scoped `SecurityIdentity` (`@Inject lateinit var identity: SecurityIdentity`) instead of JAX-RS `@Context SecurityContext`, because `smallrye-context-propagation` carries `SecurityIdentity` across coroutine dispatches.
- **Customer-mediated IDOR guard (`ownershipRefusal`)**: When `customer-edge` proxies a customer read with `X-Customer-Party-Id`, the resource verifies the account belongs to that `partyId`; non-owners receive `404` (never `403`) so callers cannot enumerate account IDs.

## 2. Next.js BFF Route Logic (`openbank-admin-ui/src/app/api/`)

### Standard BFF Proxy (`sepa-payments/route.ts`)
- `export const dynamic = 'force-dynamic'` (disables Next.js static caching).
- `const session = await auth()` -> returns `401 { error: 'Unauthorized' }` if `!session?.user?.accessToken`.
- Forwards to cluster-internal service URL (e.g., `http://sepa-payment.payments.svc:8115`) with `Authorization: Bearer <token>`, `cache: 'no-store'`, and `AbortSignal.timeout(8000)`.
- `POST` injects `Idempotency-Key: req.headers.get('Idempotency-Key') || crypto.randomUUID()`.
- Catches upstream/network errors and returns generic `502 { error: 'An internal error occurred' }` (never leaks internal hostnames/ports to the browser).

### Sanctions BFF Proxy (`sanctions/screen/route.ts`)
- Calls `forwardToSanctionsService('/api/v3/sanctions/screen', 'POST', body, 15_000)`—targets `/api/v3/sanctions/screen` specifically because `/api/v1/sanctions/screen` returns `400` when the `CZ_TERRORISTS` national list is selected.
