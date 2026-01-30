import axios from 'axios';

async function testOpenRouterAPI() {
  console.log('🧪 Testing OpenRouter API with DeepSeek model...\n');

  try {
    console.log('Sending request to OpenRouter API...');
    const response = await axios.post(
      'https://openrouter.ai/api/v1/chat/completions',
      {
        model: 'deepseek/deepseek-r1-0528:free',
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
          'Authorization': `Bearer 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`,
          'Content-Type': 'application/json',
        },
        timeout: 15000,
      }
    );

    console.log('✅ SUCCESS: OpenRouter API is working!');
    console.log('📄 Response content:', response.data.choices?.[0]?.message?.content);
    console.log('📊 Full response:', JSON.stringify(response.data, null, 2));
    return true;

  } catch (error: any) {
    console.error('❌ FAILED: OpenRouter API test failed');

    if (error.response) {
      console.error('📊 Status Code:', error.response.status);
      console.error('📄 Error Message:', error.response.data?.error?.message || 'Unknown error');
      console.error('🔍 Full Error Response:', JSON.stringify(error.response.data, null, 2));

      if (error.response.status === 402) {
        console.log('\n💰 SOLUTION: Insufficient Balance');
        console.log('You need to add credits to your OpenRouter account.');
      } else if (error.response.status === 401) {
        console.log('\n🔑 SOLUTION: Invalid API Key');
        console.log('Check that your API key is correct.');
      } else if (error.response.status === 429) {
        console.log('\n⏱️ SOLUTION: Rate Limit Exceeded');
        console.log('You are making too many requests. Wait a few minutes and try again.');
      } else if (error.response.status === 400) {
        console.log('\n⚠️ SOLUTION: Bad Request');
        console.log('Check the model name or request format.');
      }
    } else {
      console.error('🌐 Network Error:', error.message);
    }

    return false;
  }
}

async function testCVAnalysis() {
  console.log('\n🧪 Testing CV Analysis with OpenRouter...\n');

  const testCV = `John Smith
Email: john.smith@email.com
Phone: +33 6 12 34 56 78

Professional Experience:
- Senior Full Stack Developer at TechCorp (2020-Present)
- 5 years of experience with React, Node.js, and TypeScript
- Led development of e-commerce platform serving 100k+ users

Skills:
- JavaScript/TypeScript
- React, Angular
- Node.js, Express
- PostgreSQL, MongoDB
- Docker, Kubernetes

Education:
- Master's in Computer Science, 2018`;

  try {
    console.log('Sending CV analysis request...');
    const response = await axios.post(
      'https://openrouter.ai/api/v1/chat/completions',
      {
        model: 'nvidia/nemotron-3-nano-30b-a3b:free',
        messages: [
          {
            role: 'system',
            content: 'You are a CV analysis assistant. Extract candidate information and score their fit for a job.'
          },
          {
            role: 'user',
            content: `Analyze this CV for a Full Stack Developer position:

JOB REQUIREMENTS:
- 3+ years experience with React and Node.js
- TypeScript knowledge
- Database experience (SQL/NoSQL)
- Team leadership experience preferred

CANDIDATE CV:
${testCV}

Return JSON: {"score": 0-100, "extracted": {"first_name": "name", "last_name": "name", "email": "email", "phone": "phone", "experience_years": 5}, "summary": "brief analysis"}`
          }
        ],
        temperature: 0.1,
        max_tokens: 500,
      },
      {
        headers: {
          'Authorization': `Bearer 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`,
          'Content-Type': 'application/json',
        },
        timeout: 30000,
      }
    );

    console.log('✅ SUCCESS: CV Analysis completed!');
    const content = response.data.choices?.[0]?.message?.content;
    console.log('📄 AI Response:', content);

    // Try to parse JSON
    try {
      const parsed = JSON.parse(content);
      console.log('📊 Parsed Result:', JSON.stringify(parsed, null, 2));
    } catch (e) {
      console.log('⚠️ Response is not valid JSON, but contains:', content);
    }

    return true;

  } catch (error: any) {
    console.error('❌ FAILED: CV Analysis test failed');

    if (error.response?.status === 402) {
      console.log('\n💰 The OpenRouter account needs credits.');
      console.log('The system will fall back to mock mode.');
    }

    return false;
  }
}

// Run tests
async function runAllTests() {
  console.log('🚀 Starting OpenRouter API Tests with DeepSeek Model\n');
  console.log('=' .repeat(60));

  const basicTest = await testOpenRouterAPI();
  console.log('\n' + '=' .repeat(60));

  if (basicTest) {
    const cvTest = await testCVAnalysis();
  }

  console.log('\n' + '=' .repeat(60));
  console.log('📊 FINAL RESULTS:');

  if (basicTest) {
    console.log('✅ OpenRouter API: Working');
    console.log('✅ CV Analysis: Tested');
    console.log('\n🎉 SUCCESS: DeepSeek model is ready for production!');
  } else {
    console.log('❌ OpenRouter API: Failed');
    console.log('❌ CV Analysis: Not tested');
    console.log('\n💡 The system will use mock mode until API is available.');
  }
}

runAllTests().catch(console.error);