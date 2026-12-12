import fs from 'node:fs';
import path from 'node:path';
import { expect, test as setup } from '@fixtures/uiFixture.js';
import { LoginPage } from '@pages/LoginPage.js';

export const AUTH_FILE = path.resolve(process.cwd(), 'auth/auth.json');

setup('authenticate and reuse or refresh storage state', async ({ browser, baseURL }) => {
  const targetBaseUrl = baseURL || process.env.LIVE_BASE_URL || 'https://admin.open-bank.tech';
  fs.mkdirSync(path.dirname(AUTH_FILE), { recursive: true });

  if (fs.existsSync(AUTH_FILE)) {
    const existingContext = await browser.newContext({
      baseURL: targetBaseUrl,
      storageState: AUTH_FILE,
    });
    const existingPage = await existingContext.newPage();
    await existingPage.goto('/dashboard', { waitUntil: 'domcontentloaded' });
    await existingPage.waitForLoadState('networkidle').catch(() => { });

    if (!existingPage.url().includes('/auth/login')) {
      await existingContext.storageState({ path: AUTH_FILE });
      await existingContext.close();
      return;
    }
    await existingContext.close();
  }

  const freshContext = await browser.newContext({ baseURL: targetBaseUrl });
  const page = await freshContext.newPage();
  const loginPage = new LoginPage(page);

  await loginPage.signInWithDemoOperator();
  await expect(page).toHaveURL(/\/dashboard/);

  await freshContext.storageState({ path: AUTH_FILE });
  await freshContext.close();
});
