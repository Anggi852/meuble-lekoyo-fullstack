import { CUSTOM_CATEGORIES, CUSTOM_TYPE_KEYS, TYPES } from '../../data/custom';
import { getProductImages } from '../../utils/image';

// Form & data karya custom pelanggan, dipakai di halaman Katalog & Karya dan CustomGallery.
export const CUSTOM_WORK_CATEGORIES = CUSTOM_CATEGORIES.filter((c) => c !== 'Semua');
const CATEGORY_OPTIONS = CUSTOM_WORK_CATEGORIES;

export const customWorkFields = [
  { name: 'name', label: 'Nama karya custom', required: true, placeholder: 'Contoh: Kitchen Set Jati Huruf L + Minibar' },
  { name: 'category', label: 'Jenis furnitur', type: 'select', options: CATEGORY_OPTIONS },
  { name: 'size', label: 'Ukuran / Dimensi', required: true, placeholder: 'Contoh: P 320 × T 235 × D 62 cm' },
  { name: 'finish', label: 'Warna finishing', required: true, placeholder: 'Contoh: Natural Jati (Doff)' },
  { name: 'city', label: 'Kota pemesan', required: true, placeholder: 'Contoh: Telanaipura, Kota Jambi' },
  { name: 'year', label: 'Tahun pembuatan', placeholder: '2026' },
  { name: 'price', label: 'Referensi harga (Rp, opsional)', type: 'number', placeholder: '4500000' },
  { name: 'description', label: 'Deskripsi singkat', type: 'textarea', required: true },
  {
    name: 'images',
    label: 'Foto hasil jadi (maks. 4 foto)',
    type: 'photos',
    max: 4,
    required: true,
    hint: 'Upload langsung foto hasil jadi dari galeri HP/laptop (depan, samping, belakang, detail).',
  },
  { name: 'customerName', label: 'Nama pemesan (opsional)', placeholder: 'Contoh: Ibu Rina' },
  { name: 'customerFeedback', label: 'Feedback pemesan (opsional)', type: 'textarea', placeholder: 'Ulasan singkat dari pemesan...' },
  { name: 'showFeedback', label: 'Tampilkan nama & feedback pemesan ke publik', type: 'checkbox' },
  { name: 'isPublished', label: 'Setujui & tampilkan di Katalog Publik', type: 'checkbox' },
];

export const customWorkBlank = {
  name: '',
  category: 'Kitchen Set',
  size: '',
  finish: 'Natural Jati (Doff)',
  city: 'Kota Jambi',
  year: String(new Date().getFullYear()),
  price: '',
  description: '',
  images: [],
  customerName: '',
  customerFeedback: '',
  showFeedback: true,
  isPublished: true,
};

// Data siap simpan dari isian form karya custom.
export function buildCustomWork(v) {
  const typeKey = CUSTOM_TYPE_KEYS.find((k) => TYPES[k].label === v.category) || 'lainnya';
  const imgs = getProductImages(v);
  const numPrice = v.price !== '' && v.price != null ? Number(v.price) : null;
  return {
    ...v,
    typeKey,
    price: Number.isFinite(numPrice) && numPrice > 0 ? numPrice : null,
    images: imgs,
    image: imgs[0]?.url || '',
  };
}

// Isian form saat mengubah karya yang sudah ada.
export function customWorkToForm(item) {
  return {
    ...item,
    price: item.price ?? '',
    images: getProductImages(item),
    showFeedback: item.showFeedback !== false,
    isPublished: item.isPublished !== false,
  };
}
