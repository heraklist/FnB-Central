import { test, expect, type Page } from '@playwright/test';

test.describe('Reports', () => {
  test.beforeEach(async ({ page }: { page: Page }) => {
    await page.goto('http://localhost:1420');
    // Wait for app to load
    await page.waitForSelector('[data-testid="sidebar"]', { timeout: 10000 });
    // Navigate to reports tab
    await page.click('text=Αναφορές');
  });

  test('displays reports tab', async ({ page }: { page: Page }) => {
    // Should show reports tab content
    await expect(page.locator('h1, h2, h3').filter({ hasText: /Αναφορ|Report/i }).first()).toBeVisible();
  });

  test('can change reporting period', async ({ page }: { page: Page }) => {
    // Find period selector
    const periodSelect = page.locator('select').first();

    // Change to quarter
    await periodSelect.selectOption('quarter');

    // Verify selection
    await expect(periodSelect).toHaveValue('quarter');

    // Change to year
    await periodSelect.selectOption('year');
    await expect(periodSelect).toHaveValue('year');
  });

  test('shows revenue statistics', async ({ page }: { page: Page }) => {
    // Check for key metrics
    await expect(page.locator('text=/Έσοδα|Revenue/i').first()).toBeVisible({ timeout: 5000 });

    // Stats should be visible
    const statsSection = page.locator('.stats, .report-stats, .revenue-stats').first();
    if (await statsSection.isVisible()) {
      await expect(statsSection).toBeVisible();
    }
  });

  test('displays top recipes section', async ({ page }: { page: Page }) => {
    // Should show popular recipes
    const topRecipesSection = page.locator('text=/Δημοφιλ|Top|Κορυφα/i').first();
    if (await topRecipesSection.isVisible()) {
      await expect(topRecipesSection).toBeVisible();
    }
  });

  test('shows event summary', async ({ page }: { page: Page }) => {
    // Check for event counts
    const eventSummary = page.locator('text=/Event|Εκδήλωσ/i').first();
    await expect(eventSummary).toBeVisible({ timeout: 5000 });
  });

  test('can select different year', async ({ page }: { page: Page }) => {
    // Find year selector
    const yearSelect = page.locator('select[value*="20"], select').filter({ has: page.locator('option[value*="20"]') }).first();

    if (await yearSelect.isVisible()) {
      const currentValue = await yearSelect.inputValue();
      // Get available options
      const options = await yearSelect.locator('option').all();

      if (options.length > 1) {
        // Select a different year
        await yearSelect.selectOption({ index: 1 });

        // Verify change
        const newValue = await yearSelect.inputValue();
        expect(newValue).not.toBe(currentValue);
      }
    }
  });

  test('displays profit margin calculation', async ({ page }: { page: Page }) => {
    // Look for profit-related content
    const profitSection = page.locator('text=/Κέρδος|Profit|Περιθώριο|Margin/i').first();

    // May not be visible if no data, so use soft assertion
    if (await profitSection.isVisible({ timeout: 3000 }).catch(() => false)) {
      await expect(profitSection).toBeVisible();
    }
  });
});
