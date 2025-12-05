const Joi = require('joi');

const E164_REGEX = /^\+?\d{8,15}$/;

const sendTextSchema = Joi.object({
  phoneNumber: Joi.string()
    .trim()
    .pattern(E164_REGEX)
    .required()
    .messages({ 'string.pattern.base': 'Phone number must be numeric and include the country code.' }),
  message: Joi.string().trim().min(1).max(1000).required(),
});

module.exports = { sendTextSchema };
