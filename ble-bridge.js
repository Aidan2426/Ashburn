const noble = require('@abandonware/noble');
const axios = require('axios');

const DEVICE_NAME = 'AshburnWatch';
const FITNESS_SERVICE_UUID = '180d';
const STEPS_CHAR_UUID = '2a37';
const HR_CHAR_UUID = '2a38';

let stepsCharacteristic;
let hrCharacteristic;

noble.on('stateChange', (state) => {
  if (state === 'poweredOn') {
    console.log('Scanning for BLE devices...');
    noble.startScanning();
  }
});

noble.on('discover', async (peripheral) => {
  if (peripheral.advertisement.localName === DEVICE_NAME) {
    console.log(`Found ${DEVICE_NAME}!`);
    noble.stopScanning();
    
    await peripheral.connectAsync();
    console.log('Connected to watch');
    
    const { characteristics } = await peripheral.discoverSomeServicesAndCharacteristicsAsync(
      [FITNESS_SERVICE_UUID],
      [STEPS_CHAR_UUID, HR_CHAR_UUID]
    );
    
    stepsCharacteristic = characteristics.find(c => c.uuid === STEPS_CHAR_UUID);
    hrCharacteristic = characteristics.find(c => c.uuid === HR_CHAR_UUID);
    
    // Subscribe to notifications
    stepsCharacteristic.on('data', (data, isNotification) => {
      const steps = data.readInt32LE(0);
      sendToServer({ steps });
    });
    
    hrCharacteristic.on('data', (data, isNotification) => {
      const heartRate = data.readInt32LE(0);
      sendToServer({ heartRate });
    });
    
    await stepsCharacteristic.subscribeAsync();
    await hrCharacteristic.subscribeAsync();
  }
});

function sendToServer(data) {
  // Send to your existing Node.js server
  axios.post('http://localhost:8080/data', {
    ...data,
    timestamp: new Date().toISOString()
  })
  .then(() => console.log('Data sent:', data))
  .catch(err => console.error('Error sending data:', err));
}