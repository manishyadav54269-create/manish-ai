
import { test, expect } from '@playwright/test';
import { ManishAIPage } from './pages/ManishAIPage.js';

test('Manish AI website should open successfully', async ({ page }) => {
  const manishAI = new ManishAIPage(page);

  await manishAI.openWebsite();

  await expect(page.locator('body')).toBeVisible();

  console.log('Website Test Successful!');
});

test('Manish AI should show chat input', async ({ page }) => {
  const manishAI = new ManishAIPage(page);

  await manishAI.openWebsite();

  await manishAI.checkChatInput();

  console.log('Chat Input Test Successful!');
});

test('Manish AI should send a message', async ({ page }) => {
  const manishAI = new ManishAIPage(page);

  await manishAI.openWebsite();

  await manishAI.sendMessage('Hello Manish AI');

  await expect(
    page.locator('.message.assistant').last()
  ).toContainText('Manish AI');

  console.log('AI Chat Test Successful!');
});

test('Manish AI Photo Studio should open', async ({ page }) => {
  const manishAI = new ManishAIPage(page);

  await manishAI.openWebsite();

  await manishAI.openPhotoStudio();

  await expect(
    page.getByText('Manish AI Photo Studio')
  ).toBeVisible();

  console.log('Photo Studio Test Successful!');
});

test('Manish AI should take a screenshot', async ({ page }) => {
  const manishAI = new ManishAIPage(page);

  await manishAI.openWebsite();

  await page.screenshot({
    path: 'test-results/manish-ai-homepage.png',
    fullPage: true
  });

  console.log('Screenshot saved successfully!');
});


// Data-Driven Testing

const testMessages = [
  'Hello Manish AI',
  'Who are you?',
  'What is AI?'
];

for (const message of testMessages) {
  test(`Data Driven Test: ${message}`, async ({ page }) => {
    const manishAI = new ManishAIPage(page);

    await manishAI.openWebsite();

    await manishAI.sendMessage(message);

    await expect(
      page.locator('.message.assistant').last()
    ).toContainText('Manish AI');

    console.log(`Data Driven Test Successful: ${message}`);
  });
}
