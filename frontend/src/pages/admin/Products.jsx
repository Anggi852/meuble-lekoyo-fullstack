import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import {
  AlertCircle,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  EyeOff,
  Globe,
  Clock,
  MoreHorizontal,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  ShoppingBag,
  Star,
  Tags,
  Trash2,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { categories } from '../../data/products';
import { formatRupiah } from '../../utils/format';
import { getProductImages } from '../../utils/image';
import FormModal from '../../components/FormModal';
import Modal from '../../components/Modal';
import ResponsiveImage from '../../components/ResponsiveImage';
import CategoryIcon from '../../components/CategoryIcon';
import { AddButton, PageHeader, confirmDelete } from '../../components/admin/ui';
import { todayISO } from '../../utils/sales';
import CustomGallery from './CustomGallery';
import {
  CUSTOM_WORK_CATEGORIES,
  buildCustomWork,
  customWorkBlank,
  customWorkFields,
  customWorkToForm,
} from './customWorkForm';

const HIDDEN_CATS_KEY = 'lekoyo_hidden_categories';

function readHiddenCategories() {
  try {
    const raw = localStorage.getItem(HIDDEN_CATS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.map((c) => String(c).toLowerCase()) : [];
  } catch {
    return [];
  }
}

function writeHiddenCategories(list) {
  try {
    localStorage.setItem(HIDDEN_CATS_KEY, JSON.stringify(list));
  } catch {
    /* abaikan */
  }
}

const saleFields = [
  { name: 'quantity', label: 'Jumlah terjual', type: 'number', required: true },
  { name: 'date', label: 'Tanggal', type: 'date', required: true },
  { name: 'note', label: 'Catatan (opsional)', placeholder: 'Contoh: dibeli tunai di toko' },
  {
    name: 'markSold',
    label: 'Ubah label jadi Pre-Order karena unit di toko sudah terjual',
    type: 'checkbox',
  },
];

const blank = {
  name: '',
  category: 'Meja',
  price: '',
  description: '',
  material: 'Kayu Jati Solid',
  productionTime: '2 bulan',
  images: [],
  stockStatus: 'Tersedia',
  featured: false,
};

/* ==================== MODAL KELOLA KATEGORI (UBAH NAMA & HAPUS) ==================== */
function CategoryManagerModal({
  categoryList,
  products,
  hiddenDefaults,
  onRenameCategory,
  onDeleteCategory,
  onRestoreDefaults,
  onClose,
}) {
  const defaultLowerSet = useMemo(
    () => new Set(categories.filter((c) => c !== 'Semua').map((c) => c.toLowerCase())),
    [],
  );

  const [editingCat, setEditingCat] = useState(null);
  const [renameInput, setRenameInput] = useState('');
  const [deletingCat, setDeletingCat] = useState(null);
  const [replacementCat, setReplacementCat] = useState('');
  const [busy, setBusy] = useState(false);

  const countProducts = (cat) =>
    products.filter((p) => String(p.category || '').trim().toLowerCase() === cat.toLowerCase()).length;

  const startRename = (cat) => {
    setDeletingCat(null);
    setEditingCat(cat);
    setRenameInput(cat);
  };

  const startDelete = (cat) => {
    setEditingCat(null);
    const count = countProducts(cat);
    const others = categoryList.filter((c) => c.toLowerCase() !== cat.toLowerCase());
    if (others.length === 0) {
      toast.error('Minimal harus tersisa 1 kategori produk.');
      return;
    }
    if (count === 0) {
      onDeleteCategory(cat, null);
      return;
    }
    setDeletingCat(cat);
    setReplacementCat(others[0] || '');
  };

  const submitRename = async (e, oldCat) => {
    e.preventDefault();
    const clean = renameInput.replace(/\s+/g, ' ').trim();
    if (clean.length < 2) {
      toast.error('Nama kategori minimal 2 huruf.');
      return;
    }
    if (clean.length > 60) {
      toast.error('Nama kategori maksimal 60 huruf.');
      return;
    }
    if (clean.toLowerCase() === oldCat.toLowerCase() && clean === oldCat) {
      setEditingCat(null);
      return;
    }
    setBusy(true);
    try {
      await onRenameCategory(oldCat, clean);
      setEditingCat(null);
    } finally {
      setBusy(false);
    }
  };

  const confirmDeleteWithMove = async (oldCat) => {
    if (!replacementCat) {
      toast.error('Pilih kategori pengganti terlebih dahulu.');
      return;
    }
    setBusy(true);
    try {
      await onDeleteCategory(oldCat, replacementCat);
      setDeletingCat(null);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title="Kelola Kategori Produk" onClose={onClose} maxWidth="max-w-xl">
      <div className="space-y-4">
        <div className="flex items-start gap-2.5 rounded-xl border border-gold/35 bg-cream/70 p-3 text-xs leading-relaxed text-bark">
          <AlertCircle size={15} className="mt-0.5 shrink-0 text-gold-dark" />
          <p>
            Kategori baru yang dibuat saat menambah produk <strong>tidak bersifat permanen</strong>. Anda dapat mengubah nama kategori yang salah ketik atau menghapusnya kapan saja — produk di dalamnya akan aman dipindahkan ke kategori pengganti.
          </p>
        </div>

        <div className="max-h-[52vh] space-y-2 overflow-y-auto pr-1">
          {categoryList.map((cat) => {
            const count = countProducts(cat);
            const isDefault = defaultLowerSet.has(cat.toLowerCase());
            const isEditing = editingCat === cat;
            const isDeleting = deletingCat === cat;
            const otherOptions = categoryList.filter((c) => c.toLowerCase() !== cat.toLowerCase());

            return (
              <div
                key={cat}
                className="rounded-2xl border border-line bg-white p-3.5 transition hover:border-gold/50"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="truncate text-sm font-bold text-espresso">{cat}</span>
                    <span className="rounded-full bg-sand px-2.5 py-0.5 text-[11px] font-bold text-teak">
                      {count} produk
                    </span>
                    <span className="rounded-full border border-line bg-cream px-2 py-0.5 text-[10px] font-semibold text-muted">
                      {isDefault ? 'Bawaan' : 'Tambahan'}
                    </span>
                  </div>

                  {!isEditing && !isDeleting && (
                    <div className="flex items-center gap-1.5">
                      {count > 0 && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => startRename(cat)}
                          className="inline-flex items-center gap-1 rounded-lg border border-line bg-cream px-2.5 py-1.5 text-xs font-semibold text-bark transition hover:border-gold hover:text-espresso disabled:opacity-50"
                        >
                          <Pencil size={12} /> Ubah Nama
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={busy || categoryList.length <= 1}
                        onClick={() => startDelete(cat)}
                        className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50/70 px-2.5 py-1.5 text-xs font-semibold text-red-700 transition hover:bg-red-100 disabled:opacity-45"
                      >
                        <Trash2 size={12} /> Hapus
                      </button>
                    </div>
                  )}
                </div>

                {isEditing && (
                  <form
                    onSubmit={(e) => submitRename(e, cat)}
                    className="mt-3 space-y-2 border-t border-line/70 pt-3"
                  >
                    <p className="text-[11px] text-muted">
                      Ubah nama untuk memperbarui <strong>{count} produk</strong> di kategori ini (jika nama sama dengan kategori lain, produk otomatis digabungkan):
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <input
                        type="text"
                        autoFocus
                        value={renameInput}
                        onChange={(e) => setRenameInput(e.target.value)}
                        placeholder="Nama kategori baru"
                        className="field flex-1 !py-2 text-xs font-semibold"
                        disabled={busy}
                      />
                      <button
                        type="submit"
                        disabled={busy}
                        className="btn-primary !min-h-[36px] !px-3.5 text-xs disabled:opacity-55"
                      >
                        {busy ? 'Menyimpan...' : 'Simpan'}
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => setEditingCat(null)}
                        className="btn-soft !min-h-[36px] !px-3 text-xs"
                      >
                        Batal
                      </button>
                    </div>
                  </form>
                )}

                {isDeleting && (
                  <div className="mt-3 space-y-2.5 rounded-xl border border-red-200 bg-red-50/60 p-3 text-xs">
                    <p className="font-semibold text-red-800">
                      Kategori &ldquo;{cat}&rdquo; masih dipakai oleh {count} produk. Pilih kategori pengganti sebelum menghapus:
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        value={replacementCat}
                        onChange={(e) => setReplacementCat(e.target.value)}
                        disabled={busy}
                        className="field flex-1 !py-2 text-xs font-semibold"
                      >
                        {otherOptions.map((opt) => (
                          <option key={opt} value={opt}>
                            Pindahkan ke: {opt}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => confirmDeleteWithMove(cat)}
                        className="inline-flex min-h-[36px] items-center gap-1 rounded-xl bg-red-600 px-3.5 text-xs font-bold text-white transition hover:bg-red-700 disabled:opacity-55"
                      >
                        <Trash2 size={13} />
                        {busy ? 'Memindahkan...' : 'Pindahkan & Hapus'}
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => setDeletingCat(null)}
                        className="btn-soft !min-h-[36px] !px-3 text-xs"
                      >
                        Batal
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
          {hiddenDefaults.length > 0 ? (
            <button
              type="button"
              disabled={busy}
              onClick={onRestoreDefaults}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-teak hover:underline"
            >
              <RotateCcw size={13} /> Pulihkan {hiddenDefaults.length} kategori bawaan tersembunyi
            </button>
          ) : (
            <span className="text-xs text-muted">Total {categoryList.length} kategori aktif</span>
          )}
          <button type="button" onClick={onClose} className="btn-soft !min-h-[38px] !px-4 text-xs">
            Selesai
          </button>
        </div>
      </div>
    </Modal>
  );
}

// Menu "⋯" per baris: aksi yang jarang dipakai (pindah tab, hapus) agar baris tetap ringkas.
function RowMenu({ label, items }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => {
      if (!ref.current?.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label={`Aksi lain untuk ${label}`}
        aria-haspopup="menu"
        aria-expanded={open}
        className="btn-soft !min-h-[34px] !px-2 !py-1"
      >
        <MoreHorizontal size={16} />
      </button>
      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full z-30 mt-1 w-56 overflow-hidden rounded-xl border border-line bg-white py-1 shadow-lift"
        >
          {items.map(({ label: itemLabel, icon: Icon, danger, onClick }) => (
            <button
              key={itemLabel}
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                onClick();
              }}
              className={`flex w-full items-center gap-2 px-3 py-2 text-left text-sm transition ${
                danger ? 'text-red-700 hover:bg-red-50' : 'text-espresso hover:bg-sand/60'
              }`}
            >
              <Icon size={14} /> {itemLabel}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

const LABEL_SUFFIX = { ready: ' berlabel Ready', po: ' berlabel Pre-Order', custom: ' berlabel Karya Custom' };

export default function Products() {
  const {
    products,
    customPortfolio,
    saveProduct,
    removeProduct,
    soldOf,
    addSale,
    setStock,
    saveCustomPortfolio,
    removeCustomPortfolio,
    togglePortfolioPublish,
  } = useApp();
  const [searchParams] = useSearchParams();

  // Satu daftar: barang toko (label Ready / Pre-Order) dan karya custom pelanggan (label Karya Custom).
  // Alamat lama ?tab=custom / ?sub=custom langsung menyaring ke karya custom.
  const rawTab = searchParams.get('tab');
  const isCustomTab = rawTab === 'custom' || searchParams.get('sub') === 'custom';

  const [modal, setModal] = useState(null);
  const [saleFor, setSaleFor] = useState(null);
  const [showCatManager, setShowCatManager] = useState(false);
  const [customModal, setCustomModal] = useState(null);

  const [hiddenDefaults, setHiddenDefaults] = useState(() => readHiddenCategories());
  const [catFilter, setCatFilter] = useState('Semua');
  const [query, setQuery] = useState('');
  // Urutan & saringan label dalam satu pilihan: default | asc | desc | ready | po | custom
  const [sort, setSort] = useState(() => (isCustomTab ? 'custom' : 'default'));
  const catScrollRef = useRef(null);

  const readyCount = useMemo(() => products.filter((p) => p.stockStatus !== 'Terjual').length, [products]);
  const activeProductPool = useMemo(() => {
    if (sort === 'custom') return [];
    if (sort === 'ready' || sort === 'po') {
      return products.filter((p) => (p.stockStatus === 'Terjual') === (sort === 'po'));
    }
    return products;
  }, [products, sort]);

  const allCategories = useMemo(() => {
    const hiddenSet = new Set(hiddenDefaults.map((h) => h.toLowerCase()));
    const seen = new Map();

    categories
      .filter((c) => c !== 'Semua')
      .forEach((c) => {
        if (!hiddenSet.has(c.toLowerCase())) {
          seen.set(c.toLowerCase(), c);
        }
      });

    [...products, ...customPortfolio].forEach((p) => {
      const clean = String(p?.category || '').replace(/\s+/g, ' ').trim();
      if (clean && !seen.has(clean.toLowerCase())) {
        seen.set(clean.toLowerCase(), clean);
      }
    });

    if (seen.size === 0) {
      seen.set('meja', 'Meja');
    }

    return ['Semua', ...seen.values()];
  }, [products, customPortfolio, hiddenDefaults]);

  const productCategoryOptions = useMemo(
    () => allCategories.filter((c) => c !== 'Semua'),
    [allCategories],
  );

  const productFields = useMemo(
    () => [
      {
        name: 'name',
        label: 'Nama produk',
        required: true,
        placeholder: 'Contoh: Jam Dinding Jati Ukir / Meja Rias Kisi-Kisi',
      },
      {
        name: 'category',
        label: 'Kategori',
        type: 'creatable-select',
        required: true,
        options: productCategoryOptions,
        placeholder: 'Contoh: Jam, Set Meja & Kursi, Meja Rias',
        hint: 'Pilih kategori yang ada, atau klik "+ Kategori baru" bila jenis produk belum tersedia.',
      },
      { name: 'price', label: 'Harga (Rp)', type: 'number', required: true, placeholder: '4500000' },
      { name: 'description', label: 'Deskripsi', type: 'textarea', required: true },
      { name: 'material', label: 'Bahan', required: true, placeholder: 'Kayu Jati Solid' },
      {
        name: 'stockStatus',
        label: 'Ketersediaan barang',
        type: 'select',
        options: [
          { value: 'Tersedia', label: 'Ready (ada di showroom, siap antar)' },
          { value: 'Terjual', label: 'Pre-Order (dibuatkan baru)' },
        ],
        hint: 'Pilih "Ready" jika barang fisik ada di showroom. Pilih "Pre-Order" jika perlu dibuatkan baru.',
      },
      {
        name: 'productionTime',
        label: 'Estimasi buat baru (bila Pre-Order)',
        required: true,
        placeholder: '2 bulan',
        hint: 'Hanya ditampilkan ke pembeli jika label barang adalah "Pre-Order".',
      },
      {
        name: 'images',
        label: 'Foto produk (maks. 4 foto)',
        type: 'photos',
        max: 4,
        required: true,
        hint: 'Pilih langsung foto dari galeri HP atau laptop. Anda dapat mengatur sudut (Tampak Depan, Samping, Belakang, Detail) dan memilih foto utama.',
      },
      { name: 'featured', label: 'Tampilkan di Produk Unggulan (beranda)', type: 'checkbox' },
    ],
    [productCategoryOptions],
  );

  const handleRenameCategory = async (oldCat, newCat) => {
    const affected = products.filter(
      (p) => String(p.category || '').trim().toLowerCase() === oldCat.toLowerCase(),
    );
    const existingCanonical = productCategoryOptions.find(
      (c) => c.toLowerCase() === newCat.toLowerCase(),
    );
    const finalName = existingCanonical || newCat;

    for (const p of affected) {
      await saveProduct({ ...p, category: finalName });
    }

    const isDefaultOld = categories.some(
      (c) => c !== 'Semua' && c.toLowerCase() === oldCat.toLowerCase(),
    );
    if (isDefaultOld && finalName.toLowerCase() !== oldCat.toLowerCase()) {
      const nextHidden = [...new Set([...hiddenDefaults, oldCat.toLowerCase()])];
      setHiddenDefaults(nextHidden);
      writeHiddenCategories(nextHidden);
    }

    if (catFilter.toLowerCase() === oldCat.toLowerCase()) {
      setCatFilter(finalName);
    }
    toast.success(
      existingCanonical && existingCanonical.toLowerCase() !== oldCat.toLowerCase()
        ? `${affected.length} produk digabungkan ke kategori "${finalName}".`
        : `Kategori "${oldCat}" diubah menjadi "${finalName}" (${affected.length} produk).`,
    );
  };

  const handleDeleteCategory = async (cat, replacementCat) => {
    const affected = products.filter(
      (p) => String(p.category || '').trim().toLowerCase() === cat.toLowerCase(),
    );

    if (affected.length > 0 && replacementCat) {
      for (const p of affected) {
        await saveProduct({ ...p, category: replacementCat });
      }
    }

    const isDefault = categories.some(
      (c) => c !== 'Semua' && c.toLowerCase() === cat.toLowerCase(),
    );
    if (isDefault) {
      const nextHidden = [...new Set([...hiddenDefaults, cat.toLowerCase()])];
      setHiddenDefaults(nextHidden);
      writeHiddenCategories(nextHidden);
    }

    if (catFilter.toLowerCase() === cat.toLowerCase()) {
      setCatFilter('Semua');
    }

    toast.success(
      affected.length > 0
        ? `Kategori "${cat}" dihapus & ${affected.length} produk dipindahkan ke "${replacementCat}".`
        : `Kategori "${cat}" dihapus dari daftar.`,
    );
  };

  const handleRestoreDefaults = () => {
    setHiddenDefaults([]);
    writeHiddenCategories([]);
    toast.success('Semua kategori bawaan berhasil dipulihkan.');
  };

  const filteredProducts = useMemo(() => {
    const q = query.trim().toLowerCase();
    return activeProductPool.filter((p) => {
      if (
        catFilter !== 'Semua' &&
        String(p.category || '').trim().toLowerCase() !== catFilter.toLowerCase()
      ) {
        return false;
      }
      if (q) {
        const hay = `${p.name} ${p.category} ${p.material || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [activeProductPool, catFilter, query]);

  const sortedProducts = useMemo(() => {
    if (sort === 'asc') return [...filteredProducts].sort((a, b) => a.price - b.price);
    if (sort === 'desc') return [...filteredProducts].sort((a, b) => b.price - a.price);
    // Unggulan: barang unggulan dulu, lalu yang Ready, lalu Pre-Order.
    const rank = (p) => (p.featured ? 0 : 2) + (p.stockStatus === 'Terjual' ? 1 : 0);
    return [...filteredProducts].sort((a, b) => rank(a) - rank(b));
  }, [filteredProducts, sort]);

  const sameCat = (item, cat) => String(item.category || '').trim().toLowerCase() === cat.toLowerCase();

  const filteredCustom = useMemo(() => {
    if (sort === 'ready' || sort === 'po') return [];
    const q = query.trim().toLowerCase();
    const list = customPortfolio.filter((item) => {
      if (catFilter !== 'Semua' && !sameCat(item, catFilter)) return false;
      if (q) {
        const hay = `${item.name} ${item.category} ${item.city || ''} ${item.customerName || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    const price = (x) => (Number(x.price) > 0 ? Number(x.price) : null);
    if (sort === 'asc') return list.sort((a, b) => (price(a) ?? Infinity) - (price(b) ?? Infinity));
    if (sort === 'desc') return list.sort((a, b) => (price(b) ?? -1) - (price(a) ?? -1));
    return list;
  }, [customPortfolio, catFilter, query, sort]);

  const countIn = (cat) =>
    cat === 'Semua'
      ? products.length + customPortfolio.length
      : products.filter((p) => sameCat(p, cat)).length + customPortfolio.filter((c) => sameCat(c, cat)).length;
  const totalShown = sortedProducts.length + filteredCustom.length;

  // Dikelompokkan per kategori (hanya yang ada isinya): barang toko dulu, lalu karya custom.
  const groupedProducts = useMemo(() => {
    const order = productCategoryOptions;
    const map = new Map();
    const put = (item, kind) => {
      const raw = String(item.category || 'Lainnya').trim();
      const canonical =
        order.find((o) => o.toLowerCase() === raw.toLowerCase()) || raw || 'Lainnya';
      if (!map.has(canonical)) map.set(canonical, []);
      map.get(canonical).push({ kind, item });
    };
    sortedProducts.forEach((p) => put(p, 'product'));
    filteredCustom.forEach((c) => put(c, 'custom'));
    return [...map.entries()].sort((x, y) => {
      const ia = order.indexOf(x[0]);
      const ib = order.indexOf(y[0]);
      return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib);
    });
  }, [sortedProducts, filteredCustom, productCategoryOptions]);

  const scrollCategories = (dir) => {
    catScrollRef.current?.scrollBy({ left: dir * 320, behavior: 'smooth' });
  };

  const submitSale = (v) => {
    if (!saleFor) return;
    addSale({ ...v, productId: saleFor?.id });
    toast.success(
      v.markSold
        ? `Tercatat terjual ${v.quantity}× & label diubah jadi Pre-Order`
        : `Tercatat: ${saleFor?.name} terjual ${v.quantity}`,
    );
    setSaleFor(null);
  };

  const submit = async (v) => {
    const imgs = getProductImages(v);
    try {
      await saveProduct({ ...v, images: imgs, image: imgs[0]?.url || '' });
      const lowerCat = String(v.category || '').trim().toLowerCase();
      if (hiddenDefaults.includes(lowerCat)) {
        const nextHidden = hiddenDefaults.filter((h) => h !== lowerCat);
        setHiddenDefaults(nextHidden);
        writeHiddenCategories(nextHidden);
      }
      setModal(null);
      toast.success(
        v.id
          ? 'Perubahan produk disimpan'
          : v.stockStatus === 'Terjual'
            ? 'Barang Pre-Order ditambahkan'
            : 'Barang Ready ditambahkan',
      );
    } catch {
      // Error sudah ditangani di AppContext
    }
  };

  const openEdit = (p) => {
    setModal({ ...p, images: getProductImages(p) });
  };

  const openAddInCategory = (cat, defaultStatus = 'Tersedia') => {
    const validCat =
      cat && cat !== 'Semua' && allCategories.includes(cat) ? cat : productCategoryOptions[0] || 'Meja';
    setModal({ ...blank, category: validCat, stockStatus: defaultStatus });
  };

  const openAddCustom = (cat) => {
    const validCat = CUSTOM_WORK_CATEGORIES.find((c) => c.toLowerCase() === String(cat || '').toLowerCase());
    setCustomModal({ ...customWorkBlank, category: validCat || customWorkBlank.category });
  };

  const submitCustom = (v) => {
    saveCustomPortfolio(buildCustomWork(v));
    setCustomModal(null);
    toast.success(v.id ? 'Karya custom diperbarui' : 'Karya custom ditambahkan');
  };

  const renderCustomRow = (item) => {
    const photos = getProductImages(item);
    const isPublished = item.isPublished !== false;
    return (
      <div
        key={`custom-${item.id}`}
        className="grid grid-cols-[48px_minmax(0,1fr)_auto] items-center gap-3 border-t border-line/70 px-3 py-2.5 sm:grid-cols-[48px_minmax(0,1fr)_140px_auto] sm:px-4"
      >
        <div className="h-12 w-12 overflow-hidden rounded-lg bg-sand">
          <ResponsiveImage
            src={photos[0]?.url || item.image}
            alt={item.name}
            widths={[96, 160]}
            sizes="48px"
            defaultWidth={96}
            className="h-full w-full object-cover"
          />
        </div>

        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-espresso" title={item.name}>
            {item.name}
          </p>
          <p className="flex min-w-0 items-center gap-1.5 text-xs text-muted">
            <span className="shrink-0 rounded-full bg-[#EDE3F4] px-2 py-0.5 text-[10.5px] font-bold text-[#5B3B7A]">
              Karya Custom
            </span>
            {!isPublished && (
              <span className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-[10.5px] font-bold text-amber-900">
                Disembunyikan
              </span>
            )}
            <span className="truncate">
              {[item.customerName, item.city].filter(Boolean).join(' · ') || item.size}
            </span>
          </p>
          <p className="text-sm font-bold text-teak sm:hidden">
            {item.price > 0 ? formatRupiah(item.price) : '—'}
          </p>
        </div>

        <p className="hidden text-sm font-bold text-teak sm:block">
          {item.price > 0 ? formatRupiah(item.price) : '—'}
        </p>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setCustomModal(customWorkToForm(item))}
            aria-label={`Ubah ${item.name}`}
            className="btn-soft !min-h-[34px] !px-2 !py-1"
          >
            <Pencil size={14} />
          </button>
          <RowMenu
            label={item.name}
            items={[
              {
                label: isPublished ? 'Sembunyikan dari katalog' : 'Tayangkan di katalog',
                icon: isPublished ? EyeOff : Globe,
                onClick: async () => {
                  await togglePortfolioPublish(item, !isPublished);
                  toast.success(isPublished ? `${item.name} disembunyikan` : `${item.name} ditayangkan`);
                },
              },
              {
                label: 'Hapus',
                icon: Trash2,
                danger: true,
                onClick: () => confirmDelete(item.name, () => removeCustomPortfolio(item.id)),
              },
            ]}
          />
        </div>
      </div>
    );
  };

  const renderProductRow = (p) => {
    const sold = soldOf(p.id);
    const isPreOrder = p.stockStatus === 'Terjual';
    const photos = getProductImages(p);

    return (
      <div
        key={p.id}
        className="grid grid-cols-[48px_minmax(0,1fr)_auto] items-center gap-3 border-t border-line/70 px-3 py-2.5 sm:grid-cols-[48px_minmax(0,1fr)_140px_auto] sm:px-4"
      >
        <div className="h-12 w-12 overflow-hidden rounded-lg bg-sand">
          <ResponsiveImage
            src={photos[0]?.url || p.image}
            alt={p.name}
            widths={[96, 160]}
            sizes="48px"
            defaultWidth={96}
            className="h-full w-full object-cover"
          />
        </div>

        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-sm font-semibold text-espresso">
            <span className="truncate" title={p.name}>
              {p.name}
            </span>
            {p.featured && (
              <Star size={12} fill="currentColor" className="shrink-0 text-gold-dark" aria-label="Unggulan" />
            )}
          </p>
          <p className="flex min-w-0 items-center gap-1.5 text-xs text-muted">
            <span
              className={`shrink-0 rounded-full px-2 py-0.5 text-[10.5px] font-bold ${
                isPreOrder ? 'bg-amber-100 text-amber-900' : 'bg-emerald-100 text-emerald-800'
              }`}
            >
              {isPreOrder ? `Pre-Order ±${p.productionTime || '2 bulan'}` : 'Ready'}
            </span>
            <span className="truncate">
              Terjual {sold.total}× ({sold.online} online · {sold.offline} toko)
            </span>
          </p>
          <p className="text-sm font-bold text-teak sm:hidden">{formatRupiah(p.price)}</p>
        </div>

        <p className="hidden text-sm font-bold text-teak sm:block">{formatRupiah(p.price)}</p>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSaleFor({ ...p })}
            aria-label={`Catat terjual ${p.name}`}
            className="btn-primary !min-h-[34px] !px-2.5 !py-1 text-xs"
          >
            <ShoppingBag size={13} className="text-gold-light" />
            <span className="hidden sm:inline">Catat terjual</span>
          </button>
          <button
            type="button"
            onClick={() => openEdit(p)}
            aria-label={`Ubah ${p.name}`}
            className="btn-soft !min-h-[34px] !px-2 !py-1"
          >
            <Pencil size={14} />
          </button>
          <RowMenu
            label={p.name}
            items={[
              {
                label: isPreOrder ? 'Tandai Ready di toko' : 'Jadikan Pre-Order',
                icon: isPreOrder ? RotateCcw : Clock,
                onClick: () => {
                  setStock(p.id, isPreOrder ? 'Tersedia' : 'Terjual');
                  toast.success(
                    isPreOrder ? `${p.name} ditandai Ready di toko` : `${p.name} dijadikan Pre-Order`,
                  );
                },
              },
              {
                label: 'Hapus',
                icon: Trash2,
                danger: true,
                onClick: () => confirmDelete(p.name, () => removeProduct(p.id)),
              },
            ]}
          />
        </div>
      </div>
    );
  };

  return (
    <div>
      <PageHeader
        title="Katalog & Karya"
        action={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowCatManager(true)}
              className="btn-soft !min-h-[42px] text-xs sm:text-sm"
            >
              <Tags size={15} className="text-gold-dark" /> Kelola Kategori
            </button>
            <button
              type="button"
              onClick={() => openAddCustom(catFilter)}
              className="btn-soft !min-h-[42px] text-xs sm:text-sm"
            >
              <Plus size={15} className="text-gold-dark" /> Karya Custom
            </button>
            <AddButton onClick={() => openAddInCategory(catFilter)}>Tambah Barang</AddButton>
          </div>
        }
      />

      {/* Pesanan custom selesai yang menunggu persetujuan tayang */}
      <CustomGallery pendingOnly />

        <>
          {/* Cari + urutan, lalu deretan kategori berikon (sama dengan Katalog pembeli) */}
          <div className="flex gap-2.5 sm:gap-3">
            <label className="group relative flex min-w-0 flex-1 items-center">
              <Search
                size={17}
                aria-hidden="true"
                className="pointer-events-none absolute left-4 text-[#1B130D]/45 transition-colors group-focus-within:text-[#6E3F22]"
              />
              <input
                type="search"
                aria-label="Cari barang"
                placeholder="Cari kursi, meja…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="h-12 w-full border border-[#1B130D]/15 bg-white pl-11 pr-4 text-[14px] text-[#1B130D] placeholder:text-[#1B130D]/40 transition focus:border-[#6E3F22] focus:outline-none focus:ring-2 focus:ring-[#6E3F22]/10 sm:h-[52px] sm:text-[15px]"
              />
            </label>
            <label className="relative flex shrink-0 items-center">
              <select
                aria-label="Urutkan atau saring barang"
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                className="h-12 cursor-pointer appearance-none border border-[#1B130D]/15 bg-white pl-3.5 pr-9 text-[13px] font-medium text-[#1B130D] transition focus:border-[#6E3F22] focus:outline-none focus:ring-2 focus:ring-[#6E3F22]/10 sm:h-[52px] sm:pl-4 sm:pr-10 sm:text-[14px]"
              >
                <optgroup label="Urutkan">
                  <option value="default">Unggulan</option>
                  <option value="asc">Harga terendah</option>
                  <option value="desc">Harga tertinggi</option>
                </optgroup>
                <optgroup label="Label">
                  <option value="ready">Hanya Ready ({readyCount})</option>
                  <option value="po">Hanya Pre-Order ({products.length - readyCount})</option>
                  <option value="custom">Hanya Karya Custom ({customPortfolio.length})</option>
                </optgroup>
              </select>
              <ChevronDown size={16} aria-hidden="true" className="pointer-events-none absolute right-3.5 text-[#1B130D]/55" />
            </label>
          </div>

          <div className="mt-5 mb-5 flex items-center gap-2 border-y border-[#1B130D]/12">
            <button
              type="button"
              onClick={() => scrollCategories(-1)}
              aria-label="Geser kategori ke kiri"
              className="hidden h-8 w-8 shrink-0 place-items-center text-[#1B130D]/45 transition hover:text-[#1B130D] lg:grid"
            >
              <ChevronLeft size={16} />
            </button>
            <div
              ref={catScrollRef}
              role="group"
              aria-label="Pilih kategori"
              className="no-scrollbar flex flex-1 items-stretch gap-1 overflow-x-auto"
            >
              {allCategories.map((cat) => {
                const active = catFilter.toLowerCase() === cat.toLowerCase();
                const count = countIn(cat);
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCatFilter(cat)}
                    aria-pressed={active}
                    className={`group relative flex min-w-[80px] shrink-0 flex-col items-center justify-center gap-2 border-b-2 px-3 py-3 text-center transition-colors sm:min-w-[92px] sm:py-4 ${
                      active
                        ? 'border-[#6E3F22] text-[#1B130D]'
                        : `border-transparent hover:text-[#1B130D] ${count ? 'text-[#1B130D]/55' : 'text-[#1B130D]/30'}`
                    }`}
                  >
                    <CategoryIcon
                      name={cat}
                      className={`h-[22px] w-[22px] transition-transform duration-300 ease-out group-hover:-translate-y-0.5 sm:h-6 sm:w-6 ${
                        active ? 'text-[#6E3F22]' : 'text-current'
                      }`}
                    />
                    <span className={`whitespace-nowrap text-[11.5px] tracking-wide ${active ? 'font-semibold' : 'font-medium'}`}>
                      {cat} <span className="text-[#1B130D]/40">{count}</span>
                    </span>
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={() => scrollCategories(1)}
              aria-label="Geser kategori ke kanan"
              className="hidden h-8 w-8 shrink-0 place-items-center text-[#1B130D]/45 transition hover:text-[#1B130D] lg:grid"
            >
              <ChevronRight size={16} />
            </button>
          </div>

          {totalShown === 0 ? (
            <div className="luxury-panel p-10 text-center text-muted">
              <p className="font-semibold text-espresso">
                {query.trim()
                  ? `Tidak ada barang yang cocok dengan “${query.trim()}”.`
                  : catFilter !== 'Semua'
                    ? `Belum ada barang ${catFilter}${LABEL_SUFFIX[sort] || ''}.`
                    : `Belum ada barang${LABEL_SUFFIX[sort] || ''}.`}
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                {(query.trim() || LABEL_SUFFIX[sort]) && (
                  <button
                    type="button"
                    onClick={() => {
                      setQuery('');
                      setSort('default');
                    }}
                    className="btn-soft text-xs"
                  >
                    Tampilkan semua barang
                  </button>
                )}
                {catFilter !== 'Semua' && (
                  <button type="button" onClick={() => openAddInCategory(catFilter)} className="btn-primary text-xs">
                    <Plus size={14} className="text-gold-light" /> Tambah {catFilter}
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-line bg-white shadow-soft">
              {groupedProducts.map(([cat, list], gi) => (
                <section key={cat} className={gi > 0 ? 'border-t border-line' : ''}>
                  <div
                    className={`flex items-center justify-between gap-2 bg-sand/40 px-3 py-2 sm:px-4 ${
                      gi === 0 ? 'rounded-t-2xl' : ''
                    }`}
                  >
                    <h2 className="flex min-w-0 items-baseline gap-2 py-1">
                      <span className="truncate text-sm font-bold text-espresso">{cat}</span>
                      <span className="text-xs font-semibold text-muted">{list.length} barang</span>
                    </h2>
                    <button
                      type="button"
                      onClick={() =>
                        productCategoryOptions.some((o) => o.toLowerCase() === cat.toLowerCase())
                          ? openAddInCategory(cat)
                          : openAddCustom(cat)
                      }
                      aria-label={`Tambah ${cat}`}
                      title={`Tambah ${cat}`}
                      className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-gold/40 bg-white text-teak transition hover:bg-espresso hover:text-gold-light"
                    >
                      <Plus size={15} />
                    </button>
                  </div>
                  {list.map(({ kind, item }) => (kind === 'custom' ? renderCustomRow(item) : renderProductRow(item)))}
                </section>
              ))}
            </div>
          )}
        </>

      <AnimatePresence>
        {customModal && (
          <FormModal
            title={customModal.id ? 'Ubah karya custom' : 'Tambah karya custom'}
            fields={customWorkFields}
            initial={customModal}
            onClose={() => setCustomModal(null)}
            onSubmit={submitCustom}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showCatManager && (
          <CategoryManagerModal
            categoryList={productCategoryOptions}
            products={products}
            hiddenDefaults={hiddenDefaults}
            onRenameCategory={handleRenameCategory}
            onDeleteCategory={handleDeleteCategory}
            onRestoreDefaults={handleRestoreDefaults}
            onClose={() => setShowCatManager(false)}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {saleFor && (
          <FormModal
            title={`Catat penjualan: ${saleFor.name}`}
            fields={saleFields}
            initial={{ quantity: 1, date: todayISO(), note: '', markSold: true }}
            onClose={() => setSaleFor(null)}
            onSubmit={submitSale}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {modal && (
          <FormModal
            title={modal.id ? 'Ubah produk' : 'Tambah barang'}
            fields={productFields}
            initial={modal}
            onClose={() => setModal(null)}
            onSubmit={submit}
          />
        )}
      </AnimatePresence>
    </div>
  );
}