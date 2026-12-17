
import { test, expect } from '@playwright/test';

const API_URL = 'https://manish-ai-beta.vercel.app/api/chat';

// Test 1: GET Request should return 405
test('Manish AI API should reject GET request', async ({ request }) => {
  const response = await request.get(API_URL);

  console.log('GET Status:', response.status());

  expect(response.status()).toBe(405);
});

// Test 2: Invalid messages should return 400
test('Manish AI API should reject invalid messages', async ({ request }) => {
  const response = await request.post(API_URL, {
    data: {
      messages: 'Hello Manish AI'
    }
  });

  console.log('Invalid Request Status:', response.status());

  expect(response.status()).toBe(400);
});

// Test 3: Valid chat request should return 200
test('Manish AI API should accept valid chat messages', async ({ request }) => {
  const response = await request.post(API_URL, {
    data: {
      messages: [
        {
          role: 'user',
          content: 'Hello Manish AI'
        }
      ]
    }
  });

  console.log('Valid API Status:', response.status());

  expect(response.status()).toBe(200);

  const data = await response.json();

  expect(data.message.role).toBe('assistant');
  expect(data.message.content).toBeTruthy();

  console.log('AI API Response:', data.message.content);
});

// Test 4: API Response Time
test('Manish AI API response time should be under 10 seconds', async ({ request }) => {
  const startTime = Date.now();

  const response = await request.post(API_URL, {
    data: {
      messages: [
        {
          role: 'user',
          content: 'Hello Manish AI'
        }
      ]
    }
  });

  const endTime = Date.now();
  const responseTime = endTime - startTime;

  console.log('API Response Time:', responseTime, 'ms');

  expect(response.status()).toBe(200);
  expect(responseTime).toBeLessThan(10000);
});

test('API should reject empty messages', async ({ request }) => {
  const response = await request.post(API_URL, {
    data: {
      messages: []
    }
  });

  console.log('Empty Messages Status:', response.status());

  expect(response.status()).toBe(400);
});

test('API should reject missing messages', async ({ request }) => {
  const response = await request.post(API_URL, {
    data: {}
  });

  console.log('Missing Messages Status:', response.status());

  expect(response.status()).toBe(400);
});

test('API should reject null messages', async ({ request }) => {
  const response = await request.post(API_URL, {
    data: {
      messages: null
    }
  });

  console.log('Null Messages Status:', response.status());

  expect(response.status()).toBe(400);
});
