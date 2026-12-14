import { useEffect, useState } from 'react';
import api from './services/api';
import AuthSection from './components/AuthSection';
import CustomerView from './components/CustomerView';
import CartView from './components/CartView';
import PaymentView from './components/PaymentView';
import OrdersView from './components/OrdersView';
import AdminView from './components/AdminView';
import ProductDetailModal from './components/ProductDetailModal';
import { ensureMidtransSnapLoaded, fetchPaymentConfig } from './utils/midtransSnap';

const EMPTY_FORM = {
  kode_produk: '',
  id_produk: '',
  nama_produk: '',
  kategori: 'Chino',
  harga: '',
  stok: '',
  bahan: '',
  fit: '',
  warna: '',
  ukuran: '',
};

function navigateTo(path) {
  if (window.location.pathname !== path) {
    window.history.pushState({}, '', path);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }
}

export default function App() {
  const [pathname, setPathname] = useState(() => window.location.pathname || '/');
  const [activeTab, setActiveTab] = useState('catalog'); // 'catalog' | 'cart' | 'payment' | 'orders'

  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [authMode, setAuthMode] = useState('login');
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [nama, setNama] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authMsg, setAuthMsg] = useState('');
  const [authErr, setAuthErr] = useState('');

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState(['Semua']);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('Semua');
  const [sortBy, setSortBy] = useState('id_asc');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [refreshTick, setRefreshTick] = useState(0);

  const [cart, setCart] = useState([]);
  const [cartAuthAlert, setCartAuthAlert] = useState('');
  const [pendingCheckoutItems, setPendingCheckoutItems] = useState([]);
  const [pendingCheckoutTotal, setPendingCheckoutTotal] = useState(0);
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [checkoutErr, setCheckoutErr] = useState('');
  const [paymentStatusMsg, setPaymentStatusMsg] = useState('');
  const [midtransConfig, setMidtransConfig] = useState({ isConfigured: false });
  const [lastOrder, setLastOrder] = useState(null);

  const [myOrders, setMyOrders] = useState([]);
  const [adminReport, setAdminReport] = useState(null);
  const [storeRating, setStoreRating] = useState({
    average: 0,
    totalReviews: 0,
    distribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
  });
  const [adminReviews, setAdminReviews] = useState(null);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [adminMsg, setAdminMsg] = useState('');
  const [adminErr, setAdminErr] = useState('');

  useEffect(() => {
    function onPopState() {
      setPathname(window.location.pathname || '/');
    }
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    let active = true;
    fetchPaymentConfig(activeTab === 'payment').then((cfg) => {
      if (active && cfg) setMidtransConfig(cfg);
    });
    return () => {
      active = false;
    };
  }, [activeTab]);

  useEffect(() => {
    if (pathname === '/admin' && user?.role !== 'admin') {
      navigateTo('/');
    } else if (user?.role === 'admin' && pathname !== '/admin') {
      navigateTo('/admin');
    }
  }, [pathname, user]);

  useEffect(() => {
    let active = true;

    async function fetchProducts() {
      setLoading(true);
      setError('');
      try {
        const res = await api.get('/products', {
          params: {
            page,
            limit: 12,
            category,
            sortBy,
            search: search.trim() || undefined,
          },
        });

        if (!active) return;

        const payload = res.data || {};
        setProducts(Array.isArray(payload.items) ? payload.items : []);
        if (Array.isArray(payload.categories) && payload.categories.length > 0) {
          setCategories(payload.categories);
        }
        setTotalPages(Math.max(1, Number(payload.totalPages) || 1));
      } catch (err) {
        if (!active) return;
        setError(
          err.response?.data?.message ||
          'Gagal memuat produk dari backend. Pastikan server di port 5000 dan MongoDB Replica Set sedang berjalan.'
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    fetchProducts();
    api
      .get('/products/store-rating')
      .then((res) => {
        if (active && res.data) {
          setStoreRating({
            average: Number(res.data.average) || 0,
            totalReviews: Number(res.data.totalReviews) || 0,
            distribution: res.data.distribution || { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
          });
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [page, category, sortBy, search, refreshTick]);

  useEffect(() => {
    if (!user) {
      setMyOrders([]);
      setAdminReport(null);
      setAdminReviews(null);
      return;
    }

    api
      .get('/orders/my')
      .then((res) => setMyOrders(Array.isArray(res.data?.orders) ? res.data.orders : []))
      .catch(() => { });

    if (user.role === 'admin') {
      api
        .get('/orders/report')
        .then((res) => setAdminReport(res.data || null))
        .catch(() => { });
      api
        .get('/products/reviews/all')
        .then((res) => setAdminReviews(res.data || null))
        .catch(() => { });
    }
  }, [user, lastOrder, refreshTick]);

  async function handleAuthSubmit(e) {
    e.preventDefault();
    setAuthErr('');
    setAuthMsg('');

    try {
      if (authMode === 'register') {
        const res = await api.post('/auth/register', {
          nama,
          email,
          password,
          role: 'customer',
        });
        setAuthMsg(res.data?.message || 'Registrasi berhasil. Silakan login.');
        setAuthMode('login');
        setPassword('');
      } else {
        const res = await api.post('/auth/login', { email, password });
        const { token, user: loggedUser } = res.data || {};
        if (token) localStorage.setItem('token', token);
        if (loggedUser) localStorage.setItem('user', JSON.stringify(loggedUser));
        setUser(loggedUser || null);
        setCartAuthAlert('');
        setAuthMsg(`Berhasil masuk sebagai ${loggedUser?.nama || loggedUser?.email}.`);
        setPassword('');
        setShowAuthModal(false);
        setActiveTab('catalog');
        if (loggedUser?.role === 'admin') {
          navigateTo('/admin');
        } else {
          navigateTo('/');
        }
      }
    } catch (err) {
      setAuthErr(err.response?.data?.message || 'Proses autentikasi gagal.');
    }
  }

  function handleLogout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    setLastOrder(null);
    setPendingCheckoutItems([]);
    setPendingCheckoutTotal(0);
    setEditingId(null);
    setForm(EMPTY_FORM);
    setActiveTab('catalog');
    setShowAuthModal(false);
    setCartAuthAlert('');
    setAuthMsg('Anda telah keluar.');
    navigateTo('/');
  }

  function addToCart(product, qtyToAdd = 1, selectedSize) {
    if (!user) {
      setCartAuthAlert(
        `Silakan login atau daftar akun terlebih dahulu sebelum memasukkan "${product.nama_produk}" ke keranjang.`
      );
      return;
    }
    if (user.role !== 'customer') {
      setCartAuthAlert('Fitur keranjang hanya tersedia untuk akun customer.');
      return;
    }

    const addCount = Math.max(1, Number(qtyToAdd) || 1);
    const sizeLabel = String(selectedSize || product.spesifikasi?.ukuran || 'M').trim().toUpperCase();
    setCartAuthAlert('');
    setCheckoutErr('');
    setLastOrder(null);
    setCart((prev) => {
      const id = `${product._id || product.kode_produk}__${sizeLabel}`;
      const maxStok = Number(product.stok ?? 99);
      const existing = prev.find((c) => c.id === id);
      if (existing) {
        return prev.map((c) =>
          c.id === id ? { ...c, qty: Math.min(maxStok, c.qty + addCount) } : c
        );
      }
      return [
        ...prev,
        {
          id,
          productId: product._id,
          kode_produk: product.kode_produk,
          nama_produk: product.nama_produk,
          ukuran: sizeLabel,
          harga: Number(product.harga) || 0,
          stok: Number(product.stok) || 0,
          qty: Math.min(maxStok, addCount),
        },
      ];
    });
  }

  function handleDirectCheckout(product, qty = 1, selectedSize) {
    setCheckoutErr('');
    setLastOrder(null);

    if (!user) {
      setCartAuthAlert(
        `Silakan login atau daftar akun terlebih dahulu sebelum checkout "${product.nama_produk}".`
      );
      return;
    }
    if (user.role !== 'customer') {
      setCartAuthAlert('Checkout khusus akun dengan role customer.');
      return;
    }

    const safeQty = Math.min(Math.max(1, Number(qty) || 1), Math.max(1, Number(product.stok) || 1));
    const unitPrice = Number(product.harga) || 0;
    const sizeLabel = String(selectedSize || product.spesifikasi?.ukuran || 'M').trim().toUpperCase();
    const item = {
      id: `${product._id || product.kode_produk}__${sizeLabel}`,
      productId: product._id,
      kode_produk: product.kode_produk,
      nama_produk: product.nama_produk,
      ukuran: sizeLabel,
      harga: unitPrice,
      stok: Number(product.stok) || 0,
      qty: safeQty,
    };

    setPendingCheckoutItems([item]);
    setPendingCheckoutTotal(unitPrice * safeQty);
    setActiveTab('payment');
  }

  function updateQty(id, delta) {
    setCart((prev) =>
      prev
        .map((c) => (c.id === id ? { ...c, qty: Math.min(c.stok || 999, c.qty + delta) } : c))
        .filter((c) => c.qty > 0)
    );
  }

  function handleGoToPayment() {
    setCheckoutErr('');
    setLastOrder(null);

    if (!user) {
      setCheckoutErr('Silakan login terlebih dahulu sebelum melanjutkan pembayaran.');
      return;
    }
    if (user.role !== 'customer') {
      setCheckoutErr('Checkout khusus akun dengan role customer.');
      return;
    }
    if (cart.length === 0) {
      setCheckoutErr('Keranjang masih kosong.');
      return;
    }

    const total = cart.reduce(
      (sum, item) => sum + (Number(item.harga) || 0) * (Number(item.qty) || 0),
      0
    );
    setPendingCheckoutItems(cart);
    setPendingCheckoutTotal(total);
    setActiveTab('payment');
  }

  async function handleCheckPaymentStatus(orderCode) {
    setCheckoutErr('');
    setPaymentStatusMsg('');
    setCheckoutLoading(true);
    try {
      const res = await api.post(`/payment/check-status/${orderCode}`);
      if (res.data?.order) {
        setLastOrder(res.data.order);
        setRefreshTick((t) => t + 1);
        setPaymentStatusMsg(
          res.data.order.paymentStatus === 'PAID'
            ? 'Status Midtrans terkonfirmasi LUNAS!'
            : `Status saat ini: ${res.data.order.paymentStatus}.`
        );
      } else if (res.data?.message) {
        setPaymentStatusMsg(res.data.message);
      }
    } catch (err) {
      setCheckoutErr(err.response?.data?.message || 'Gagal memeriksa status Midtrans.');
    } finally {
      setCheckoutLoading(false);
    }
  }

  async function handleSimulateWebhook(orderCode, transactionStatus, paymentMethod) {
    setCheckoutErr('');
    setPaymentStatusMsg('');
    setCheckoutLoading(true);
    try {
      const res = await api.post('/payment/simulate-webhook', {
        orderCode,
        transaction_status: transactionStatus,
        payment_type: paymentMethod,
      });
      if (res.data?.order) {
        setLastOrder(res.data.order);
        setRefreshTick((t) => t + 1);
      }
      setPaymentStatusMsg(res.data?.message || 'Simulasi webhook selesai.');
    } catch (err) {
      setCheckoutErr(err.response?.data?.message || 'Gagal menjalankan simulasi webhook.');
    } finally {
      setCheckoutLoading(false);
    }
  }

  async function openSnapPopup(order) {
    if (!order?.orderCode) return;
    setCheckoutErr('');
    setPaymentStatusMsg('');

    let targetOrder = order;
    if (!targetOrder.snapToken) {
      setCheckoutLoading(true);
      try {
        const res = await api.post(`/payment/snap-token/${targetOrder.orderCode}`);
        if (res.data?.order) {
          targetOrder = res.data.order;
          setLastOrder(targetOrder);
        }
      } catch (err) {
        setCheckoutErr(
          err.response?.data?.message || 'Gagal membuat Snap Token Midtrans untuk pesanan ini.'
        );
        setCheckoutLoading(false);
        return;
      } finally {
        setCheckoutLoading(false);
      }
    }

    if (!targetOrder.snapToken) return;

    const { ready } = await ensureMidtransSnapLoaded();
    if (!ready || !window.snap || typeof window.snap.pay !== 'function') {
      setCheckoutErr(
        'Script Midtrans Snap belum termuat. Anda dapat memakai tombol "Buka Link Midtrans" atau cek koneksi.'
      );
      return;
    }

    window.snap.pay(targetOrder.snapToken, {
      onSuccess: async () => {
        await handleCheckPaymentStatus(targetOrder.orderCode);
      },
      onPending: async () => {
        await handleCheckPaymentStatus(targetOrder.orderCode);
      },
      onError: () => {
        setCheckoutErr('Pembayaran gagal diproses di Midtrans. Silakan coba lagi.');
      },
      onClose: () => {
        setPaymentStatusMsg(
          'Popup Midtrans ditutup sebelum selesai. Klik "Buka Popup Midtrans Snap" atau "Cek Status Midtrans API" untuk melanjutkan.'
        );
      },
    });
  }

  async function handlePayNow(paymentMethod) {
    setCheckoutErr('');
    setPaymentStatusMsg('');
    setCheckoutLoading(true);

    try {
      const payloadItems = pendingCheckoutItems.map((item) => ({
        productId: item.productId,
        qty: item.qty,
        ukuran: item.ukuran,
      }));

      const res = await api.post('/orders/checkout', {
        items: payloadItems,
        paymentMethod,
      });

      const createdOrder = res.data?.order;
      if (!createdOrder) {
        throw new Error('Respons order dari server tidak valid.');
      }

      const checkedOutIds = new Set(
        pendingCheckoutItems.map((i) => String(i.id || i.productId))
      );
      setLastOrder(createdOrder);
      setCart((prev) => prev.filter((c) => !checkedOutIds.has(String(c.id || c.productId))));
      setPendingCheckoutItems([]);
      setPendingCheckoutTotal(0);
      setRefreshTick((t) => t + 1);

      if (createdOrder.snapToken) {
        setCheckoutLoading(false);
        await openSnapPopup(createdOrder);
        return;
      }
    } catch (err) {
      setCheckoutErr(err.response?.data?.message || err.message || 'Gagal memproses pembayaran.');
    } finally {
      setCheckoutLoading(false);
    }
  }

  function startEditProduct(item) {
    setEditingId(item._id);
    setAdminErr('');
    setAdminMsg('');
    setForm({
      kode_produk: item.kode_produk || '',
      id_produk: item.id_produk ?? '',
      nama_produk: item.nama_produk || '',
      kategori: item.kategori || 'Chino',
      harga: item.harga ?? '',
      stok: item.stok ?? '',
      bahan: item.spesifikasi?.bahan || '',
      fit: item.spesifikasi?.fit || '',
      warna: item.spesifikasi?.warna || '',
      ukuran: item.spesifikasi?.ukuran || '',
    });

    const formEl = document.getElementById('admin-product-form');
    if (formEl) {
      formEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  async function handleAdminProductSubmit(e) {
    e.preventDefault();
    setAdminErr('');
    setAdminMsg('');

    const payload = {
      kode_produk: form.kode_produk.trim(),
      id_produk: Number(form.id_produk || Date.now()),
      nama_produk: form.nama_produk.trim(),
      kategori: form.kategori.trim(),
      harga: Number(form.harga),
      stok: Number(form.stok),
      spesifikasi: {
        bahan: form.bahan.trim() || '-',
        fit: form.fit.trim() || '-',
        warna: form.warna.trim() || '-',
        ukuran: form.ukuran.trim() || '-',
      },
    };

    try {
      if (editingId) {
        await api.put(`/products/${editingId}`, payload);
        setAdminMsg('Produk berhasil diperbarui & cache di-refresh.');
      } else {
        await api.post('/products', payload);
        setAdminMsg('Produk baru berhasil ditambahkan & cache di-refresh.');
      }
      setEditingId(null);
      setForm(EMPTY_FORM);
      setRefreshTick((t) => t + 1);
    } catch (err) {
      setAdminErr(err.response?.data?.message || 'Gagal menyimpan produk.');
    }
  }

  async function handleDeleteProduct(id) {
    setAdminErr('');
    setAdminMsg('');
    try {
      await api.delete(`/products/${id}`);
      setAdminMsg('Produk berhasil dihapus & cache di-refresh.');
      setRefreshTick((t) => t + 1);
    } catch (err) {
      setAdminErr(err.response?.data?.message || 'Gagal menghapus produk.');
    }
  }

  async function handleDeleteReview(reviewId) {
    try {
      const res = await api.delete(`/products/reviews/${reviewId}`);
      if (res.data?.storeRating) {
        setStoreRating(res.data.storeRating);
      }
      setRefreshTick((t) => t + 1);
    } catch (err) {
      setAdminErr(err.response?.data?.message || 'Gagal menghapus ulasan.');
    }
  }

  const isAdminView = pathname === '/admin' && user?.role === 'admin';
  const cartCount = cart.reduce((sum, c) => sum + (Number(c.qty) || 0), 0);
  const cartTotal = cart.reduce(
    (sum, c) => sum + (Number(c.harga) || 0) * (Number(c.qty) || 0),
    0
  );

  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-amber-50/70 via-slate-50 to-orange-50/60 text-slate-900">
      <div className="w-full px-4 py-6 sm:px-7 lg:px-10">
        <AuthSection
          user={user}
          authMode={authMode}
          setAuthMode={setAuthMode}
          showAuthModal={showAuthModal}
          setShowAuthModal={setShowAuthModal}
          nama={nama}
          setNama={setNama}
          email={email}
          setEmail={setEmail}
          password={password}
          setPassword={setPassword}
          authMsg={authMsg}
          authErr={authErr}
          onSubmit={handleAuthSubmit}
          onLogout={handleLogout}
          onResetMessages={() => {
            setAuthErr('');
            setAuthMsg('');
            setCartAuthAlert('');
          }}
          cartCount={cartCount}
          cartTotal={cartTotal}
          activeTab={activeTab}
          onSelectTab={(tab) => {
            setLastOrder(null);
            setActiveTab(tab);
          }}
          storeRating={storeRating}
        />

        {!isAdminView && activeTab === 'catalog' && (
          <div className="mb-6 flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm">
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setPage(1);
                setSearch(e.target.value);
              }}
              placeholder="Cari nama, bahan, fit, warna, ukuran..."
              className="min-w-[220px] flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder-slate-400 transition focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
            />

            <select
              value={category}
              onChange={(e) => {
                setPage(1);
                setCategory(e.target.value);
              }}
              className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
            >
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            <select
              value={sortBy}
              onChange={(e) => {
                setPage(1);
                setSortBy(e.target.value);
              }}
              className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
            >
              <option value="id_asc">Urutan Default</option>
              <option value="rating_desc">Rating Tertinggi</option>
              <option value="harga_asc">Harga: Terendah ke Tertinggi</option>
              <option value="harga_desc">Harga: Tertinggi ke Terendah</option>
            </select>
          </div>
        )}

        {isAdminView ? (
          <AdminView
            products={products}
            loading={loading}
            error={error}
            form={form}
            setForm={setForm}
            editingId={editingId}
            adminMsg={adminMsg}
            adminErr={adminErr}
            adminReport={adminReport}
            adminReviews={adminReviews}
            onSubmitProduct={handleAdminProductSubmit}
            onStartEdit={startEditProduct}
            onCancelEdit={() => {
              setEditingId(null);
              setForm(EMPTY_FORM);
            }}
            onDeleteProduct={handleDeleteProduct}
            onDeleteReview={handleDeleteReview}
          />
        ) : activeTab === 'cart' ? (
          <CartView
            user={user}
            cart={cart}
            onBackToCatalog={() => setActiveTab('catalog')}
            onUpdateQty={updateQty}
            onGoToPayment={handleGoToPayment}
          />
        ) : activeTab === 'payment' ? (
          <PaymentView
            user={user}
            items={pendingCheckoutItems}
            totalAmount={pendingCheckoutTotal}
            orderResult={lastOrder}
            midtransConfig={midtransConfig}
            loading={checkoutLoading}
            error={checkoutErr}
            statusMsg={paymentStatusMsg}
            onPayNow={handlePayNow}
            onReopenSnap={openSnapPopup}
            onCheckStatus={handleCheckPaymentStatus}
            onSimulateWebhook={handleSimulateWebhook}
            onBackToCart={() => setActiveTab('cart')}
            onGoToOrders={() => {
              setLastOrder(null);
              setPaymentStatusMsg('');
              setActiveTab('orders');
            }}
            onBackToCatalog={() => {
              setLastOrder(null);
              setPaymentStatusMsg('');
              setActiveTab('catalog');
            }}
          />
        ) : activeTab === 'orders' ? (
          <OrdersView
            user={user}
            myOrders={myOrders}
            onBackToCatalog={() => setActiveTab('catalog')}
            onResumePayment={(order) => {
              setLastOrder(order);
              setCheckoutErr('');
              setPaymentStatusMsg('');
              setActiveTab('payment');
            }}
          />
        ) : (
          <CustomerView
            products={products}
            loading={loading}
            error={error}
            onSelectProduct={(item) => setSelectedProduct(item)}
          />
        )}

        {cartAuthAlert && (
          <div className="fixed bottom-5 right-5 z-40 flex max-w-md flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950 shadow-xl sm:text-sm">
            <div className="flex-1">
              <p className="font-bold text-amber-900">Peringatan Login Diperlukan</p>
              <p className="mt-0.5 text-xs text-amber-800">{cartAuthAlert}</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setCartAuthAlert('');
                  setAuthMode('login');
                  setAuthErr('');
                  setAuthMsg('');
                  setShowAuthModal(true);
                }}
                className="rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-3 py-1.5 text-xs font-bold text-white shadow-xs hover:from-amber-400 hover:to-orange-600"
              >
                Login
              </button>
              <button
                type="button"
                onClick={() => setCartAuthAlert('')}
                aria-label="Tutup peringatan"
                className="rounded-lg px-2 py-1 text-xs font-bold text-amber-800 hover:bg-amber-200/60"
              >
                ✕
              </button>
            </div>
          </div>
        )}

        {!isAdminView && activeTab === 'catalog' && (
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <button
              type="button"
              disabled={page <= 1 || loading}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-amber-50 disabled:cursor-not-allowed disabled:opacity-45"
            >
              Sebelumnya
            </button>
            <span className="text-sm text-slate-600">
              Halaman <strong className="font-bold text-slate-900">{page}</strong> dari{' '}
              <strong className="font-bold text-slate-900">{totalPages}</strong>
            </span>
            <button
              type="button"
              disabled={page >= totalPages || loading}
              onClick={() => setPage((p) => p + 1)}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-amber-50 disabled:cursor-not-allowed disabled:opacity-45"
            >
              Berikutnya
            </button>
          </div>
        )}
        {selectedProduct && (
          <ProductDetailModal
            key={selectedProduct._id || selectedProduct.kode_produk}
            product={selectedProduct}
            user={user}
            onClose={() => setSelectedProduct(null)}
            onAddToCart={addToCart}
            onDirectCheckout={handleDirectCheckout}
            onReviewSubmitted={(newStoreRating) => {
              if (newStoreRating) setStoreRating(newStoreRating);
              setRefreshTick((t) => t + 1);
            }}
            onOpenLogin={() => {
              setAuthMode('login');
              setAuthErr('');
              setAuthMsg('');
              setShowAuthModal(true);
            }}
          />
        )}
      </div>
    </div>
  );
}