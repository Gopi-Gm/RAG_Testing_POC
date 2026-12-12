# Governance, CI Gates & Engineering Pitfalls

## 1. Governance & Release Rules (`openbank-libs/governance/rules.yaml`)

- **PRs & Commits**: No direct commits to `main`. Branch `<type>/<scope>-<summary>`, squash-merge via PR, sign commits (`git commit -s -S`), link issues (`Closes #<n>` / `Refs #<n>`).
  - Format: `<type>(<scope>): <imperative summary>` (`type` in `feat|fix|perf|refactor|docs|test|chore|build|ci|security`; `scope` = service without `openbank-` prefix, e.g., `ledger`, `sepa-payment`).
- **Automated Versioning (`release-please`)**: Releases occur only when commit `type` is `feat`/`fix`/`perf`/`security` (or breaking) **and** a file under `<service>/` outside `exclude-paths` (`src/test`, `e2e`) is touched. Never hand-edit `version.txt`, `CHANGELOG.md`, or derived catalog/coverage/governance manifests.
- **API & DB Changes**:
  - API change -> update `openapi.yaml` + contract tests.
  - DB change -> Flyway migration + rollback note.
- **Money-Path Services**: 28 services in `rules.yaml: money_path_services` require threat models (`docs/threat-models/<service>.md`) and higher coverage floors.
- **CI Gates**: `.github/gates/gates.yaml` declares ~320 gates; CI builds are path-scoped.

## 2. Build & Verification Commands

```bash
./gradlew :<module>:build                          # Build/test one service
./gradlew detekt ktlintCheck koverVerify build     # Local pre-PR gate
./gradlew :<module>:quarkusBuild                   # Validates ArC/CDI wiring
```
- **Gradle note**: Gradle stops at the first failing task (`test` runs before `ktlintCheck`), so re-run `ktlintCheck detekt` separately after fixing a test failure. After changing an interface, run `:<svc>:build --rerun-tasks` to catch stale test stubs. Never clear `~/.gradle/caches/build-cache-1` or `pkill` Gradle daemons on a shared host.

## 3. High-Frequency Engineering Pitfalls (`CLAUDE.md`)

- **`@ConfigProperty` optional fields**: Use `Optional<String>`, never plain `String` with `defaultValue = ""` (causes `SRCFG00014` at boot; tests then report `SKIPPED` instead of failing).
- **Nullable JAX-RS parameters**: `@QueryParam` / `@HeaderParam` must be nullable (`String?`) + `requireNotNull(x)` (otherwise JAX-RS null injection throws NPE at offset 0 -> HTTP 500 instead of 400).
- **Explicit `@Column(name = ...)`**: Most services do not enable snake_case naming strategy; multi-word Kotlin properties without `@Column(name = "snake_case")` fail at runtime with SQL `42703`.
- **Panache `persist()` vs `merge()`**: Application-assigned `@Id` entities fail updates with duplicate-key errors on `persist()`; use `Panache.getSession().flatMap { it.merge(entity) }`.
- **Panache reactive `@QuarkusTest`**: Calling `Panache.withTransaction` directly on a bare test thread throws `No current Vertx context found`; drive via HTTP (RestAssured) and verify with JDBC.
- **Kotlin annotation binding**: A top-level function between `@Path("/...")` and `class Endpoint` steals `@Path`, leaving the route unregistered (HTTP 404).
- **Outbox dispatch**: `openbank.outbox.dispatch-enabled` defaults to `false`; set `true` in `application.yaml`.
- **Duplicate YAML keys**: SmallRye/SnakeYAML silently keep only the last key; CI enforces uniqueness (`check-duplicate-yaml-keys.sh`).
- **JUnit5 `runBlocking`**: `fun foo() = runBlocking { }` infers non-`Unit` and is silently skipped; write `fun foo(): Unit = runBlocking { }`.
- **Fast-jar only**: Dockerfiles require `-Dquarkus.package.jar.type=fast-jar` (`quarkus-app/`), never uber-jar.
