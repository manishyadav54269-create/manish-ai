
const { test, expect } = require('@playwright/test');

test('Manish AI website should open successfully', async ({ page }) => {
  await page.goto('https://manish-ai-beta.vercel.app/');

  await expect(page).toHaveTitle(/Manish AI/i);

  await expect(page.locator('body')).toBeVisible();
});
