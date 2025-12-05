const QRCode = require('qrcode');
const asyncHandler = require('../middleware/asyncHandler');
const whatsappService = require('../services/whatsappService');
const qrStore = require('../utils/qrStore');

exports.getStatus = (_req, res) => {
  res.json(whatsappService.getConnectionState());
};

exports.getQrCode = asyncHandler(async (_req, res) => {
  const qr = whatsappService.getLatestQr();
  if (!qr) {
    return res.status(404).json({ message: 'QR code not available. Client might already be connected.' });
  }

  const dataUrl = await QRCode.toDataURL(qr.code, {
    margin: 1,
    scale: 8,
    color: {
      dark: '#000000',
      light: '#ffffff',
    },
  });

  qrStore.updateDataUrl(dataUrl);

  res.json({
    code: qr.code,
    dataUrl,
    generatedAt: qr.generatedAt,
  });
});

exports.resetSession = asyncHandler(async (_req, res) => {
  await whatsappService.resetSession();
  res.json({ success: true, message: 'Session cleared. Re-scan QR to pair the device.' });
});
