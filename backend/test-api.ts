import axios from 'axios';

async function testDeepSeekAPI() {
  console.log('Testing DeepSeek API...');

  try {
    const response = await axios.post(
      'https://api.deepseek.com/v1/chat/completions',
      {
        model: 'deepseek-chat',
        messages: [
          {
            role: 'user',
            content: 'Say "Hello World" and nothing else.'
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

    console.log('✅ DeepSeek API is working!');
    console.log('Response:', response.data.choices?.[0]?.message?.content);
    return true;

  } catch (error: any) {
    console.error('❌ DeepSeek API test failed:');
    console.error('Status:', error.response?.status);
    console.error('Message:', error.response?.data?.error?.message || error.message);

    if (error.response?.status === 402) {
      console.log('💰 The account has insufficient balance. You need to add credits to your DeepSeek account.');
    } else if (error.response?.status === 401) {
      console.log('🔑 Invalid API key. Please check your DeepSeek API key.');
    } else if (error.response?.status === 429) {
      console.log('⏱️ Rate limit exceeded. Please wait before trying again.');
    }

    return false;
  }
}

async function testAIService() {
  console.log('\nTesting AI Service integration...');

  try {
    // Test the service through HTTP instead of direct import
    const response = await axios.post('http://localhost:3000/api/test-ai', {
      application_id: 'test-123',
      job_offer: {
        title: 'Développeur Full Stack',
        rawDescription: 'Nous recherchons un développeur expérimenté en React et Node.js'
      },
      cv: {
        text: 'John Doe est un développeur expérimenté avec 5 ans d\'expérience en React et Node.js. Email: john@example.com',
        filename: 'cv_john_doe.pdf'
      }
    });

    console.log('✅ AI Service test successful!');
    console.log('Result:', JSON.stringify(response.data, null, 2));
    return true;
  } catch (error: any) {
    console.error('❌ AI Service test failed:', error.response?.data || error.message);
    return false;
  }
}

// Run tests
async function runTests() {
  console.log('🚀 Starting API tests...\n');

  const apiWorking = await testDeepSeekAPI();
  const serviceWorking = await testAIService();

  console.log('\n📊 Test Results:');
  console.log('DeepSeek API:', apiWorking ? '✅ Working' : '❌ Failed');
  console.log('AI Service:', serviceWorking ? '✅ Working' : '❌ Failed');

  if (!apiWorking) {
    console.log('\n💡 Recommendations:');
    console.log('1. Check if your DeepSeek account has credits');
    console.log('2. Verify the API key is correct');
    console.log('3. The system will fall back to mock mode if API fails');
  }
}

runTests().catch(console.error);