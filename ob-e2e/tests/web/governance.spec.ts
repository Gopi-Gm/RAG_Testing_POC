import { expect, test } from '@fixtures/uiFixture.js';

test.describe('Governance, Docs & Audit (GovernancePage) @live', () => {
  test('renders Security, Test Intelligence, Services, and ADR Docs pages', async ({
    governancePage,
  }) => {
    await governancePage.openSecurity();
    await expect(governancePage.securityHeading).toBeVisible({ timeout: 15000 });

    await governancePage.openSystemTests();
    await expect(governancePage.systemTestsHeading).toBeVisible({ timeout: 15000 });
    await expect(governancePage.componentMatrixHeading).toBeVisible({ timeout: 15000 });

    await governancePage.openServices();
    await expect(governancePage.servicesHeading).toBeVisible({ timeout: 15000 });

    await governancePage.openDocsAdr();
    await expect(governancePage.adrHeading).toBeVisible({ timeout: 15000 });
  });

  test('enforces RBAC access boundary on Audit route', async ({ page, governancePage }) => {
    await governancePage.openAudit();
    await expect(page).toHaveURL(/\/auth\/forbidden/, { timeout: 15000 });
    await expect(governancePage.forbiddenHeading).toBeVisible();
  });
});
