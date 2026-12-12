import type { Locator, Page } from '@playwright/test';
import { BasePage } from './BasePage.js';

export class LoginPage extends BasePage {
  readonly heading: Locator;
  readonly usernameInput: Locator;
  readonly passwordInput: Locator;
  readonly signInButton: Locator;
  readonly errorAlert: Locator;
  readonly keycloakSsoButton: Locator;
  readonly privacyLink: Locator;
  readonly czechToggleButton: Locator;
  readonly englishToggleButton: Locator;
  readonly keycloakInvalidError: Locator;

  constructor(page: Page) {
    super(page);
    this.heading = page.getByRole('heading', { name: /sign in|openbank/i });
    this.usernameInput = page.getByRole('textbox', { name: /username|email/i });
    this.passwordInput = page.getByRole('textbox', { name: /password/i });
    this.signInButton = page.getByRole('button', { name: /sign in/i });
    this.errorAlert = page.getByRole('alert');
    this.keycloakSsoButton = page.getByRole('button', {
      name: /continue with keycloak sso|pokračovat přes keycloak sso/i,
    });
    this.privacyLink = page.getByRole('link', {
      name: /privacy and data protection|soukromí a ochrana dat/i,
    });
    this.czechToggleButton = page.getByRole('button', { name: /přepnout do češtiny/i });
    this.englishToggleButton = page.getByRole('button', { name: /switch to english/i });
    this.keycloakInvalidError = page.getByText('Invalid username or password.');
  }

  async open(): Promise<void> {
    await this.navigateTo('/auth/login');
  }

  async login(username: string, password: string): Promise<void> {
    await this.usernameInput.fill(username);
    await this.passwordInput.fill(password);
    await this.signInButton.click();
  }

  async startKeycloakSso(): Promise<void> {
    await this.keycloakSsoButton.click();
    await this.usernameInput.waitFor({ state: 'visible' });
  }

  async loginWithKeycloakSso(username: string, password: string): Promise<void> {
    await this.startKeycloakSso();
    await this.login(username, password);
  }

  async signInWithDemoOperator(
    username = process.env.OB_OPERATOR_USER || 'demo@openbank.local',
    password = process.env.OB_OPERATOR_PASS || 'OpenBank+',
  ): Promise<void> {
    await this.clearSession();
    await this.open();
    await this.loginWithKeycloakSso(username, password);
    await this.page.waitForURL(/\/dashboard/, { timeout: 15000 });
  }
}
