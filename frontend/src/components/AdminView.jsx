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

function getStatusBadge(status) {
  const s = String(status || 'PENDING').toUpperCase();
  if (s === 'PAID') {
    return 'rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800';
  }
  if (s === 'FAILED' || s === 'EXPIRED') {
    return 'rounded-full bg-red-100 px-2.5 py-0.5 text-[11px] font-bold text-red-800';
  }
  return 'rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800';
}

const FIELDS = [
  { key: 'kode_produk', label: 'Kode Produk', type: 'text', placeholder: 'misal: celana-10001', required: true },
  { key: 'id_produk', label: 'ID Produk', type: 'number', placeholder: 'angka (misal: 101)', required: true },
  { key: 'nama_produk', label: 'Nama Produk', type: 'text', placeholder: 'Celana Chino Wide Leg Charcoal (XL) #1', required: true },
  { key: 'kategori', label: 'Kategori', type: 'text', placeholder: 'Chino, Cargo, Jeans...', required: true },
  { key: 'harga', label: 'Harga (Rp)', type: 'number', placeholder: '160000', required: true },
  { key: 'stok', label: 'Stok', type: 'number', placeholder: 'jumlah stok', required: true },
  { key: 'bahan', label: 'Bahan', type: 'text', placeholder: 'Baby Terry Fleece', required: false },
  { key: 'fit', label: 'Fit', type: 'text', placeholder: 'Wide Leg', required: false },
  { key: 'warna', label: 'Warna', type: 'text', placeholder: 'Charcoal', required: false },
  { key: 'ukuran', label: 'Ukuran', type: 'text', placeholder: 'XL', required: false },
];

export default function AdminView({
  products,
  loading,
  error,
  form,
  setForm,
  editingId,
  adminMsg,
  adminErr,
  adminReport,
  onSubmitProduct,
  onStartEdit,
  onCancelEdit,
  onDeleteProduct,
}) {
  const [activeMenu, setActiveMenu] = useState('products'); // 'products' | 'reports'
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [expandedOrderKey, setExpandedOrderKey] = useState(null);

  const orders = adminReport?.orders || [];
  const totalNilaiOrder = orders.reduce(
    (sum, o) => sum + Number(o.totalAmount || 0),
    0
  );
  const filteredOrders = orders.filter((o) => {
    if (statusFilter === 'ALL') return true;
    return String(o.paymentStatus || 'PENDING').toUpperCase() === statusFilter;
  });

  return (
    <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
      {/* Sidebar Admin (Desktop) & Sub-Navbar (Mobile) */}
      <aside className="w-full shrink-0 lg:sticky lg:top-6 lg:w-64">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="mb-3 hidden border-b border-slate-100 pb-3 lg:block">
            <p className="text-[11px] font-bold uppercase tracking-wider text-orange-600">
              Panel Admin
            </p>
            <h2 className="mt-0.5 text-base font-extrabold text-slate-900">
              Menu Manajemen
            </h2>
          </div>

          <nav className="grid grid-cols-2 gap-2 lg:grid-cols-1" aria-label="Menu Admin">
            <button
              type="button"
              onClick={() => setActiveMenu('products')}
              className={`flex items-center justify-between rounded-xl px-3.5 py-2.5 text-left text-xs font-bold transition sm:text-sm ${
                activeMenu === 'products'
                  ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-sm'
                  : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-amber-50'
              }`}
            >
              <span>Kelola Produk</span>
              <span
                className={`rounded-full px-2 py-0.5 text-[11px] ${
                  activeMenu === 'products'
                    ? 'bg-white/25 text-white'
                    : 'bg-slate-200 text-slate-700'
                }`}
              >
                {products.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveMenu('reports')}
              className={`flex items-center justify-between rounded-xl px-3.5 py-2.5 text-left text-xs font-bold transition sm:text-sm ${
                activeMenu === 'reports'
                  ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-sm'
                  : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-amber-50'
              }`}
            >
              <span>Laporan Pesanan</span>
              <span
                className={`rounded-full px-2 py-0.5 text-[11px] ${
                  activeMenu === 'reports'
                    ? 'bg-white/25 text-white'
                    : 'bg-amber-100 text-amber-800'
                }`}
              >
                {adminReport?.totalOrders ?? 0}
              </span>
            </button>
          </nav>

          {/* Ringkasan Cepat di Sidebar */}
          {adminReport && (
            <div className="mt-4 hidden space-y-2 border-t border-slate-100 pt-4 text-xs lg:block">
              <div className="rounded-xl bg-slate-50 p-3">
                <p className="text-slate-500">Total Order Masuk</p>
                <p className="mt-0.5 text-base font-extrabold text-slate-900">
                  {adminReport.totalOrders} pesanan
                </p>
              </div>
              <div className="rounded-xl bg-amber-50 p-3">
                <p className="text-amber-800">Pendapatan PAID</p>
                <p className="mt-0.5 text-base font-extrabold text-orange-600">
                  {formatRupiah(adminReport.totalRevenue)}
                </p>
              </div>
            </div>
          )}
        </div>
      </aside>

      {/* Konten Utama Admin */}
      <div className="min-w-0 flex-1">
        {activeMenu === 'products' ? (
          <>
            <section
              id="admin-product-form"
              className="mb-6 scroll-mt-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
            >
              <h2 className="mb-4 text-lg font-bold text-slate-900">
                {editingId ? 'Edit Produk Celana (Admin)' : 'Tambah Produk Celana Baru (Admin)'}
              </h2>

              <form onSubmit={onSubmitProduct}>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
                  {FIELDS.map((field) => (
                    <div key={field.key}>
                      <label className="mb-1.5 block text-xs font-semibold text-slate-600">
                        {field.label}
                      </label>
                      <input
                        type={field.type}
                        value={form[field.key]}
                        onChange={(e) => setForm({ ...form, [field.key]: e.target.value })}
                        placeholder={field.placeholder}
                        required={field.required}
                        className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder-slate-400 transition focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                      />
                    </div>
                  ))}
                </div>

                <div className="mt-5 flex flex-wrap items-center gap-2.5">
                  <button
                    type="submit"
                    className="rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-5 py-2 text-sm font-semibold text-white shadow-sm transition hover:from-amber-400 hover:to-orange-600"
                  >
                    {editingId ? 'Simpan Perubahan' : 'Tambah Produk'}
                  </button>
                  {editingId && (
                    <button
                      type="button"
                      onClick={onCancelEdit}
                      className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-amber-50"
                    >
                      Batal Edit
                    </button>
                  )}
                </div>
              </form>

              {adminMsg && <p className="mt-3 text-xs font-medium text-emerald-700">{adminMsg}</p>}
              {adminErr && <p className="mt-3 text-xs font-medium text-red-700">{adminErr}</p>}
            </section>

            {error && (
              <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
                {error}
              </div>
            )}

            {loading ? (
              <p className="text-sm text-slate-500">Memuat daftar produk admin...</p>
            ) : products.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-600 shadow-sm">
                Tidak ada produk yang cocok dengan filter atau pencarian.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {products.map((item) => {
                  const spec = item.spesifikasi || {};
                  return (
                    <article
                      key={item._id || item.kode_produk}
                      className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-orange-300 hover:shadow-md"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="rounded-full border border-amber-300 bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-900">
                            {item.kategori}
                          </span>
                          <span className="text-xs font-medium text-slate-400">
                            {item.kode_produk}
                          </span>
                        </div>

                        <h3 className="mt-3 text-base font-bold leading-snug text-slate-900">
                          {item.nama_produk}
                        </h3>

                        <p className="mt-1.5 text-xs text-slate-600">
                          Stok: <strong className="font-semibold text-slate-900">{item.stok}</strong>{' '}
                          • Bahan: {spec.bahan || '-'}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          Fit: {spec.fit || '-'} • Warna: {spec.warna || '-'} • Ukuran:{' '}
                          {spec.ukuran || '-'}
                        </p>
                      </div>

                      <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-3.5">
                        <span className="text-base font-extrabold text-orange-600">
                          {formatRupiah(item.harga)}
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onStartEdit(item)}
                            className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-amber-50"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteProduct(item._id)}
                            className="rounded-xl border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 transition hover:bg-red-100"
                          >
                            Hapus
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </>
        ) : (
          <section className="space-y-5">
            {/* Kartu Ringkasan Laporan */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <p className="text-xs font-semibold text-slate-500">Total Pesanan</p>
                <p className="mt-1 text-2xl font-extrabold text-slate-900">
                  {adminReport?.totalOrders ?? 0}
                </p>
              </div>
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5 shadow-sm">
                <p className="text-xs font-semibold text-emerald-800">Pendapatan PAID</p>
                <p className="mt-1 text-2xl font-extrabold text-emerald-700">
                  {formatRupiah(adminReport?.totalRevenue)}
                </p>
              </div>
              <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-5 shadow-sm">
                <p className="text-xs font-semibold text-amber-800">Total Nilai Semua Order</p>
                <p className="mt-1 text-2xl font-extrabold text-orange-600">
                  {formatRupiah(totalNilaiOrder)}
                </p>
              </div>
            </div>

            {/* Daftar Laporan Pesanan */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    Laporan Pesanan Seluruh User
                  </h2>
                  <p className="text-xs text-slate-500">
                    Klik baris pesanan untuk melihat detail produk yang dibeli
                  </p>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {['ALL', 'PENDING', 'PAID', 'FAILED'].map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setStatusFilter(st)}
                      className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                        statusFilter === st
                          ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-xs'
                          : 'border border-slate-200 bg-slate-50 text-slate-600 hover:bg-amber-50'
                      }`}
                    >
                      {st === 'ALL' ? 'Semua' : st}
                    </button>
                  ))}
                </div>
              </div>

              {!adminReport ? (
                <p className="text-sm text-slate-500">Memuat laporan pesanan...</p>
              ) : filteredOrders.length === 0 ? (
                <p className="text-sm text-slate-500">
                  Belum ada pesanan pada kategori status ini.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {filteredOrders.map((o) => {
                    const key = o._id || o.orderCode;
                    const isOpen = expandedOrderKey === key;
                    const items = Array.isArray(o.items) ? o.items : [];

                    return (
                      <div
                        key={key}
                        className={`overflow-hidden rounded-xl border transition ${
                          isOpen
                            ? 'border-orange-300 bg-amber-50/30'
                            : 'border-slate-200 bg-white hover:border-amber-300'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => setExpandedOrderKey(isOpen ? null : key)}
                          className="flex w-full flex-wrap items-center justify-between gap-3 p-4 text-left text-sm transition hover:bg-amber-50/40"
                        >
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <strong className="font-bold text-slate-900">{o.orderCode}</strong>
                              <span className={getStatusBadge(o.paymentStatus)}>
                                {o.paymentStatus}
                              </span>
                            </div>
                            <p className="mt-1 text-xs text-slate-500">
                              Pembeli: <strong className="text-slate-700">{o.userId?.nama || o.userId?.email || 'User'}</strong>{' '}
                              ({o.userId?.email || '-'}) • {formatDateTime(o.createdAt)}
                            </p>
                          </div>

                          <div className="flex items-center gap-3">
                            <strong className="font-extrabold text-orange-600">
                              {formatRupiah(o.totalAmount)}
                            </strong>
                            <span className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-600">
                              {isOpen ? 'Tutup ▲' : 'Rincian ▼'}
                            </span>
                          </div>
                        </button>

                        {isOpen && (
                          <div className="border-t border-dashed border-slate-200 bg-slate-50/80 px-4 py-3 text-xs">
                            <p className="mb-2 font-bold uppercase tracking-wider text-slate-500">
                              Rincian Item ({items.length} jenis)
                            </p>
                            {items.length === 0 ? (
                              <p className="text-slate-500">Tidak ada rincian item.</p>
                            ) : (
                              <div className="divide-y divide-slate-200/70">
                                {items.map((it, idx) => (
                                  <div
                                    key={it.productId || it.kode_produk || idx}
                                    className="flex flex-wrap items-center justify-between gap-2 py-2"
                                  >
                                    <div>
                                      <p className="font-semibold text-slate-900">
                                        {it.nama_produk || it.kode_produk || 'Produk'}
                                      </p>
                                      <p className="text-slate-500">
                                        {it.kode_produk ? `${it.kode_produk} • ` : ''}
                                        {it.qty} × {formatRupiah(it.harga)}
                                      </p>
                                    </div>
                                    <strong className="text-slate-900">
                                      {formatRupiah(
                                        it.subtotal != null
                                          ? it.subtotal
                                          : (Number(it.harga) || 0) * (Number(it.qty) || 1)
                                      )}
                                    </strong>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
