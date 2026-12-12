import { expect, test } from '@fixtures/uiFixture.js';

test.describe('Dashboard & Infrastructure (DashboardPage, InfrastructurePage) @live', () => {
  test('renders Dashboard with platform key metrics and group health @smoke', async ({
    dashboardPage,
  }) => {
    await dashboardPage.open();
    await expect(dashboardPage.workspaceHeading).toBeVisible();
    await expect(dashboardPage.workQueuesRegion).toBeVisible();
    await expect(dashboardPage.platformMetricsRegion).toBeVisible({ timeout: 15000 });
    await expect(dashboardPage.healthByGroupRegion).toBeVisible();
  });

  test('navigates to Infrastructure via Quick Search and toggles theme', async ({
    page,
    dashboardPage,
    infrastructurePage,
  }) => {
    await dashboardPage.open();
    await dashboardPage.searchAndNavigate('Infrastructure');
    await expect(page).toHaveURL(/\/infrastructure/);
    await expect(infrastructurePage.heading).toBeVisible();
    await expect(infrastructurePage.statusSummary).toBeVisible({ timeout: 15000 });
    await expect(infrastructurePage.gitopsRegion).toBeVisible();

    await infrastructurePage.toggleTheme();
    await expect(infrastructurePage.lightThemeButton).toHaveAttribute('aria-pressed', 'true');
  });
});
