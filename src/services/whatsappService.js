const fs = require('fs');
const Pino = require('pino');
const qrcode = require('qrcode-terminal');
const {
  makeWASocket,
  DisconnectReason,
  useMultiFileAuthState,
  fetchLatestBaileysVersion,
} = require('@whiskeysockets/baileys');

const config = require('../config');
const qrStore = require('../utils/qrStore');
const { toJid } = require('../utils/phone');

const fsp = fs.promises;

let socket;
let initPromise;

const connectionState = {
  status: 'idle',
  ready: false,
  lastConnectedAt: null,
  lastDisconnectReason: null,
};

const ensureSessionDir = async () => {
  await fsp.mkdir(config.sessionFolder, { recursive: true });
};

const clearSessionFolder = async () => {
  try {
    await fsp.rm(config.sessionFolder, { recursive: true, force: true });
    console.log('Session folder deleted due to disconnect.');
  } catch (error) {
    console.error('Failed to delete session folder', error);
  }
};

const handleConnectionUpdate = async (update) => {
  const { connection, lastDisconnect, qr } = update;

  if (qr) {
    qrStore.set(qr);
    console.log('New QR generated. Retrieve it via GET /api/session/qr or check the console below.');
    qrcode.generate(qr, { small: true });
  }

  if (connection === 'connecting') {
    connectionState.status = 'connecting';
    connectionState.ready = false;
  }

  if (connection === 'open') {
    connectionState.status = 'connected';
    connectionState.ready = true;
    connectionState.lastConnectedAt = new Date().toISOString();
    qrStore.clear();
    console.log('WhatsApp socket connected.');
  }

  if (connection === 'close') {
    connectionState.status = 'disconnected';
    connectionState.ready = false;
    connectionState.lastDisconnectReason = lastDisconnect?.error?.message || 'unknown';

    const shouldReconnect =
      (lastDisconnect?.error?.output?.statusCode || lastDisconnect?.error?.statusCode) !== DisconnectReason.loggedOut;

    socket = null;

    await clearSessionFolder();
    qrStore.clear();
    connectionState.lastConnectedAt = null;

    if (shouldReconnect) {
      console.log('Connection closed. Attempting to reconnect...');
      initWhatsAppClient().catch((err) => console.error('Reconnection failed', err));
    } else {
      console.log('Session logged out and credentials were removed. Scan the new QR to re-pair.');
    }
  }
};

const createSocket = async () => {
  await ensureSessionDir();
  const { state, saveCreds } = await useMultiFileAuthState(config.sessionFolder);
  const { version } = await fetchLatestBaileysVersion();

  const sock = makeWASocket({
    version,
    auth: state,
    printQRInTerminal: false,
    logger: Pino({ level: config.baileysLogLevel }),
    browser: ['API Server', 'Chrome', '1.0.0'],
  });

  sock.ev.on('creds.update', saveCreds);
  sock.ev.on('connection.update', handleConnectionUpdate);
  sock.ev.on('messages.upsert', (m) => {
    const message = m.messages?.[0];
    if (message?.key?.remoteJid) {
      console.log(`Incoming message from ${message.key.remoteJid}`);
    }
  });

  return sock;
};

const initWhatsAppClient = async () => {
  if (socket) {
    return socket;
  }

  if (!initPromise) {
    initPromise = createSocket()
      .then((sock) => {
        socket = sock;
        return socket;
      })
      .finally(() => {
        initPromise = null;
      });
  }

  return initPromise;
};

const ensureReady = () => {
  if (!socket || !connectionState.ready) {
    throw new Error('WhatsApp client is not ready. Scan the QR code first.');
  }
};

const sendTextMessage = async ({ phoneNumber, message }) => {
  await initWhatsAppClient();
  ensureReady();

  const jid = toJid(phoneNumber);
  return socket.sendMessage(jid, { text: message.trim() });
};

const getConnectionState = () => ({
  ...connectionState,
  qr: qrStore.meta(),
});

const getLatestQr = () => qrStore.get();

const shutdown = async () => {
  if (socket) {
    try {
      socket.ev.removeAllListeners('connection.update');
      socket.ev.removeAllListeners('messages.upsert');
      if (socket?.ws) {
        socket.ws.close();
      }
    } catch (error) {
      console.error('Error while closing WhatsApp socket', error);
    } finally {
      socket = null;
    }
  }
};

const resetSession = async () => {
  await shutdown();
  await fsp.rm(config.sessionFolder, { recursive: true, force: true });
  qrStore.clear();
  connectionState.status = 'idle';
  connectionState.ready = false;
  connectionState.lastConnectedAt = null;
  connectionState.lastDisconnectReason = null;
  await initWhatsAppClient();
};

module.exports = {
  initWhatsAppClient,
  sendTextMessage,
  getConnectionState,
  getLatestQr,
  resetSession,
  shutdown,
};
