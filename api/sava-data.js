import { Pool } from 'pg';

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});

export default async function handler(req, res) {
  try {
    const result = await pool.query('SELECT NOW()');
    console.log('Neon connection test result:', result.rows[0]);
    res.status(200).json({ success: true, time: result.rows[0].now });
  } catch (error) {
    console.error('Neon connection failed', error);
    res.status(500).json({ error: 'Database connection failed', details: error.message });
  }
}
