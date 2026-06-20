const db = require('./config/database');

async function checkRealData() {
    try {
        console.log('🔍 Checking real data in database tables...\n');
        
        
        // Check conventions table
        const [conventions] = await db.query('SELECT COUNT(*) as total FROM conventions');
        console.log(`\n🤝 Conventions: ${conventions[0].total} records`);
        
        if (conventions[0].total > 0) {
            const [sampleConventions] = await db.query('SELECT * FROM conventions LIMIT 3');
            console.log('Sample conventions:', sampleConventions.map(c => ({
                id: c.id,
                nom: c.nom_entreprise,
                sujet: c.sujet_convention,
                date: c.created_at
            })));
        }
        
        // Check contrats_apprentissage table
        const [contrats] = await db.query('SELECT COUNT(*) as total FROM contrats_apprentissage');
        console.log(`\n🎓 Contrats Apprentissage: ${contrats[0].total} records`);
        
        if (contrats[0].total > 0) {
            const [sampleContrats] = await db.query('SELECT * FROM contrats_apprentissage LIMIT 3');
            console.log('Sample contrats:', sampleContrats.map(c => ({
                id: c.id,
                apprenti: c.nom_apprenti,
                entreprise: c.nom_entreprise,
                date: c.created_at
            })));
        }
        
        // Check stages table
        const [stages] = await db.query('SELECT COUNT(*) as total FROM stages');
        console.log(`\n📈 Stages: ${stages[0].total} records`);
        
        if (stages[0].total > 0) {
            const [sampleStages] = await db.query('SELECT * FROM stages LIMIT 3');
            console.log('Sample stages:', sampleStages.map(s => ({
                id: s.id,
                stagiaire: s.nom_stagiaire,
                entreprise: s.entreprise,
                etat: s.etat_stage,
                date: s.created_at
            })));
        }
        
        console.log('\n✅ Real data check completed');
        
    } catch (error) {
        console.error('❌ Error checking real data:', error.message);
    } finally {
        process.exit(0);
    }
}

checkRealData();
