import axios from 'axios';

async function testDeepSeekSimple() {
  try {
    const response = await axios.post(
      'https://api.deepseek.com/v1/chat/completions',
      {
        model: 'deepseek-chat',
        messages: [
          {
            role: 'user',
            content: 'Just say "Hello World" and nothing else.'
          }
        ],
        temperature: 0.0,
        max_tokens: 10,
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
    console.log('Content:', response.data.choices?.[0]?.message?.content);
    console.log('Full response:', JSON.stringify(response.data, null, 2));
  } catch (error: any) {
    console.error('Error testing DeepSeek API:');
    console.error('Status:', error.response?.status);
    console.error('Data:', error.response?.data);
    console.error('Message:', error.message);
  }
}

testDeepSeekSimple();