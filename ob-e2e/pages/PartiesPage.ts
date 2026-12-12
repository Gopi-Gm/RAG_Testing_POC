import type { Locator, Page } from '@playwright/test';
import { BasePage } from './BasePage.js';

export class PartiesPage extends BasePage {
  readonly heading: Locator;
  readonly table: Locator;
  readonly viewLinks: Locator;
  readonly partyDetailsLabel: Locator;
  readonly copyCustomerIdButton: Locator;

  constructor(page: Page) {
    super(page);
    this.heading = page.getByRole('heading', { level: 1, name: /^parties$/i });
    this.table = page.getByRole('table');
    this.viewLinks = page.getByRole('link', { name: 'View' });
    this.partyDetailsLabel = page.getByText('Party Details');
    this.copyCustomerIdButton = page.getByRole('button', { name: /copy customer id/i });
  }

  async open(): Promise<void> {
    await this.navigateTo('/parties');
  }

  async openFirstPartyDetail(): Promise<void> {
    await this.viewLinks.first().click();
  }
}
