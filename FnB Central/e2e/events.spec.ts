import { test, expect, type Page } from '@playwright/test';

test.describe('Events', () => {
  test.beforeEach(async ({ page }: { page: Page }) => {
    await page.goto('http://localhost:1420');
    // Wait for app to load
    await page.waitForSelector('[data-testid="sidebar"]', { timeout: 10000 });
    // Navigate to events tab
    await page.click('text=Events');
  });

  test('displays events list', async ({ page }: { page: Page }) => {
    // Should show events tab content
    await expect(page.locator('.toolbar, .event-stats').first()).toBeVisible();
  });

  test('can toggle between list and calendar view', async ({ page }: { page: Page }) => {
    // Find view toggle buttons
    const listButton = page.locator('button', { hasText: 'Λίστα' });
    const calendarButton = page.locator('button', { hasText: 'Ημερολόγιο' });

    // Click calendar view
    await calendarButton.click();
    await expect(page.locator('.calendar-container, .calendar-grid').first()).toBeVisible();

    // Click back to list view
    await listButton.click();
    await expect(page.locator('.events-grid, .event-card').first()).toBeVisible();
  });

  test('can create new event', async ({ page }: { page: Page }) => {
    // Click add button
    await page.click('button:has-text("Νέο Event")');

    // Fill basic event info
    await page.fill('input[name="name"]', 'Test Event');
    await page.fill('input[name="client_name"]', 'Test Client');
    await page.fill('input[type="date"]', '2025-12-31');
    await page.fill('input[name="guests"]', '50');

    // Select pricing mode
    await page.selectOption('select', { value: 'per_person' });

    // Save event
    await page.click('button:has-text("Αποθήκευση")');

    // Verify event appears
    await expect(page.locator('text=Test Event')).toBeVisible();
  });

  test('can add recipe to event', async ({ page }: { page: Page }) => {
    // Create or edit an event
    await page.click('button:has-text("Νέο Event")');
    await page.fill('input[name="name"]', 'Event with Recipe');

    // Add recipe to event
    const recipeSelect = page.locator('select').first();
    await recipeSelect.selectOption({ index: 1 });

    await page.fill('input[placeholder*="Μερίδες"]', '10');
    await page.click('button.btn-icon:has-text("➕")');

    // Verify recipe added
    await expect(page.locator('.ingredient-list, .event-recipe-row').first()).toBeVisible();
  });

  test('can filter events by status', async ({ page }: { page: Page }) => {
    // Find status filter dropdown
    const statusFilter = page.locator('select.filter-select');

    // Select a status
    await statusFilter.selectOption('confirmed');

    // Results should update (count may vary)
    await expect(page.locator('.results-count')).toBeVisible();
  });

  test('can search events', async ({ page }: { page: Page }) => {
    // Type in search
    await page.fill('input.search-input', 'test');

    // Results count should update
    await expect(page.locator('.results-count')).toBeVisible();
  });

  test('shows event statistics', async ({ page }: { page: Page }) => {
    // Check for stats cards
    await expect(page.locator('.event-stats')).toBeVisible();
    await expect(page.locator('.stat-card').first()).toBeVisible();
  });
});
