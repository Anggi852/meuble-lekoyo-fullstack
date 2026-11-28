import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  History,
  Images,
  Layers,
  Package,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  ShoppingBag,
  Star,
  Tags,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { categories } from '../../data/products';
import { formatRupiah } from '../../utils/format';
import { getProductImages } from '../../utils/image';
import FormModal from '../../components/FormModal';
import Modal from '../../components/Modal';
import ResponsiveImage from '../../components/ResponsiveImage';
import { AddButton, PageHeader, RowActions, confirmDelete } from '../../components/admin/ui';
import { todayISO } from '../../utils/sales';
import CustomGallery from './CustomGallery';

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
    label: 'Pindahkan otomatis ke tab "Pernah Dibuat (Pre-Order)" karena unit di toko terjual',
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

export default function Products() {
  const { products, customPortfolio, saveProduct, removeProduct, soldOf, addSale, setStock } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();

  // 2 Tab Utama: 'ready' (Ready di Toko) vs 'made' (Pernah Dibuat: Model Toko PO + Karya Custom)
  const rawTab = searchParams.get('tab');
  const activeTab = rawTab === 'made' || rawTab === 'custom' ? 'made' : 'ready';
  const madeSubTab =
    rawTab === 'custom' || searchParams.get('sub') === 'custom' ? 'custom' : 'model';

  const [modal, setModal] = useState(null);
  const [saleFor, setSaleFor] = useState(null);
  const [showCatManager, setShowCatManager] = useState(false);
  const [addCustomSignal, setAddCustomSignal] = useState(0);

  const [hiddenDefaults, setHiddenDefaults] = useState(() => readHiddenCategories());
  const [catFilter, setCatFilter] = useState('Semua');
  const [query, setQuery] = useState('');
  const [collapsed, setCollapsed] = useState({});

  const readyProducts = useMemo(
    () => products.filter((p) => p.stockStatus !== 'Terjual'),
    [products],
  );

  const madeProducts = useMemo(
    () => products.filter((p) => p.stockStatus === 'Terjual'),
    [products],
  );

  const totalMadeCount = madeProducts.length + customPortfolio.length;
  const activeProductPool = activeTab === 'ready' ? readyProducts : madeProducts;

  const switchMainTab = (nextTab) => {
    setAddCustomSignal(0);
    setCatFilter('Semua');
    setQuery('');
    setSearchParams(nextTab === 'made' ? { tab: 'made' } : {}, { replace: true });
  };

  const switchMadeSubTab = (nextSub) => {
    setAddCustomSignal(0);
    setCatFilter('Semua');
    setQuery('');
    setSearchParams(nextSub === 'custom' ? { tab: 'made', sub: 'custom' } : { tab: 'made' }, {
      replace: true,
    });
  };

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

    products.forEach((p) => {
      const clean = String(p?.category || '').replace(/\s+/g, ' ').trim();
      if (clean && !seen.has(clean.toLowerCase())) {
        seen.set(clean.toLowerCase(), clean);
      }
    });

    if (seen.size === 0) {
      seen.set('meja', 'Meja');
    }

    return ['Semua', ...seen.values()];
  }, [products, hiddenDefaults]);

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
          { value: 'Tersedia', label: 'Ready di Toko (Siap Antar)' },
          { value: 'Terjual', label: 'Pernah Dibuat (Pre-Order)' },
        ],
        hint: 'Pilih "Ready di Toko" jika barang fisik ada di showroom. Pilih "Pernah Dibuat" jika tidak ready dan perlu dibuatkan baru.',
      },
      {
        name: 'productionTime',
        label: 'Estimasi buat baru (bila Pre-Order)',
        required: true,
        placeholder: '2 bulan',
        hint: 'Hanya ditampilkan ke pembeli jika status produk adalah "Pernah Dibuat (Pre-Order)".',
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

  const groupedProducts = useMemo(() => {
    const order = productCategoryOptions;
    const map = new Map();
    for (const p of filteredProducts) {
      const raw = String(p.category || 'Lainnya').trim();
      const canonical =
        order.find((o) => o.toLowerCase() === raw.toLowerCase()) || raw || 'Lainnya';
      if (!map.has(canonical)) map.set(canonical, []);
      map.get(canonical).push(p);
    }
    return [...map.entries()].sort((a, b) => {
      const ia = order.indexOf(a[0]);
      const ib = order.indexOf(b[0]);
      return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib);
    });
  }, [filteredProducts, productCategoryOptions]);

  const toggleGroup = (cat) => {
    setCollapsed((prev) => ({ ...prev, [cat]: !prev[cat] }));
  };

  const submitSale = (v) => {
    if (!saleFor) return;
    addSale({ ...v, productId: saleFor?.id });
    toast.success(
      v.markSold
        ? `Tercatat terjual ${v.quantity}× & dipindahkan ke "Pernah Dibuat (PO)"`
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
            ? 'Model ditambahkan ke "Pernah Dibuat (Pre-Order)"'
            : 'Barang ditambahkan ke "Ready di Toko"',
      );
    } catch {
      // Error sudah ditangani di AppContext
    }
  };

  const openEdit = (p) => {
    setModal({ ...p, images: getProductImages(p) });
  };

  const openAddInCategory = (cat, defaultStatus = activeTab === 'made' ? 'Terjual' : 'Tersedia') => {
    const validCat =
      cat && cat !== 'Semua' && allCategories.includes(cat) ? cat : productCategoryOptions[0] || 'Meja';
    setModal({ ...blank, category: validCat, stockStatus: defaultStatus });
  };

  const isCustomSubTab = activeTab === 'made' && madeSubTab === 'custom';

  const renderProductCard = (p) => {
    const sold = soldOf(p.id);
    const isPreOrder = p.stockStatus === 'Terjual';
    const photos = getProductImages(p);

    return (
      <article
        key={p.id}
        className="luxury-panel flex flex-col gap-3 p-4 transition hover:border-gold/55"
      >
        <div className="flex gap-3.5">
          <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-sand">
            <ResponsiveImage
              src={photos[0]?.url || p.image}
              alt={p.name}
              widths={[160, 320]}
              sizes="96px"
              defaultWidth={240}
              className="h-full w-full object-cover"
            />
            <span className="absolute bottom-1 right-1 inline-flex items-center gap-0.5 rounded-full bg-espresso/85 px-1.5 py-0.5 text-[10px] font-bold text-gold-light">
              <Images size={9} /> {photos.length}
            </span>
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                  isPreOrder ? 'bg-amber-100 text-amber-900' : 'bg-emerald-100 text-emerald-800'
                }`}
              >
                {isPreOrder ? (
                  <>
                    <Clock size={10} /> Pernah Dibuat · PO ±{p.productionTime || '2 bulan'}
                  </>
                ) : (
                  <>
                    <Truck size={10} /> Ready di Toko · Siap Antar
                  </>
                )}
              </span>
              {p.featured && (
                <span className="inline-flex items-center gap-0.5 rounded-full border border-gold/45 bg-gold/15 px-2 py-0.5 text-[10.5px] font-bold text-teak">
                  <Star size={10} fill="currentColor" className="text-gold-dark" /> Unggulan
                </span>
              )}
            </div>

            <h3 className="font-heading mt-1.5 truncate text-base font-bold text-espresso" title={p.name}>
              {p.name}
            </h3>
            <p className="text-sm font-bold text-teak">{formatRupiah(p.price)}</p>
            <p className="mt-0.5 text-xs text-muted">
              Terjual <strong className="text-espresso">{sold.total}×</strong> ({sold.online} online · {sold.offline} toko)
            </p>
          </div>
        </div>

        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-line/70 pt-3">
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setSaleFor({ ...p })}
              className="btn-primary !min-h-[36px] !px-3 !py-1.5 text-xs"
            >
              <ShoppingBag size={13} className="text-gold-light" /> Catat terjual
            </button>
            <button
              type="button"
              onClick={() => {
                setStock(p.id, isPreOrder ? 'Tersedia' : 'Terjual');
                toast.success(
                  isPreOrder
                    ? 'Dipindahkan ke tab "Ready di Toko" (Siap Antar)'
                    : 'Dipindahkan ke tab "Pernah Dibuat" (Pre-Order)',
                );
              }}
              className="btn-soft !min-h-[36px] !px-3 !py-1.5 text-xs"
            >
              {isPreOrder ? (
                <>
                  <RotateCcw size={13} /> Tandai Ready di Toko
                </>
              ) : (
                <>
                  <Clock size={13} /> Pindah ke Pernah Dibuat
                </>
              )}
            </button>
          </div>
          <RowActions
            name={p.name}
            onEdit={() => openEdit(p)}
            onDelete={() => confirmDelete(p.name, () => removeProduct(p.id))}
          />
        </div>
      </article>
    );
  };

  return (
    <div>
      <PageHeader
        title="Katalog & Karya"
        desc="Kelola barang Ready di Toko (siap antar) dan model Pernah Dibuat (Pre-Order ±2 bulan) persis seperti tampilan pembeli."
        action={
          isCustomSubTab ? (
            <AddButton onClick={() => setAddCustomSignal((n) => n + 1)}>
              Tambah karya custom
            </AddButton>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowCatManager(true)}
                className="btn-soft !min-h-[42px] text-xs sm:text-sm"
              >
                <Tags size={15} className="text-gold-dark" /> Kelola Kategori
              </button>
              <AddButton onClick={() => openAddInCategory(catFilter)}>
                {activeTab === 'ready' ? 'Tambah Barang Ready' : 'Tambah Pernah Dibuat'}
              </AddButton>
            </div>
          )
        }
      />

      {/* 2 Tab Utama Admin — Selaras dengan Halaman Katalog Pembeli */}
      <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => switchMainTab('ready')}
          className={`flex items-center justify-between gap-3 rounded-2xl border p-4 text-left transition ${
            activeTab === 'ready'
              ? 'border-gold/55 bg-espresso text-cream shadow-soft'
              : 'border-line bg-white text-bark hover:border-gold'
          }`}
        >
          <div className="flex items-center gap-3">
            <span
              className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${
                activeTab === 'ready' ? 'bg-emerald-500/20 text-emerald-300' : 'bg-emerald-50 text-emerald-700'
              }`}
            >
              <CheckCircle2 size={19} />
            </span>
            <div>
              <p className={`text-sm font-bold sm:text-base ${activeTab === 'ready' ? 'text-gold-light' : 'text-espresso'}`}>
                Ready di Toko
              </p>
              <p className={`text-xs ${activeTab === 'ready' ? 'text-cream/75' : 'text-muted'}`}>
                Barang ada di showroom · siap langsung antar
              </p>
            </div>
          </div>
          <span
            className={`rounded-full px-3 py-1 text-xs font-bold ${
              activeTab === 'ready' ? 'bg-gold text-espresso' : 'bg-sand text-teak'
            }`}
          >
            {readyProducts.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => switchMainTab('made')}
          className={`flex items-center justify-between gap-3 rounded-2xl border p-4 text-left transition ${
            activeTab === 'made'
              ? 'border-gold/55 bg-espresso text-cream shadow-soft'
              : 'border-line bg-white text-bark hover:border-gold'
          }`}
        >
          <div className="flex items-center gap-3">
            <span
              className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${
                activeTab === 'made' ? 'bg-gold/20 text-gold-light' : 'bg-sand text-teak'
              }`}
            >
              <History size={19} />
            </span>
            <div>
              <p className={`text-sm font-bold sm:text-base ${activeTab === 'made' ? 'text-gold-light' : 'text-espresso'}`}>
                Pernah Dibuat (Pre-Order)
              </p>
              <p className={`text-xs ${activeTab === 'made' ? 'text-cream/75' : 'text-muted'}`}>
                Tidak ready di toko · model PO &amp; arsip custom
              </p>
            </div>
          </div>
          <span
            className={`rounded-full px-3 py-1 text-xs font-bold ${
              activeTab === 'made' ? 'bg-gold text-espresso' : 'bg-sand text-teak'
            }`}
          >
            {totalMadeCount}
          </span>
        </button>
      </div>

      {/* Sub-Tab Khusus di Dalam "Pernah Dibuat": Model Toko (PO) vs Karya Custom Pelanggan */}
      {activeTab === 'made' && (
        <div className="mb-5 flex flex-wrap gap-2 rounded-2xl border border-line bg-white/90 p-1.5 shadow-soft">
          <button
            type="button"
            onClick={() => switchMadeSubTab('model')}
            className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition sm:flex-none sm:text-sm ${
              madeSubTab === 'model'
                ? 'bg-teak text-white shadow-soft'
                : 'text-muted hover:bg-sand/70 hover:text-espresso'
            }`}
          >
            <Package size={15} />
            Model Toko (Pre-Order)
            <span
              className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                madeSubTab === 'model' ? 'bg-white/20 text-white' : 'bg-sand text-teak'
              }`}
            >
              {madeProducts.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => switchMadeSubTab('custom')}
            className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition sm:flex-none sm:text-sm ${
              madeSubTab === 'custom'
                ? 'bg-teak text-white shadow-soft'
                : 'text-muted hover:bg-sand/70 hover:text-espresso'
            }`}
          >
            <Layers size={15} />
            Karya Custom Pelanggan
            <span
              className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                madeSubTab === 'custom' ? 'bg-white/20 text-white' : 'bg-sand text-teak'
              }`}
            >
              {customPortfolio.length}
            </span>
          </button>
        </div>
      )}

      {isCustomSubTab ? (
        <CustomGallery
          embedded
          addSignal={addCustomSignal}
          onAddConsumed={() => setAddCustomSignal(0)}
        />
      ) : (
        <>
          {/* Bar Pencarian */}
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 sm:max-w-md">
              <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={
                  activeTab === 'ready'
                    ? 'Cari barang Ready di Toko...'
                    : 'Cari model Pernah Dibuat (Pre-Order)...'
                }
                className="field !min-h-[42px] !py-2 !pl-10 !pr-9 text-sm"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Hapus pencarian"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-muted hover:bg-sand hover:text-espresso"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            <p className="text-xs font-medium text-muted">
              {activeTab === 'ready' ? (
                <span>
                  Tampil di tab <strong className="text-emerald-700">Ready di Toko</strong> (tanpa estimasi ±2 bulan)
                </span>
              ) : (
                <span>
                  Tampil di tab <strong className="text-teak">Pernah Dibuat</strong> (Pre-Order ±2 bulan)
                </span>
              )}
            </p>
          </div>

          {/* Filter Pill per Kategori (Menghitung jumlah di tab aktif) */}
          <div className="no-scrollbar mb-6 flex gap-2 overflow-x-auto pb-1 sm:flex-wrap">
            {allCategories.map((cat) => {
              const count =
                cat === 'Semua'
                  ? activeProductPool.length
                  : activeProductPool.filter(
                      (p) => String(p.category || '').trim().toLowerCase() === cat.toLowerCase(),
                    ).length;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCatFilter(cat)}
                  aria-pressed={catFilter === cat}
                  className={`min-h-[38px] shrink-0 rounded-full px-4 text-sm font-medium transition ${
                    catFilter === cat
                      ? 'border border-gold/40 bg-espresso text-gold-light shadow-soft'
                      : 'border border-line bg-white text-muted hover:border-gold hover:text-espresso'
                  }`}
                >
                  {cat} ({count})
                </button>
              );
            })}
          </div>

          {/* Daftar Produk Terkelompok per Kategori */}
          {filteredProducts.length === 0 ? (
            <div className="luxury-panel p-10 text-center text-muted">
              <p className="font-semibold text-espresso">
                {activeTab === 'ready'
                  ? 'Belum ada barang Ready di Toko pada filter ini.'
                  : 'Belum ada model Pernah Dibuat (Pre-Order) pada filter ini.'}
              </p>
              <p className="mx-auto mt-1 max-w-md text-xs">
                {activeTab === 'ready'
                  ? 'Klik "Tambah Barang Ready" untuk menginput barang yang sedang tersedia di showroom.'
                  : 'Anda bisa menambah langsung lewat tombol "Tambah Pernah Dibuat", atau memindahkan barang dari tab Ready di Toko saat unitnya sudah terjual.'}
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                {(catFilter !== 'Semua' || query) && (
                  <button
                    type="button"
                    onClick={() => {
                      setCatFilter('Semua');
                      setQuery('');
                    }}
                    className="btn-soft text-xs"
                  >
                    Reset Filter
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => openAddInCategory(catFilter)}
                  className="btn-primary text-xs"
                >
                  <Plus size={14} className="text-gold-light" />
                  {activeTab === 'ready' ? 'Tambah Barang Ready' : 'Tambah Pernah Dibuat'}
                </button>
              </div>
            </div>
          ) : catFilter !== 'Semua' ? (
            <div className="grid gap-4 md:grid-cols-2">
              {filteredProducts.map(renderProductCard)}
            </div>
          ) : (
            <div className="space-y-6">
              {groupedProducts.map(([cat, list]) => {
                const isCollapsed = Boolean(collapsed[cat]);
                return (
                  <section
                    key={cat}
                    className="rounded-2xl border border-gold/25 bg-sand/35 p-4 sm:p-5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => toggleGroup(cat)}
                        className="flex items-center gap-2 text-left"
                      >
                        <span className="grid h-7 w-7 place-items-center rounded-lg bg-espresso text-gold-light">
                          {isCollapsed ? <ChevronRight size={15} /> : <ChevronDown size={15} />}
                        </span>
                        <h2 className="font-heading text-lg font-bold text-espresso">{cat}</h2>
                        <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-bold text-teak shadow-soft">
                          {list.length} produk
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => openAddInCategory(cat)}
                        className="inline-flex items-center gap-1 rounded-full border border-gold/40 bg-white px-3 py-1 text-xs font-semibold text-teak transition hover:bg-espresso hover:text-gold-light"
                      >
                        <Plus size={13} /> Tambah {cat}
                      </button>
                    </div>

                    {!isCollapsed && (
                      <div className="mt-4 grid gap-4 md:grid-cols-2">
                        {list.map(renderProductCard)}
                      </div>
                    )}
                  </section>
                );
              })}
            </div>
          )}
        </>
      )}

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
            title={modal.id ? 'Ubah produk' : modal.stockStatus === 'Terjual' ? 'Tambah Pernah Dibuat (Pre-Order)' : 'Tambah Barang Ready di Toko'}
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