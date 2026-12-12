import type { Locator, Page } from '@playwright/test';
import { BasePage } from './BasePage.js';

export class TransactionsPage extends BasePage {
  readonly heading: Locator;
  readonly ibanFilterInput: Locator;
  readonly bbanFilterInput: Locator;
  readonly searchTransactionsButton: Locator;

  constructor(page: Page) {
    super(page);
    this.heading = page.getByRole('heading', { level: 1, name: /transaction ledger/i });
    this.ibanFilterInput = page.getByRole('textbox', { name: /filter by iban/i });
    this.bbanFilterInput = page.getByRole('textbox', { name: /filter by bban/i });
    this.searchTransactionsButton = page.getByRole('button', { name: /search transactions/i });
  }

  async open(): Promise<void> {
    await this.navigateTo('/transactions');
  }
}
