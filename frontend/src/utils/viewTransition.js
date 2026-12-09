import { flushSync } from 'react-dom';

/**
 * Animasi pindah halaman: foto produk di kartu "terbang" menjadi foto utama di halaman detail
 * (dan sebaliknya). Memakai View Transitions API bawaan browser. Bila browser belum mendukung
 * atau pengunjung memilih "kurangi animasi", halaman pindah biasa tanpa animasi.
 */

/** Nama transisi foto; harus sama di kartu dan di halaman detail. */
export function productPhotoName(kind, id) {
  return `lk-photo-${kind}-${String(id).replace(/[^a-zA-Z0-9_-]/g, '')}`;
}

/** Style untuk elemen foto yang ikut "terbang". */
export function productPhotoStyle(kind, id) {
  return { viewTransitionName: productPhotoName(kind, id), viewTransitionClass: 'lk-photo' };
}

/** Klik biasa (bukan buka tab baru / klik kanan). */
export function isPlainClick(e) {
  return e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;
}

// Tunggu sebentar sampai foto utama halaman tujuan siap, supaya animasi tidak mendarat di kotak kosong.
async function waitForTargetPhoto() {
  const img = document.querySelector('[data-vt-target] img');
  if (!img || (img.complete && img.naturalWidth > 0)) return;
  await Promise.race([img.decode().catch(() => {}), new Promise((r) => setTimeout(r, 350))]);
}

export function navigateWithTransition(navigate, to, options) {
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  if (typeof document.startViewTransition !== 'function' || reduce) {
    navigate(to, options);
    return;
  }
  document.startViewTransition(async () => {
    flushSync(() => navigate(to, options));
    await waitForTargetPhoto();
  });
}
