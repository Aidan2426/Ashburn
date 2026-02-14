require("dotenv").config();
const { SerialPort } = require("serialport");
const { ReadlineParser } = require("@serialport/parser-readline");
const { Pool } = require("pg");
const WebSocket = require("ws");
const fs = require("fs");
const express = require("express");
const cors = require("cors");

// ---------- EXPRESS APP ----------
const app = express();  // CREATE APP FIRST
app.use(cors());
app.use(express.json());

// THEN serve static files from 'public' directory
app.use(express.static('public'));

const HTTP_PORT = 3000;

// ---------- SERIAL (Optional - can be disabled when using BLE) ----------
const USE_SERIAL = process.env.USE_SERIAL === "true"; // Set in .env

let port, parser;

if (USE_SERIAL) {
  port = new SerialPort({
    path: "COM3",
    baudRate: 9600,
    autoOpen: true
  });

  parser = port.pipe(new ReadlineParser({ delimiter: "\n" }));
  
  parser.on("data", async (line) => {
    const parts = line.trim().split(",");

    // Expect: millis,steps,x,mode
    if (parts.length === 4) {
      const millis = Number(parts[0]);
      const steps = Number(parts[1]);
      const x = Number(parts[2]);
      const mode = parts[3];

      if (!Number.isNaN(millis)) {
        await handleSensorData({ millis, steps, x, mode });
      }
    }
  });
  
  console.log("✓ Serial connection enabled on COM3");
} else {
  console.log("✗ Serial connection disabled (using BLE mode)");
}

// ---------- POSTGRES ----------
const pool = new Pool({
  host: process.env.PG_HOST,
  port: process.env.PG_PORT,
  user: process.env.PG_USER,
  password: process.env.PG_PASSWORD,
  database: process.env.PG_DATABASE,
});

pool.connect()
  .then(() => console.log("✓ Connected to PostgreSQL"))
  .catch(err => {
    console.error("✗ Postgres connection error:", err.message);
    process.exit(1);
  });

// ---------- CSV BACKUP ----------
const csvStream = fs.createWriteStream("steps.csv", { flags: "a" }); // 'a' = append mode

// Write header only if file is new/empty
if (!fs.existsSync("steps.csv") || fs.statSync("steps.csv").size === 0) {
  csvStream.write("timestamp,millis,steps,x_accel,mode,heart_rate\n");
}

// ---------- WEBSOCKET ----------
const wss = new WebSocket.Server({ port: 8081 });

wss.on("connection", (ws) => {
  console.log("✓ WebSocket client connected");
  
  ws.on("close", () => {
    console.log("✗ WebSocket client disconnected");
  });
});

function broadcast(data) {
  wss.clients.forEach(client => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(JSON.stringify(data));
    }
  });
}

// ---------- UNIFIED DATA HANDLER ----------
async function handleSensorData(data) {
  const { millis, steps, x, mode, heartRate = null } = data;
  const timestamp = new Date().toISOString();

  // CSV backup
  csvStream.write(`${timestamp},${millis},${steps},${x},${mode},${heartRate || ''}\n`);

  // PostgreSQL insert
  try {
    await pool.query(
      `INSERT INTO steps (timestamp, millis, steps, x_accel, mode, heart_rate) 
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [timestamp, millis, steps, x, mode, heartRate]
    );
  } catch (err) {
    console.error("✗ Postgres insert error:", err.message);
  }

  // WebSocket broadcast
  broadcast({ timestamp, millis, steps, x, mode, heartRate });

  console.log(`📊 ${mode.toUpperCase()}: ${steps} steps | HR: ${heartRate || 'N/A'} | X: ${x}`);
}

// ---------- HTTP API ENDPOINTS ----------

// Health check
app.get("/health", (req, res) => {
  res.json({ 
    status: "ok", 
    serial: USE_SERIAL,
    postgres: pool.totalCount > 0,
    websocket: wss.clients.size
  });
});

// BLE data endpoint (called by ble-bridge.js)
app.post("/api/data", async (req, res) => {
  try {
    const { millis, steps, x, mode, heartRate } = req.body;

    // Validation
    if (typeof steps !== "number" || typeof millis !== "number") {
      return res.status(400).json({ error: "Invalid data format" });
    }

    await handleSensorData({ millis, steps, x, mode, heartRate });
    
    res.json({ success: true, message: "Data received" });
  } catch (error) {
    console.error("✗ Error handling BLE data:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Get recent data (for debugging/testing)
app.get("/api/data", async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 100;
    const result = await pool.query(
      "SELECT * FROM steps ORDER BY timestamp DESC LIMIT $1",
      [limit]
    );
    res.json(result.rows);
  } catch (error) {
    console.error("✗ Error fetching data:", error);
    res.status(500).json({ error: "Database query failed" });
  }
});

// Get stats (today's summary)
app.get("/api/stats", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT 
        MAX(steps) as total_steps,
        AVG(heart_rate) as avg_heart_rate,
        mode,
        COUNT(*) as data_points
      FROM steps 
      WHERE timestamp >= CURRENT_DATE
      GROUP BY mode
    `);
    res.json(result.rows);
  } catch (error) {
    console.error("✗ Error fetching stats:", error);
    res.status(500).json({ error: "Database query failed" });
  }
});

// Clear today's data (for testing)
app.delete("/api/data/today", async (req, res) => {
  try {
    const result = await pool.query(
      "DELETE FROM steps WHERE timestamp >= CURRENT_DATE"
    );
    res.json({ success: true, deleted: result.rowCount });
  } catch (error) {
    console.error("✗ Error clearing data:", error);
    res.status(500).json({ error: "Database operation failed" });
  }
});

// ---------- START SERVERS ----------
app.listen(HTTP_PORT, () => {
  console.log(`✓ HTTP server running on http://localhost:${HTTP_PORT}`);
});

console.log("\n🚀 Server running:");
console.log(`• HTTP API: http://localhost:${HTTP_PORT}`);
console.log(`• WebSocket: ws://localhost:8081`);
console.log(`• Mode: ${USE_SERIAL ? 'USB Serial' : 'BLE'}`);

// ---------- GRACEFUL SHUTDOWN ----------
process.on("SIGINT", async () => {
  console.log("\n🛑 Shutting down gracefully...");
  
  csvStream.end();
  
  if (USE_SERIAL && port) {
    port.close();
  }
  
  await pool.end();
  
  wss.close();
  
  console.log("✓ Cleanup complete");
  process.exit(0);
});