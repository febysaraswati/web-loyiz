import { useEffect, useState } from 'react';

function formatRupiah(angka) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Number(angka) || 0);
}

export default function AuthSection({
  user,
  authMode,
  setAuthMode,
  showAuthModal,
  setShowAuthModal,
  nama,
  setNama,
  email,
  setEmail,
  password,
  setPassword,
  authMsg,
  authErr,
  onSubmit,
  onLogout,
  onResetMessages,
  cartCount = 0,
  cartTotal = 0,
  activeTab = 'catalog',
  onSelectTab,
  storeRating = { average: 0, totalReviews: 0, distribution: {} },
}) {
  const [showPassword, setShowPassword] = useState(false);
  const [showStoreRatingDetail, setShowStoreRatingDetail] = useState(false);
  const isCustomer = user?.role === 'customer';
  const isRegister = authMode === 'register';
  const totalStoreReviews = Number(storeRating?.totalReviews) || 0;
  const avgStoreRating = Number(storeRating?.average) || 0;

  useEffect(() => {
    if (!showAuthModal) return;
    function onKeyDown(e) {
      if (e.key === 'Escape') {
        setShowAuthModal?.(false);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showAuthModal, setShowAuthModal]);

  function openAuth(mode) {
    setAuthMode(mode);
    setShowPassword(false);
    onResetMessages();
    setShowAuthModal?.(true);
  }

  return (
    <>
      <header className="mb-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-col items-start">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onSelectTab?.('catalog')}
                className="flex items-center gap-2.5 text-left focus:outline-none"
              >
                <span className="h-7 w-2.5 rounded-full bg-gradient-to-b from-amber-400 to-orange-500" />
                <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                  LOYIZ.ID
                </h1>
              </button>

              {/* Rating Keseluruhan Toko di dekat nama toko */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowStoreRatingDetail((v) => !v)}
                  title="Klik untuk melihat rincian rating toko"
                  className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-bold text-amber-900 shadow-2xs transition hover:bg-amber-100"
                >
                  <span className="text-amber-500">★</span>
                  <span>
                    {totalStoreReviews > 0 ? avgStoreRating.toFixed(1) : '0.0'}
                  </span>
                  <span className="font-medium text-amber-700">
                    / 5.0 ({totalStoreReviews} ulasan toko)
                  </span>
                </button>

                {showStoreRatingDetail && (
                  <div className="absolute left-0 top-full z-40 mt-2 w-64 rounded-2xl border border-slate-200 bg-white p-4 shadow-xl">
                    <div className="mb-2.5 flex items-center justify-between border-b border-slate-100 pb-2">
                      <div>
                        <p className="text-xs font-bold text-slate-900">Rating Toko LOYIZ.ID</p>
                        <p className="text-[11px] text-slate-500">
                          Berdasarkan {totalStoreReviews} ulasan pembeli
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowStoreRatingDetail(false)}
                        className="rounded-md px-1.5 py-0.5 text-xs font-bold text-slate-400 hover:text-slate-700"
                      >
                        ✕
                      </button>
                    </div>
                    <div className="space-y-1.5 text-[11px]">
                      {[5, 4, 3, 2, 1].map((star) => {
                        const count = Number(storeRating?.distribution?.[star] || 0);
                        const pct =
                          totalStoreReviews > 0
                            ? Math.round((count / totalStoreReviews) * 100)
                            : 0;
                        return (
                          <div key={star} className="flex items-center gap-2">
                            <span className="w-6 font-bold text-slate-700">{star}★</span>
                            <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                              <div
                                className="h-full rounded-full bg-amber-400"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                            <span className="w-6 text-right text-slate-500">{count}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>

            <p className="mt-1 text-xs font-medium text-slate-600 sm:text-sm">
              Pusat Celana Pria &amp; Wanita Pilihan — Chino, Jeans, Cargo &amp; Jogger Nyaman Setiap Hari
            </p>
          </div>

          {user ? (
            <nav className="flex flex-wrap items-center justify-end gap-2.5" aria-label="Navigasi">
              {isCustomer && (
                <>
                  <button
                    type="button"
                    onClick={() => onSelectTab?.('catalog')}
                    className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                      activeTab === 'catalog'
                        ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-sm'
                        : 'border border-slate-300 bg-white text-slate-700 hover:bg-amber-50'
                    }`}
                  >
                    Produk
                  </button>

                  <button
                    type="button"
                    onClick={() => onSelectTab?.('cart')}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                      activeTab === 'cart'
                        ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-sm'
                        : 'border border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100'
                    }`}
                  >
                    <span>Keranjang ({cartCount})</span>
                    {cartTotal > 0 && (
                      <span
                        className={`rounded-md px-1.5 py-0.5 text-[11px] ${
                          activeTab === 'cart'
                            ? 'bg-white/20 text-white'
                            : 'bg-orange-500 text-white'
                        }`}
                      >
                        {formatRupiah(cartTotal)}
                      </span>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => onSelectTab?.('orders')}
                    className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                      activeTab === 'orders'
                        ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-sm'
                        : 'border border-slate-300 bg-white text-slate-700 hover:bg-amber-50'
                    }`}
                  >
                    Riwayat Pesanan
                  </button>
                </>
              )}

              {/* 1 kotak rapi berisi informasi akun + tombol Logout */}
              <div className="flex flex-wrap items-center gap-2.5 rounded-2xl border border-slate-200 bg-slate-50 px-3 py-1.5 shadow-2xs">
                <div className="flex items-center gap-2 text-xs">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-amber-500 to-orange-500 text-xs font-extrabold text-white">
                    {String(user.nama || user.email || 'U')[0].toUpperCase()}
                  </span>
                  <div className="leading-tight">
                    <div className="flex items-center gap-1.5">
                      <strong className="font-semibold text-slate-900">{user.nama}</strong>
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-800">
                        {user.role}
                      </span>
                    </div>
                    <span className="block text-[11px] text-slate-500">{user.email}</span>
                  </div>
                </div>

                <span className="hidden h-6 w-px bg-slate-200 sm:inline-block" />

                <button
                  type="button"
                  onClick={onLogout}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-red-200 hover:bg-red-50 hover:text-red-700"
                >
                  Logout
                </button>
              </div>
            </nav>
          ) : (
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => openAuth('login')}
                className="rounded-xl border border-orange-500 bg-white px-4 py-2 text-xs font-bold text-orange-600 transition hover:bg-orange-50"
              >
                Login
              </button>
              <button
                type="button"
                onClick={() => openAuth('register')}
                className="rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:from-amber-400 hover:to-orange-600"
              >
                Daftar
              </button>
            </div>
          )}
        </div>

        {!showAuthModal && authMsg && (
          <p className="mt-3 text-xs font-medium text-emerald-700">{authMsg}</p>
        )}
        {!showAuthModal && authErr && (
          <p className="mt-3 text-xs font-medium text-red-700">{authErr}</p>
        )}
      </header>

      {/* Modal Form Login / Daftar — hanya muncul saat tombol Login atau Daftar diklik */}
      {!user && showAuthModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4 backdrop-blur-xs"
          onClick={() => setShowAuthModal?.(false)}
        >
          <div
            className="relative w-full max-w-md overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header Modal */}
            <div className="flex items-start justify-between bg-gradient-to-r from-amber-500 to-orange-500 px-6 py-5 text-white">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-amber-100">
                  Akun LOYIZ.ID
                </p>
                <h2 className="mt-1 text-xl font-extrabold">
                  {isRegister ? 'Daftar Akun Baru' : 'Masuk ke Akun'}
                </h2>
                <p className="mt-0.5 text-xs text-amber-50">
                  {isRegister
                    ? 'Lengkapi data di bawah untuk membuat akun.'
                    : 'Masukkan email dan password Anda untuk melanjutkan.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAuthModal?.(false)}
                aria-label="Tutup form akun"
                className="rounded-full bg-white/20 px-2.5 py-1 text-sm font-bold text-white transition hover:bg-white/30"
              >
                ✕
              </button>
            </div>

            <div className="p-6">
              {/* Switch Login / Daftar */}
              <div className="mb-5 grid grid-cols-2 rounded-xl bg-slate-100 p-1">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('login');
                    onResetMessages();
                  }}
                  className={`rounded-lg py-2 text-xs font-bold transition ${
                    !isRegister
                      ? 'bg-white text-orange-600 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Login
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('register');
                    onResetMessages();
                  }}
                  className={`rounded-lg py-2 text-xs font-bold transition ${
                    isRegister
                      ? 'bg-white text-orange-600 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Daftar
                </button>
              </div>

              <form onSubmit={onSubmit} className="space-y-3.5">
                {isRegister && (
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Nama Lengkap
                    </label>
                    <input
                      type="text"
                      value={nama}
                      onChange={(e) => setNama(e.target.value)}
                      placeholder="Masukkan nama lengkap"
                      required
                      autoFocus
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                    />
                  </div>
                )}

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Email
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nama@email.com"
                    required
                    autoFocus={!isRegister}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Password
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Masukkan password"
                      required
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 pr-16 text-sm text-slate-900 placeholder-slate-400 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-500 hover:text-orange-600"
                    >
                      {showPassword ? 'Tutup' : 'Lihat'}
                    </button>
                  </div>
                </div>

                {authErr && (
                  <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                    {authErr}
                  </p>
                )}
                {authMsg && (
                  <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700">
                    {authMsg}
                  </p>
                )}

                <button
                  type="submit"
                  className="w-full rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 py-2.5 text-sm font-bold text-white shadow-sm transition hover:from-amber-400 hover:to-orange-600"
                >
                  {isRegister ? 'Daftar Akun' : 'Masuk'}
                </button>
              </form>

              <p className="mt-4 text-center text-xs text-slate-500">
                {isRegister ? 'Sudah punya akun?' : 'Belum punya akun?'}{' '}
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode(isRegister ? 'login' : 'register');
                    onResetMessages();
                  }}
                  className="font-bold text-orange-600 hover:underline"
                >
                  {isRegister ? 'Login di sini' : 'Daftar sekarang'}
                </button>
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
