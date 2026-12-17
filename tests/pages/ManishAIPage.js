
import { expect } from '@playwright/test';

export class ManishAIPage {
  constructor(page) {
    this.page = page;

    // Chat locators
    this.chatInput = page.getByPlaceholder('Message Manish AI...');
    this.sendButton = page.getByRole('button', { name: 'Send' });

    // Photo Studio locator
    this.photoStudioButton = page.getByRole('button', {
      name: /Photo Studio/i
    });
  }

  // Open website
  async openWebsite() {
    await this.page.goto('https://manish-ai-beta.vercel.app/');
    await expect(this.page.locator('body')).toBeVisible();
  }

  // Send chat message
  async sendMessage(message) {
    await this.chatInput.fill(message);
    await this.sendButton.click();
  }

  // Check chat input
  async checkChatInput() {
    await expect(this.chatInput).toBeVisible();
  }

  // Open Photo Studio
  async openPhotoStudio() {
    await this.photoStudioButton.click();
  }
}
