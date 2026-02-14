import { Pool } from 'pg';

// Pool reads connection info from Vercel environment variable
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }, // Required for Neon
});

export default async function handler(req, res) {
  // Only allow POST
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    // Read body data (or provide defaults for testing)
    const { steps = 0, acceleration = 0.0, mode = 'unknown', device_id = 'test-device' } = req.body;

    // Optional: check if table exists (creates it if missing)
    await pool.query(`
      CREATE TABLE IF NOT EXISTS fitness_data (
        id SERIAL PRIMARY KEY,
        steps INTEGER,
        acceleration REAL,
        mode VARCHAR(50),
        device_id VARCHAR(50),
        created_at TIMESTAMP DEFAULT NOW()
      )
    `);

    // Insert row and return it
    const result = await pool.query(
      `INSERT INTO fitness_data (steps, acceleration, mode, device_id)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [steps, acceleration, mode, device_id]
    );

    console.log('Inserted row:', result.rows[0]);

    // Return success + inserted row + current DB time
    const nowResult = await pool.query('SELECT NOW()');
    res.status(200).json({
      success: true,
      inserted: result.rows[0],
      time: nowResult.rows[0].now,
    });
  } catch (error) {
    console.error('Database operation failed:', error);
    res.status(500).json({ error: 'Database operation failed', details: error.message });
  }
}
