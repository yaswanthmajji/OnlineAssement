const pool = require('./db');
const bcrypt = require('bcrypt');

async function seedDemoUsers() {
  try {
    const adminHash = await bcrypt.hash('Admin@123', 10);
    const candidateHash = await bcrypt.hash('Candidate@123', 10);
    const interviewerHash = await bcrypt.hash('Interviewer@123', 10);

    // 1. Admin
    await pool.query(`
      INSERT INTO users (organization_id, name, email, password_hash, role)
      VALUES (1, 'System Administrator', 'admin@proctorguard.com', $1, 'ADMIN')
      ON CONFLICT (email) DO UPDATE SET password_hash = $1, role = 'ADMIN', name = 'System Administrator'
    `, [adminHash]);

    // 2. Candidate
    const dummyEmbedding = JSON.stringify(new Array(128).fill(0.1));
    const dummyPhoto = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=';

    const candRes = await pool.query(`
      INSERT INTO users (organization_id, name, email, password_hash, role, face_embedding, photo_data)
      VALUES (1, 'Alex Johnson', 'candidate@proctorguard.com', $1, 'CANDIDATE', $2, $3)
      ON CONFLICT (email) DO UPDATE SET password_hash = $1, role = 'CANDIDATE', name = 'Alex Johnson', face_embedding = $2, photo_data = $3
      RETURNING id
    `, [candidateHash, dummyEmbedding, dummyPhoto]);

    const candidateUserId = candRes.rows[0].id;
    
    // Check if candidate entry exists
    const existingCand = await pool.query(`SELECT id FROM candidates WHERE user_id = $1`, [candidateUserId]);
    if (existingCand.rows.length === 0) {
      await pool.query(`
        INSERT INTO candidates (user_id, organization_id, candidate_code, face_embedding, photo_data)
        VALUES ($1, 1, 'CND-DEMO-001', $2, $3)
      `, [candidateUserId, dummyEmbedding, dummyPhoto]);
    } else {
      await pool.query(`
        UPDATE candidates SET face_embedding = $1, photo_data = $2 WHERE user_id = $3
      `, [dummyEmbedding, dummyPhoto, candidateUserId]);
    }

    // 3. Interviewer
    await pool.query(`
      INSERT INTO users (organization_id, name, email, password_hash, role)
      VALUES (1, 'Dr. Sarah Connor', 'interviewer@proctorguard.com', $1, 'INTERVIEWER')
      ON CONFLICT (email) DO UPDATE SET password_hash = $1, role = 'INTERVIEWER', name = 'Dr. Sarah Connor'
    `, [interviewerHash]);

    console.log('✅ Demo accounts seeded successfully:');
    console.log('--------------------------------------------------');
    console.log('1. ADMIN       : admin@proctorguard.com       | Password: Admin@123');
    console.log('2. CANDIDATE   : candidate@proctorguard.com   | Password: Candidate@123');
    console.log('3. INTERVIEWER : interviewer@proctorguard.com | Password: Interviewer@123');
    console.log('--------------------------------------------------');
    process.exit(0);
  } catch (err) {
    console.error('❌ Error seeding users:', err);
    process.exit(1);
  }
}

seedDemoUsers();
