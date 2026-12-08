import { useState, useMemo, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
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

function CategoryIcon({ name, className = 'h-6 w-6' }) {
  const key = String(name || '').trim().toLowerCase();
  const common = {
    viewBox: '0 0 32 32',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: '1.35',
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    className,
    'aria-hidden': 'true',
  };

  if (key === 'semua') {
    return (
      <svg {...common}>
        <rect x="5" y="5" width="9" height="9" />
        <rect x="18" y="5" width="9" height="9" />
        <rect x="5" y="18" width="9" height="9" />
        <rect x="18" y="18" width="9" height="9" />
      </svg>
    );
  }

  if (key.includes('set meja') || key.includes('teras')) {
    return (
      <svg {...common}>
        <ellipse cx="16" cy="14" rx="5.5" ry="2.5" />
        <path d="M16 16.5V25M12.5 25h7" />
        <path d="M5 12v13M5 18h4.5v7" />
        <path d="M27 12v13M27 18h-4.5v7" />
      </svg>
    );
  }

  if (key.includes('meja makan')) {
    return (
      <svg {...common}>
        <path d="M7 14h18M9 14v11M23 14v11" />
        <path d="M4 11v14M4 18h3.5v7" />
        <path d="M28 11v14M28 18h-3.5v7" />
      </svg>
    );
  }

  if (key.includes('meja')) {
    return (
      <svg {...common}>
        <rect x="4" y="10" width="24" height="4" />
        <path d="M6 14v12M26 14v12" />
        <rect x="17" y="14" width="7" height="7" />
        <path d="M20 17.5h1" />
      </svg>
    );
  }

  if (key.includes('lemari')) {
    return (
      <svg {...common}>
        <rect x="6" y="4" width="20" height="22" />
        <path d="M16 4v22M13 14v3M19 14v3M8 26v2M24 26v2" />
      </svg>
    );
  }

  if (key.includes('cermin') || key.includes('rias')) {
    return (
      <svg {...common}>
        <rect x="9" y="4" width="14" height="20" rx="7" />
        <path d="M13 10l3-3M13 14l5-5" />
        <path d="M7 27h18M11 24l-2 3M21 24l2 3" />
      </svg>
    );
  }

  if (key.includes('tempat tidur') || key.includes('dipan') || key.includes('kamar')) {
    return (
      <svg {...common}>
        <path d="M5 10v16M27 14v12M5 20h22" />
        <path d="M5 14h22v6H5z" />
        <rect x="8" y="10.5" width="6" height="3.5" />
        <rect x="16" y="10.5" width="6" height="3.5" />
      </svg>
    );
  }

  if (key.includes('pintu')) {
    return (
      <svg {...common}>
        <rect x="8" y="4" width="16" height="24" />
        <rect x="11" y="7.5" width="10" height="6.5" />
        <rect x="11" y="17" width="10" height="7.5" />
        <circle cx="21" cy="15.5" r="0.8" fill="currentColor" />
      </svg>
    );
  }

  if (key.includes('sketsel') || key.includes('partisi')) {
    return (
      <svg {...common}>
        <path d="M5 7l7-2v22l-7-2V7z" />
        <path d="M12 5l8 2v20l-8-2V5z" />
        <path d="M20 7l7-2v22l-7-2V7z" />
      </svg>
    );
  }

  if (key.includes('buffet') || key.includes('bufet') || key.includes('tv')) {
    return (
      <svg {...common}>
        <rect x="4" y="11" width="24" height="12" />
        <path d="M12 11v12M20 11v12M12 17h8M7 23v3M25 23v3" />
        <path d="M8 16v2M24 16v2" />
      </svg>
    );
  }

  if (key.includes('ruang tamu') || key.includes('sofa') || key.includes('kursi')) {
    return (
      <svg {...common}>
        <path d="M7 15v-4a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v4" />
        <path d="M4 15h3a1 1 0 0 1 1 1v4h16v-4a1 1 0 0 1 1-1h3v8H4v-8z" />
        <path d="M6 23v3M26 23v3" />
      </svg>
    );
  }

  return (
    <svg {...common}>
      <rect x="6" y="7" width="20" height="18" />
      <path d="M6 14h20M16 14v11" />
    </svg>
  );
}

export default function Catalog() {
  const { products, customPortfolio, isOwner, apiLoading } = useApp();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const topRef = useRef(null);
  const catScrollRef = useRef(null);

  const category = (searchParams.get('category') || 'Semua').trim() || 'Semua';

  const [query, setQuery] = useState('');
  const [sort, setSort] = useState('default');
  const [page, setPage] = useState(1);
  const [quickOrderCustom, setQuickOrderCustom] = useState(null);

  const safeProducts = useMemo(() => (Array.isArray(products) ? products : []), [products]);

  const publicCustomPortfolio = useMemo(
    () =>
      Array.isArray(customPortfolio)
        ? customPortfolio.filter((item) => item.isPublished !== false)
        : [],
    [customPortfolio],
  );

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
      const prodCount = safeProducts.filter((p) => matchesCatalogProduct(p.category, name)).length;
      const customCount = publicCustomPortfolio.filter((c) =>
        matchesCustomItem(c.category || TYPES[c.typeKey]?.label, name),
      ).length;
      return { name, count: prodCount + customCount };
    });
  }, [safeProducts, publicCustomPortfolio]);

  const setCategory = (cat) => {
    setPage(1);
    if (!cat || cat === 'Semua') {
      setSearchParams({});
    } else {
      setSearchParams({ category: cat });
    }
  };

  const scrollCategories = (dir) => {
    if (!catScrollRef.current) return;
    catScrollRef.current.scrollBy({ left: dir * 320, behavior: 'smooth' });
  };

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
    if (topRef.current) {
      topRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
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
    <div ref={topRef} className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-9">
      {/* Baris Atas: Judul Editorial + Cari & Urutkan Garis Tipis */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-medium tracking-tight text-[#1B130D] sm:text-3xl">
            {category === 'Semua' ? 'Katalog Furnitur' : category}
          </h1>
          <p className="mt-1 text-xs text-[#1B130D]/50">
            {filteredProducts.length} produk kayu jati solid
          </p>
        </div>

        <div className="flex items-center gap-4">
          <div className="relative flex-1 sm:w-52">
            <Search
              size={14}
              className="pointer-events-none absolute left-0 top-1/2 -translate-y-1/2 text-[#1B130D]/45"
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
              className="h-9 w-full border-b border-[#1B130D]/20 bg-transparent pl-6 pr-2 text-xs text-[#1B130D] placeholder:text-[#1B130D]/40 transition focus:border-[#1B130D] focus:outline-none"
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

      {/* Bar Kategori Ikon Tanpa Kotak Pembungkus (Garis Bawah Aktif) */}
      {categoryItems.length > 1 && (
        <div className="mt-6 flex items-center gap-2 border-y border-[#1B130D]/12">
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
            aria-label="Pilih kategori furnitur"
            className="no-scrollbar flex flex-1 items-stretch gap-1 overflow-x-auto"
          >
            {categoryItems.map((item) => {
              const active = category.toLowerCase() === item.name.toLowerCase();
              return (
                <button
                  key={item.name}
                  type="button"
                  onClick={() => setCategory(item.name)}
                  aria-pressed={active}
                  className={`group relative flex min-w-[92px] shrink-0 flex-col items-center justify-center gap-2 px-3 py-4 text-center transition-colors duration-200 ${
                    active
                      ? 'text-[#1B130D]'
                      : 'text-[#1B130D]/50 hover:text-[#1B130D]'
                  }`}
                >
                  <CategoryIcon
                    name={item.name}
                    className={`h-6 w-6 transition-transform duration-300 ease-out group-hover:-translate-y-0.5 ${
                      active ? 'text-[#6E3F22]' : 'text-current'
                    }`}
                  />
                  <span className="whitespace-nowrap text-[11px] font-medium tracking-wide">
                    {item.name}
                  </span>
                  <span
                    aria-hidden="true"
                    className={`absolute inset-x-3 bottom-0 h-[2px] transition-all duration-300 ${
                      active
                        ? 'bg-[#1B130D] opacity-100'
                        : 'bg-[#1B130D]/25 opacity-0 group-hover:opacity-100'
                    }`}
                  />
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
      )}

      {/* Grid Produk */}
      {apiLoading && totalShown === 0 ? (
        <div className="mt-8 grid grid-cols-2 gap-x-5 gap-y-10 md:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, idx) => (
            <div key={idx} className="animate-pulse">
              <div className="aspect-[4/5] w-full bg-[#EFE7DB]" />
              <div className="mt-3 h-3.5 w-3/4 bg-[#EFE7DB]" />
              <div className="mt-2 h-3.5 w-1/3 bg-[#EFE7DB]" />
            </div>
          ))}
        </div>
      ) : totalShown === 0 ? (
        <div className="mt-12 px-6 py-16 text-center">
          <SearchX className="mx-auto text-[#1B130D]/35" size={34} strokeWidth={1.35} />
          <p className="mt-4 text-base font-medium text-[#1B130D]">Produk tidak ditemukan</p>
          <p className="mx-auto mt-1 max-w-md text-xs text-[#1B130D]/60">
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
              <Layers size={15} className="text-gold-light" /> Coba Mode Custom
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
                <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-[#1B130D]/12 pt-6 sm:flex-row">
                  <p className="text-xs text-[#1B130D]/55">
                    Menampilkan{' '}
                    <span className="font-medium text-[#1B130D]">
                      {startIndex + 1}–
                      {Math.min(startIndex + ITEMS_PER_PAGE, filteredProducts.length)}
                    </span>{' '}
                    dari{' '}
                    <span className="font-medium text-[#1B130D]">
                      {filteredProducts.length}
                    </span>{' '}
                    produk
                  </p>

                  <nav aria-label="Navigasi halaman katalog" className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => goToPage(currentPage - 1)}
                      disabled={currentPage === 1}
                      aria-label="Halaman sebelumnya"
                      className="grid h-8 w-8 place-items-center text-[#1B130D] transition hover:bg-[#1B130D]/5 disabled:cursor-not-allowed disabled:opacity-30"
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
                          className={`grid h-8 w-8 place-items-center text-xs font-medium transition ${
                            active
                              ? 'border-b-2 border-[#1B130D] text-[#1B130D]'
                              : 'text-[#1B130D]/50 hover:text-[#1B130D]'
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
                      className="grid h-8 w-8 place-items-center text-[#1B130D] transition hover:bg-[#1B130D]/5 disabled:cursor-not-allowed disabled:opacity-30"
                    >
                      <ChevronRight size={16} />
                    </button>
                  </nav>
                </div>
              )}
            </section>
          )}

          {groupedCustom.length > 0 && (
            <section className="border-t border-[#1B130D]/12 pt-10">
              <div className="mb-6 flex items-baseline justify-between gap-3">
                <h2 className="text-lg font-medium tracking-tight text-[#1B130D]">
                  Karya Custom
                </h2>
                <span className="text-xs text-[#1B130D]/50">{filteredCustom.length} karya</span>
              </div>

              <div className="space-y-9">
                {groupedCustom.map((group) => (
                  <div key={group.category}>
                    <div className="mb-4 flex items-center justify-between gap-3 border-b border-[#1B130D]/10 pb-2">
                      <h3 className="text-sm font-medium text-[#1B130D]">
                        {group.category}{' '}
                        <span className="ml-1 font-normal text-[#1B130D]/45">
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
      <section className="mt-16 border-t border-[#1B130D]/12 pt-10 pb-4">
        <div className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
          <div className="max-w-lg">
            <span className="text-[11px] font-medium uppercase tracking-[0.18em] text-[#6E3F22]">
              Studio Custom Jati
            </span>
            <h2 className="mt-1.5 text-xl font-medium tracking-tight text-[#1B130D] sm:text-2xl">
              Belum menemukan ukuran atau model yang pas?
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-[#1B130D]/60">
              Pilih jenis furnitur, atur ukuran sesuai ruangan, dan lihat estimasi harganya langsung.
            </p>
          </div>

          <button
            type="button"
            onClick={() => navigate('/custom')}
            className="group inline-flex shrink-0 items-center gap-3 bg-[#1B130D] px-6 py-3.5 text-xs font-medium uppercase tracking-[0.14em] text-[#FAF6F0] transition hover:bg-[#6E3F22]"
          >
            <span>Coba Mode Custom</span>
            <ArrowRight
              size={14}
              className="transition-transform duration-200 group-hover:translate-x-1"
            />
          </button>
        </div>
      </section>

      <AnimatePresence>
        {quickOrderCustom && !isOwner && (
          <OrderModal customItem={quickOrderCustom} onClose={() => setQuickOrderCustom(null)} />
        )}
      </AnimatePresence>
    </div>
  );
}