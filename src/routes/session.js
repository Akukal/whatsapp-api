const { Router } = require('express');

const sessionController = require('../controllers/sessionController');

const router = Router();

router.get('/status', sessionController.getStatus);
router.get('/qr', sessionController.getQrCode);
router.delete('/', sessionController.resetSession);

module.exports = router;
