import axios from 'axios';

async function testOpenRouter() {
  try {
    const response = await axios.post(
      'https://openrouter.ai/api/v1/chat/completions',
      {
        model: 'deepseek/deepseek-chat',
        messages: [
          {
            role: 'user',
            content: 'Hello, can you respond with a simple JSON object containing {"test": "success"}?'
          }
        ],
        temperature: 0.0,
        max_tokens: 100,
      },
      {
        headers: {
          'Authorization': `Bearer sk-or-v1-1234567890abcdef`,
          'Content-Type': 'application/json',
        },
        timeout: 10000,
      }
    );

    console.log('OpenRouter API Response:');
    console.log(JSON.stringify(response.data, null, 2));
  } catch (error: any) {
    console.error('Error testing OpenRouter API:');
    console.error('Status:', error.response?.status);
    console.error('Data:', error.response?.data);
    console.error('Message:', error.message);
  }
}

testOpenRouter();