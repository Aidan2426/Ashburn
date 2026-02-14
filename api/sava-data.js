import { Pool } from 'pg';

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { steps = 0, acceleration = 0.0, mode = 'unknown', device_id = 'test-device' } = req.body;

    // Insert directly into existing table
    const result = await pool.query(
      `INSERT INTO fitness_data (steps, acceleration, mode, device_id)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [steps, acceleration, mode, device_id]
    );

    console.log('✅ Inserted:', result.rows[0]);

    res.status(200).json({
      success: true,
      inserted: result.rows[0]
    });
  } catch (error) {
    console.error('❌ Database error:', error);
    res.status(500).json({ 
      error: 'Database operation failed', 
      details: error.message 
    });
  }
}