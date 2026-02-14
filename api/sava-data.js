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
    const { steps, acceleration, mode, device_id } = req.body;

    await pool.query(
      `INSERT INTO fitness_data (steps, acceleration, mode, device_id)
       VALUES ($1, $2, $3, $4)`,
      [steps, acceleration, mode, device_id]
    );

    res.status(200).json({ success: true });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Database error' });
  }
}
