# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: api.spec.js >> API should reject empty messages
- Location: tests\api.spec.js:77:1

# Error details

```
Error: expect(received).toBe(expected) // Object.is equality

Expected: 400
Received: 200
```

# Test source

```ts
  1   | 
  2   | import { test, expect } from '@playwright/test';
  3   | 
  4   | const API_URL = 'https://manish-ai-beta.vercel.app/api/chat';
  5   | 
  6   | // Test 1: GET Request should return 405
  7   | test('Manish AI API should reject GET request', async ({ request }) => {
  8   |   const response = await request.get(API_URL);
  9   | 
  10  |   console.log('GET Status:', response.status());
  11  | 
  12  |   expect(response.status()).toBe(405);
  13  | });
  14  | 
  15  | // Test 2: Invalid messages should return 400
  16  | test('Manish AI API should reject invalid messages', async ({ request }) => {
  17  |   const response = await request.post(API_URL, {
  18  |     data: {
  19  |       messages: 'Hello Manish AI'
  20  |     }
  21  |   });
  22  | 
  23  |   console.log('Invalid Request Status:', response.status());
  24  | 
  25  |   expect(response.status()).toBe(400);
  26  | });
  27  | 
  28  | // Test 3: Valid chat request should return 200
  29  | test('Manish AI API should accept valid chat messages', async ({ request }) => {
  30  |   const response = await request.post(API_URL, {
  31  |     data: {
  32  |       messages: [
  33  |         {
  34  |           role: 'user',
  35  |           content: 'Hello Manish AI'
  36  |         }
  37  |       ]
  38  |     }
  39  |   });
  40  | 
  41  |   console.log('Valid API Status:', response.status());
  42  | 
  43  |   expect(response.status()).toBe(200);
  44  | 
  45  |   const data = await response.json();
  46  | 
  47  |   expect(data.message.role).toBe('assistant');
  48  |   expect(data.message.content).toBeTruthy();
  49  | 
  50  |   console.log('AI API Response:', data.message.content);
  51  | });
  52  | 
  53  | // Test 4: API Response Time
  54  | test('Manish AI API response time should be under 10 seconds', async ({ request }) => {
  55  |   const startTime = Date.now();
  56  | 
  57  |   const response = await request.post(API_URL, {
  58  |     data: {
  59  |       messages: [
  60  |         {
  61  |           role: 'user',
  62  |           content: 'Hello Manish AI'
  63  |         }
  64  |       ]
  65  |     }
  66  |   });
  67  | 
  68  |   const endTime = Date.now();
  69  |   const responseTime = endTime - startTime;
  70  | 
  71  |   console.log('API Response Time:', responseTime, 'ms');
  72  | 
  73  |   expect(response.status()).toBe(200);
  74  |   expect(responseTime).toBeLessThan(10000);
  75  | });
  76  | 
  77  | test('API should reject empty messages', async ({ request }) => {
  78  |   const response = await request.post(API_URL, {
  79  |     data: {
  80  |       messages: []
  81  |     }
  82  |   });
  83  | 
  84  |   console.log('Empty Messages Status:', response.status());
  85  | 
> 86  |   expect(response.status()).toBe(400);
      |                             ^ Error: expect(received).toBe(expected) // Object.is equality
  87  | });
  88  | 
  89  | test('API should reject missing messages', async ({ request }) => {
  90  |   const response = await request.post(API_URL, {
  91  |     data: {}
  92  |   });
  93  | 
  94  |   console.log('Missing Messages Status:', response.status());
  95  | 
  96  |   expect(response.status()).toBe(400);
  97  | });
  98  | 
  99  | test('API should reject null messages', async ({ request }) => {
  100 |   const response = await request.post(API_URL, {
  101 |     data: {
  102 |       messages: null
  103 |     }
  104 |   });
  105 | 
  106 |   console.log('Null Messages Status:', response.status());
  107 | 
  108 |   expect(response.status()).toBe(400);
  109 | });
  110 | 
```