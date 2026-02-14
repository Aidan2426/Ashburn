const sqlite3 = require("sqlite3").verbose();
const db = new sqlite3.Database("steps.db");

db.run(`ALTER TABLE steps ADD COLUMN mode TEXT`, (err) => {
  if (err) {
    if (err.message.includes("duplicate column")) {
      console.log("Column 'mode' already exists. No changes made.");
    } else {
      console.error("Error adding column:", err.message);
    }
  } else {
    console.log("Column 'mode' added successfully.");
  }
  db.close();
});
