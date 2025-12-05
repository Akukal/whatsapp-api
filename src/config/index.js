const path = require('path');

const parseOrigins = (raw) =>
  raw
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

module.exports = {
  port: Number(process.env.PORT) || 3000,
  sessionFolder: process.env.SESSION_FOLDER
    ? path.resolve(process.cwd(), process.env.SESSION_FOLDER)
    : path.join(process.cwd(), 'sessions'),
  allowedOrigins: process.env.ALLOWED_ORIGINS ? parseOrigins(process.env.ALLOWED_ORIGINS) : [],
  baileysLogLevel: process.env.BAILEYS_LOG_LEVEL || 'warn',
};
