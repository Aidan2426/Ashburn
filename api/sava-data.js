import { Pool } from 'pg';

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});

export default async function handler(req, res) {
  // Set CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  // Handle OPTIONS preflight
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { steps, acceleration, mode, device_id } = req.body;

    console.log('📥 Received:', { steps, acceleration, mode, device_id });

    // Validate required fields
    if (steps === undefined || steps === null) {
      return res.status(400).json({ error: 'steps is required' });
    }

    // Insert into database
    const result = await pool.query(
      `INSERT INTO fitness_data (steps, acceleration, mode, device_id, created_at)
       VALUES ($1, $2, $3, $4, NOW())
       RETURNING id, steps, acceleration, mode, device_id, created_at`,
      [
        parseInt(steps),
        parseFloat(acceleration || 0),
        mode || 'unknown',
        device_id || 'unknown'
      ]
    );

    const inserted = result.rows[0];
    console.log('✅ Inserted row:', inserted);

    res.status(200).json({
      success: true,
      inserted: inserted
    });

  } catch (error) {
    console.error('❌ Database error:', error);
    res.status(500).json({
      success: false,
      error: 'Database operation failed',
      details: error.message,
      stack: error.stack
    });
  }
}