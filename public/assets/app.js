const QRCodeLib = window.QRCode || (window.qrcode && window.qrcode.QRCode);
const statusBadge = document.getElementById('runtime-status');
const refreshButton = document.getElementById('refresh-status');
const qrPill = document.getElementById('qr-pill');
const lastConnected = document.getElementById('last-connected');
const lastReason = document.getElementById('last-reason');
const qrMeta = document.getElementById('qr-meta');
const grabQrBtn = document.getElementById('grab-qr');
const resetSessionBtn = document.getElementById('reset-session');
const qrCanvas = document.getElementById('qr-canvas');
const qrContext = qrCanvas.getContext('2d');
const qrHint = document.getElementById('qr-hint');
const sendForm = document.getElementById('send-form');
const toast = document.getElementById('toast');

const statusClassMap = {
  idle: 'badge-idle',
  connecting: 'badge-connecting',
  connected: 'badge-connected',
  disconnected: 'badge-disconnected',
};

const showToast = (message, variant = 'success') => {
  toast.textContent = message;
  toast.className = `toast show ${variant}`;
  setTimeout(() => {
    toast.className = 'toast';
  }, 2800);
};

const fetchStatus = async () => {
  try {
    refreshButton.disabled = true;
    const res = await fetch('/api/session/status');
    if (!res.ok) throw new Error('Gagal mengambil status');
    const data = await res.json();
    renderStatus(data);
  } catch (error) {
    console.error(error);
    showToast(error.message, 'error');
  } finally {
    refreshButton.disabled = false;
  }
};

const renderStatus = (state) => {
  const cls = statusClassMap[state.status] || 'badge-idle';
  statusBadge.className = `badge ${cls}`;
  statusBadge.textContent = state.status.toUpperCase();

  lastConnected.textContent = state.lastConnectedAt ? new Date(state.lastConnectedAt).toLocaleString() : '—';
  lastReason.textContent = state.lastDisconnectReason || '—';

  if (state.qr?.available) {
    qrPill.textContent = 'QR tersedia';
    qrMeta.textContent = `Terbit: ${new Date(state.qr.generatedAt).toLocaleTimeString()}`;
  } else {
    qrPill.textContent = 'QR tidak tersedia';
    qrMeta.textContent = 'Tidak ada / sudah terhubung';
    clearQrCanvas();
  }
};

const drawQr = (code, dataUrl) => {
  qrHint.textContent = '';

  if (dataUrl) {
    const img = new Image();
    img.onload = () => {
      qrCanvas.width = img.width;
      qrCanvas.height = img.height;
      qrContext.clearRect(0, 0, qrCanvas.width, qrCanvas.height);
      qrContext.drawImage(img, 0, 0, qrCanvas.width, qrCanvas.height);
      showToast('QR diperbarui. Scan sekarang.');
    };
    img.onerror = (err) => {
      console.error('Failed to load QR data URL', err);
      if (code) {
        drawWithClientLib(code);
      } else {
        showToast('Gagal memuat QR. Coba lagi.', 'error');
      }
    };
    img.src = dataUrl;
    return;
  }

  if (code) {
    drawWithClientLib(code);
    return;
  }

  showToast('QR belum tersedia.', 'error');
};

const drawWithClientLib = (code) => {
  if (!QRCodeLib) {
    showToast('QR library belum termuat. Reload halaman.', 'error');
    return;
  }

  QRCodeLib.toCanvas(qrCanvas, code, { margin: 1, scale: 6 }, (err) => {
    if (err) {
      console.error(err);
      showToast('Gagal menggambar QR', 'error');
      return;
    }
    showToast('QR diperbarui. Scan sekarang.');
  });
};

const clearQrCanvas = () => {
  qrContext.clearRect(0, 0, qrCanvas.width, qrCanvas.height);
  qrHint.textContent = 'QR belum tersedia. Tekan "Ambil QR" jika status siap.';
};

const requestQr = async () => {
  try {
    grabQrBtn.disabled = true;
    const res = await fetch('/api/session/qr');
    if (!res.ok) {
      const error = await res.json().catch(() => ({}));
      throw new Error(error.message || 'QR belum siap. Coba lagi.');
    }
    const qr = await res.json();
    drawQr(qr.code, qr.dataUrl);
  } catch (error) {
    showToast(error.message, 'error');
  } finally {
    grabQrBtn.disabled = false;
  }
};

const resetSession = async () => {
  if (!confirm('Reset sesi? Anda perlu scan QR ulang.')) return;
  try {
    resetSessionBtn.disabled = true;
    const res = await fetch('/api/session', { method: 'DELETE' });
    if (!res.ok) throw new Error('Gagal reset sesi');
    clearQrCanvas();
    await fetchStatus();
    showToast('Sesi direset. Tunggu QR baru.', 'success');
  } catch (error) {
    showToast(error.message, 'error');
  } finally {
    resetSessionBtn.disabled = false;
  }
};

const sendMessage = async (event) => {
  event.preventDefault();
  const phoneNumber = document.getElementById('phone-input').value.trim();
  const message = document.getElementById('message-input').value.trim();

  if (!phoneNumber || !message) return;

  const payload = { phoneNumber, message };

  try {
    const res = await fetch('/api/messages/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const error = await res.json().catch(() => ({}));
      throw new Error(error.error || 'Pengiriman gagal');
    }

    document.getElementById('message-input').value = '';
    showToast('Pesan dikirim!');
  } catch (error) {
    showToast(error.message, 'error');
  }
};

refreshButton.addEventListener('click', fetchStatus);
grabQrBtn.addEventListener('click', requestQr);
resetSessionBtn.addEventListener('click', resetSession);
sendForm.addEventListener('submit', sendMessage);

fetchStatus();
setInterval(fetchStatus, 10000);
