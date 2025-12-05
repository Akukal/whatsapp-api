const toJid = (input) => {
  if (!input) {
    throw new Error('Phone number is required');
  }

  const digits = input.replace(/\D/g, '');

  if (digits.length < 8) {
    throw new Error('Phone number must include country code and be at least 8 digits');
  }

  return `${digits}@s.whatsapp.net`;
};

module.exports = { toJid };
