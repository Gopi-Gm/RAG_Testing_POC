import { test as base } from '@playwright/test';
import { LoginPage } from '@pages/LoginPage.js';
import { PrivacyPage } from '@pages/PrivacyPage.js';
import { DashboardPage } from '@pages/DashboardPage.js';
import { AccountsPage } from '@pages/AccountsPage.js';
import { PartiesPage } from '@pages/PartiesPage.js';
import { OnboardingPage } from '@pages/OnboardingPage.js';
import { TransactionsPage } from '@pages/TransactionsPage.js';
import { InfrastructurePage } from '@pages/InfrastructurePage.js';
import { PaymentsPage } from '@pages/PaymentsPage.js';
import { CompliancePage } from '@pages/CompliancePage.js';
import { GovernancePage } from '@pages/GovernancePage.js';
import { OperationsPage } from '@pages/OperationsPage.js';

export type UiFixtures = {
  loginPage: LoginPage;
  privacyPage: PrivacyPage;
  dashboardPage: DashboardPage;
  accountsPage: AccountsPage;
  partiesPage: PartiesPage;
  onboardingPage: OnboardingPage;
  transactionsPage: TransactionsPage;
  infrastructurePage: InfrastructurePage;
  paymentsPage: PaymentsPage;
  compliancePage: CompliancePage;
  governancePage: GovernancePage;
  operationsPage: OperationsPage;
};

export const test = base.extend<UiFixtures>({
  loginPage: async ({ page }, use) => {
    await use(new LoginPage(page));
  },
  privacyPage: async ({ page }, use) => {
    await use(new PrivacyPage(page));
  },
  dashboardPage: async ({ page }, use) => {
    await use(new DashboardPage(page));
  },
  accountsPage: async ({ page }, use) => {
    await use(new AccountsPage(page));
  },
  partiesPage: async ({ page }, use) => {
    await use(new PartiesPage(page));
  },
  onboardingPage: async ({ page }, use) => {
    await use(new OnboardingPage(page));
  },
  transactionsPage: async ({ page }, use) => {
    await use(new TransactionsPage(page));
  },
  infrastructurePage: async ({ page }, use) => {
    await use(new InfrastructurePage(page));
  },
  paymentsPage: async ({ page }, use) => {
    await use(new PaymentsPage(page));
  },
  compliancePage: async ({ page }, use) => {
    await use(new CompliancePage(page));
  },
  governancePage: async ({ page }, use) => {
    await use(new GovernancePage(page));
  },
  operationsPage: async ({ page }, use) => {
    await use(new OperationsPage(page));
  },
});

export { expect } from '@playwright/test';
