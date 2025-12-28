import { test, expect, type Page } from '@playwright/test';

test.describe('Ingredients', () => {
  test.beforeEach(async ({ page }: { page: Page }) => {
    await page.goto('http://localhost:1420');
    // Wait for app to load
    await page.waitForSelector('[data-testid="sidebar"]');
    // Navigate to ingredients tab
    await page.click('text=Υλικά');
  });

  test('displays ingredients list', async ({ page }: { page: Page }) => {
    // Should show ingredients tab content
    await expect(page.locator('h1, h2').filter({ hasText: 'Υλικά' })).toBeVisible();
  });

  test('can add new ingredient', async ({ page }: { page: Page }) => {
    // Click add button
    await page.click('button:has-text("Προσθήκη")');
    
    // Fill form
    await page.fill('input[name="name"]', 'Test Ingredient');
    await page.fill('input[name="price"]', '5.00');
    await page.selectOption('select[name="unit"]', 'kg');
    
    // Submit
    await page.click('button:has-text("Αποθήκευση")');
    
    // Verify ingredient appears
    await expect(page.locator('text=Test Ingredient')).toBeVisible();
  });

  test('can search ingredients', async ({ page }: { page: Page }) => {
    // Type in search
    await page.fill('input[placeholder*="Αναζήτηση"]', 'specific');
    
    // Results should filter
    // (depends on existing data)
  });

  test('can edit ingredient', async ({ page }) => {
    // Click edit on first ingredient
    await page.click('[data-testid="edit-button"]:first-child');
    
    // Modify name
    await page.fill('input[name="name"]', 'Modified Ingredient');
    
    // Save
    await page.click('button:has-text("Αποθήκευση")');
    
    // Verify change
    await expect(page.locator('text=Modified Ingredient')).toBeVisible();
  });
});
