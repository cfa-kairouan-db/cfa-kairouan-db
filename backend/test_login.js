const bcrypt = require('bcryptjs');

async function testPassword() {
    const hash = '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi';
    
    console.log('Testing password "admin123":');
    const match1 = await bcrypt.compare('admin123', hash);
    console.log('admin123:', match1);
    
    console.log('Testing password "admin":');
    const match2 = await bcrypt.compare('admin', hash);
    console.log('admin:', match2);
    
    console.log('Testing password "password":');
    const match3 = await bcrypt.compare('password', hash);
    console.log('password:', match3);
    
    // Generate new hash for admin123
    const newHash = await bcrypt.hash('admin123', 10);
    console.log('\nNew hash for admin123:', newHash);
    
    const matchNew = await bcrypt.compare('admin123', newHash);
    console.log('New hash verification:', matchNew);
    
    process.exit(0);
}

testPassword().catch(console.error);
