let qrPayload = null;

const set = (code) => {
  qrPayload = {
    code,
    dataUrl: null,
    generatedAt: new Date().toISOString(),
  };
};

const get = () => qrPayload;

const updateDataUrl = (dataUrl) => {
  if (qrPayload) {
    qrPayload.dataUrl = dataUrl;
  }
};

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

module.exports = { set, get, clear, meta, updateDataUrl };
