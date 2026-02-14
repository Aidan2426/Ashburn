import { neon } from '@neondatabase/serverless';

export default async function handler(req, res) {
  // Only allow POST requests
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { steps, acceleration, mode, device_id } = req.body;

    // Validate data
    if (typeof steps !== 'number') {
      return res.status(400).json({ error: 'Invalid data' });
    }

    // Connect to Neon
    const sql = neon(process.env.DATABASE_URL);

    // Insert data
    await sql`
      INSERT INTO fitness_data (steps, acceleration, mode, device_id, timestamp)
      VALUES (${steps}, ${acceleration}, ${mode}, ${device_id || 'unknown'}, NOW())
    `;

    res.status(200).json({ success: true, message: 'Data saved' });
  } catch (error) {
    console.error('Database error:', error);
    res.status(500).json({ error: 'Failed to save data', details: error.message });
  }
}