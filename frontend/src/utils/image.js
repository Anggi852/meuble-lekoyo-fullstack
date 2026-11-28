// Helper gambar adaptif lintas perangkat & manajemen multi-foto produk.
// Mendukung URL eksternal (Unsplash multi-resolusi) maupun foto upload langsung (data URL).

const UNSPLASH_RE = /images\.unsplash\.com/i;

export const ANGLE_PRESETS = [
  'Tampak Depan',
  'Tampak Samping',
  'Tampak Belakang',
  'Detail Kayu / Ukiran',
];

export function resizeImageUrl(url, width = 800, quality = 80) {
  if (!url || typeof url !== 'string') return '';
  if (url.startsWith('data:') || url.startsWith('blob:') || !UNSPLASH_RE.test(url)) return url;
  try {
    const u = new URL(url);
    u.searchParams.set('w', String(width));
    u.searchParams.set('q', String(quality));
    u.searchParams.set('auto', 'format');
    u.searchParams.set('fit', 'crop');
    return u.toString();
  } catch {
    return url;
  }
}

export function buildImageSrcSet(url, widths = [400, 640, 960, 1280]) {
  if (!url || typeof url !== 'string') return undefined;
  if (url.startsWith('data:') || url.startsWith('blob:') || !UNSPLASH_RE.test(url)) return undefined;
  return widths.map((w) => `${resizeImageUrl(url, w)} ${w}w`).join(', ');
}

// Normalisasi daftar foto produk (mendukung format baru `images: [{url, label}]` maupun lama `image: string`)
export function getProductImages(product) {
  if (!product) return [];
  if (Array.isArray(product.images) && product.images.length > 0) {
    return product.images
      .map((item, idx) =>
        typeof item === 'string'
          ? { url: item, label: ANGLE_PRESETS[idx] || `Foto ${idx + 1}` }
          : { url: item?.url || '', label: item?.label || ANGLE_PRESETS[idx] || `Foto ${idx + 1}` },
      )
      .filter((x) => Boolean(x.url));
  }
  if (product.image) {
    return [{ url: product.image, label: 'Tampak Depan' }];
  }
  return [];
}

export function getPrimaryImage(product) {
  return getProductImages(product)[0]?.url || '/images/showroom-lekoyo.jpg';
}

// Kompresi foto langsung di browser saat owner/pelanggan mengunggah dari galeri HP/laptop.
// Mendukung file kamera HP beresolusi tinggi (hingga 50 MB) dengan kompresi adaptif agar tetap ringan di server.
export function compressImageFile(
  file,
  { maxWidth = 1080, maxHeight = 1080, quality = 0.8, maxTargetKB = 380 } = {},
) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type?.startsWith('image/')) {
      reject(new Error('File harus berupa gambar (JPG, PNG, atau WebP).'));
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    const img = new Image();

    const cleanup = () => {
      try {
        URL.revokeObjectURL(objectUrl);
      } catch {
        /* abaikan */
      }
    };

    img.onerror = () => {
      cleanup();
      reject(new Error('Format gambar tidak dapat diproses. Pastikan file berupa JPG, PNG, atau WebP.'));
    };

    img.onload = () => {
      try {
        let width = img.naturalWidth || img.width;
        let height = img.naturalHeight || img.height;
        const ratio = Math.min(maxWidth / width, maxHeight / height, 1);
        width = Math.max(1, Math.round(width * ratio));
        height = Math.max(1, Math.round(height * ratio));

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#FAF6F0';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);

        // Turunkan kualitas bertahap bila hasil base64 masih melebihi batas target (hemat payload Vercel)
        let currentQuality = quality;
        let dataUrl = canvas.toDataURL('image/jpeg', currentQuality);
        const maxChars = maxTargetKB * 1024 * 1.37;

        while (dataUrl.length > maxChars && currentQuality > 0.45) {
          currentQuality = Number((currentQuality - 0.1).toFixed(2));
          dataUrl = canvas.toDataURL('image/jpeg', currentQuality);
        }

        cleanup();
        resolve(dataUrl);
      } catch {
        cleanup();
        reject(new Error('Gagal memproses kompresi gambar.'));
      }
    };

    img.src = objectUrl;
  });
}