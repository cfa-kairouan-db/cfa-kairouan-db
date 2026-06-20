const axios = require('axios');

async function testDashboardAPI() {
    try {
        console.log('🔍 Testing Dashboard API with real authentication...\n');
        
        // Login to get token
        console.log('1. Logging in...');
        const loginResponse = await axios.post('http://localhost:5001/api/auth/login', {
            email: 'admin@cfa-kairouan.tn',
            password: 'password'
        });
        
        const token = loginResponse.data.token;
        console.log('✅ Login successful');
        
        // Test dashboard stats
        console.log('\n2. Getting dashboard stats...');
        const dashboardResponse = await axios.get('http://localhost:5001/api/dashboard/stats', {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        console.log('📊 Dashboard Stats Response:');
        console.log(JSON.stringify(dashboardResponse.data, null, 2));
        
        // Test with different user (reception)
        console.log('\n3. Testing with reception user...');
        const receptionLogin = await axios.post('http://localhost:5001/api/auth/login', {
            email: 'reception_orientation@cfa-kairouan.tn',
            password: 'password'
        });
        
        const receptionToken = receptionLogin.data.token;
        const receptionStats = await axios.get('http://localhost:5001/api/dashboard/stats', {
            headers: {
                'Authorization': `Bearer ${receptionToken}`
            }
        });
        
        console.log('📋 Reception Dashboard Stats:');
        console.log(JSON.stringify(receptionStats.data, null, 2));
        
    } catch (error) {
        console.error('❌ API Test failed:', error.message);
        if (error.response) {
            console.error('Status:', error.response.status);
            console.error('Data:', error.response.data);
        }
    }
}

testDashboardAPI();
