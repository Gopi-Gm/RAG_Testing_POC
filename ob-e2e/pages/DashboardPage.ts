import type { Locator, Page } from '@playwright/test';
import { BasePage } from './BasePage.js';

export class DashboardPage extends BasePage {
  readonly mainContent: Locator;
  readonly operatorBadge: Locator;
  readonly workspaceHeading: Locator;
  readonly workQueuesRegion: Locator;
  readonly platformMetricsRegion: Locator;
  readonly healthByGroupRegion: Locator;
  readonly refreshButton: Locator;

  constructor(page: Page) {
    super(page);
    this.mainContent = page.getByRole('main');
    this.operatorBadge = page.getByTestId('operator-role-badge');
    this.workspaceHeading = page.getByRole('heading', { level: 1, name: /my workspace/i });
    this.workQueuesRegion = page.getByRole('region', { name: /work queues/i });
    this.platformMetricsRegion = page.getByRole('region', { name: /platform key metrics/i });
    this.healthByGroupRegion = page.getByRole('region', { name: /current health by group/i });
    this.refreshButton = page.getByRole('button', { name: /refresh platform overview/i });
  }

  async open(): Promise<void> {
    await this.navigateTo('/dashboard');
  }
}
