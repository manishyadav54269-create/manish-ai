
export default async function handler(req, res) {
  // Only POST request allowed
  if (req.method !== 'POST') {
    return res.status(405).json({
      error: 'Method not allowed'
    });
  }

  try {
    const { messages } = req.body || {};

    // Check messages array
    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({
        error: 'Messages are required and cannot be empty'
      });
    }

    // Validate each message
    const validMessages = messages.every(message =>
      message &&
      typeof message === 'object' &&
      !Array.isArray(message) &&
      ['user', 'assistant'].includes(message.role) &&
      typeof message.content === 'string' &&
      message.content.trim().length > 0
    );

    if (!validMessages) {
      return res.status(400).json({
        error: 'Invalid message format'
      });
    }

    const systemMessage = {
      role: 'system',
      content: `
You are Manish AI, a personal AI assistant.

Your name is Manish AI.
If anyone asks your name, say:
"My name is Manish AI. I am your personal AI assistant."

Never introduce yourself as ChatGPT.
You are powered by Groq AI technology.

Reply in the same language as the user.
Be friendly, helpful and clear.
      `
    };

    const response = await fetch(
      'https://api.groq.com/openai/v1/chat/completions',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${process.env.GROQ_API_KEY}`
        },
        body: JSON.stringify({
          model: 'openai/gpt-oss-20b',
          messages: [
            systemMessage,
            ...messages
          ],
          stream: false
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return res.status(response.status).json({
        error: data.error?.message || 'AI request failed'
      });
    }

    return res.status(200).json({
      message: {
        role: 'assistant',
        content: data.choices[0].message.content
      }
    });

  } catch (error) {
    return res.status(500).json({
      error: 'Server error'
    });
  }
}
