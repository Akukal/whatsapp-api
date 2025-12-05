require('dotenv').config();

const path = require('path');
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');

const config = require('./config');
const messageRoutes = require('./routes/messages');
const sessionRoutes = require('./routes/session');
const healthRoutes = require('./routes/health');
const errorHandler = require('./middleware/errorHandler');
const { initWhatsAppClient, shutdown } = require('./services/whatsappService');

const app = express();

const corsOptions = config.allowedOrigins.length
  ? {
      origin: (origin, callback) => {
        if (!origin || config.allowedOrigins.includes(origin)) {
          callback(null, true);
        } else {
          callback(new Error('Not allowed by CORS'));
        }
      },
      credentials: true,
    }
  : { origin: true, credentials: true };

app.use(cors(corsOptions));
app.use(express.json({ limit: '1mb' }));
app.use(morgan('dev'));

const staticDir = path.join(__dirname, '..', 'public');
app.use(express.static(staticDir));

app.use('/api/messages', messageRoutes);
app.use('/api/session', sessionRoutes);
app.use('/health', healthRoutes);

app.use(errorHandler);

const server = app.listen(config.port, () => {
  console.log(`WhatsApp API listening on port ${config.port}`);
});

initWhatsAppClient()
  .then(() => console.log('WhatsApp client initialised. Scan the QR via /api/session/qr'))
  .catch((err) => {
    console.error('Failed to initialise WhatsApp client', err);
    process.exitCode = 1;
  });

process.on('SIGINT', async () => {
  console.log('Gracefully shutting down...');
  await shutdown();
  server.close(() => process.exit(0));
});

process.on('SIGTERM', async () => {
  await shutdown();
  server.close(() => process.exit(0));
});
