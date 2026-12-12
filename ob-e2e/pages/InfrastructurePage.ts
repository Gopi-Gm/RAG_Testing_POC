import type { Locator, Page } from '@playwright/test';
import { BasePage } from './BasePage.js';

export class InfrastructurePage extends BasePage {
  readonly heading: Locator;
  readonly gitopsRegion: Locator;
  readonly statusSummary: Locator;

  constructor(page: Page) {
    super(page);
    this.heading = page.getByRole('heading', { level: 1, name: /^infrastructure$/i });
    this.gitopsRegion = page.getByRole('region', { name: /declared gitops applications/i });
    this.statusSummary = page.getByRole('status').filter({ hasText: /\d+\/\d+\s+UP/i });
  }

  async open(): Promise<void> {
    await this.navigateTo('/infrastructure');
  }
}
