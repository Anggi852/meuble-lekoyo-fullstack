import { useState, useMemo, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Layers,
  Search,
  SearchX,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import ProductCard from '../components/ProductCard';
import CustomPortfolioCard from '../components/CustomPortfolioCard';
import OrderModal from '../components/OrderModal';
import { categories as defaultCatalogCategories } from '../data/products';
import { CUSTOM_CATEGORIES, CUSTOM_TYPE_KEYS, TYPES } from '../data/custom';
import { getProductImages } from '../utils/image';

const ITEMS_PER_PAGE = 12;

function matchesCatalogProduct(productCategory, selectedCategory) {
  if (selectedCategory === 'Semua') return true;
  const p = String(productCategory || '').trim().toLowerCase();
  const s = String(selectedCategory || '').trim().toLowerCase();
  if (p === s) return true;
  if (s === 'kursi & sofa' && p === 'kursi') return true;
  if (s === 'cermin & rias' && (p === 'cermin' || p === 'meja rias')) return true;
  if (s === 'kamar set & dipan' && (p === 'tempat tidur' || p === 'kamar set')) return true;
  return false;
}

function matchesCustomItem(customCategory, selectedCategory) {
  if (selectedCategory === 'Semua') return true;
  const c = String(customCategory || '').trim().toLowerCase();
  const s = String(selectedCategory || '').trim().toLowerCase();
  if (c === s) return true;
  if (s === 'kursi' && c === 'kursi & sofa') return true;
  if ((s === 'cermin' || s === 'meja rias') && c === 'cermin & rias') return true;
  if ((s === 'tempat tidur' || s === 'kamar set') && c === 'kamar set & dipan') return true;
  return false;
}

export default function Catalog() {
  const { products, customPortfolio, isOwner, apiLoading } = useApp();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const gridSectionRef = useRef(null);

  const category = (searchParams.get('category') || 'Semua').trim() || 'Semua';

  const [query, setQuery] = useState('');
  const [sort, setSort] = useState('default');
  const [page, setPage] = useState(1);
  const [hoveredCat, setHoveredCat] = useState(null);
  const [quickOrderCustom, setQuickOrderCustom] = useState(null);

  const safeProducts = useMemo(() => (Array.isArray(products) ? products : []), [products]);

  const publicCustomPortfolio = useMemo(
    () =>
      Array.isArray(customPortfolio)
        ? customPortfolio.filter((item) => item.isPublished !== false)
        : [],
    [customPortfolio],
  );

  // Kumpulkan kategori + jumlah item + maksimal 2 foto pratinjau per kategori
  const categoryItems = useMemo(() => {
    const productOrder = defaultCatalogCategories.filter((c) => c !== 'Semua');
    const customOrder = CUSTOM_CATEGORIES.filter((c) => c !== 'Semua');

    const collectUnique = (list, preferredOrder) => {
      const seen = new Map();
      list.forEach((raw) => {
        const clean = String(raw || '').replace(/\s+/g, ' ').trim();
        if (clean && !seen.has(clean.toLowerCase())) {
          seen.set(clean.toLowerCase(), clean);
        }
      });
      return [...seen.values()].sort((a, b) => {
        const ia = preferredOrder.findIndex((x) => x.toLowerCase() === a.toLowerCase());
        const ib = preferredOrder.findIndex((x) => x.toLowerCase() === b.toLowerCase());
        return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib);
      });
    };

    const prodCats = collectUnique(
      safeProducts.map((p) => p.category),
      productOrder,
    );
    const custCats = collectUnique(
      publicCustomPortfolio.map((c) => c.category || TYPES[c.typeKey]?.label || 'Bebas Request'),
      customOrder,
    );

    const merged = new Map();
    prodCats.forEach((c) => merged.set(c.toLowerCase(), c));
    custCats.forEach((c) => {
      const lower = c.toLowerCase();
      if (lower === 'kursi & sofa' && merged.has('kursi')) return;
      if (lower === 'cermin & rias' && (merged.has('cermin') || merged.has('meja rias'))) return;
      if (lower === 'kamar set & dipan' && (merged.has('tempat tidur') || merged.has('kamar set')))
        return;
      if (!merged.has(lower)) merged.set(lower, c);
    });

    const names = ['Semua', ...merged.values()];

    return names.map((name) => {
      const matchedProds = safeProducts.filter((p) => matchesCatalogProduct(p.category, name));
      const matchedCustom = publicCustomPortfolio.filter((c) =>
        matchesCustomItem(c.category || TYPES[c.typeKey]?.label, name),
      );

      const previewUrls = [];
      for (const p of matchedProds) {
        const imgs = getProductImages(p);
        const url = imgs[0]?.url || p.image;
        if (url && !previewUrls.includes(url)) previewUrls.push(url);
        if (previewUrls.length >= 2) break;
      }
      if (previewUrls.length < 2) {
        for (const p of matchedProds) {
          const imgs = getProductImages(p);
          const secondUrl = imgs[1]?.url;
          if (secondUrl && !previewUrls.includes(secondUrl)) previewUrls.push(secondUrl);
          if (previewUrls.length >= 2) break;
        }
      }

      return {
        name,
        count: matchedProds.length + matchedCustom.length,
        previews: previewUrls,
      };
    });
  }, [safeProducts, publicCustomPortfolio]);

  const activeShowcaseCat = hoveredCat || category;
  const activeShowcaseData =
    categoryItems.find((c) => c.name.toLowerCase() === activeShowcaseCat.toLowerCase()) ||
    categoryItems[0];

  const setCategory = (cat, shouldScroll = false) => {
    setPage(1);
    if (!cat || cat === 'Semua') {
      setSearchParams({});
    } else {
      setSearchParams({ category: cat });
    }
    if (shouldScroll && gridSectionRef.current) {
      gridSectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  // Semua produk dalam satu daftar (barang ready tampil di atas)
  const filteredProducts = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = safeProducts.filter((p) => {
      const pCat = String(p.category || '').trim();
      const matchCategory = matchesCatalogProduct(pCat, category);
      const matchQuery =
        !q ||
        p.name.toLowerCase().includes(q) ||
        (p.description || '').toLowerCase().includes(q) ||
        pCat.toLowerCase().includes(q);
      return matchCategory && matchQuery;
    });

    if (sort === 'asc') return [...list].sort((a, b) => a.price - b.price);
    if (sort === 'desc') return [...list].sort((a, b) => b.price - a.price);

    return [...list].sort((a, b) => {
      const aReady = a.stockStatus !== 'Terjual' ? 0 : 1;
      const bReady = b.stockStatus !== 'Terjual' ? 0 : 1;
      return aReady - bReady;
    });
  }, [safeProducts, category, query, sort]);

  // Pagination: 12 produk per halaman (penuh 4-4-4)
  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / ITEMS_PER_PAGE));
  const currentPage = Math.min(page, totalPages);
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const paginatedProducts = useMemo(
    () => filteredProducts.slice(startIndex, startIndex + ITEMS_PER_PAGE),
    [filteredProducts, startIndex],
  );

  const goToPage = (nextPage) => {
    const target = Math.min(Math.max(1, nextPage), totalPages);
    setPage(target);
    if (gridSectionRef.current) {
      gridSectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const filteredCustom = useMemo(() => {
    const q = query.trim().toLowerCase();
    return publicCustomPortfolio.filter((item) => {
      const cCat = String(item.category || TYPES[item.typeKey]?.label || '').trim();
      const matchCategory = matchesCustomItem(cCat, category);
      const matchQuery =
        !q ||
        item.name.toLowerCase().includes(q) ||
        (item.description || '').toLowerCase().includes(q) ||
        (item.city || '').toLowerCase().includes(q) ||
        cCat.toLowerCase().includes(q);
      return matchCategory && matchQuery;
    });
  }, [publicCustomPortfolio, category, query]);

  const groupedCustom = useMemo(() => {
    const order = CUSTOM_TYPE_KEYS.map((k) => TYPES[k].label);
    const map = {};
    filteredCustom.forEach((item) => {
      const cat = String(item.category || TYPES[item.typeKey]?.label || 'Bebas Request').trim();
      map[cat] = map[cat] || [];
      map[cat].push(item);
    });
    const keys = [
      ...order.filter((c) => map[c]?.length > 0),
      ...Object.keys(map).filter((c) => !order.includes(c)),
    ];
    return keys.map((cat) => ({ category: cat, items: map[cat] }));
  }, [filteredCustom]);

  const totalShown = filteredProducts.length + filteredCustom.length;

  const openCustomWithPreset = (item) => {
    navigate('/custom', { state: { fromPortfolio: item } });
  };

  return (
    <div className="bg-[#FAF6F0]">
      {/* ================================================================
          SECTION 1: INDEKS KATEGORI INTERAKTIF (ALA HALDEN)
          ================================================================ */}
      {categoryItems.length > 1 && (
        <section
          aria-label="Jelajahi berdasarkan kategori"
          className="relative overflow-hidden border-b border-[#1B130D]/12 py-10 sm:py-14"
        >
          {/* Baris Keterangan Atas */}
          <div className="mx-auto mb-8 flex max-w-6xl items-start justify-between gap-4 px-4 sm:px-6">
            <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#6E3F22]">
              Koleksi Jati
            </span>
            <p className="hidden max-w-xs text-right text-xs leading-relaxed text-[#1B130D]/60 sm:block">
              Sorot kategori untuk pratinjau cepat, lalu klik untuk menyaring koleksi furnitur jati solid.
            </p>
          </div>

          {/* Daftar Kategori Tengah + 2 Foto Melayang Kiri & Kanan */}
          <div
            className="relative"
            onMouseLeave={() => setHoveredCat(null)}
          >
            {/* Foto Pratinjau Kiri (Desktop) */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-[6%] top-1/2 z-20 hidden -translate-y-1/2 lg:block xl:left-[10%]"
            >
              <AnimatePresence mode="wait">
                {activeShowcaseData?.previews?.[0] && (
                  <motion.div
                    key={`left-${activeShowcaseData.name}`}
                    initial={{ opacity: 0, y: 14, rotate: -4, scale: 0.94 }}
                    animate={{ opacity: 1, y: 0, rotate: -3, scale: 1 }}
                    exit={{ opacity: 0, y: -10, scale: 0.95 }}
                    transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                    className="h-44 w-36 overflow-hidden rounded-sm bg-[#EFE7DB] shadow-[0_18px_40px_rgba(27,19,13,0.18)] xl:h-52 xl:w-44"
                  >
                    <img
                      src={activeShowcaseData.previews[0]}
                      alt=""
                      className="h-full w-full object-cover"
                    />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Foto Pratinjau Kanan (Desktop) */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute right-[6%] top-1/2 z-20 hidden -translate-y-1/2 lg:block xl:right-[10%]"
            >
              <AnimatePresence mode="wait">
                {(activeShowcaseData?.previews?.[1] || activeShowcaseData?.previews?.[0]) && (
                  <motion.div
                    key={`right-${activeShowcaseData.name}`}
                    initial={{ opacity: 0, y: 14, rotate: 4, scale: 0.94 }}
                    animate={{ opacity: 1, y: 0, rotate: 3, scale: 1 }}
                    exit={{ opacity: 0, y: -10, scale: 0.95 }}
                    transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                    className="h-44 w-36 overflow-hidden rounded-sm bg-[#EFE7DB] shadow-[0_18px_40px_rgba(27,19,13,0.18)] xl:h-52 xl:w-44"
                  >
                    <img
                      src={activeShowcaseData.previews[1] || activeShowcaseData.previews[0]}
                      alt=""
                      className="h-full w-full object-cover"
                    />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Tumpukan Nama Kategori di Tengah */}
            <ul className="relative z-10 flex flex-col">
              {categoryItems.map((item) => {
                const isHighlighted =
                  activeShowcaseCat.toLowerCase() === item.name.toLowerCase();
                const isSelected = category.toLowerCase() === item.name.toLowerCase();

                return (
                  <li key={item.name} className="relative">
                    {/* Pita Sorotan Penuh Lebar Layar */}
                    {isHighlighted && (
                      <motion.div
                        layoutId="catalog-category-highlight"
                        transition={{ type: 'spring', stiffness: 420, damping: 36 }}
                        className="pointer-events-none absolute inset-0 bg-[#6E3F22]"
                      />
                    )}

                    <button
                      type="button"
                      onMouseEnter={() => setHoveredCat(item.name)}
                      onFocus={() => setHoveredCat(item.name)}
                      onClick={() => setCategory(item.name, true)}
                      aria-pressed={isSelected}
                      className={`relative z-10 flex w-full items-center justify-center py-1.5 transition-colors duration-200 sm:py-2 ${
                        isHighlighted
                          ? 'text-[#FAF6F0]'
                          : 'text-[#1B130D]/75 hover:text-[#1B130D]'
                      }`}
                    >
                      <span className="font-heading text-2xl font-normal tracking-tight sm:text-3xl lg:text-[2.15rem]">
                        {item.name}
                      </span>
                      <sup
                        className={`ml-1.5 text-[11px] font-medium ${
                          isHighlighted ? 'text-[#FAF6F0]/80' : 'text-[#1B130D]/40'
                        }`}
                      >
                        {item.count}
                      </sup>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>
      )}

      {/* ================================================================
          SECTION 2: GRID KATALOG EDITORIAL
          ================================================================ */}
      <div
        ref={gridSectionRef}
        className="mx-auto max-w-6xl scroll-mt-16 px-4 py-10 sm:px-6 sm:py-12"
      >
        {/* Header Grid: Judul Editorial Kiri + Deskripsi Singkat Kanan */}
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <h1 className="font-heading text-3xl font-normal tracking-tight text-[#1B130D] sm:text-4xl">
            {category === 'Semua' ? 'Siap menghiasi rumah Anda' : category}
          </h1>
          <p className="max-w-xs text-xs leading-relaxed text-[#1B130D]/60 sm:text-right">
            Setiap karya dibuat dari kayu jati solid pilihan dengan finishing halus untuk pemakaian jangka panjang.
          </p>
        </div>

        {/* Baris Pill Filter Minimalis (Kiri) + Cari & Urutkan (Kanan) */}
        <div className="mt-6 flex flex-col gap-4 border-b border-[#1B130D]/12 pb-5 lg:flex-row lg:items-center lg:justify-between">
          <div
            className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-0.5"
            role="group"
            aria-label="Filter jenis furnitur"
          >
            {categoryItems.map((item) => {
              const active = category.toLowerCase() === item.name.toLowerCase();
              return (
                <button
                  key={item.name}
                  type="button"
                  onClick={() => setCategory(item.name)}
                  aria-pressed={active}
                  className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                    active
                      ? 'border-[#1B130D] bg-[#1B130D] text-[#FAF6F0]'
                      : 'border-[#1B130D]/20 bg-transparent text-[#1B130D]/75 hover:border-[#1B130D] hover:text-[#1B130D]'
                  }`}
                >
                  {item.name}
                </button>
              );
            })}
          </div>

          <div className="flex shrink-0 items-center gap-3">
            <div className="relative flex-1 sm:w-52">
              <Search
                size={14}
                className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[#1B130D]/45"
              />
              <input
                type="search"
                aria-label="Cari produk"
                placeholder="Cari furnitur..."
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(1);
                }}
                className="h-9 w-full border-b border-[#1B130D]/20 bg-transparent pl-8 pr-2 text-xs text-[#1B130D] placeholder:text-[#1B130D]/40 transition focus:border-[#1B130D] focus:outline-none"
              />
            </div>

            <select
              aria-label="Urutkan produk"
              value={sort}
              onChange={(e) => {
                setSort(e.target.value);
                setPage(1);
              }}
              className="h-9 border-b border-[#1B130D]/20 bg-transparent pr-2 text-xs font-medium text-[#1B130D] transition focus:border-[#1B130D] focus:outline-none"
            >
              <option value="default">Urutan unggulan</option>
              <option value="asc">Harga terendah</option>
              <option value="desc">Harga tertinggi</option>
            </select>
          </div>
        </div>

        {/* Grid Produk */}
        {apiLoading && totalShown === 0 ? (
          <div className="mt-8 grid grid-cols-2 gap-x-5 gap-y-10 md:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, idx) => (
              <div key={idx} className="animate-pulse">
                <div className="aspect-[4/5] w-full bg-[#EFE7DB]" />
                <div className="mt-3.5 h-4 w-3/4 bg-[#EFE7DB]" />
                <div className="mt-3 flex justify-between">
                  <div className="h-6 w-20 rounded-full bg-[#EFE7DB]" />
                  <div className="h-4 w-24 bg-[#EFE7DB]" />
                </div>
              </div>
            ))}
          </div>
        ) : totalShown === 0 ? (
          <div className="mt-10 px-6 py-16 text-center">
            <SearchX className="mx-auto text-[#1B130D]/35" size={36} strokeWidth={1.5} />
            <p className="font-heading mt-4 text-2xl font-normal text-[#1B130D]">
              Produk tidak ditemukan
            </p>
            <p className="mx-auto mt-1 max-w-md text-sm text-[#1B130D]/60">
              Coba kata kunci lain atau rancang ukuran sendiri di Studio Custom.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              {(query || category !== 'Semua') && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    setCategory('Semua');
                    setSort('default');
                    setPage(1);
                  }}
                  className="btn-outline"
                >
                  Hapus filter
                </button>
              )}
              <button type="button" onClick={() => navigate('/custom')} className="btn-primary">
                <Layers size={16} className="text-gold-light" /> Coba Mode Custom
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-8 space-y-14">
            {paginatedProducts.length > 0 && (
              <section>
                <div className="grid grid-cols-2 gap-x-5 gap-y-10 md:grid-cols-3 lg:grid-cols-4">
                  {paginatedProducts.map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                </div>

                {/* Pagination 12 Produk per Halaman (4-4-4) */}
                {totalPages > 1 && (
                  <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-[#1B130D]/15 pt-6 sm:flex-row">
                    <p className="text-xs text-[#1B130D]/60">
                      Menampilkan{' '}
                      <span className="font-semibold text-[#1B130D]">
                        {startIndex + 1}–
                        {Math.min(startIndex + ITEMS_PER_PAGE, filteredProducts.length)}
                      </span>{' '}
                      dari{' '}
                      <span className="font-semibold text-[#1B130D]">
                        {filteredProducts.length}
                      </span>{' '}
                      produk
                    </p>

                    <nav aria-label="Navigasi halaman katalog" className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => goToPage(currentPage - 1)}
                        disabled={currentPage === 1}
                        aria-label="Halaman sebelumnya"
                        className="grid h-9 w-9 place-items-center rounded-full border border-[#1B130D]/15 text-[#1B130D] transition hover:border-[#1B130D] disabled:cursor-not-allowed disabled:opacity-30"
                      >
                        <ChevronLeft size={16} />
                      </button>

                      {Array.from({ length: totalPages }).map((_, idx) => {
                        const pageNum = idx + 1;
                        const active = pageNum === currentPage;
                        return (
                          <button
                            key={pageNum}
                            type="button"
                            onClick={() => goToPage(pageNum)}
                            aria-current={active ? 'page' : undefined}
                            className={`grid h-9 w-9 place-items-center rounded-full text-xs font-semibold transition ${
                              active
                                ? 'bg-[#1B130D] text-[#FAF6F0]'
                                : 'text-[#1B130D]/70 hover:bg-[#1B130D]/10 hover:text-[#1B130D]'
                            }`}
                          >
                            {pageNum}
                          </button>
                        );
                      })}

                      <button
                        type="button"
                        onClick={() => goToPage(currentPage + 1)}
                        disabled={currentPage === totalPages}
                        aria-label="Halaman berikutnya"
                        className="grid h-9 w-9 place-items-center rounded-full border border-[#1B130D]/15 text-[#1B130D] transition hover:border-[#1B130D] disabled:cursor-not-allowed disabled:opacity-30"
                      >
                        <ChevronRight size={16} />
                      </button>
                    </nav>
                  </div>
                )}
              </section>
            )}

            {groupedCustom.length > 0 && (
              <section className="border-t border-[#1B130D]/15 pt-10">
                <div className="mb-6 flex items-baseline justify-between gap-3">
                  <h2 className="font-heading text-2xl font-normal text-[#1B130D]">
                    Karya Custom
                  </h2>
                  <span className="text-xs text-[#1B130D]/55">{filteredCustom.length} karya</span>
                </div>

                <div className="space-y-9">
                  {groupedCustom.map((group) => (
                    <div key={group.category}>
                      <div className="mb-4 flex items-center justify-between gap-3 border-b border-[#1B130D]/10 pb-2">
                        <h3 className="text-sm font-semibold text-[#1B130D]">
                          {group.category}{' '}
                          <span className="ml-1 font-normal text-[#1B130D]/50">
                            ({group.items.length})
                          </span>
                        </h3>
                        <button
                          type="button"
                          onClick={() => {
                            const k =
                              CUSTOM_TYPE_KEYS.find((key) => TYPES[key].label === group.category) ||
                              'lainnya';
                            navigate('/custom', { state: { initialType: k } });
                          }}
                          className="text-xs font-medium text-[#1B130D]/75 underline underline-offset-4 hover:text-[#1B130D]"
                        >
                          + Custom {group.category}
                        </button>
                      </div>

                      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                        {group.items.map((item) => (
                          <CustomPortfolioCard
                            key={item.id}
                            item={item}
                            onUseAsBase={openCustomWithPreset}
                            onQuickOrder={(it) => setQuickOrderCustom(it)}
                          />
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}

        {/* Bagian Bawah: Ajakan Coba Mode Custom */}
        <section className="mt-16 border-y border-[#1B130D]/15 py-10 sm:py-12">
          <div className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
            <div className="max-w-xl">
              <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#6E3F22]">
                Studio Custom Jati
              </span>
              <h2 className="font-heading mt-1.5 text-2xl font-normal tracking-tight text-[#1B130D] sm:text-3xl">
                Belum menemukan ukuran atau model yang pas?
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#1B130D]/65">
                Coba mode custom untuk memilih jenis furnitur, mengatur ukuran sesuai ruangan, dan melihat estimasi harganya langsung.
              </p>
            </div>

            <button
              type="button"
              onClick={() => navigate('/custom')}
              className="group inline-flex shrink-0 items-center gap-2.5 rounded-full bg-[#1B130D] px-6 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-[#FAF6F0] transition hover:bg-[#6E3F22]"
            >
              <span>Coba Mode Custom</span>
              <ArrowRight
                size={15}
                className="transition-transform duration-200 group-hover:translate-x-1"
              />
            </button>
          </div>
        </section>
      </div>

      <AnimatePresence>
        {quickOrderCustom && !isOwner && (
          <OrderModal customItem={quickOrderCustom} onClose={() => setQuickOrderCustom(null)} />
        )}
      </AnimatePresence>
    </div>
  );
}