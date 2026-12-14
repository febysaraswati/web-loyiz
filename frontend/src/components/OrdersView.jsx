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

function formatPaymentLabel(status) {
  const s = String(status || 'PENDING').toUpperCase();
  if (s === 'PAID') {
    return {
      text: 'LUNAS',
      cls: 'rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800',
    };
  }
  if (s === 'EXPIRED' || s === 'EXPIRE') {
    return {
      text: 'KEDALUWARSA',
      cls: 'rounded-full bg-slate-200 px-2.5 py-0.5 text-xs font-semibold text-slate-700',
    };
  }
  if (s === 'FAILED' || s === 'CANCEL' || s === 'DENY') {
    return {
      text: 'GAGAL',
      cls: 'rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-semibold text-red-800',
    };
  }
  return {
    text: 'MENUNGGU BAYAR',
    cls: 'rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800',
  };
}

export default function OrdersView({
  user,
  myOrders,
  onBackToCatalog,
  onResumePayment,
}) {
  const [selectedOrderId, setSelectedOrderId] = useState(null);

  return (
    <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Riwayat Pesanan Saya</h2>
          <p className="text-xs text-slate-500">
            Klik salah satu transaksi untuk melihat rincian struk belanja
          </p>
        </div>
        <button
          type="button"
          onClick={onBackToCatalog}
          className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-amber-50"
        >
          ← Kembali ke Katalog
        </button>
      </div>

      {!user ? (
        <p className="text-sm text-slate-500">
          Silakan login terlebih dahulu untuk melihat riwayat pesanan.
        </p>
      ) : myOrders.length === 0 ? (
        <p className="text-sm text-slate-500">Belum ada riwayat pesanan.</p>
      ) : (
        <div className="space-y-3">
          {myOrders.map((order) => {
            const key = order._id || order.orderCode;
            const badge = formatPaymentLabel(order.paymentStatus);
            const items = Array.isArray(order.items) ? order.items : [];
            const totalQty = items.reduce((sum, item) => sum + (Number(item.qty) || 1), 0);
            const isExpanded = selectedOrderId === key;
            const isPending = String(order.paymentStatus || '').toUpperCase() === 'PENDING';

            return (
              <div
                key={key}
                className={`overflow-hidden rounded-2xl border transition ${
                  isExpanded
                    ? 'border-orange-300 bg-amber-50/30 shadow-sm'
                    : 'border-slate-200 bg-white hover:border-amber-300'
                }`}
              >
                <div className="flex w-full flex-wrap items-center justify-between gap-3 p-4 text-sm">
                  <button
                    type="button"
                    onClick={() => setSelectedOrderId(isExpanded ? null : key)}
                    className="flex-1 text-left transition"
                  >
                    <div className="flex flex-wrap items-center gap-2.5">
                      <strong className="font-bold text-slate-900">{order.orderCode}</strong>
                      <span className={badge.cls}>{badge.text}</span>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      {formatDateTime(order.createdAt)} • {totalQty} pcs ({items.length} jenis produk)
                      {order.paymentMethod ? ` • ${order.paymentMethod}` : ''}
                    </p>
                  </button>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <strong className="text-base font-extrabold text-orange-600">
                      {formatRupiah(order.totalAmount)}
                    </strong>
                    {isPending && (
                      <button
                        type="button"
                        onClick={() => onResumePayment?.(order)}
                        className="rounded-lg bg-gradient-to-r from-amber-500 to-orange-500 px-3 py-1.5 text-xs font-bold text-white shadow-2xs hover:from-amber-400 hover:to-orange-600"
                      >
                        Bayar / Cek Status
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setSelectedOrderId(isExpanded ? null : key)}
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-amber-50"
                    >
                      {isExpanded ? 'Tutup Struk ▲' : 'Lihat Struk ▼'}
                    </button>
                  </div>
                </div>

                {/* Rincian Struk Belanja */}
                {isExpanded && (
                  <div className="border-t border-dashed border-slate-300 bg-white p-5">
                    <div className="mx-auto max-w-lg rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 p-5 font-mono text-xs text-slate-700">
                      <div className="border-b border-dashed border-slate-300 pb-3 text-center">
                        <p className="text-base font-extrabold tracking-wide text-slate-900">
                          LOYIZ.ID STORE
                        </p>
                        <p className="text-[11px] text-slate-500">
                          Struk Belanja Resmi • Katalog Celana
                        </p>
                      </div>

                      <div className="my-3 space-y-1 border-b border-dashed border-slate-300 pb-3">
                        <div className="flex justify-between gap-2">
                          <span className="text-slate-500">No. Struk</span>
                          <strong className="text-slate-900">{order.orderCode}</strong>
                        </div>
                        <div className="flex justify-between gap-2">
                          <span className="text-slate-500">Tanggal</span>
                          <span className="text-slate-900">{formatDateTime(order.createdAt)}</span>
                        </div>
                        <div className="flex justify-between gap-2">
                          <span className="text-slate-500">Pembeli</span>
                          <span className="text-slate-900">{user.nama || user.email}</span>
                        </div>
                        <div className="flex justify-between gap-2">
                          <span className="text-slate-500">Metode Bayar</span>
                          <span className="text-slate-900">{order.paymentMethod || '-'}</span>
                        </div>
                        <div className="flex justify-between gap-2">
                          <span className="text-slate-500">Status</span>
                          <strong className="text-slate-900">{badge.text}</strong>
                        </div>
                      </div>

                      <div className="my-3 space-y-2.5 border-b border-dashed border-slate-300 pb-3">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                          Rincian Item ({totalQty} pcs)
                        </p>
                        {items.length === 0 ? (
                          <p className="text-slate-500">Tidak ada rincian item.</p>
                        ) : (
                          items.map((item, idx) => {
                            const qty = Number(item.qty) || 1;
                            const harga = Number(item.harga) || 0;
                            const subtotal =
                              item.subtotal != null ? Number(item.subtotal) : harga * qty;

                            return (
                              <div key={item.productId || item.kode_produk || idx} className="space-y-0.5">
                                <div className="flex items-start justify-between gap-2">
                                  <span className="font-sans font-semibold text-slate-900">
                                    {item.nama_produk || item.kode_produk || 'Produk Celana'}
                                  </span>
                                  <strong className="shrink-0 text-slate-900">
                                    {formatRupiah(subtotal)}
                                  </strong>
                                </div>
                                <div className="flex justify-between text-[11px] text-slate-500">
                                  <span>
                                    {item.kode_produk ? `${item.kode_produk} • ` : ''}
                                    {item.ukuran ? `Size ${item.ukuran} • ` : ''}
                                    {qty} × {formatRupiah(harga)}
                                  </span>
                                </div>
                              </div>
                            );
                          })
                        )}
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex justify-between text-slate-600">
                          <span>Total Item</span>
                          <span>{totalQty} pcs</span>
                        </div>
                        <div className="flex justify-between text-sm font-extrabold text-slate-900">
                          <span>TOTAL BAYAR</span>
                          <span className="text-orange-600">
                            {formatRupiah(order.totalAmount)}
                          </span>
                        </div>
                      </div>

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-dashed border-slate-300 pt-3 font-sans">
                        <span className="text-[11px] text-slate-500">
                          Terima kasih telah berbelanja di LOYIZ.ID!
                        </span>
                        <button
                          type="button"
                          onClick={() => window.print()}
                          className="rounded-lg border border-slate-300 bg-white px-3 py-1 text-xs font-semibold text-slate-700 transition hover:bg-amber-50"
                        >
                          Cetak Struk
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
