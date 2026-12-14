import api from '../services/api';

let cachedConfigPromise = null;

export async function fetchPaymentConfig(forceRefresh = false) {
  if (!cachedConfigPromise || forceRefresh) {
    cachedConfigPromise = api
      .get('/payment/config')
      .then((res) => res.data || { isConfigured: false })
      .catch(() => ({ isConfigured: false, clientKey: '', snapScriptUrl: '' }));
  }
  return cachedConfigPromise;
}

export async function ensureMidtransSnapLoaded() {
  const config = await fetchPaymentConfig(true);

  if (window.snap && typeof window.snap.pay === 'function') {
    return { ready: true, config };
  }

  if (!config?.isConfigured || !config?.clientKey || !config?.snapScriptUrl) {
    return { ready: false, config };
  }

  return new Promise((resolve) => {
    const existing = document.getElementById('midtrans-snap-script');
    if (existing) {
      if (window.snap && typeof window.snap.pay === 'function') {
        resolve({ ready: true, config });
        return;
      }
      existing.addEventListener('load', () => resolve({ ready: Boolean(window.snap), config }), {
        once: true,
      });
      existing.addEventListener('error', () => resolve({ ready: false, config }), { once: true });
      return;
    }

    const script = document.createElement('script');
    script.id = 'midtrans-snap-script';
    script.src = config.snapScriptUrl;
    script.setAttribute('data-client-key', config.clientKey);
    script.async = true;
    script.onload = () => resolve({ ready: Boolean(window.snap), config });
    script.onerror = () => resolve({ ready: false, config });
    document.head.appendChild(script);
  });
}
