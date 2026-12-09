import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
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
const EASE = [0.22, 1, 0.36, 1];

// Jumlah kolom grid per lebar layar (harus sama dengan kelas grid-cols di bawah).
const PRODUCT_COLUMNS = [
  [1024, 4],
  [768, 3],
  [0, 2],
];
const CUSTOM_COLUMNS = [
  [1280, 4],
  [1024, 3],
  [640, 2],
  [0, 1],
];

function readColumns(breakpoints) {
  if (typeof window === 'undefined') return breakpoints[0][1];
  const hit = breakpoints.find(([minWidth]) => window.innerWidth >= minWidth);
  return hit ? hit[1] : 1;
}

function useColumns(breakpoints) {
  const [columns, setColumns] = useState(() => readColumns(breakpoints));
  useEffect(() => {
    const onResize = () => setColumns(readColumns(breakpoints));
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [breakpoints]);
  return columns;
}

/**
 * Efek morph saat scroll (mirip transisi Morph di PowerPoint): kartu membuka dari bingkai kecil
 * di tengah menjadi kartu penuh, mengikuti gerak scroll (scroll ke atas = berjalan mundur).
 * Kolom yang lebih kanan sedikit menyusul sehingga barisnya bergerak seperti gelombang.
 * children berupa fungsi yang menerima progres muncul (0..1) untuk zoom foto di dalam kartu.
 */
function ScrollMorph({ column = 0, compact = false, disabled = false, children }) {
  const ref = useRef(null);
  const lag = column * 4;
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: [`start ${98 - lag}%`, `start ${72 - lag}%`],
  });
  const progress = useTransform(scrollYProgress, (p) => 1 - (1 - p) ** 3);
  const insetY = compact ? 10 : 16;
  const insetX = compact ? 8 : 14;
  // Setelah tampil penuh, potongan dilepas supaya bayangan & efek miring saat hover tidak terpotong.
  const clipPath = useTransform(progress, (e) =>
    e > 0.995 ? 'none' : `inset(${((1 - e) * insetY).toFixed(2)}% ${((1 - e) * insetX).toFixed(2)}%)`,
  );
  const y = useTransform(progress, [0, 1], [compact ? 28 : 48, 0]);
  const scale = useTransform(progress, [0, 1], [0.9, 1]);
  const opacity = useTransform(progress, [0, 1], [0.15, 1]);

  return (
    <motion.div
      ref={ref}
      className="h-full"
      style={disabled ? undefined : { clipPath, y, scale, opacity }}
    >
      {children(disabled ? undefined : progress)}
    </motion.div>
  );
}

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
  const catIndicatorRef = useRef(null);
  const reduceMotion = useReducedMotion();
  const productColumns = useColumns(PRODUCT_COLUMNS);
  const customColumns = useColumns(CUSTOM_COLUMNS);

  // Bar kategori menempel tepat di bawah navbar (tinggi navbar berbeda di HP, laptop, & mode owner).
  const [stickyTop, setStickyTop] = useState(64);
  useEffect(() => {
    const header = document.querySelector('header');
    if (!header || typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(() => {
      setStickyTop(Math.round(header.getBoundingClientRect().height));
    });
    observer.observe(header);
    return () => observer.disconnect();
  }, []);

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

  // Garis penanda kategori aktif meluncur ke kategori yang dipilih (tidak muncul-hilang).
  useLayoutEffect(() => {
    const bar = catIndicatorRef.current;
    const strip = catScrollRef.current;
    if (!bar || !strip) return undefined;
    const measure = () => {
      const btn = strip.querySelector('[aria-pressed="true"]');
      if (!btn) {
        bar.style.opacity = '0';
        return;
      }
      bar.style.opacity = '1';
      bar.style.width = `${btn.offsetWidth - 24}px`;
      bar.style.transform = `translateX(${btn.offsetLeft + 12}px)`;
    };
    measure();
    // Posisi awal langsung ditempatkan; perpindahan berikutnya baru dianimasikan.
    const raf = requestAnimationFrame(() => {
      bar.dataset.ready = 'true';
    });
    document.fonts?.ready.then(measure);
    window.addEventListener('resize', measure);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', measure);
    };
  }, [category, categoryItems]);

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
      <div className="flex flex-col gap-5 border-b border-[#C69B3A]/35 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-heading text-[32px] font-semibold leading-[1.05] tracking-tight text-[#1B130D] sm:text-[40px]">
            {category === 'Semua' ? 'Katalog Furnitur' : category}
          </h1>
          <p className="mt-2 text-[13px] text-[#1B130D]/55">
            {filteredProducts.length} produk kayu jati solid
          </p>
        </div>

        <div className="flex items-center gap-5">
          <div className="relative flex-1 sm:w-56">
            <Search
              size={15}
              className="pointer-events-none absolute left-0 top-1/2 -translate-y-1/2 text-[#C69B3A]"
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
              className="h-10 w-full border-b border-[#1B130D]/20 bg-transparent pl-7 pr-2 text-[13px] text-[#1B130D] placeholder:text-[#1B130D]/40 transition focus:border-[#C69B3A] focus:outline-none"
            />
          </div>

          <select
            aria-label="Urutkan produk"
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              setPage(1);
            }}
            className="h-10 border-b border-[#1B130D]/20 bg-transparent pr-2 text-[13px] font-medium text-[#1B130D] transition focus:border-[#C69B3A] focus:outline-none"
          >
            <option value="default">Urutan unggulan</option>
            <option value="asc">Harga terendah</option>
            <option value="desc">Harga tertinggi</option>
          </select>
        </div>
      </div>

      {/* Bar Kategori Ikon (menempel di bawah navbar saat di-scroll) */}
      {categoryItems.length > 1 && (
        <div
          style={{ top: stickyTop }}
          className="sticky z-30 -mx-4 mt-6 flex items-center gap-2 border-y border-[#1B130D]/12 bg-[#FAF6F0]/95 px-4 backdrop-blur-md sm:-mx-6 sm:px-6"
        >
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
            className="no-scrollbar relative flex flex-1 items-stretch gap-1 overflow-x-auto"
          >
            <span
              ref={catIndicatorRef}
              aria-hidden="true"
              className="pointer-events-none absolute bottom-0 left-0 h-[2px] bg-[#1B130D] opacity-0 data-[ready=true]:transition-[transform,width] data-[ready=true]:duration-500 data-[ready=true]:ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
            />
            {categoryItems.map((item) => {
              const active = category.toLowerCase() === item.name.toLowerCase();
              return (
                <button
                  key={item.name}
                  type="button"
                  onClick={() => setCategory(item.name)}
                  aria-pressed={active}
                  className={`group relative flex min-w-[80px] shrink-0 flex-col items-center justify-center gap-1.5 px-3 py-3 text-center transition-colors duration-200 sm:min-w-[92px] sm:gap-2 sm:py-4 ${
                    active
                      ? 'text-[#1B130D]'
                      : 'text-[#1B130D]/50 hover:text-[#1B130D]'
                  }`}
                >
                  <CategoryIcon
                    name={item.name}
                    className={`h-5 w-5 transition-transform duration-300 ease-out group-hover:-translate-y-0.5 sm:h-6 sm:w-6 ${
                      active ? 'text-[#6E3F22]' : 'text-current'
                    }`}
                  />
                  <span className="whitespace-nowrap text-[11px] font-medium tracking-wide">
                    {item.name}
                  </span>
                  {!active && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-3 bottom-0 h-[2px] bg-[#1B130D]/25 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                    />
                  )}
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
        <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4 lg:gap-5">
          {Array.from({ length: 8 }).map((_, idx) => (
            <div
              key={idx}
              className="animate-pulse overflow-hidden border border-[#141414]/[0.08] bg-white"
            >
              <div className="aspect-[4/5] w-full bg-[#F1EEE8]" />
              <div className="px-4 pb-4 pt-3 sm:px-[18px] sm:pb-[18px]">
                <div className="h-2.5 w-1/3 bg-[#E8E2D8]" />
                <div className="mt-2.5 h-3.5 w-4/5 bg-[#F1EEE8]" />
                <div className="mt-2 h-3.5 w-3/5 bg-[#F1EEE8]" />
                <div className="mt-5 h-4 w-2/5 bg-[#E8E2D8]" />
              </div>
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
              {/* Morph saat ganti kategori / cari / urutkan: kartu yang tetap tampil meluncur ke
                  posisi barunya, yang keluar mengecil, dan kartu baru tumbuh masuk. */}
              <div className="relative grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4 lg:gap-5">
                <AnimatePresence mode="popLayout">
                  {paginatedProducts.map((product, idx) => (
                    <motion.div
                      key={product.id}
                      layout={reduceMotion ? false : 'position'}
                      className="h-full"
                      initial={reduceMotion ? false : { opacity: 0, scale: 0.85 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={
                        reduceMotion
                          ? { opacity: 0, transition: { duration: 0 } }
                          : { opacity: 0, scale: 0.6, transition: { duration: 0.35, ease: EASE } }
                      }
                      transition={{
                        duration: 0.5,
                        delay: Math.min(idx, 11) * 0.04,
                        ease: EASE,
                        layout: { duration: 0.65, ease: EASE },
                      }}
                    >
                      <ScrollMorph
                        column={idx % productColumns}
                        compact={productColumns < 3}
                        disabled={reduceMotion}
                      >
                        {(reveal) => <ProductCard product={product} reveal={reveal} />}
                      </ScrollMorph>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>

              {/* Pagination 12 Produk per Halaman (4-4-4) */}
              {totalPages > 1 && (
                <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-[#C69B3A]/30 pt-6 sm:flex-row">
                  <p className="text-[13px] text-[#1B130D]/55">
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

                  <nav aria-label="Navigasi halaman katalog" className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => goToPage(currentPage - 1)}
                      disabled={currentPage === 1}
                      aria-label="Halaman sebelumnya"
                      className="grid h-9 w-9 place-items-center rounded-full border border-[#1B130D]/15 text-[#1B130D] transition hover:border-[#C69B3A] hover:text-[#6E3F22] disabled:cursor-not-allowed disabled:opacity-30"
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
                          className={`grid h-9 w-9 place-items-center rounded-full text-[13px] font-semibold tabular-nums transition ${
                            active
                              ? 'bg-[#1B130D] text-[#E6C97A] shadow-[0_6px_16px_-8px_rgba(27,19,13,0.6)]'
                              : 'text-[#1B130D]/55 hover:bg-[#1B130D]/5 hover:text-[#1B130D]'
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
                      className="grid h-9 w-9 place-items-center rounded-full border border-[#1B130D]/15 text-[#1B130D] transition hover:border-[#C69B3A] hover:text-[#6E3F22] disabled:cursor-not-allowed disabled:opacity-30"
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
                      {group.items.map((item, idx) => (
                        <ScrollMorph
                          key={item.id}
                          column={idx % customColumns}
                          compact={customColumns < 3}
                          disabled={reduceMotion}
                        >
                          {() => (
                            <CustomPortfolioCard
                              item={item}
                              onUseAsBase={openCustomWithPreset}
                              onQuickOrder={(it) => setQuickOrderCustom(it)}
                            />
                          )}
                        </ScrollMorph>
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
      <section className="relative mt-16 overflow-hidden rounded-2xl border border-[#C69B3A]/25 bg-[#1B130D] px-6 py-9 sm:px-10 sm:py-11">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-[#C69B3A]/15 blur-3xl"
        />
        <div className="relative flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
          <div className="max-w-lg">
            <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#C69B3A]">
              Studio Custom Jati
            </span>
            <h2 className="font-heading mt-2 text-2xl font-medium leading-tight text-[#F3EBDD] sm:text-[28px]">
              Belum menemukan ukuran atau model yang pas?
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#F3EBDD]/65">
              Pilih jenis furnitur, atur ukuran sesuai ruangan, dan lihat estimasi harganya langsung.
            </p>
          </div>

          <button
            type="button"
            onClick={() => navigate('/custom')}
            className="group inline-flex shrink-0 items-center gap-3 rounded-full bg-[#C69B3A] px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#1B130D] transition hover:bg-[#E6C97A] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E6C97A]"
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