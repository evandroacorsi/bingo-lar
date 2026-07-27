const os = require('os');
const WebSocket = require('ws');

const PORT = 8080;
const wss = new WebSocket.Server({ port: PORT });
const PING_MESSAGE = 'client:ping';
const PONG_MESSAGE = 'server:pong';

const getIPv4Addresses = () => {
  try {
    return Object.values(os.networkInterfaces())
      .flatMap(addresses => addresses || [])
      .filter(address => (address.family === 'IPv4' || address.family === 4) && !address.internal)
      .map(address => address.address);
  } catch (error) {
    console.warn('Nao foi possivel listar os IPs automaticamente.');
    return [];
  }
};

wss.on('connection', ws => {
  ws.on('message', message => {
    const text = message.toString();

    if (text === PING_MESSAGE) {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(PONG_MESSAGE);
      }
      return;
    }

    console.log(`Received: ${text}`);
    // Broadcast the message to all clients
    wss.clients.forEach(client => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(text);
      }
    });
  });
});

console.log(`WebSocket server running on ws://0.0.0.0:${PORT}`);
const ipAddresses = getIPv4Addresses();
ipAddresses.forEach(ip => {
  console.log(`Tela do bingo: http://${ip}:3000`);
  console.log(`Controle no celular: http://${ip}:3001`);
});
if (ipAddresses.length === 0) {
  console.log('Controle no celular: http://IP-DO-COMPUTADOR:3001');
}
