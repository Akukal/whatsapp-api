const { Router } = require('express');

const messageController = require('../controllers/messageController');
const validate = require('../middleware/validate');
const { sendTextSchema } = require('../validation/messageSchemas');

const router = Router();

router.post('/send', validate(sendTextSchema), messageController.sendTextMessage);

module.exports = router;
