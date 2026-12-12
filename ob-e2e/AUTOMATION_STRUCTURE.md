# OpenBank Admin Portal (`ob-e2e`) Test Automation Framework Structure

## Overview
This repository contains a production-ready UI test automation framework for the **OpenBank Admin Portal (`openbank-admin-ui`)** (`https://admin.open-bank.tech/auth/login`). The framework is engineered using **Playwright with TypeScript**, implementing the **Page Object Model (POM)** pattern and custom dependency-injection fixtures (`UiFixtures`).

---

## Directory & File Structure

```text
ob-e2e/
├── .github/
│   └── workflows/
│       └── playwright.yml                  # GitHub Actions CI workflow
├── constants/
│   ├── routes.ts                           # Centralized portal URL paths (ROUTES)
│   └── users.ts                            # Operator role profiles (OPERATOR_USERS)
├── docs/
│   ├── Framework-Step-By-Step.md           # Step-by-step framework construction guide
│   └── test-cases.md                       # Detailed Web UI test case specifications
├── fixtures/
│   └── uiFixture.ts                        # Custom Playwright fixture injecting all POMs
├── pages/                                  # Page Object Model (POM) classes
│   ├── BasePage.ts                         # Abstract base: shell, quick search, theme, sign-out
│   ├── LoginPage.ts                        # /auth/login & Keycloak SSO login
│   ├── PrivacyPage.ts                      # /privacy data-handling notice
│   ├── DashboardPage.ts                    # /dashboard overview & metrics
│   ├── AccountsPage.ts                     # /accounts & /accounts/new
│   ├── PartiesPage.ts                      # /parties list & /parties/[id] detail
│   ├── OnboardingPage.ts                   # /onboarding funnel & records
│   ├── TransactionsPage.ts                 # /transactions ledger & filters
│   ├── InfrastructurePage.ts               # /infrastructure status & GitOps inventory
│   ├── PaymentsPage.ts                     # /payments, /sepa-instant, /swift, /treasury/*
│   ├── CompliancePage.ts                   # /aml, /sanctions, /kyc, AI insights
│   ├── GovernancePage.ts                   # /security, /system/tests, /services, /docs/adr, /audit
│   └── OperationsPage.ts                   # /day-end, /approvals, /cards, /lending, /ledger, etc.
├── prompts/
│   ├── testplan.md                         # Master test plan & test case matrix
│   └── utilitis_prompt.md                  # Utility generation guidelines
├── reports/                                # Generated HTML report & results.xml
├── test-results/                           # Failure traces, screenshots & videos
├── testdata/
│   └── users.json                          # Role capability matrix
├── tests/
│   └── web/
│       └── live-admin-portal.spec.ts       # Live UI E2E suite for admin.open-bank.tech
├── utils/
│   ├── dataGenerator.ts                    # RandomDataUtil (Faker.js generators)
│   ├── DataReader.ts                       # DataProvider (JSON, CSV, Excel readers)
│   └── helper.ts                           # Helper (formatting/parsing utilities)
├── .env                                    # Local active environment variables (gitignored)
├── .env.example                            # Environment template
├── .gitignore                              # Exclusions (node_modules, .env, reports, test-results)
├── package.json                            # NPM scripts and dependencies
├── playwright-mcp-context.md               # Playwright MCP coding conventions
├── playwright.config.ts                    # Production Playwright runner configuration
├── README.md                               # Quickstart & framework overview
└── tsconfig.json                           # Strict TypeScript config & @path aliases
```
