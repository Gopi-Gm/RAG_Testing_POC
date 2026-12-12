import type { Locator, Page } from '@playwright/test';
import { BasePage } from './BasePage.js';

export class GovernancePage extends BasePage {
  readonly securityHeading: Locator;
  readonly systemTestsHeading: Locator;
  readonly componentMatrixHeading: Locator;
  readonly servicesHeading: Locator;
  readonly adrHeading: Locator;
  readonly securitySourceBadge: Locator;
  readonly staleWarningBanner: Locator;
  readonly agentInsightsPanel: Locator;
  readonly detectorChip: Locator;
  readonly hitlApproveButton: Locator;
  readonly systemTestRows: Locator;
  readonly serviceMapGraph: Locator;

  constructor(page: Page) {
    super(page);
    this.securityHeading = page.getByRole('heading', { name: /security scanner/i });
    this.systemTestsHeading = page.getByRole('heading', { name: /test intelligence/i });
    this.componentMatrixHeading = page.getByRole('heading', { name: /component matrix/i });
    this.servicesHeading = page.getByRole('heading', { name: /service documentation/i });
    this.adrHeading = page.getByRole('heading', { name: /architecture decision records/i });
    this.securitySourceBadge = page.getByTestId('security-source-badge');
    this.staleWarningBanner = page.getByTestId('security-stale-warning');
    this.agentInsightsPanel = page.getByTestId('agent-insights-panel');
    this.detectorChip = page.getByTestId('detector-chip');
    this.hitlApproveButton = page.getByRole('button', { name: /approve insight/i });
    this.systemTestRows = page.getByTestId('system-test-row');
    this.serviceMapGraph = page.getByTestId('service-map-graph');
  }

  async openSecurity(): Promise<void> {
    await this.navigateTo('/security');
  }

  async openDevOps(): Promise<void> {
    await this.navigateTo('/devops');
  }

  async openSystemTests(): Promise<void> {
    await this.navigateTo('/system/tests');
  }

  async openServices(): Promise<void> {
    await this.navigateTo('/services');
  }

  async openDocsAdr(): Promise<void> {
    await this.navigateTo('/docs/adr');
  }

  async openAudit(): Promise<void> {
    await this.navigateTo('/audit');
  }
}
