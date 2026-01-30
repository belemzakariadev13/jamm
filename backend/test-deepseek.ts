import axios from 'axios';

async function testDeepSeek() {
  try {
    const response = await axios.post(
      'https://api.deepseek.com/v1/chat/completions',
      {
        model: 'deepseek-chat',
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
          'Authorization': `Bearer sk-b40f71a0ea1748e7b472cd2402e5aa60`,
          'Content-Type': 'application/json',
        },
        timeout: 10000,
      }
    );

    console.log('DeepSeek API Response:');
    console.log(JSON.stringify(response.data, null, 2));
  } catch (error: any) {
    console.error('Error testing DeepSeek API:');
    console.error('Status:', error.response?.status);
    console.error('Data:', error.response?.data);
    console.error('Message:', error.message);
  }
}

testDeepSeek();