import { COLOR_PALETTE } from '../utils/trouserColors';
import { TrouserVisual } from './TrouserVisual';

function formatRupiah(angka) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Number(angka) || 0);
}

export default function CustomerView({
  products,
  loading,
  error,
  onSelectProduct,
}) {
  return (
    <>
      {error && (
        <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <p className="text-sm text-slate-500">Memuat katalog produk...</p>
      ) : products.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-600 shadow-sm">
          Tidak ada produk yang cocok dengan filter atau pencarian.
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
          {products.map((item) => {
            const spec = item.spesifikasi || {};
            const stokHabis = Number(item.stok) <= 0;
            const ratingAvg = Number(item.ratingAvg) || 0;
            const ratingCount = Number(item.ratingCount) || 0;
            const palette = COLOR_PALETTE[spec.warna] || COLOR_PALETTE.Hitam;

            return (
              <article
                key={item._id || item.kode_produk}
                onClick={() => onSelectProduct?.(item)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectProduct?.(item);
                  }
                }}
                className="group flex cursor-pointer flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition duration-150 hover:-translate-y-0.5 hover:border-orange-300 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-orange-500/30"
              >
                {/* Gambar Celana */}
                <div
                  className={`relative flex h-44 items-center justify-center bg-gradient-to-br ${palette.bg} p-4`}
                >
                  <TrouserVisual
                    kategori={item.kategori}
                    warna={spec.warna}
                    className="h-36 w-32 transition duration-200 group-hover:scale-105"
                  />

                  {ratingCount > 0 && (
                    <span className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-white/90 px-2 py-0.5 text-[11px] font-bold text-slate-800 shadow-2xs">
                      <span className="text-amber-500">★</span>
                      {ratingAvg.toFixed(1)}
                    </span>
                  )}

                  {stokHabis && (
                    <span className="absolute left-2.5 top-2.5 rounded-full bg-red-600 px-2.5 py-0.5 text-[11px] font-bold text-white">
                      Habis
                    </span>
                  )}
                </div>

                {/* Nama & Harga Ringkas */}
                <div className="flex flex-1 flex-col justify-between gap-2 p-4">
                  <h3 className="line-clamp-2 text-sm font-bold leading-snug text-slate-900 group-hover:text-orange-600 sm:text-base">
                    {item.nama_produk}
                  </h3>

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <span className="text-sm font-extrabold text-orange-600 sm:text-base">
                      {formatRupiah(item.harga)}
                    </span>
                    <span className="text-[11px] font-semibold text-slate-400 group-hover:text-orange-600">
                      Detail →
                    </span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}
