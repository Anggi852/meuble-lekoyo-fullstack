import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { toast } from 'sonner';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Plus,
  Search,
  Star,
  Trash2,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { categories } from '../../data/products';
import { getProductImages } from '../../utils/image';
import FormModal from '../../components/FormModal';
import ProductEditor from '../../components/admin/ProductEditor';
import ResponsiveImage from '../../components/ResponsiveImage';
import CategoryIcon from '../../components/CategoryIcon';
import { AddButton, PageHeader } from '../../components/admin/ui';
import { todayISO } from '../../utils/sales';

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

// Menu "⋯" per baris: aksi yang jarang dipakai (pindah tab, hapus) agar baris tetap ringkas.
// Tombol hapus dua langkah: klik pertama berubah jadi "Hapus?", klik kedua baru menghapus.
function DeleteButton({ name, onConfirm }) {
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!armed) return undefined;
    const t = setTimeout(() => setArmed(false), 3000);
    return () => clearTimeout(t);
  }, [armed]);

  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        if (armed) {
          setArmed(false);
          onConfirm();
        } else setArmed(true);
      }}
      onKeyDown={(e) => e.stopPropagation()}
      onMouseLeave={() => setArmed(false)}
      aria-label={armed ? `Klik lagi untuk menghapus ${name}` : `Hapus ${name}`}
      className={`absolute bottom-2 right-2 z-10 inline-flex h-8 items-center justify-center gap-1.5 rounded-full text-[12px] font-semibold shadow-sm backdrop-blur-sm transition-all duration-200 focus-visible:opacity-100 ${
        armed
          ? 'bg-red-600 px-3 text-white opacity-100'
          : 'w-8 bg-white/90 text-red-700 hover:bg-white sm:opacity-0 sm:group-hover:opacity-100'
      }`}
    >
      <Trash2 size={14} />
      {armed && 'Hapus?'}
    </button>
  );
}

const LABEL_SUFFIX = { ready: ' berlabel Ready', po: ' berlabel Pre-Order' };

export default function Products() {
  const {
    products,
    saveProduct,
    removeProduct,
    addSale,
  } = useApp();
  const reduceMotion = useReducedMotion();


  const [modal, setModal] = useState(null);
  const [saleFor, setSaleFor] = useState(null);
  const [catFilter, setCatFilter] = useState('Semua');
  const [query, setQuery] = useState('');
  // Urutan & saringan label dalam satu pilihan: default | asc | desc | ready | po
  const [sort, setSort] = useState('default');
  const catScrollRef = useRef(null);

  const readyCount = useMemo(() => products.filter((p) => p.stockStatus !== 'Terjual').length, [products]);
  const activeProductPool = useMemo(() => {
    if (sort === 'ready' || sort === 'po') {
      return products.filter((p) => (p.stockStatus === 'Terjual') === (sort === 'po'));
    }
    return products;
  }, [products, sort]);

  const allCategories = useMemo(() => {
    const seen = new Map();
    categories.filter((c) => c !== 'Semua').forEach((c) => seen.set(c.toLowerCase(), c));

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
  }, [products]);

  const productCategoryOptions = useMemo(
    () => allCategories.filter((c) => c !== 'Semua'),
    [allCategories],
  );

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

  const countIn = (cat) =>
    cat === 'Semua'
      ? products.length
      : products.filter((p) => sameCat(p, cat)).length;
  const totalShown = sortedProducts.length;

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

  const LABEL_STYLE = {
    ready: { text: 'Ready', dot: 'bg-emerald-400' },
    po: { text: 'Pre-Order', dot: 'bg-amber-400' },
  };

  // Kartu seperti Katalog pembeli: foto + label, jenis, nama, lalu ikon ubah & hapus.
  // Kartu muncul bertahap saat halaman dibuka atau saringan berubah.
  const gridKey = `${catFilter}|${sort}`;

  const renderCard = (item, index) => {
    const isPreOrder = item.stockStatus === 'Terjual';
    const label = LABEL_STYLE[isPreOrder ? 'po' : 'ready'];
    const photos = getProductImages(item);

    const onEdit = () => openEdit(item);

    return (
      <motion.article
        key={item.id}
        initial={reduceMotion ? false : { opacity: 0, y: 22, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1], delay: reduceMotion ? 0 : Math.min(index, 14) * 0.04 }}
        whileHover={reduceMotion ? undefined : { y: -6, transition: { duration: 0.25, ease: 'easeOut' } }}
        role="button"
        tabIndex={0}
        aria-label={`Ubah ${item.name}`}
        onClick={onEdit}
        onKeyDown={(e) => {
          if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            onEdit();
          }
        }}
        className="group flex cursor-pointer flex-col rounded-xl border border-line bg-white shadow-soft outline-none transition-[border-color,box-shadow] duration-300 hover:border-gold/60 hover:shadow-[0_18px_40px_-18px_rgba(60,38,20,0.45)] focus-visible:ring-2 focus-visible:ring-gold"
      >
        <div className="relative aspect-[4/5] overflow-hidden rounded-t-xl bg-sand">
          <ResponsiveImage
            src={photos[0]?.url || item.image}
            alt={item.name}
            widths={[240, 400]}
            sizes="220px"
            defaultWidth={320}
            className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
          />
          <span className="absolute left-2 top-2 inline-flex items-center gap-1.5 rounded-full bg-espresso/75 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-white backdrop-blur-sm">
            <span className={`h-1.5 w-1.5 rounded-full ${label.dot}`} />
            {label.text}
          </span>
          {item.featured && (
            <span
              className="absolute right-2 top-2 grid h-6 w-6 place-items-center rounded-full bg-white/90 text-gold-dark"
              title="Unggulan"
            >
              <Star size={12} fill="currentColor" aria-label="Unggulan" />
            </span>
          )}
          <DeleteButton name={item.name} onConfirm={() => removeProduct(item.id)} />
        </div>

        <div className="flex flex-1 flex-col p-3">
          <p className="truncate text-[10.5px] font-bold uppercase tracking-[0.16em] text-teak">{item.category}</p>
          <h3 className="mt-1 line-clamp-2 text-sm font-semibold leading-snug text-espresso" title={item.name}>
            {item.name}
          </h3>
        </div>
      </motion.article>
    );
  };

  return (
    <div>
      <PageHeader
        title="Katalog & Karya"
        action={
          <div className="flex flex-wrap items-center gap-2">
            <AddButton onClick={() => openAddInCategory(catFilter)}>Tambah Barang</AddButton>
          </div>
        }
      />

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
            <div key={gridKey} className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5 min-[1400px]:grid-cols-6">
              {sortedProducts.map(renderCard)}
            </div>
          )}
        </>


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
          <ProductEditor
            initial={modal}
            onRecordSale={
              modal.id
                ? () => {
                    const p = products.find((x) => x.id === modal.id) || modal;
                    setModal(null);
                    setSaleFor({ ...p });
                  }
                : undefined
            }
            categoryOptions={productCategoryOptions}
            onClose={() => setModal(null)}
            onSubmit={submit}
          />
        )}
      </AnimatePresence>
    </div>
  );
}