import { expect, test } from '@fixtures/uiFixture.js';

test.describe('Operations & Settings (OperationsPage) @live', () => {
  test('renders Settings page and profile details', async ({ operationsPage }) => {
    await operationsPage.openSettings();
    await expect(operationsPage.settingsHeading).toBeVisible({ timeout: 15000 });
    await expect(operationsPage.profileTabPanel.getByText('Demo OpenBank')).toBeVisible();
  });

  test('enforces RBAC access boundary on Approvals route', async ({ page, operationsPage }) => {
    await operationsPage.openApprovals();
    await expect(page).toHaveURL(/\/auth\/forbidden/, { timeout: 15000 });
    await expect(operationsPage.forbiddenHeading).toBeVisible();
  });
});
