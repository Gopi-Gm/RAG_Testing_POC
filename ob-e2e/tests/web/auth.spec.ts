import { expect, test } from '@fixtures/uiFixture.js';

test.use({ storageState: { cookies: [], origins: [] } });

test.describe('Auth & Privacy Flows (LoginPage, PrivacyPage) @live @auth', () => {
  test('redirects unauthenticated root / to /auth/login?callbackUrl=%2F @smoke', async ({
    page,
    loginPage,
  }) => {
    await loginPage.clearSession();
    await page.goto('/');

    await expect(page).toHaveURL(/\/auth\/login\?callbackUrl=%2F/);
    await expect(loginPage.keycloakSsoButton).toBeVisible();
  });

  test('switches login page between English and Czech', async ({ page, loginPage }) => {
    await loginPage.open();
    await page.waitForLoadState('networkidle');
    await expect(page.getByRole('heading', { level: 2, name: 'Welcome back' })).toBeVisible();

    await loginPage.czechToggleButton.click();
    await expect(page.getByRole('heading', { level: 2, name: 'Vítejte zpět' })).toBeVisible();

    await loginPage.englishToggleButton.click();
    await expect(page.getByRole('heading', { level: 2, name: 'Welcome back' })).toBeVisible();
  });

  test('renders /privacy with data journey and links back to /auth/login', async ({
    page,
    loginPage,
    privacyPage,
  }) => {
    await loginPage.open();
    await loginPage.privacyLink.click();

    await expect(page).toHaveURL(/\/privacy/);
    await expect(privacyPage.privacyHeading).toBeVisible();
    await expect(privacyPage.dataJourneyHeading).toBeVisible();
    await expect(privacyPage.contactsHeading).toBeVisible();

    await privacyPage.backToSignInLink.click();
    await expect(page).toHaveURL(/\/auth\/login/);
  });

  test('shows invalid credentials error on Keycloak SSO form', async ({ page, loginPage }) => {
    await loginPage.open();
    await loginPage.loginWithKeycloakSso('operator@openbank.local', 'operator-test-pass');

    await expect(page).toHaveURL(/kc\.open-bank\.tech/);
    await expect(loginPage.usernameInput).toHaveAttribute('aria-invalid', 'true');
    await expect(loginPage.keycloakInvalidError).toBeVisible();
  });

  test('signs in via Keycloak SSO and signs out back to /auth/login', async ({
    page,
    loginPage,
    dashboardPage,
  }) => {
    await loginPage.signInWithDemoOperator();
    await expect(dashboardPage.workspaceHeading).toBeVisible();

    await dashboardPage.signOut();
    await expect(page).toHaveURL(/\/auth\/login/, { timeout: 15000 });
  });
});
