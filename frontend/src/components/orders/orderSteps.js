// Logika tahap & status pesanan (tanpa komponen) — hanya dari data yang sudah dicatat sistem.

// Sama dengan backend (routes/apiV1.js): pesanan tunai yang belum lunas 7 hari setelah harga disetujui dibatalkan otomatis.
export const CASH_DEADLINE_DAYS = 7;

export const isTabungOrder = (order) => String(order?.payment || '').toLowerCase().includes('tabung');

/** Barang katalog yang stoknya ada (bukan custom / pre-order). */
export const isReadyStock = (order, product) =>
  !order?.custom && Boolean(product) && Boolean(product.stockStatus) && product.stockStatus !== 'Terjual';

export const lastVerifiedDate = (paySummary) => {
  const v = paySummary?.verifiedRecords || [];
  const last = v[v.length - 1];
  return last ? last.date || last.createdAt || null : null;
};

/**
 * Tahap pesanan. `current` = tahap yang sedang berjalan; semua sebelum itu sudah selesai.
 * current = steps.length berarti semua selesai; -1 berarti dibatalkan.
 * Barang stok siap: Masuk → Cek harga → Diproses → Dikirim → Selesai (lunas sudah ditandai cap di foto).
 * Custom / pre-order: Masuk → Cek harga → Diproses (dibuat) → Dikirim → Selesai.
 */
export function buildSteps({ order, displayStatus, isLocked, paySummary, readyStock }) {
  const steps = [
    { label: 'Masuk', date: order.createdAt || null },
    { label: 'Cek harga', date: isLocked ? order.priceAgreedAt || null : null },
    readyStock
      ? { label: 'Diproses', date: paySummary.isPaidOff ? lastVerifiedDate(paySummary) : null, paid: paySummary.isPaidOff }
      : { label: 'Diproses', date: null, making: true },
    { label: 'Dikirim', date: null },
    { label: 'Selesai', date: null },
  ];
  let current;
  if (displayStatus === 'Dibatalkan') current = -1;
  else if (displayStatus === 'Selesai') current = steps.length;
  else if (displayStatus === 'Dikirim') current = 3;
  else if (!isLocked) current = 1;
  // Penanda berhenti di Diproses sampai owner benar-benar mengubah status ke Dikirim.
  else current = 2;
  return { steps, current };
}

/** Status dalam bahasa pembeli. tone: wait | action | progress | done | cancel */
export function buyerStatus({ displayStatus, isLocked, paySummary, readyStock, hasFinalPrice }) {
  if (displayStatus === 'Dibatalkan') return { label: 'Dibatalkan', tone: 'cancel' };
  if (displayStatus === 'Selesai') return { label: 'Selesai', tone: 'done' };
  if (displayStatus === 'Dikirim') return { label: 'Sedang dikirim', tone: 'progress' };
  // Barang stok tidak dibuat lagi: setelah diproses owner artinya sedang disiapkan untuk diantar.
  if (displayStatus === 'Diproses') return readyStock ? { label: 'Disiapkan', tone: 'progress' } : { label: 'Sedang dikerjakan', tone: 'progress' };
  if (!hasFinalPrice) return { label: 'Menunggu harga', tone: 'wait' };
  if (!isLocked) return { label: 'Menunggu keputusan Anda', tone: 'action' };
  if (paySummary.pendingAmount > 0 && !paySummary.isPaidOff) return { label: 'Pembayaran dicek', tone: 'wait' };
  if (!paySummary.isPaidOff) {
    return paySummary.isTabung ? { label: 'Menabung', tone: 'progress' } : { label: 'Menunggu pelunasan', tone: 'action' };
  }
  return readyStock ? { label: 'Disiapkan', tone: 'progress' } : { label: 'Lunas, antre dikerjakan', tone: 'progress' };
}

// Sistem Tabung: pembeli memilih tanggal lunas sendiri, paling lama 12 bulan (sama dengan backend).
export const TABUNG_MAX_MONTHS = 12;

const isoDate = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Rentang tanggal lunas Tabung yang boleh dipilih: besok sampai 12 bulan lagi (YYYY-MM-DD). */
export function tabungDateBounds(base = new Date()) {
  const min = new Date(base);
  min.setDate(min.getDate() + 1);
  const max = new Date(base);
  max.setMonth(max.getMonth() + TABUNG_MAX_MONTHS);
  return { min: isoDate(min), max: isoDate(max) };
}

/** Tanggal YYYY-MM-DD sekian bulan dari sekarang (untuk pilihan cepat 3/6/12 bulan). */
export function monthsFromNow(months, base = new Date()) {
  const d = new Date(base);
  d.setMonth(d.getMonth() + months);
  return isoDate(d);
}

/** Akhir hari tanggal lunas Tabung (Date) atau null. */
export function tabungDueOf(order) {
  if (!isTabungOrder(order) || !order?.tabungDueDate) return null;
  const d = new Date(`${order.tabungDueDate}T23:59:59`);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** Batas pelunasan tunai (Date) atau null bila tidak berlaku. */
export function cashDeadlineOf(order, paySummary, isLocked) {
  if (isTabungOrder(order) || !isLocked || !order.priceAgreedAt || paySummary.isPaidOff) return null;
  const d = new Date(order.priceAgreedAt);
  if (Number.isNaN(d.getTime())) return null;
  d.setDate(d.getDate() + CASH_DEADLINE_DAYS);
  return d;
}

/**
 * Seberapa banyak foto sudah berwarna (sisanya sketsa pensil) menurut tahap berjalan.
 * Cek harga 22% · menunggu bayar / dikerjakan 48% · disiapkan / dikirim 80% · selesai penuh · dibatalkan sketsa saja.
 */
export const sketchLevel = (current, stepCount) => {
  if (current < 0) return 0;
  if (current >= stepCount) return 1;
  return [0.12, 0.22, 0.48, 0.8][current] ?? current / stepCount;
};

/** Kunci status untuk penanda "Baru" (berubah sejak kunjungan terakhir). */
export const statusKeyOf = (order, displayStatus, paySummary) =>
  [displayStatus, order.priceAgreedAt ? 1 : 0, paySummary.verifiedRecords.length, paySummary.isPaidOff ? 1 : 0, order.priceAdjustment?.status || ''].join('|');

/** Sketsa yang dilampirkan pembeli (bila ada). */
export const sketchOf = (custom) =>
  (Array.isArray(custom?.referencePhotos) ? custom.referencePhotos : []).find((p) => p?.dataUrl)?.dataUrl || '';

export const hasCustomVisual = (custom) => Boolean(sketchOf(custom) || (custom?.design?.type && custom?.design?.dims));
