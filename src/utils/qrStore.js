let qrPayload = null;

const set = (code) => {
  qrPayload = {
    code,
    generatedAt: new Date().toISOString(),
  };
};

const get = () => qrPayload;

const clear = () => {
  qrPayload = null;
};

const meta = () =>
  qrPayload
    ? {
        available: true,
        generatedAt: qrPayload.generatedAt,
      }
    : { available: false };

module.exports = { set, get, clear, meta };
