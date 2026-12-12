# Architecture & Backend Patterns

## 1. Hexagonal Service Layout (ADR-0002)

Every `openbank-*-service` enforces an inward-pointing dependency rule (CI-checked):
```text
<service>/
├── src/main/kotlin/com/openbank/<svc>/
│   ├── domain/                  # Pure Kotlin entities, value objects, domain events (ZERO Quarkus/JPA imports)
│   ├── application/
│   │   ├── port/in/             # Use-case interfaces (commands & queries)
│   │   ├── port/out/            # Repository & event-publisher interfaces
│   │   └── usecase/             # Use-case implementations (orchestration)
│   └── infrastructure/
│       ├── rest/                # JAX-RS resources, DTOs, exception mappers (drives port/in)
│       ├── persistence/         # Panache entities & repositories (implements port/out)
│       └── kafka/ | messaging/  # Transactional-outbox publishers & Kafka consumers (implements port/out)
├── src/main/resources/
│   ├── application.yaml         # Quarkus config
│   └── db/migration/V*.sql      # Flyway migrations (one Postgres DB per service, ADR-0009)
├── openapi.yaml                 # Service OpenAPI 3.1 contract
├── build.gradle.kts
├── Dockerfile                   # Uses fast-jar (-Dquarkus.package.jar.type=fast-jar)
└── version.txt                  # Managed by release-please (never hand-edit)
```

## 2. Cross-Cutting Runtime Patterns

- **Transactional Outbox over Kafka (ADR-0003, ADR-0013)**: State changes and outbox rows are committed in the **same Postgres transaction**, then relayed to Kafka at-least-once. Note: `openbank.outbox.dispatch-enabled` defaults to `false` and must be `true` in `application.yaml` for outbox-enabled services.
- **Durable Workflows via Temporal (ADR-0101, ADR-0120)**: Used in ~20 modules (payments, FX, statements, lending, settlement, KYB, campaigns, pensions) for long-running sagas and retries.
- **API Contracts & Pact**:
  - OpenAPI 3.1 design-first specs live in `openbank-contracts/<service>/` and per-service `openapi.yaml`.
  - Release version (`version.txt`) and API contract version (`openapi.yaml:info.version`, major == `/api/v{N}`) are independent axes (ADR-0048).
  - Consumer-driven contract tests live in `pacts/`.
- **Database Migrations**:
  - Flyway SQL migrations live in `<service>/src/main/resources/db/migration/`.
  - Schema changes require a Flyway migration and rollback note.

## 3. Infrastructure & Local Stack (`openbank-infra/`)

- `openbank-infra/docker-compose.yml` & `openbank-infra/Makefile`:
  - `make up-infra` starts Postgres, Kafka, Apicurio, Keycloak, OpenBao (Vault), Valkey, OPA, and observability (OTel, Grafana, Prometheus, Loki, Tempo, Pyroscope).
  - `make up-all` builds and starts application services + `openbank-admin-ui`.
- `openbank-infra/gitops/`, `openbank-infra/k8s/`, `openbank-infra/aws/`: Kubernetes / ArgoCD GitOps manifests and OpenTofu IaC for the EKS sandbox (`open-bank.tech`).
- `openbank-infra/opa/`: Open Policy Agent policies enforced at BFFs and MCP tools.
