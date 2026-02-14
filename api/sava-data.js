export default async function handler(req, res) {
  // Allow requests from your dashboard origin (or '*' for all)
  res.setHeader('Access-Control-Allow-Origin', 'https://ashburn-git-main-aidans-projects-44bf4a49.vercel.app');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  // Handle preflight OPTIONS request
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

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
    res.status(500).json({ error: 'Database error', details: error.message });
  }
}
