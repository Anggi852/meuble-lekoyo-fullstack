// Helper gambar adaptif lintas perangkat, kompresi browser, & upload otomatis ke Cloudinary.
// Mendukung URL Cloudinary (responsif f_auto/q_auto), Unsplash, maupun fallback data URL lokal.

const UNSPLASH_RE = /images\.unsplash\.com/i;
const CLOUDINARY_RE = /res\.cloudinary\.com\/[^/]+\/image\/upload\//i;

export const ANGLE_PRESETS = [
  'Tampak Depan',
  'Tampak Samping',
  'Tampak Belakang',
  'Detail Kayu / Ukiran',
];

export function resizeImageUrl(url, width = 800, quality = 80) {
  if (!url || typeof url !== 'string') return '';
  if (url.startsWith('data:') || url.startsWith('blob:')) return url;

  if (CLOUDINARY_RE.test(url)) {
    // Sisipkan transformasi responsif jika URL belum memiliki parameter lebar (w_)
    if (/\/image\/upload\/[^/]*w_\d+/i.test(url)) return url;
    return url.replace(
      '/image/upload/',
      `/image/upload/f_auto,q_auto,c_limit,w_${width}/`,
    );
  }

  if (!UNSPLASH_RE.test(url)) return url;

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
  if (url.startsWith('data:') || url.startsWith('blob:')) return undefined;
  if (!UNSPLASH_RE.test(url) && !CLOUDINARY_RE.test(url)) return undefined;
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

function dataUrlToBlob(dataUrl) {
  const [header, base64] = dataUrl.split(',');
  const mimeMatch = header.match(/:(.*?);/);
  const mime = mimeMatch ? mimeMatch[1] : 'image/jpeg';
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mime });
}

export async function uploadImageToCloudinary(fileOrBlob, { folder = 'meuble-lekoyo' } = {}) {
  const cloudName = String(import.meta.env.VITE_CLOUDINARY_CLOUD_NAME || '').trim();
  const uploadPreset = String(import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET || '').trim();

  if (!cloudName || !uploadPreset) {
    return null;
  }

  const formData = new FormData();
  formData.append('file', fileOrBlob);
  formData.append('upload_preset', uploadPreset);
  if (folder) {
    formData.append('folder', folder);
  }

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`,
    {
      method: 'POST',
      body: formData,
    },
  );

  const payload = await response.json().catch(() => ({}));
  if (!response.ok || !payload?.secure_url) {
    throw new Error(
      payload?.error?.message || 'Gagal mengunggah gambar ke Cloudinary. Periksa Cloud Name & Upload Preset.',
    );
  }

  return payload.secure_url;
}

// Kompresi foto di browser lalu otomatis unggah ke Cloudinary (bila env Cloudinary aktif).
// Mengembalikan URL HTTPS pendek (Cloudinary) agar database Neon tidak terbebani data Base64.
export async function compressImageFile(
  file,
  { maxWidth = 1280, maxHeight = 1280, quality = 0.82, maxTargetKB = 450, folder = 'meuble-lekoyo' } = {},
) {
  const dataUrl = await new Promise((resolve, reject) => {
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

        let currentQuality = quality;
        let resultDataUrl = canvas.toDataURL('image/jpeg', currentQuality);
        const maxChars = maxTargetKB * 1024 * 1.37;

        while (resultDataUrl.length > maxChars && currentQuality > 0.45) {
          currentQuality = Number((currentQuality - 0.1).toFixed(2));
          resultDataUrl = canvas.toDataURL('image/jpeg', currentQuality);
        }

        cleanup();
        resolve(resultDataUrl);
      } catch {
        cleanup();
        reject(new Error('Gagal memproses kompresi gambar.'));
      }
    };

    img.src = objectUrl;
  });

  const hasCloudinaryConfig = Boolean(
    String(import.meta.env.VITE_CLOUDINARY_CLOUD_NAME || '').trim() &&
      String(import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET || '').trim(),
  );

  if (hasCloudinaryConfig) {
    const blob = dataUrlToBlob(dataUrl);
    return uploadImageToCloudinary(blob, { folder });
  }

  console.warn(
    '[image.js] VITE_CLOUDINARY_CLOUD_NAME / VITE_CLOUDINARY_UPLOAD_PRESET belum diatur; menggunakan fallback Base64 lokal.',
  );
  return dataUrl;
}