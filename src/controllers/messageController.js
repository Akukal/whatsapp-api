const asyncHandler = require('../middleware/asyncHandler');
const whatsappService = require('../services/whatsappService');

exports.sendTextMessage = asyncHandler(async (req, res) => {
  const { phoneNumber, message } = req.body;
  const response = await whatsappService.sendTextMessage({ phoneNumber, message });

  res.status(202).json({
    success: true,
    to: response.key.remoteJid,
    messageId: response.key.id,
  });
});
