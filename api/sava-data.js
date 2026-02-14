import { Pool } from 'pg';

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { steps, acceleration, mode, device_id } = req.body;

  console.log('Received data:', { steps, acceleration, mode, device_id });

  try {
    const result = await pool.query(
      `INSERT INTO fitness_data (steps, acceleration, mode, device_id)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [steps, acceleration, mode, device_id]
    );

    console.log('Inserted row:', result.rows[0]);

    res.status(200).json({ success: true, time: new Date(), row: result.rows[0] });
  } catch (err) {
    console.error('DB insert error:', err);
    res.status(500).json({ error: 'Database insert failed', details: err.message });
  }
}
