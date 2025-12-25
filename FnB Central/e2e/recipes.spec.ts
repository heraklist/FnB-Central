import { test, expect, type Page } from '@playwright/test';

test.describe('Recipes', () => {
  test.beforeEach(async ({ page }: { page: Page }) => {
    await page.goto('http://localhost:1420');
    await page.waitForSelector('[data-testid="sidebar"]');
    // Recipes tab should be default or click it
    await page.click('text=Συνταγές');
  });

  test('displays recipes grid', async ({ page }: { page: Page }) => {
    await expect(page.locator('.recipes-grid, .recipe-card').first()).toBeVisible();
  });

  test('can create new recipe with ingredients', async ({ page }: { page: Page }) => {
    // Click add
    await page.click('button:has-text("Νέα Συνταγή")');
    
    // Fill basic info
    await page.fill('input[name="name"]', 'Test Recipe');
    await page.fill('input[name="servings"]', '4');
    
    // Add ingredient
    await page.click('button:has-text("Προσθήκη Υλικού")');
    // Select ingredient from dropdown
    await page.selectOption('select[name="ingredient"]', { index: 1 });
    await page.fill('input[name="quantity"]', '500');
    
    // Save
    await page.click('button:has-text("Αποθήκευση")');
    
    // Verify
    await expect(page.locator('text=Test Recipe')).toBeVisible();
  });

  test('shows cost calculation', async ({ page }: { page: Page }) => {
    // Click on first recipe card
    await page.click('.recipe-card:first-child');
    
    // Should show cost breakdown
    await expect(page.locator('text=Κόστος')).toBeVisible();
  });
});
