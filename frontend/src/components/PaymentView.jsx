import { useState } from 'react';

function formatRupiah(angka) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Number(angka) || 0);
}

function formatDateTime(dateInput) {
  if (!dateInput) return '-';
  try {
    return new Intl.DateTimeFormat('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(dateInput));
  } catch {
    return '-';
  }
}

const PAYMENT_METHODS = [
  { id: 'QRIS', label: 'QRIS (Scan Instan)', desc: 'GoPay, OVO, DANA, ShopeePay, Mobile Banking' },
  { id: 'BANK_TRANSFER', label: 'Transfer Bank / Virtual Account', desc: 'BCA, Mandiri, BNI, BRI' },
  { id: 'EWALLET', label: 'E-Wallet', desc: 'Pembayaran dompet digital langsung' },
];

export default function PaymentView({
  user,
  items = [],
  totalAmount = 0,
  orderResult,
  midtransConfig,
  loading,
  error,
  statusMsg,
  onPayNow,
  onReopenSnap,
  onCheckStatus,
  onSimulateWebhook,
  onBackToCart,
  onGoToOrders,
  onBackToCatalog,
}) {
  const [method, setMethod] = useState('QRIS');

  const displayItems = orderResult?.items?.length ? orderResult.items : items;
  const finalTotal =
    orderResult?.totalAmount != null ? Number(orderResult.totalAmount) : Number(totalAmount) || 0;
  const status = String(orderResult?.paymentStatus || '').toUpperCase();
  const hasOrder = Boolean(orderResult);
  const isPaid = status === 'PAID';
  const isPending = status === 'PENDING';
  const isFailedOrExpired = status === 'EXPIRED' || status === 'FAILED';
  const isSandboxConfigured = Boolean(midtransConfig?.isConfigured);

  return (
    <section className="mb-6 rounded-2xl border border-amber-200/80 bg-white p-6 shadow-sm">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-bold text-slate-900">
              {isPaid
                ? 'Pembayaran Berhasil (LUNAS)'
                : isPending
                  ? 'Menunggu Pembayaran Midtrans'
                  : isFailedOrExpired
                    ? 'Pembayaran Gagal / Kedaluwarsa'
                    : 'Rincian Pesanan & Pembayaran'}
            </h2>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                isSandboxConfigured
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-amber-100 text-amber-800'
              }`}
            >
              {isSandboxConfigured ? 'Midtrans Sandbox Aktif' : 'Mode Simulasi Lokal'}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-slate-500">
            {hasOrder
              ? `Kode Pesanan: ${orderResult.orderCode}`
              : 'Periksa rincian pesanan Anda lalu lanjutkan ke Midtrans Sandbox'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!hasOrder && (
            <button
              type="button"
              onClick={onBackToCart}
              className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-amber-50"
            >
              ← Kembali ke Keranjang
            </button>
          )}
          <button
            type="button"
            onClick={onBackToCatalog}
            className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-amber-50"
          >
            Katalog
          </button>
        </div>
      </div>

      {/* Info jika Midtrans Sandbox keys belum diisi di backend/.env */}
      {!isSandboxConfigured && (
        <div className="mb-5 rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 text-xs text-amber-900">
          <p className="font-bold">Midtrans Sandbox Key Belum Diatur</p>
          <p className="mt-0.5 leading-relaxed">
            Untuk memunculkan popup pembayaran Midtrans Snap asli, isi{' '}
            <code className="rounded bg-white px-1 py-0.5 font-semibold">MIDTRANS_SERVER_KEY</code>{' '}
            dan{' '}
            <code className="rounded bg-white px-1 py-0.5 font-semibold">MIDTRANS_CLIENT_KEY</code>{' '}
            (Sandbox) di <code className="rounded bg-white px-1 py-0.5 font-semibold">backend/.env</code>{' '}
            lalu restart backend. Sementara itu, Anda tetap bisa menguji alur webhook lokal di bawah.
          </p>
        </div>
      )}

      {/* Rincian Item Pesanan */}
      <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
        <div className="mb-3 flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Rincian Produk
          </span>
          {hasOrder && (
            <span
              className={`rounded-full px-3 py-0.5 text-xs font-bold ${
                isPaid
                  ? 'bg-emerald-100 text-emerald-800'
                  : isPending
                    ? 'bg-amber-100 text-amber-800'
                    : 'bg-red-100 text-red-800'
              }`}
            >
              {status}
            </span>
          )}
        </div>

        <div className="divide-y divide-slate-200/80">
          {displayItems.map((item, idx) => {
            const nama = item.nama_produk || item.namaProduk || item.kode_produk || 'Produk Celana';
            const qty = Number(item.qty) || 1;
            const harga = Number(item.harga) || 0;
            return (
              <div
                key={item.id || item.productId || idx}
                className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm"
              >
                <div>
                  <p className="font-semibold text-slate-900">{nama}</p>
                  <p className="text-xs text-slate-500">
                    {item.ukuran ? `Size ${item.ukuran} • ` : ''}
                    {harga > 0 ? `${formatRupiah(harga)} × ${qty}` : `Jumlah: ${qty}`}
                  </p>
                </div>
                {harga > 0 && (
                  <span className="font-bold text-slate-900">{formatRupiah(harga * qty)}</span>
                )}
              </div>
            );
          })}
        </div>

        <div className="mt-3 flex items-center justify-between border-t border-slate-200 pt-3">
          <span className="text-sm font-semibold text-slate-700">Total Pembayaran</span>
          <span className="text-xl font-extrabold text-orange-600">
            {formatRupiah(finalTotal)}
          </span>
        </div>
      </div>

      {/* Belum checkout: pilih metode & bayar */}
      {!hasOrder ? (
        <div className="mt-5">
          <p className="mb-2.5 text-xs font-bold uppercase tracking-wider text-slate-500">
            Pilih Metode Pembayaran
          </p>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {PAYMENT_METHODS.map((pm) => {
              const active = method === pm.id;
              return (
                <button
                  key={pm.id}
                  type="button"
                  onClick={() => setMethod(pm.id)}
                  className={`rounded-xl border p-3.5 text-left transition ${
                    active
                      ? 'border-orange-500 bg-amber-50/90 ring-2 ring-orange-500/20'
                      : 'border-slate-200 bg-white hover:border-amber-300 hover:bg-amber-50/40'
                  }`}
                >
                  <p className="text-sm font-bold text-slate-900">{pm.label}</p>
                  <p className="mt-0.5 text-xs text-slate-500">{pm.desc}</p>
                </button>
              );
            })}
          </div>

          {error && <p className="mt-3 text-xs font-semibold text-red-700">{error}</p>}

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
            <span className="text-xs text-slate-500">
              Akun: <strong className="text-slate-800">{user?.email || '-'}</strong> • Metode:{' '}
              <strong className="text-slate-800">{method}</strong>
            </span>

            <button
              type="button"
              disabled={loading || !user || user.role !== 'customer'}
              onClick={() => onPayNow(method)}
              className="rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:from-amber-400 hover:to-orange-600 disabled:cursor-not-allowed disabled:opacity-45"
            >
              {loading
                ? 'Memproses Pembayaran...'
                : isSandboxConfigured
                  ? `Bayar via Midtrans (${formatRupiah(finalTotal)})`
                  : `Buat Pesanan (${formatRupiah(finalTotal)})`}
            </button>
          </div>
        </div>
      ) : isPaid ? (
        /* Status PAID */
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
          <div>
            <p className="text-sm font-bold text-emerald-900">
              Pembayaran via {orderResult.paymentMethod || method} telah dikonfirmasi (LUNAS).
            </p>
            <p className="mt-0.5 text-xs text-emerald-700">
              Pesanan <strong className="font-semibold">{orderResult.orderCode}</strong> siap
              diproses.
              {orderResult.paidAt ? ` • Dibayar: ${formatDateTime(orderResult.paidAt)}` : ''}
            </p>
          </div>

          <button
            type="button"
            onClick={onGoToOrders}
            className="rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:from-amber-400 hover:to-orange-600"
          >
            Lihat Riwayat Pesanan
          </button>
        </div>
      ) : isPending ? (
        /* Status PENDING: opsi buka Snap, cek status Midtrans API, atau uji webhook lokal */
        <div className="mt-5 space-y-4">
          {error && <p className="text-xs font-semibold text-red-700">{error}</p>}
          {statusMsg && <p className="text-xs font-semibold text-emerald-700">{statusMsg}</p>}

          <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4">
            <p className="text-sm font-bold text-amber-950">
              Pesanan {orderResult.orderCode} sedang menunggu konfirmasi pembayaran
            </p>
            <p className="mt-1 text-xs text-amber-800">
              {orderResult.snapToken || isSandboxConfigured
                ? 'Klik "Buka Popup Midtrans Snap" untuk membayar via Midtrans, lalu klik "Cek Status Midtrans API" jika webhook localhost belum terhubung ke internet.'
                : 'Gunakan tombol simulasi webhook di bawah untuk menguji pembaruan status ke MongoDB via endpoint webhook.'}
            </p>

            <div className="mt-3 flex flex-wrap items-center gap-2.5">
              {(orderResult.snapToken || isSandboxConfigured) && (
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => onReopenSnap?.(orderResult)}
                  className="rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-4 py-2 text-xs font-bold text-white shadow-sm hover:from-amber-400 hover:to-orange-600 disabled:opacity-50"
                >
                  Buka Popup Midtrans Snap
                </button>
              )}

              {orderResult.redirectUrl && (
                <a
                  href={orderResult.redirectUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  Buka Link Midtrans ↗
                </a>
              )}

              {isSandboxConfigured && (
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => onCheckStatus?.(orderResult.orderCode)}
                  className="rounded-xl border border-emerald-500 bg-emerald-50 px-4 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-100 disabled:opacity-50"
                >
                  {loading ? 'Mengecek...' : 'Cek Status Midtrans API'}
                </button>
              )}
            </div>
          </div>

          {/* Simulasi Webhook Lokal */}
          <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4">
            <p className="text-xs font-bold text-slate-700">
              Simulasi Webhook Sandbox (Testing Lokal)
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500">
              Menguji transisi status database &amp; pengembalian stok transaksi MongoDB jika server lokal belum memakai tunnel/ngrok.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                disabled={loading}
                onClick={() =>
                  onSimulateWebhook?.(
                    orderResult.orderCode,
                    'settlement',
                    orderResult.paymentMethod || method
                  )
                }
                className="rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                Simulasi: Settlement (LUNAS)
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={() =>
                  onSimulateWebhook?.(orderResult.orderCode, 'expire', orderResult.paymentMethod || method)
                }
                className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
              >
                Simulasi: Expire (Restock)
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={() =>
                  onSimulateWebhook?.(orderResult.orderCode, 'cancel', orderResult.paymentMethod || method)
                }
                className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-bold text-red-700 hover:bg-red-100 disabled:opacity-50"
              >
                Simulasi: Cancel (Restock)
              </button>
            </div>
          </div>
        </div>
      ) : (
        /* Status EXPIRED / FAILED */
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4">
          <div>
            <p className="text-sm font-bold text-red-900">
              Pembayaran {status === 'EXPIRED' ? 'Kedaluwarsa' : 'Dibatalkan / Gagal'}.
            </p>
            <p className="mt-0.5 text-xs text-red-700">
              Stok produk pada pesanan {orderResult.orderCode} telah dikembalikan secara otomatis via
              MongoDB Transaction.
            </p>
          </div>
          <button
            type="button"
            onClick={onBackToCatalog}
            className="rounded-xl bg-white px-4 py-2 text-xs font-bold text-red-700 shadow-2xs hover:bg-red-100"
          >
            Kembali Belanja
          </button>
        </div>
      )}
    </section>
  );
}
