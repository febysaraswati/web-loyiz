function formatRupiah(angka) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Number(angka) || 0);
}

export default function CartView({
  user,
  cart,
  onBackToCatalog,
  onUpdateQty,
  onGoToPayment,
}) {
  const totalCart = cart.reduce(
    (sum, item) => sum + (Number(item.harga) || 0) * (Number(item.qty) || 0),
    0
  );
  const totalQty = cart.reduce((sum, item) => sum + (Number(item.qty) || 0), 0);

  return (
    <section className="mb-6 rounded-2xl border border-amber-200/80 bg-white p-6 shadow-sm">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-2.5">
          <h2 className="text-lg font-bold text-slate-900">Keranjang Belanja</h2>
          <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
            {totalQty} item
          </span>
        </div>

        <button
          type="button"
          onClick={onBackToCatalog}
          className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-amber-50"
        >
          ← Kembali ke Katalog
        </button>
      </div>

      {cart.length === 0 ? (
        <p className="text-sm text-slate-500">
          Keranjang masih kosong.
        </p>
      ) : (
        <>
          <div className="divide-y divide-slate-100">
            {cart.map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3.5 text-sm"
              >
                <div>
                  <p className="font-semibold text-slate-900">{item.nama_produk}</p>
                  <p className="text-xs text-slate-500">
                    {item.ukuran ? `Size ${item.ukuran} • ` : ''}
                    {formatRupiah(item.harga)} / pcs • Stok tersedia: {item.stok}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onUpdateQty(item.id, -1)}
                    className="h-8 w-8 rounded-lg border border-slate-300 bg-white text-sm font-bold text-slate-700 transition hover:bg-amber-50"
                  >
                    -
                  </button>
                  <span className="min-w-[24px] text-center text-sm font-bold text-slate-900">
                    {item.qty}
                  </span>
                  <button
                    type="button"
                    disabled={item.qty >= item.stok}
                    onClick={() => onUpdateQty(item.id, 1)}
                    className="h-8 w-8 rounded-lg border border-slate-300 bg-white text-sm font-bold text-slate-700 transition hover:bg-amber-50 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    +
                  </button>
                  <span className="ml-2 min-w-[105px] text-right font-bold text-slate-900">
                    {formatRupiah(item.harga * item.qty)}
                  </span>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-4">
            <div>
              <p className="text-xs font-medium text-slate-500">Total Pembayaran</p>
              <p className="text-xl font-extrabold text-orange-600">{formatRupiah(totalCart)}</p>
            </div>

            <button
              type="button"
              disabled={!user || user.role !== 'customer'}
              onClick={onGoToPayment}
              className="rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:from-amber-400 hover:to-orange-600 disabled:cursor-not-allowed disabled:opacity-45"
            >
              Lanjut ke Pembayaran →
            </button>
          </div>

          {!user && (
            <p className="mt-3 text-xs font-medium text-red-700">
              Silakan login sebagai customer terlebih dahulu untuk melanjutkan pembayaran.
            </p>
          )}
        </>
      )}
    </section>
  );
}