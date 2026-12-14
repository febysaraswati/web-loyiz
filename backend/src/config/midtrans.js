const path = require('path');
const crypto = require('crypto');
const midtransClient = require('midtrans-client');

require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

function isPlaceholderKey(val) {
  const s = String(val || '').trim();
  return !s || s.includes('ISI_') || s.includes('YOUR_');
}

function isProductionMode() {
  return process.env.MIDTRANS_IS_PRODUCTION === 'true';
}

function isMidtransConfigured() {
  return (
    !isPlaceholderKey(process.env.MIDTRANS_SERVER_KEY) &&
    !isPlaceholderKey(process.env.MIDTRANS_CLIENT_KEY)
  );
}

function getSnapScriptUrl() {
  return isProductionMode()
    ? 'https://app.midtrans.com/snap/snap.js'
    : 'https://app.sandbox.midtrans.com/snap/snap.js';
}

function verifyMidtransSignature({ order_id, status_code, gross_amount, signature_key }) {
  const serverKey = String(process.env.MIDTRANS_SERVER_KEY || '').trim();
  if (!serverKey || !order_id || !status_code || !gross_amount || !signature_key) {
    return false;
  }

  const raw = `${order_id}${status_code}${gross_amount}${serverKey}`;
  const expected = crypto.createHash('sha512').update(raw).digest('hex');

  const expectedBuf = Buffer.from(expected, 'utf8');
  const receivedBuf = Buffer.from(String(signature_key).trim().toLowerCase(), 'utf8');
  if (expectedBuf.length !== receivedBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(expectedBuf, receivedBuf);
}

function getSnapClient() {
  return new midtransClient.Snap({
    isProduction: isProductionMode(),
    serverKey: String(process.env.MIDTRANS_SERVER_KEY || '').trim(),
    clientKey: String(process.env.MIDTRANS_CLIENT_KEY || '').trim(),
  });
}

const snap = getSnapClient();

module.exports = snap;
module.exports.getSnapClient = getSnapClient;
module.exports.isProductionMode = isProductionMode;
module.exports.isMidtransConfigured = isMidtransConfigured;
module.exports.getSnapScriptUrl = getSnapScriptUrl;
module.exports.verifyMidtransSignature = verifyMidtransSignature;
