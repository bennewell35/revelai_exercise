/**
 * Example usage of the RevelAi Journey Engine API
 * Run this script with: node example-usage.js
 * Make sure the server is running on port 3000 first: npm run dev
 */

const axios = require('axios');

const BASE_URL = 'http://localhost:3000/api';

async function demonstrateJourneyEngine() {
  try {
    console.log('🚀 RevelAi Journey Engine Demo\n');

    // 1. Create a complex journey
    console.log('1. Creating a complex journey...');
    const journeyData = {
      name: 'Personalized Recovery Journey',
      start_node_id: 'welcome',
      nodes: [
        {
          id: 'welcome',
          type: 'MESSAGE',
          message: 'Welcome to your personalized recovery journey!',
          next_node_id: 'language_check'
        },
        {
          id: 'language_check',
          type: 'CONDITIONAL',
          condition: {
            field: 'language',
            operator: '=',
            value: 'es'
          },
          on_true_next_node_id: 'spanish_welcome',
          on_false_next_node_id: 'age_check'
        },
        {
          id: 'spanish_welcome',
          type: 'MESSAGE',
          message: '¡Bienvenido a su viaje de recuperación personalizado!',
          next_node_id: 'age_check'
        },
        {
          id: 'age_check',
          type: 'CONDITIONAL',
          condition: {
            field: 'age',
            operator: '>=',
            value: 65
          },
          on_true_next_node_id: 'senior_delay',
          on_false_next_node_id: 'standard_delay'
        },
        {
          id: 'senior_delay',
          type: 'DELAY',
          duration_seconds: 3,
          next_node_id: 'senior_care'
        },
        {
          id: 'standard_delay',
          type: 'DELAY',
          duration_seconds: 2,
          next_node_id: 'standard_care'
        },
        {
          id: 'senior_care',
          type: 'MESSAGE',
          message: 'Special senior care instructions: Take extra rest and follow up weekly.',
          next_node_id: 'completion'
        },
        {
          id: 'standard_care',
          type: 'MESSAGE',
          message: 'Standard care instructions: Follow your recovery plan and check in bi-weekly.',
          next_node_id: 'completion'
        },
        {
          id: 'completion',
          type: 'MESSAGE',
          message: 'Thank you for choosing our care program. We\'re here to support you!',
          next_node_id: null
        }
      ]
    };

    const journeyResponse = await axios.post(`${BASE_URL}/journeys`, journeyData);
    const journeyId = journeyResponse.data.journeyId;
    console.log(`✅ Journey created with ID: ${journeyId}\n`);

    // 2. Trigger journey for a senior Spanish-speaking patient
    console.log('2. Triggering journey for senior Spanish-speaking patient...');
    const seniorPatient = {
      id: 'patient-senior-es',
      age: 72,
      language: 'es',
      condition: 'hip_replacement'
    };

    const triggerResponse = await axios.post(`${BASE_URL}/journeys/${journeyId}/trigger`, seniorPatient);
    const runId1 = triggerResponse.data.runId;
    console.log(`✅ Journey triggered with run ID: ${runId1}`);
    console.log(`📍 Location header: ${triggerResponse.headers.location}\n`);

    // 3. Trigger journey for a younger English-speaking patient
    console.log('3. Triggering journey for younger English-speaking patient...');
    const youngPatient = {
      id: 'patient-young-en',
      age: 45,
      language: 'en',
      condition: 'knee_replacement'
    };

    const triggerResponse2 = await axios.post(`${BASE_URL}/journeys/${journeyId}/trigger`, youngPatient);
    const runId2 = triggerResponse2.data.runId;
    console.log(`✅ Journey triggered with run ID: ${runId2}\n`);

    // 4. Monitor both journeys
    console.log('4. Monitoring journey progress...\n');
    
    // Check initial status
    let run1 = await axios.get(`${BASE_URL}/journeys/runs/${runId1}`);
    let run2 = await axios.get(`${BASE_URL}/journeys/runs/${runId2}`);
    
    console.log(`Senior patient journey status: ${run1.data.status} (current node: ${run1.data.currentNodeId})`);
    console.log(`Young patient journey status: ${run2.data.status} (current node: ${run2.data.currentNodeId})\n`);

    // Wait for delays to complete
    console.log('⏳ Waiting for delays to complete...\n');
    await new Promise(resolve => setTimeout(resolve, 4000));

    // Check final status
    run1 = await axios.get(`${BASE_URL}/journeys/runs/${runId1}`);
    run2 = await axios.get(`${BASE_URL}/journeys/runs/${runId2}`);
    
    console.log('📊 Final Status:');
    console.log(`Senior patient journey: ${run1.data.status} ${run1.data.completedAt ? '(completed at: ' + new Date(run1.data.completedAt).toLocaleTimeString() + ')' : ''}`);
    console.log(`Young patient journey: ${run2.data.status} ${run2.data.completedAt ? '(completed at: ' + new Date(run2.data.completedAt).toLocaleTimeString() + ')' : ''}\n`);

    // 5. Health check
    console.log('5. Checking service health...');
    const healthResponse = await axios.get(`${BASE_URL}/health`);
    console.log(`✅ Service status: ${healthResponse.data.status}\n`);

    console.log('🎉 Demo completed successfully!');
    console.log('\n📝 Check the server console to see the journey execution logs.');

  } catch (error) {
    console.error('❌ Demo failed:', error.response?.data || error.message);
    console.log('\n💡 Make sure the server is running: npm run dev');
  }
}

// Run the demo
demonstrateJourneyEngine();
