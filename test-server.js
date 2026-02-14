const express = require('express');
const app = express();

// Serve files from 'public' folder
app.use(express.static('public'));

app.listen(3000, () => {
  console.log('Server running at http://localhost:3000');
  console.log('Open: http://localhost:3000/ble-debug.html');
});