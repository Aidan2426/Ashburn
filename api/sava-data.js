import { Pool } from 'pg';

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: {
    rejectUnauthorized: false,
  },
});

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    // Just log the request body
    console.log('Received request body:', req.body);

    // Test query: just select current time from Neon
    const result = await pool.query('SELECT NOW() AS now');
    console.log('Neon connection test result:', result.rows[0]);

    // Respond with success + current time from Neon
    res.status(200).json({ success: true, time: result.rows[0].now });
  } catch (error) {
    console.error('Database connection test failed:', error);
    res.status(500).json({ error: 'Database connection failed', details: error.message });
  }
}
