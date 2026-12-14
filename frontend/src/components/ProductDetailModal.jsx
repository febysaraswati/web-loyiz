import { useEffect, useState } from 'react';
import api from '../services/api';
import { COLOR_PALETTE } from '../utils/trouserColors';
import { TrouserVisual } from './TrouserVisual';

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

const SIZE_INFO = {
  S: 'Pinggang 72–76 cm • Panjang 98 cm',
  M: 'Pinggang 77–81 cm • Panjang 100 cm',
  L: 'Pinggang 82–86 cm • Panjang 102 cm',
  XL: 'Pinggang 87–92 cm • Panjang 104 cm',
};

const RATING_LABELS = {
  1: 'Sangat Kurang',
  2: 'Kurang',
  3: 'Cukup',
  4: 'Bagus',
  5: 'Sangat Bagus',
};

export default function ProductDetailModal({
  product,
  user,
  onClose,
  onAddToCart,
  onDirectCheckout,
  onReviewSubmitted,
  onOpenLogin,
}) {
  const [productInfo, setProductInfo] = useState(product);
  const [reviews, setReviews] = useState([]);
  const [loadingReviews, setLoadingReviews] = useState(true);
  const [qty, setQty] = useState(1);
  const [selectedSize, setSelectedSize] = useState(() => {
    const raw = String(product?.spesifikasi?.ukuran || 'M').trim().toUpperCase();
    return raw && raw !== '-' ? raw : 'M';
  });

  const [actionAlert, setActionAlert] = useState('');
  const [addedFeedback, setAddedFeedback] = useState('');

  const [rating, setRating] = useState(5);
  const [komentar, setKomentar] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewMsg, setReviewMsg] = useState('');
  const [reviewErr, setReviewErr] = useState('');

  useEffect(() => {
    if (!product?._id) return;
    let active = true;

    api
      .get(`/products/${product._id}/reviews`)
      .then((res) => {
        if (!active) return;
        if (res.data?.product) setProductInfo(res.data.product);
        setReviews(Array.isArray(res.data?.reviews) ? res.data.reviews : []);
      })
      .catch(() => {
        if (active) setReviews([]);
      })
      .finally(() => {
        if (active) setLoadingReviews(false);
      });

    return () => {
      active = false;
    };
  }, [product?._id]);

  useEffect(() => {
    function onKeyDown(e) {
      if (e.key === 'Escape') onClose?.();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  if (!product) return null;

  const current = productInfo || product;
  const spec = current.spesifikasi || {};
  const stok = Number(current.stok) || 0;
  const stokHabis = stok <= 0;
  const palette = COLOR_PALETTE[spec.warna] || COLOR_PALETTE.Hitam;
  const ratingAvg = Number(current.ratingAvg) || 0;
  const ratingCount = Number(current.ratingCount) || reviews.length;
  const defaultSize = String(spec.ukuran || 'M').trim().toUpperCase();
  const baseSizes = ['S', 'M', 'L', 'XL'];
  const sizeOptions =
    defaultSize && defaultSize !== '-' && !baseSizes.includes(defaultSize)
      ? [...baseSizes, defaultSize]
      : baseSizes;

  function handleClickAddToCart() {
    setActionAlert('');
    setAddedFeedback('');
    if (!user) {
      setActionAlert('Silakan login atau daftar akun terlebih dahulu untuk menambahkan ke keranjang.');
      return;
    }
    if (user.role !== 'customer') {
      setActionAlert('Fitur keranjang hanya tersedia untuk akun customer.');
      return;
    }
    onAddToCart?.(current, qty, selectedSize);
    setAddedFeedback(`✓ ${qty} pcs (Size ${selectedSize}) berhasil ditambahkan ke keranjang!`);
  }

  function handleClickDirectCheckout() {
    setActionAlert('');
    setAddedFeedback('');
    if (!user) {
      setActionAlert('Silakan login atau daftar akun terlebih dahulu untuk langsung checkout.');
      return;
    }
    if (user.role !== 'customer') {
      setActionAlert('Checkout hanya tersedia untuk akun customer.');
      return;
    }
    onClose?.();
    onDirectCheckout?.(current, qty, selectedSize);
  }

  async function handleSubmitReview(e) {
    e.preventDefault();
    setReviewMsg('');
    setReviewErr('');

    if (!user) {
      setReviewErr('Silakan login terlebih dahulu untuk memberikan rating dan ulasan.');
      return;
    }
    if (!komentar.trim()) {
      setReviewErr('Mohon tuliskan ulasan Anda.');
      return;
    }

    setSubmittingReview(true);
    try {
      const res = await api.post(`/products/${current._id}/reviews`, {
        rating,
        komentar: komentar.trim(),
      });
      if (res.data?.review) {
        setReviews((prev) => [res.data.review, ...prev]);
      }
      if (res.data?.product) {
        setProductInfo(res.data.product);
      }
      setKomentar('');
      setRating(5);
      setReviewMsg(res.data?.message || 'Ulasan berhasil disimpan!');
      onReviewSubmitted?.(res.data?.storeRating);
    } catch (err) {
      setReviewErr(err.response?.data?.message || 'Gagal menyimpan ulasan.');
    } finally {
      setSubmittingReview(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-3 backdrop-blur-xs sm:p-5"
      onClick={onClose}
    >
      <div
        className="relative max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-3xl border border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup detail produk"
          className="sticky right-4 top-4 z-10 float-right m-4 rounded-full bg-slate-100 px-2.5 py-1 text-sm font-bold text-slate-600 transition hover:bg-slate-200"
        >
          ✕
        </button>

        {/* Bagian Atas: Gambar + Spesifikasi + Ukuran + Keranjang/Checkout */}
        <div className="grid gap-6 p-6 md:grid-cols-[0.9fr_1.3fr]">
          {/* Gambar Produk */}
          <div>
            <div
              className={`relative flex h-72 items-center justify-center rounded-2xl bg-gradient-to-br ${palette.bg} p-6`}
            >
              <TrouserVisual
                kategori={current.kategori}
                warna={spec.warna}
                className="h-56 w-48 drop-shadow-md"
              />
              <span className="absolute left-3 top-3 rounded-full border border-amber-300 bg-amber-100 px-3 py-0.5 text-xs font-bold text-amber-900">
                {current.kategori}
              </span>
              <span className="absolute bottom-3 left-3 rounded-lg bg-white/90 px-2.5 py-1 text-xs font-semibold text-slate-600 shadow-2xs">
                {current.kode_produk}
              </span>
            </div>
          </div>

          {/* Info, Spesifikasi, Ukuran & Aksi Belanja */}
          <div className="space-y-4">
            <div>
              <h2 className="text-xl font-extrabold leading-snug text-slate-900 sm:text-2xl">
                {current.nama_produk}
              </h2>

              <div className="mt-2 flex flex-wrap items-center gap-3 text-xs">
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 font-bold text-amber-900">
                  <span className={ratingCount > 0 ? 'text-amber-500' : 'text-slate-300'}>★</span>
                  {ratingCount > 0 ? `${ratingAvg.toFixed(1)} (${ratingCount} ulasan)` : 'Belum ada ulasan'}
                </span>
                <span className="text-slate-400">•</span>
                <span className={stokHabis ? 'font-bold text-red-600' : 'font-semibold text-emerald-700'}>
                  {stokHabis ? 'Stok Habis' : `Stok tersedia: ${stok} pcs`}
                </span>
              </div>

              <p className="mt-3 text-2xl font-extrabold text-orange-600 sm:text-3xl">
                {formatRupiah(current.harga)}
              </p>
            </div>

            {/* Spesifikasi Produk */}
            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
              <p className="mb-2.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                Spesifikasi Produk
              </p>
              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div className="rounded-xl bg-white p-2.5 shadow-2xs">
                  <span className="block text-slate-400">Bahan</span>
                  <strong className="mt-0.5 block text-slate-900">{spec.bahan || '-'}</strong>
                </div>
                <div className="rounded-xl bg-white p-2.5 shadow-2xs">
                  <span className="block text-slate-400">Model Fit</span>
                  <strong className="mt-0.5 block text-slate-900">{spec.fit || '-'}</strong>
                </div>
                <div className="rounded-xl bg-white p-2.5 shadow-2xs">
                  <span className="block text-slate-400">Warna</span>
                  <strong className="mt-0.5 flex items-center gap-1.5 text-slate-900">
                    <span
                      className="h-3 w-3 rounded-full border border-black/20"
                      style={{ backgroundColor: palette.dot }}
                    />
                    {spec.warna || '-'}
                  </strong>
                </div>
                <div className="rounded-xl bg-white p-2.5 shadow-2xs">
                  <span className="block text-slate-400">Kategori</span>
                  <strong className="mt-0.5 block text-slate-900">{current.kategori}</strong>
                </div>
              </div>
            </div>

            {/* Pilih Ukuran & Panduan Ukuran */}
            <div>
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-bold text-slate-700">
                  Pilih Ukuran: <strong className="text-orange-600">{selectedSize}</strong>
                  {defaultSize && defaultSize !== '-' && (
                    <span className="ml-1.5 font-normal text-slate-400">
                      (Default produk: {defaultSize})
                    </span>
                  )}
                </span>
                {SIZE_INFO[selectedSize] && (
                  <span className="text-[11px] text-slate-500">{SIZE_INFO[selectedSize]}</span>
                )}
              </div>
              <div className="grid grid-cols-4 gap-2">
                {sizeOptions.map((sz) => {
                  const isActive = sz === selectedSize;
                  return (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => {
                        setSelectedSize(sz);
                        setAddedFeedback('');
                      }}
                      className={`cursor-pointer rounded-xl border py-2 text-center text-xs font-bold transition ${
                        isActive
                          ? 'border-orange-500 bg-amber-50 text-orange-700 ring-2 ring-orange-500/20'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-orange-300 hover:bg-amber-50/40'
                      }`}
                    >
                      {sz}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Jumlah & Tombol Keranjang / Langsung Checkout */}
            <div className="space-y-3 rounded-2xl border border-slate-200 p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700">Jumlah Beli</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={qty <= 1}
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    className="h-8 w-8 rounded-lg border border-slate-300 text-sm font-bold text-slate-700 hover:bg-amber-50 disabled:opacity-40"
                  >
                    -
                  </button>
                  <span className="min-w-[28px] text-center text-sm font-bold text-slate-900">
                    {qty}
                  </span>
                  <button
                    type="button"
                    disabled={stokHabis || qty >= stok}
                    onClick={() => setQty((q) => Math.min(Math.max(1, stok), q + 1))}
                    className="h-8 w-8 rounded-lg border border-slate-300 text-sm font-bold text-slate-700 hover:bg-amber-50 disabled:opacity-40"
                  >
                    +
                  </button>
                </div>
              </div>

              {actionAlert && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                  <span className="font-medium">{actionAlert}</span>
                  <button
                    type="button"
                    onClick={() => {
                      onClose?.();
                      onOpenLogin?.();
                    }}
                    className="rounded-lg bg-gradient-to-r from-amber-500 to-orange-500 px-3 py-1 text-xs font-bold text-white"
                  >
                    Login
                  </button>
                </div>
              )}

              {addedFeedback && (
                <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700">
                  {addedFeedback}
                </p>
              )}

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <button
                  type="button"
                  disabled={stokHabis}
                  onClick={handleClickAddToCart}
                  className="rounded-xl border-2 border-orange-500 bg-white px-4 py-2.5 text-xs font-bold text-orange-600 transition hover:bg-amber-50 disabled:cursor-not-allowed disabled:opacity-45 sm:text-sm"
                >
                  {stokHabis ? 'Stok Habis' : '+ Keranjang'}
                </button>
                <button
                  type="button"
                  disabled={stokHabis}
                  onClick={handleClickDirectCheckout}
                  className="rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:from-amber-400 hover:to-orange-600 disabled:cursor-not-allowed disabled:opacity-45 sm:text-sm"
                >
                  Langsung Checkout →
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Bagian Bawah: Rating & Ulasan Produk */}
        <div className="border-t border-slate-200 bg-slate-50/70 p-6">
          <div className="grid gap-6 md:grid-cols-2">
            {/* Form Ulasan */}
            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <h3 className="text-sm font-bold text-slate-900">Beri Rating &amp; Ulasan</h3>

              {!user ? (
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                  <span>Silakan login terlebih dahulu untuk menulis ulasan.</span>
                  <button
                    type="button"
                    onClick={() => {
                      onClose?.();
                      onOpenLogin?.();
                    }}
                    className="rounded-lg bg-gradient-to-r from-amber-500 to-orange-500 px-3 py-1.5 text-xs font-bold text-white"
                  >
                    Login Sekarang
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmitReview} className="mt-3 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setRating(star)}
                          className={`text-2xl leading-none transition hover:scale-110 ${
                            star <= rating ? 'text-amber-400' : 'text-slate-300'
                          }`}
                          aria-label={`Beri bintang ${star}`}
                        >
                          ★
                        </button>
                      ))}
                    </div>
                    <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-800">
                      {rating}★ — {RATING_LABELS[rating]}
                    </span>
                  </div>

                  <textarea
                    rows="2"
                    value={komentar}
                    onChange={(e) => setKomentar(e.target.value)}
                    placeholder="Bagaimana kualitas bahan, ukuran, dan kenyamanannya?"
                    required
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 placeholder-slate-400 focus:border-orange-500 focus:outline-none"
                  />

                  {reviewErr && <p className="text-xs font-semibold text-red-700">{reviewErr}</p>}
                  {reviewMsg && <p className="text-xs font-semibold text-emerald-700">{reviewMsg}</p>}

                  <button
                    type="submit"
                    disabled={submittingReview}
                    className="rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-4 py-2 text-xs font-bold text-white shadow-sm hover:from-amber-400 hover:to-orange-600 disabled:opacity-50"
                  >
                    {submittingReview ? 'Mengirim...' : 'Kirim Ulasan'}
                  </button>
                </form>
              )}
            </div>

            {/* Daftar Ulasan Pembeli */}
            <div>
              <h3 className="mb-2.5 text-sm font-bold text-slate-900">
                Ulasan Pembeli ({reviews.length})
              </h3>
              {loadingReviews ? (
                <p className="text-xs text-slate-500">Memuat ulasan produk...</p>
              ) : reviews.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-5 text-center text-xs text-slate-500">
                  Belum ada ulasan untuk produk ini.
                </div>
              ) : (
                <div className="max-h-56 space-y-2.5 overflow-y-auto pr-1">
                  {reviews.map((rev) => (
                    <div
                      key={rev._id}
                      className="rounded-xl border border-slate-200 bg-white p-3 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <strong className="text-slate-900">{rev.userName}</strong>
                          <span className="ml-2 text-amber-500">
                            {'★'.repeat(rev.rating)}
                            <span className="text-slate-300">{'★'.repeat(5 - rev.rating)}</span>
                          </span>
                        </div>
                        <span className="text-[11px] text-slate-400">
                          {formatDateTime(rev.createdAt)}
                        </span>
                      </div>
                      <p className="mt-1.5 leading-relaxed text-slate-700">{rev.komentar}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
