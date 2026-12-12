import type { Locator, Page } from '@playwright/test';
import { BasePage } from './BasePage.js';

export class CompliancePage extends BasePage {
  readonly sanctionsHeading: Locator;
  readonly totalChecksText: Locator;
  readonly amlCaseRows: Locator;
  readonly decisionStatusBadge: Locator;
  readonly proposeDecisionButton: Locator;
  readonly approveDecisionButton: Locator;
  readonly sanctionsQueryInput: Locator;
  readonly screenButton: Locator;
  readonly sanctionsResultPanel: Locator;
  readonly pendingListApprovalBanner: Locator;
  readonly kycFilterSelect: Locator;

  constructor(page: Page) {
    super(page);
    this.sanctionsHeading = page.getByRole('heading', { name: /sanctions screening/i });
    this.totalChecksText = page.getByText(/total checks/i);
    this.amlCaseRows = page.getByTestId('aml-case-row');
    this.decisionStatusBadge = page.getByTestId('aml-decision-status');
    this.proposeDecisionButton = page.getByRole('button', { name: /propose/i });
    this.approveDecisionButton = page.getByRole('button', { name: /approve/i });
    this.sanctionsQueryInput = page.getByLabel(/entity name|screen/i);
    this.screenButton = page.getByRole('button', { name: /run screen/i });
    this.sanctionsResultPanel = page.getByTestId('sanctions-result');
    this.pendingListApprovalBanner = page.getByTestId('pending-list-approval');
    this.kycFilterSelect = page.getByLabel(/status filter/i);
  }

  async openAml(): Promise<void> {
    await this.navigateTo('/aml');
  }

  async openSanctions(): Promise<void> {
    await this.navigateTo('/sanctions');
  }

  async openKyc(): Promise<void> {
    await this.navigateTo('/kyc');
  }
}
