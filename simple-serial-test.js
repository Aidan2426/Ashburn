// simple-serial-test.js
const { SerialPort } = require("serialport");
const { ReadlineParser } = require("@serialport/parser-readline");

// Replace COM3 with your Arduino port if different
const port = new SerialPort({
  path: "COM3",
  baudRate: 9600,
  autoOpen: true,
});

const parser = port.pipe(new ReadlineParser({ delimiter: "\n" }));

port.on("open", () => {
  console.log("Serial port is open, listening for data...");
});

port.on("error", (err) => {
  console.error("Serial port error:", err.message);
});

parser.on("data", (line) => {
  console.log("Received:", line);
});
