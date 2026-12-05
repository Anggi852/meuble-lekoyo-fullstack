import { useState, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import {
  CheckCircle2,
  Clock,
  History,
  Layers,
  Search,
  SearchX,
  Sparkles,
  Truck,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import ProductCard from '../components/ProductCard';
import CustomPortfolioCard from '../components/CustomPortfolioCard';
import OrderModal from '../components/OrderModal';
import { categories as defaultCatalogCategories } from '../data/products';
import { CUSTOM_CATEGORIES, CUSTOM_TYPE_KEYS, TYPES } from '../data/custom';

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
  const { products, customPortfolio, openKoyoWith, isOwner, apiLoading } = useApp();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const category = (searchParams.get('category') || 'Semua').trim() || 'Semua';
  const rawTab = searchParams.get('tab');

  const [query, setQuery] = useState('');
  const [sort, setSort] = useState('default');
  const [quickOrderCustom, setQuickOrderCustom] = useState(null);

  const readyProducts = useMemo(
    () => products.filter((p) => p.stockStatus !== 'Terjual'),
    [products],
  );

  const madeCatalogProducts = useMemo(
    () => products.filter((p) => p.stockStatus === 'Terjual'),
    [products],
  );

  const publicCustomPortfolio = useMemo(
    () => customPortfolio.filter((item) => item.isPublished !== false),
    [customPortfolio],
  );

  const totalMadeAll = madeCatalogProducts.length + publicCustomPortfolio.length;

  // Tentukan tab aktif: hanya 2 tab utama — 'ready' (Ready di Toko) dan 'made' (Pernah Dibuat)
  const tab = useMemo(() => {
    if (rawTab === 'made' || rawTab === 'custom') return 'made';
    if (rawTab === 'ready' || rawTab === 'catalog') {
      // Jika datang dari link kategori Beranda tetapi stok ready kategori tsb kosong, arahkan ke 'made' bila ada
      if (category !== 'Semua') {
        const hasInReady = readyProducts.some((p) => matchesCatalogProduct(p.category, category));
        const hasInMade =
          madeCatalogProducts.some((p) => matchesCatalogProduct(p.category, category)) ||
          publicCustomPortfolio.some((c) =>
            matchesCustomItem(c.category || TYPES[c.typeKey]?.label, category),
          );
        if (!hasInReady && hasInMade) return 'made';
      }
      return 'ready';
    }
    if (readyProducts.length === 0 && totalMadeAll > 0) return 'made';
    return 'ready';
  }, [rawTab, category, readyProducts, madeCatalogProducts, publicCustomPortfolio, totalMadeAll]);

  const filterCategories = useMemo(() => {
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

    if (tab === 'ready') {
      return [
        'Semua',
        ...collectUnique(
          readyProducts.map((p) => p.category),
          productOrder,
        ),
      ];
    }

    const madeCats = collectUnique(
      madeCatalogProducts.map((p) => p.category),
      productOrder,
    );
    const custCats = collectUnique(
      publicCustomPortfolio.map((c) => c.category || TYPES[c.typeKey]?.label || 'Bebas Request'),
      customOrder,
    );

    const merged = new Map();
    madeCats.forEach((c) => merged.set(c.toLowerCase(), c));
    custCats.forEach((c) => {
      const lower = c.toLowerCase();
      if (lower === 'kursi & sofa' && merged.has('kursi')) return;
      if (lower === 'cermin & rias' && (merged.has('cermin') || merged.has('meja rias'))) return;
      if (lower === 'kamar set & dipan' && (merged.has('tempat tidur') || merged.has('kamar set'))) return;
      if (!merged.has(lower)) merged.set(lower, c);
    });
    return ['Semua', ...merged.values()];
  }, [tab, readyProducts, madeCatalogProducts, publicCustomPortfolio]);

  const updateParams = (nextTab, nextCat) => {
    const params = { tab: nextTab };
    if (nextCat && nextCat !== 'Semua') params.category = nextCat;
    setSearchParams(params);
  };

  const setCategory = (cat) => updateParams(tab, cat);
  const setTab = (nextTab) => updateParams(nextTab, 'Semua');

  const filterProductList = (sourceList) => {
    const q = query.trim().toLowerCase();
    const list = sourceList.filter((p) => {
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
    return list;
  };

  const filteredReady = useMemo(
    () => filterProductList(readyProducts),
    [readyProducts, category, query, sort], // eslint-disable-line react-hooks/exhaustive-deps
  );

  const filteredMadeProducts = useMemo(
    () => filterProductList(madeCatalogProducts),
    [madeCatalogProducts, category, query, sort], // eslint-disable-line react-hooks/exhaustive-deps
  );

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

  const totalShown =
    tab === 'ready' ? filteredReady.length : filteredMadeProducts.length + filteredCustom.length;
  const otherTabCount =
    tab === 'ready' ? filteredMadeProducts.length + filteredCustom.length : filteredReady.length;

  const openCustomWithPreset = (item) => {
    navigate('/custom', { state: { fromPortfolio: item } });
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      {/* Header Katalog */}
      <div className="flex flex-col justify-between gap-4 border-b border-gold/25 pb-7 md:flex-row md:items-end">
        <div>
          <span className="kicker">Galeri Jati Solid Jambi</span>
          <h1 className="font-heading mt-1.5 text-4xl font-bold text-espresso">
            Katalog <span className="italic text-teak">Meuble Le&apos;Koyo</span>
          </h1>
          <p className="mt-2.5 max-w-2xl text-[16.5px] text-muted">
            Pilih barang <strong>Ready di Toko</strong> untuk langsung diantar tanpa menunggu, atau jelajahi model <strong>Pernah Dibuat</strong> untuk pesan baru (Pre-Order ±2 bulan).
          </p>
        </div>
        <div className="flex flex-wrap gap-2 self-start md:self-end">
          <button
            type="button"
            onClick={() => navigate('/custom')}
            className="btn-primary !min-h-[42px] text-sm"
          >
            <Layers size={15} className="text-gold-light" /> Buat Custom Baru
          </button>
          <button
            type="button"
            onClick={() => openKoyoWith('Bantu saya cari furnitur sesuai budget')}
            className="btn-soft !min-h-[42px] text-sm"
          >
            <Sparkles size={15} className="text-gold-dark" /> Tanya Koyo
          </button>
        </div>
      </div>

      {/* 2 Tab Utama: Ready di Toko vs Pernah Dibuat */}
      <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2" role="tablist" aria-label="Pilih ketersediaan koleksi">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'ready'}
          onClick={() => setTab('ready')}
          className={`flex items-center justify-between gap-3 rounded-2xl border p-4 text-left transition ${
            tab === 'ready'
              ? 'border-gold/55 bg-espresso text-cream shadow-soft'
              : 'border-line bg-white text-bark hover:border-gold'
          }`}
        >
          <div className="flex items-center gap-3">
            <span
              className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${
                tab === 'ready' ? 'bg-emerald-500/20 text-emerald-300' : 'bg-emerald-50 text-emerald-700'
              }`}
            >
              <CheckCircle2 size={20} />
            </span>
            <div>
              <p className={`text-base font-bold ${tab === 'ready' ? 'text-gold-light' : 'text-espresso'}`}>
                Ready di Toko
              </p>
              <p className={`text-xs ${tab === 'ready' ? 'text-cream/75' : 'text-muted'}`}>
                Barang tersedia di showroom · langsung antar
              </p>
            </div>
          </div>
          <span
            className={`rounded-full px-3 py-1 text-xs font-bold ${
              tab === 'ready' ? 'bg-gold text-espresso' : 'bg-sand text-teak'
            }`}
          >
            {readyProducts.length}
          </span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={tab === 'made'}
          onClick={() => setTab('made')}
          className={`flex items-center justify-between gap-3 rounded-2xl border p-4 text-left transition ${
            tab === 'made'
              ? 'border-gold/55 bg-espresso text-cream shadow-soft'
              : 'border-line bg-white text-bark hover:border-gold'
          }`}
        >
          <div className="flex items-center gap-3">
            <span
              className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${
                tab === 'made' ? 'bg-gold/20 text-gold-light' : 'bg-sand text-teak'
              }`}
            >
              <History size={20} />
            </span>
            <div>
              <p className={`text-base font-bold ${tab === 'made' ? 'text-gold-light' : 'text-espresso'}`}>
                Pernah Dibuat
              </p>
              <p className={`text-xs ${tab === 'made' ? 'text-cream/75' : 'text-muted'}`}>
                Tidak ready di toko · Pre-Order ±2 bulan
              </p>
            </div>
          </div>
          <span
            className={`rounded-full px-3 py-1 text-xs font-bold ${
              tab === 'made' ? 'bg-gold text-espresso' : 'bg-sand text-teak'
            }`}
          >
            {totalMadeAll}
          </span>
        </button>
      </div>

      {/* Pencarian, Urutkan, & Filter Jenis Dinamis */}
      <div className="luxury-panel mt-4 space-y-4 p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gold-dark" size={19} />
            <input
              type="search"
              aria-label="Cari produk"
              placeholder="Cari meja makan, kursi, lemari, meja rias, tempat tidur, jam jati..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="field !pl-12"
            />
          </div>
          <select
            aria-label="Urutkan produk"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="field sm:!w-56"
          >
            <option value="default">Urutan unggulan</option>
            <option value="asc">Harga terendah</option>
            <option value="desc">Harga tertinggi</option>
          </select>
        </div>

        {/* Filter Pil Jenis-Jenis Furnitur */}
        {filterCategories.length > 1 && (
          <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1 sm:flex-wrap" role="group" aria-label="Filter jenis furnitur">
            {filterCategories.map((cat) => {
              const active = category.toLowerCase() === cat.toLowerCase();
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  aria-pressed={active}
                  className={`min-h-[40px] shrink-0 rounded-full px-4 text-sm font-semibold transition ${
                    active
                      ? 'border border-gold/45 bg-espresso text-gold-light shadow-soft'
                      : 'border border-line bg-white text-muted hover:border-gold hover:text-espresso'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Info Singkat Tab Aktif */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-medium text-muted" aria-live="polite">
          Menampilkan <strong className="text-espresso">{totalShown}</strong> item di{' '}
          <strong className="text-teak">{tab === 'ready' ? 'Ready di Toko' : 'Pernah Dibuat'}</strong>
          {category !== 'Semua' && (
            <>
              {' '}· kategori <strong className="text-espresso">{category}</strong>
            </>
          )}
        </p>

        {tab === 'ready' ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
            <Truck size={13} /> Pesan hari ini, jadwalkan pengantaran langsung
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-sand px-3 py-1 text-xs font-semibold text-teak">
            <Clock size={13} /> Dikerjakan pengrajin baru · estimasi ±2 bulan
          </span>
        )}
      </div>

      {apiLoading && totalShown === 0 ? (
        <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, idx) => (
            <div key={idx} className="card animate-pulse overflow-hidden p-4">
              <div className="aspect-[4/3] w-full rounded-xl bg-sand" />
              <div className="mt-4 h-5 w-2/3 rounded bg-sand" />
              <div className="mt-2 h-4 w-1/2 rounded bg-sand" />
              <div className="mt-4 h-8 w-full rounded-xl bg-sand" />
            </div>
          ))}
        </div>
      ) : totalShown === 0 ? (
        <div className="card mt-4 px-6 py-16 text-center">
          <SearchX className="mx-auto text-gold-dark" size={42} />
          <p className="font-heading mt-4 text-2xl font-bold text-espresso">
            {tab === 'ready' ? 'Belum ada barang ready yang cocok' : 'Belum ada arsip produk yang cocok'}
          </p>
          <p className="mx-auto mt-1 max-w-md text-muted">
            {tab === 'ready'
              ? 'Coba cek tab "Pernah Dibuat" untuk memesan ulang model yang pernah kami kerjakan, atau rancang custom sesuai ukuranmu.'
              : 'Coba kata kunci lain, lihat barang yang sedang Ready di Toko, atau rancang model sendiri di Studio Custom.'}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            {otherTabCount > 0 && (
              <button
                type="button"
                onClick={() => updateParams(tab === 'ready' ? 'made' : 'ready', category)}
                className="btn-soft"
              >
                Lihat {otherTabCount} item di {tab === 'ready' ? 'Pernah Dibuat' : 'Ready di Toko'}
              </button>
            )}
            {(query || category !== 'Semua') && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  updateParams(tab, 'Semua');
                  setSort('default');
                }}
                className="btn-outline"
              >
                Hapus filter
              </button>
            )}
            <button type="button" onClick={() => navigate('/custom')} className="btn-primary">
              <Layers size={16} className="text-gold-light" /> Rancang Custom Sendiri
            </button>
          </div>
        </div>
      ) : tab === 'ready' ? (
        /* TAB 1: READY DI TOKO */
        <section className="mt-6">
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredReady.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      ) : (
        /* TAB 2: PERNAH DIBUAT (PRE-ORDER ±2 BULAN) */
        <div className="mt-6 space-y-12">
          {filteredMadeProducts.length > 0 && (
            <section>
              {groupedCustom.length > 0 && (
                <div className="mb-4 flex items-center gap-2.5 border-b border-line pb-2.5">
                  <h2 className="font-heading text-2xl font-bold text-espresso">
                    Model Toko Pernah Dibuat
                  </h2>
                  <span className="rounded-full bg-sand px-2.5 py-0.5 text-xs font-bold text-teak">
                    {filteredMadeProducts.length} model
                  </span>
                </div>
              )}
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {filteredMadeProducts.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            </section>
          )}

          {groupedCustom.length > 0 && (
            <section>
              <div className="mb-6 flex flex-wrap items-end justify-between gap-3 border-b border-gold/30 pb-3">
                <div>
                  <span className="kicker">
                    <History size={12} className="text-gold-dark" /> Arsip Karya Custom Pelanggan
                  </span>
                  <h2 className="font-heading mt-1 text-2xl font-bold text-espresso sm:text-3xl">
                    Karya <span className="italic text-teak">custom</span> yang pernah dibuat
                  </h2>
                  <p className="mt-1 text-sm text-muted">
                    Klik <strong>&ldquo;Pesan Langsung&rdquo;</strong> untuk memesan model yang sama (Pre-Order ±2 bulan), atau klik ikon pengaturan untuk ubah ukuran di Studio Custom.
                  </p>
                </div>
                <span className="rounded-full border border-gold/35 bg-sand/70 px-3.5 py-1 text-xs font-bold text-teak">
                  {filteredCustom.length} karya
                </span>
              </div>

              <div className="space-y-9">
                {groupedCustom.map((group) => (
                  <div key={group.category}>
                    <div className="mb-4 flex items-center justify-between gap-3 border-b border-line/80 pb-2">
                      <div className="flex items-center gap-2.5">
                        <span className="h-2.5 w-2.5 rotate-45 bg-gold" aria-hidden="true" />
                        <h3 className="font-heading text-xl font-bold text-espresso">{group.category}</h3>
                        <span className="rounded-full bg-sand px-2.5 py-0.5 text-xs font-bold text-teak">
                          {group.items.length} karya
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const k =
                            CUSTOM_TYPE_KEYS.find((key) => TYPES[key].label === group.category) ||
                            'lainnya';
                          navigate('/custom', { state: { initialType: k } });
                        }}
                        className="text-xs font-bold text-teak hover:underline sm:text-sm"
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

      <AnimatePresence>
        {quickOrderCustom && !isOwner && (
          <OrderModal customItem={quickOrderCustom} onClose={() => setQuickOrderCustom(null)} />
        )}
      </AnimatePresence>
    </div>
  );
}