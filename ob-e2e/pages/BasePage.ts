import type { Locator, Page } from '@playwright/test';

export abstract class BasePage {
  readonly sidebar: Locator;
  readonly header: Locator;
  readonly mainContent: Locator;
  readonly languageToggle: Locator;
  readonly commandPaletteDialog: Locator;
  readonly commandPaletteInput: Locator;
  readonly quickSearchButton: Locator;
  readonly quickSearchDialog: Locator;
  readonly quickSearchInput: Locator;
  readonly themeToggleButton: Locator;
  readonly userMenuButton: Locator;
  readonly signOutMenuItem: Locator;
  readonly lightThemeButton: Locator;
  readonly forbiddenHeading: Locator;

  constructor(protected readonly page: Page) {
    this.sidebar = page.getByRole('navigation', { name: /sidebar|main/i });
    this.header = page.getByRole('banner');
    this.mainContent = page.getByRole('main');
    this.languageToggle = page.getByRole('button', { name: /language|en|cs/i });
    this.commandPaletteDialog = page.getByRole('dialog', { name: /command palette/i });
    this.commandPaletteInput = page.getByPlaceholder(/search routes|command/i);
    this.quickSearchButton = page.getByRole('button', { name: /quick search/i });
    this.quickSearchDialog = page.getByRole('dialog', { name: /quick search/i });
    this.quickSearchInput = page.getByRole('textbox', { name: /search pages, parties and accounts/i });
    this.themeToggleButton = page.getByRole('button', { name: /switch to the (dark|light) theme/i });
    this.userMenuButton = page.getByRole('button', { name: /open user menu/i });
    this.signOutMenuItem = page.getByRole('menuitem', { name: /sign out/i });
    this.lightThemeButton = page.getByRole('button', { name: /switch to the light theme/i });
    this.forbiddenHeading = page.getByRole('heading', { name: /this area is not in your role/i });
  }

  async navigateTo(route: string): Promise<void> {
    await this.page.goto(route, { waitUntil: 'domcontentloaded' });
  }

  async signInAs(role: string): Promise<void> {
    const baseUrl = process.env.LIVE_BASE_URL || 'https://admin.open-bank.tech';
    await this.page.context().addCookies([
      {
        name: 'ob-session',
        value: role,
        url: baseUrl,
      },
    ]);
  }

  async clearSession(): Promise<void> {
    await this.page.context().clearCookies();
  }

  async currentPath(): Promise<string> {
    return new URL(this.page.url()).pathname;
  }

  async toggleLanguage(): Promise<void> {
    await this.languageToggle.click();
  }

  async openCommandPalette(): Promise<void> {
    await this.page.keyboard.press('Control+k');
  }

  async openQuickSearch(): Promise<void> {
    await this.quickSearchButton.click();
    try {
      await this.quickSearchInput.waitFor({ state: 'visible', timeout: 3000 });
    } catch {
      await this.page.waitForLoadState('networkidle');
      await this.quickSearchButton.click();
      await this.quickSearchInput.waitFor({ state: 'visible' });
    }
  }

  async searchAndNavigate(query: string): Promise<void> {
    await this.openQuickSearch();
    await this.quickSearchInput.fill(query);
    await this.quickSearchInput.press('Enter');
  }

  async toggleTheme(): Promise<void> {
    await this.themeToggleButton.click();
  }

  async signOut(): Promise<void> {
    await this.userMenuButton.click();
    await this.signOutMenuItem.click();
  }

  dataUnavailable(kind: 'not_deployed' | 'unreachable' | 'unauthorized' | 'no_data'): Locator {
    return this.page.getByTestId(`data-unavailable-${kind}`);
  }
}
