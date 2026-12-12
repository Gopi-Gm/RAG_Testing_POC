import type { Locator, Page } from '@playwright/test';
import { BasePage } from './BasePage.js';

export class PaymentsPage extends BasePage {
  readonly heading: Locator;
  readonly refreshButton: Locator;
  readonly paymentScopeGroup: Locator;
  readonly allScopeButton: Locator;
  readonly sepaScopeButton: Locator;
  readonly creditorIbanInput: Locator;
  readonly payeeNameInput: Locator;
  readonly amountInput: Locator;
  readonly verifyPayeeButton: Locator;
  readonly vopResultBadge: Locator;
  readonly submitPaymentButton: Locator;
  readonly approvePaymentButton: Locator;
  readonly paymentRows: Locator;

  constructor(page: Page) {
    super(page);
    this.heading = page.getByRole('heading', { name: /^Payments$/i });
    this.refreshButton = page.getByRole('button', { name: /refresh/i });
    this.paymentScopeGroup = page.getByRole('group', { name: 'Payment scope' });
    this.allScopeButton = this.paymentScopeGroup.getByRole('button', { name: 'All', exact: true });
    this.sepaScopeButton = this.paymentScopeGroup.getByRole('button', { name: 'SEPA', exact: true });
    this.creditorIbanInput = page.getByLabel(/creditor iban/i);
    this.payeeNameInput = page.getByLabel(/payee name/i);
    this.amountInput = page.getByLabel(/amount/i);
    this.verifyPayeeButton = page.getByRole('button', { name: /verify payee|vop/i });
    this.vopResultBadge = page.getByTestId('vop-result-badge');
    this.submitPaymentButton = page.getByRole('button', { name: /submit payment/i });
    this.approvePaymentButton = page.getByRole('button', { name: /approve/i });
    this.paymentRows = page.getByTestId('payment-row');
  }

  async openPayments(): Promise<void> {
    await this.navigateTo('/payments');
  }

  async openSepaInstant(): Promise<void> {
    await this.navigateTo('/sepa-instant');
  }

  async openSwift(): Promise<void> {
    await this.navigateTo('/swift');
  }
}
