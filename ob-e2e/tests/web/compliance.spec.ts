import { expect, test } from '@fixtures/uiFixture.js';

test.describe('Compliance & Sanctions (CompliancePage) @live', () => {
  test('renders Sanctions Screening page with summary metrics', async ({ page, compliancePage }) => {
    await compliancePage.openSanctions();
    await expect(page).toHaveURL(/\/sanctions/);
    await expect(compliancePage.sanctionsHeading).toBeVisible({ timeout: 15000 });
    await expect(compliancePage.totalChecksText).toBeVisible();
  });

  test('enforces RBAC access boundary on AML and KYC routes', async ({ page, compliancePage }) => {
    await compliancePage.openAml();
    await expect(page).toHaveURL(/\/auth\/forbidden/, { timeout: 15000 });
    await expect(compliancePage.forbiddenHeading).toBeVisible();

    await compliancePage.openKyc();
    await expect(page).toHaveURL(/\/auth\/forbidden/, { timeout: 15000 });
    await expect(compliancePage.forbiddenHeading).toBeVisible();
  });
});
