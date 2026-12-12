import { expect, test } from '@fixtures/uiFixture.js';

test.describe('Core Banking (PartiesPage, AccountsPage, TransactionsPage, OnboardingPage) @live', () => {
  test('navigates Parties list and Party detail view', async ({ page, partiesPage }) => {
    await partiesPage.open();
    await expect(partiesPage.heading).toBeVisible();
    await expect(partiesPage.table).toBeVisible({ timeout: 15000 });
    await expect(partiesPage.viewLinks.first()).toBeVisible();

    await partiesPage.openFirstPartyDetail();
    await expect(page).toHaveURL(/\/parties\/[0-9a-f-]+/i);
    await expect(partiesPage.partyDetailsLabel).toBeVisible({ timeout: 15000 });
    await expect(partiesPage.copyCustomerIdButton).toBeVisible();
  });

  test('renders Accounts, Transactions, and Onboarding pages', async ({
    accountsPage,
    transactionsPage,
    onboardingPage,
  }) => {
    await accountsPage.open();
    await expect(accountsPage.ibanSearchInput).toBeVisible();

    await transactionsPage.open();
    await expect(transactionsPage.heading).toBeVisible();
    await expect(transactionsPage.ibanFilterInput).toBeVisible();
    await expect(transactionsPage.bbanFilterInput).toBeVisible();
    await expect(transactionsPage.searchTransactionsButton).toBeVisible();

    await onboardingPage.open();
    await expect(onboardingPage.heading).toBeVisible();
    await expect(onboardingPage.stageFiltersGroup).toBeVisible({ timeout: 15000 });
    await expect(onboardingPage.table).toBeVisible();
  });
});
