import type { Locator, Page } from '@playwright/test';
import { BasePage } from './BasePage.js';

export class OnboardingPage extends BasePage {
  readonly heading: Locator;
  readonly stageFiltersGroup: Locator;
  readonly table: Locator;

  constructor(page: Page) {
    super(page);
    this.heading = page.getByRole('heading', { level: 1, name: /onboarding cockpit/i });
    this.stageFiltersGroup = page.getByRole('group', { name: /onboarding stage filters/i });
    this.table = page.getByRole('table');
  }

  async open(): Promise<void> {
    await this.navigateTo('/onboarding');
  }
}
