import type { Locator, Page } from '@playwright/test';
import { BasePage } from './BasePage.js';

export class PrivacyPage extends BasePage {
  readonly privacyHeading: Locator;
  readonly dataJourneyHeading: Locator;
  readonly contactsHeading: Locator;
  readonly backToSignInLink: Locator;

  constructor(page: Page) {
    super(page);
    this.privacyHeading = page.getByRole('heading', {
      level: 1,
      name: /know what happens to your operator data/i,
    });
    this.dataJourneyHeading = page.getByRole('heading', { level: 2, name: /the data journey/i });
    this.contactsHeading = page.getByRole('heading', { level: 2, name: /contacts/i });
    this.backToSignInLink = page.getByRole('link', {
      name: /back to secure sign-in|zpět k bezpečnému přihlášení/i,
    });
  }

  async open(): Promise<void> {
    await this.navigateTo('/privacy');
  }
}
