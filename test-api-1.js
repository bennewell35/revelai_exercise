// Test API #1: POST /journeys
const axios = require('axios');

async function testCreateJourney() {
  console.log('🧪 Testing API #1: POST /journeys\n');
  
  const journeyData = {
    name: "Manual Test Journey",
    start_node_id: "welcome",
    nodes: [
      {
        id: "welcome",
        type: "MESSAGE",
        message: "Welcome to your test journey!",
        next_node_id: "age_check"
      },
      {
        id: "age_check",
        type: "CONDITIONAL",
        condition: {
          field: "age",
          operator: ">=",
          value: 65
        },
        on_true_next_node_id: "senior_message",
        on_false_next_node_id: "standard_message"
      },
      {
        id: "senior_message",
        type: "MESSAGE",
        message: "Senior care pathway activated",
        next_node_id: null
      },
      {
        id: "standard_message",
        type: "MESSAGE",
        message: "Standard care pathway activated",
        next_node_id: null
      }
    ]
  };

  try {
    console.log('📤 Sending POST request to /api/journeys...');
    console.log('📋 Journey data:', JSON.stringify(journeyData, null, 2));
    
    const response = await axios.post('http://localhost:3000/api/journeys', journeyData);
    
    console.log('\n✅ SUCCESS!');
    console.log('📊 Status Code:', response.status);
    console.log('📄 Response:', response.data);
    console.log('🆔 Journey ID:', response.data.journeyId);
    
    // Verify response structure
    if (response.status === 201 && response.data.journeyId) {
      console.log('\n🎯 API #1 VERIFIED: Journey creation working perfectly!');
      return response.data.journeyId;
    } else {
      console.log('\n❌ Unexpected response structure');
    }
    
  } catch (error) {
    console.error('\n❌ ERROR:', error.response?.data || error.message);
  }
}

testCreateJourney();
