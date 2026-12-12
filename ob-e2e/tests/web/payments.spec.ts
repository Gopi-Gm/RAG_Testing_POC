import { expect, test } from '@fixtures/uiFixture.js';

test.describe('Payments (PaymentsPage) @live', () => {
  test('renders Payments page with rail filters', async ({ page, paymentsPage }) => {
    await paymentsPage.openPayments();
    await expect(page).toHaveURL(/\/payments/);
    await expect(paymentsPage.heading).toBeVisible({ timeout: 15000 });
    await expect(paymentsPage.refreshButton).toBeVisible();
    await expect(paymentsPage.allScopeButton).toBeVisible();
    await expect(paymentsPage.sepaScopeButton).toBeVisible();
  });
});
