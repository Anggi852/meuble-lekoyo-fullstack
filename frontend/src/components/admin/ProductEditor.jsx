import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, ImagePlus, ShoppingBag, Star, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import LogoLoader from '../LogoLoader';
import { ANGLE_PRESETS, compressImageFile } from '../../utils/image';

const MAX_PHOTOS = 4;
const MAX_RAW_FILE_MB = 50;
const NEW_CATEGORY = '__NEW__';

function cleanCategory(raw, options) {
  const collapsed = String(raw || '').replace(/\s+/g, ' ').trim();
  if (!collapsed) return '';
  const match = options.find((o) => o.toLowerCase() === collapsed.toLowerCase());
  if (match) return match;
  return collapsed === collapsed.toLowerCase()
    ? collapsed.replace(/\b\p{L}/gu, (ch) => ch.toUpperCase())
    : collapsed;
}

// Textarea yang tingginya mengikuti isi, supaya terlihat seperti teks di halaman produk.
function AutoText({ value, onChange, className, ...rest }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  }, [value]);
  return (
    <textarea
      ref={ref}
      rows={1}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={`block w-full resize-none overflow-hidden ${className}`}
      {...rest}
    />
  );
}

const INLINE =
  'rounded-lg bg-transparent px-2 -mx-2 outline-none ring-1 ring-[#1B130D]/10 transition hover:ring-[#1B130D]/25 focus:bg-white/80 focus:ring-[#1B130D]/45 placeholder:text-[#1B130D]/30';
const SMALL_FIELD =
  'w-full rounded-lg border border-[#1B130D]/15 bg-white/80 px-3 py-2 text-[14px] text-[#1B130D] outline-none transition focus:border-[#1B130D]/50';

function Err({ msg }) {
  if (!msg) return null;
  return (
    <p className="mt-1.5 text-[13px] font-medium text-red-600" role="alert">
      {msg}
    </p>
  );
}

// Editor produk owner yang tampil seperti halaman produk pembeli: isi langsung diedit di tempatnya.
export default function ProductEditor({ initial, categoryOptions = [], onSubmit, onClose, onRecordSale }) {
  const [values, setValues] = useState(() => ({
    ...initial,
    images: Array.isArray(initial?.images) ? initial.images : [],
  }));
  const [errors, setErrors] = useState({});
  const [active, setActive] = useState(0);
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [newCategory, setNewCategory] = useState(false);
  const fileRef = useRef(null);

  const isNew = !initial?.id;
  const isReady = values.stockStatus !== 'Terjual';
  const photos = values.images;
  const shown = photos[Math.min(active, photos.length - 1)] || null;
  const priceDigits = String(values.price ?? '').replace(/\D/g, '');

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  const set = (name, value) => {
    setValues((v) => ({ ...v, [name]: value }));
    if (errors[name]) setErrors((e) => ({ ...e, [name]: undefined }));
  };

  const addFiles = async (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (!files.length) return;
    const room = MAX_PHOTOS - photos.length;
    if (room <= 0) {
      toast.error(`Maksimal ${MAX_PHOTOS} foto per produk.`);
      return;
    }
    setBusy(true);
    const added = [];
    for (const file of files.slice(0, room)) {
      if (!file.type.startsWith('image/')) {
        toast.error(`"${file.name}" bukan file gambar.`);
        continue;
      }
      if (file.size > MAX_RAW_FILE_MB * 1024 * 1024) {
        toast.error(`"${file.name}" terlalu besar (maks. ${MAX_RAW_FILE_MB} MB).`);
        continue;
      }
      try {
        const url = await compressImageFile(file);
        const idx = photos.length + added.length;
        added.push({ url, label: ANGLE_PRESETS[idx] || `Foto ${idx + 1}` });
      } catch (err) {
        toast.error(err.message || `Gagal memproses "${file.name}"`);
      }
    }
    setBusy(false);
    if (added.length) {
      set('images', [...photos, ...added]);
      setActive(photos.length);
    }
  };

  const removePhoto = (idx) => {
    set('images', photos.filter((_, i) => i !== idx));
    setActive((a) => Math.max(0, a >= idx ? a - 1 : a));
  };

  const makeMain = (idx) => {
    if (idx === 0) return;
    const picked = photos[idx];
    set('images', [picked, ...photos.filter((_, i) => i !== idx)]);
    setActive(0);
  };

  const submit = async () => {
    const name = String(values.name || '').trim();
    const category = cleanCategory(values.category, categoryOptions);
    const description = String(values.description || '').trim();
    const material = String(values.material || '').trim();
    const productionTime = String(values.productionTime || '').trim();
    const price = Number(priceDigits);

    const next = {};
    if (!photos.length) next.images = 'Unggah minimal 1 foto produk';
    if (!name) next.name = 'Nama produk wajib diisi';
    if (!priceDigits) next.price = 'Harga wajib diisi';
    else if (price <= 0) next.price = 'Harga harus lebih dari 0';
    if (!category) next.category = 'Kategori wajib diisi';
    else if (category.length < 2) next.category = 'Kategori minimal 2 huruf';
    else if (category.length > 60) next.category = 'Kategori maksimal 60 huruf';
    if (!description) next.description = 'Cerita produk wajib diisi';
    if (!material) next.material = 'Bahan wajib diisi';
    if (!isReady && !productionTime) next.productionTime = 'Isi estimasi lama pembuatan';
    setErrors(next);
    if (Object.keys(next).length) {
      toast.error('Masih ada yang perlu dilengkapi.');
      return;
    }

    setSaving(true);
    try {
      await onSubmit({
        ...values,
        name,
        category,
        description,
        material,
        price,
        productionTime: productionTime || '2 bulan',
        images: photos,
      });
    } finally {
      setSaving(false);
    }
  };

  const selectOptions =
    values.category && !categoryOptions.includes(values.category)
      ? [values.category, ...categoryOptions]
      : categoryOptions;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      className="fixed inset-0 z-[90] flex flex-col bg-[#FAF7F2]"
      role="dialog"
      aria-modal="true"
      aria-label={isNew ? 'Tambah barang' : 'Ubah produk'}
    >
      <header className="flex shrink-0 items-center justify-between gap-3 border-b border-[#1B130D]/10 bg-[#FAF7F2]/95 px-4 py-3 sm:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="grid size-9 shrink-0 place-items-center rounded-full text-[#1B130D]/60 transition hover:bg-[#1B130D]/5 hover:text-[#1B130D]"
          >
            <X size={19} />
          </button>
          <h2 className="truncate text-[17px] font-semibold text-[#1B130D]">{isNew ? 'Tambah barang' : 'Ubah produk'}</h2>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {onRecordSale && (
            <button
              type="button"
              onClick={onRecordSale}
              aria-label="Catat terjual"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#1B130D]/15 px-3.5 py-2 text-[14px] font-medium text-[#1B130D]/80 transition hover:border-[#1B130D]/40 hover:text-[#1B130D]"
            >
              <ShoppingBag size={15} /> <span className="hidden sm:inline">Catat terjual</span>
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="rounded-full px-4 py-2 text-[14px] font-medium text-[#1B130D]/70 transition hover:bg-[#1B130D]/5 hover:text-[#1B130D]"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={submit}
            disabled={saving || busy}
            className="inline-flex items-center gap-2 rounded-full bg-[#1B130D] px-5 py-2 text-[14px] font-semibold text-white transition hover:bg-[#33241A] disabled:opacity-60"
          >
            {saving && <LogoLoader size={15} tone="ink" />}
            Simpan
          </button>
        </div>
      </header>

      <motion.div
        initial={{ y: 16, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.3, delay: 0.05 }}
        className="min-h-0 flex-1 overflow-y-auto"
      >
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-6 sm:px-8 md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] md:gap-12 md:py-10">
          {/* KIRI: foto */}
          <div className="min-w-0">
            <div className="group relative aspect-[4/3.4] overflow-hidden rounded-2xl bg-[#EFECE6]">
              {shown ? (
                <>
                  <img src={shown.url} alt={shown.label || 'Foto produk'} className="h-full w-full object-cover" />
                  <div className="absolute right-3 top-3 flex gap-2">
                    {active > 0 && (
                      <button
                        type="button"
                        onClick={() => makeMain(active)}
                        className="inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1.5 text-[12.5px] font-medium text-[#1B130D] backdrop-blur-sm transition hover:bg-white"
                      >
                        <Star size={13} /> Jadikan foto utama
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => removePhoto(active)}
                      aria-label="Hapus foto ini"
                      className="grid size-8 place-items-center rounded-full bg-white/90 text-red-700 backdrop-blur-sm transition hover:bg-white"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                  <span className="pointer-events-none absolute bottom-4 left-4 rounded-full bg-[#1B130D]/45 px-3 py-1 text-[13px] tabular-nums text-white backdrop-blur-md">
                    {active === 0 ? 'Foto utama' : shown.label || `Foto ${active + 1}`}
                  </span>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="grid h-full w-full place-items-center text-[#1B130D]/45 transition hover:text-[#1B130D]/70"
                >
                  <span className="flex flex-col items-center gap-2 text-[14px] font-medium">
                    {busy ? <LogoLoader size={26} /> : <ImagePlus size={28} strokeWidth={1.5} />}
                    Tambah foto produk
                  </span>
                </button>
              )}
            </div>
            <Err msg={errors.images} />

            <div className="no-scrollbar mt-4 flex gap-3 overflow-x-auto p-0.5">
              {photos.map((ph, idx) => (
                <button
                  key={`${idx}-${ph.url.slice(-24)}`}
                  type="button"
                  onClick={() => setActive(idx)}
                  aria-label={ph.label || `Foto ${idx + 1}`}
                  className={`relative h-[5.5rem] w-[7.5rem] shrink-0 overflow-hidden rounded-xl bg-[#EFECE6] transition ${
                    idx === active ? 'ring-2 ring-[#1B130D]' : 'opacity-75 hover:opacity-100'
                  }`}
                >
                  <img src={ph.url} alt="" className="h-full w-full object-cover" />
                  {idx === 0 && (
                    <span className="absolute left-1.5 top-1.5 grid size-5 place-items-center rounded-full bg-white/90 text-[#9A6B1F]">
                      <Star size={11} fill="currentColor" />
                    </span>
                  )}
                </button>
              ))}
              {photos.length > 0 && photos.length < MAX_PHOTOS && (
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  disabled={busy}
                  aria-label="Tambah foto"
                  className="grid h-[5.5rem] w-[7.5rem] shrink-0 place-items-center rounded-xl border border-dashed border-[#1B130D]/25 text-[#1B130D]/50 transition hover:border-[#1B130D]/50 hover:text-[#1B130D]"
                >
                  {busy ? <LogoLoader size={18} /> : <ImagePlus size={20} strokeWidth={1.6} />}
                </button>
              )}
            </div>
            <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={addFiles} />
          </div>

          {/* KANAN: isi produk, diedit langsung */}
          <aside className="min-w-0 rounded-2xl border border-[#E8DFD2] bg-[#F4EEE6]/70 p-6 sm:p-7">
            <div className="flex flex-wrap items-center gap-3">
              <div className="inline-flex rounded-full border border-[#1B130D]/15 bg-white/60 p-0.5 text-[13px] font-medium" role="radiogroup" aria-label="Ketersediaan barang">
                <button
                  type="button"
                  role="radio"
                  aria-checked={isReady}
                  onClick={() => set('stockStatus', 'Tersedia')}
                  className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 transition ${isReady ? 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200' : 'text-[#1B130D]/55 hover:text-[#1B130D]'}`}
                >
                  <span className={`h-2 w-2 rounded-full ${isReady ? 'bg-emerald-500' : 'bg-[#1B130D]/25'}`} />
                  Ready di toko
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={!isReady}
                  onClick={() => set('stockStatus', 'Terjual')}
                  className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 transition ${!isReady ? 'bg-[#6E3F22]/10 text-[#6E3F22] ring-1 ring-[#6E3F22]/25' : 'text-[#1B130D]/55 hover:text-[#1B130D]'}`}
                >
                  <span className={`h-2 w-2 rounded-full ${!isReady ? 'bg-[#6E3F22]' : 'bg-[#1B130D]/25'}`} />
                  Pre-Order
                </button>
              </div>
              {!isReady && (
                <label className="inline-flex items-center gap-1.5 text-[13px] text-[#6E3F22]">
                  ±
                  <input
                    value={values.productionTime || ''}
                    onChange={(e) => set('productionTime', e.target.value)}
                    placeholder="2 bulan"
                    aria-label="Estimasi lama pembuatan"
                    className={`w-24 py-1 text-[13px] font-medium text-[#6E3F22] ${INLINE}`}
                  />
                </label>
              )}
            </div>
            <Err msg={errors.productionTime} />

            <div className="mt-4">
              <AutoText
                value={values.name || ''}
                onChange={(v) => set('name', v.replace(/\n/g, ' '))}
                placeholder="Nama produk"
                aria-label="Nama produk"
                className={`py-1 text-[30px] font-medium leading-[1.12] tracking-[-0.015em] text-[#1B130D] sm:text-[34px] ${INLINE}`}
              />
              <Err msg={errors.name} />
            </div>

            <div className="mt-6 border-t border-[#1B130D]/12 pt-6">
              <label className="flex items-baseline gap-2">
                <span className="text-[28px] font-semibold tracking-[-0.015em] text-[#1B130D] sm:text-[30px]">Rp</span>
                <input
                  inputMode="numeric"
                  value={priceDigits ? Number(priceDigits).toLocaleString('id-ID') : ''}
                  onChange={(e) => set('price', e.target.value.replace(/\D/g, '').slice(0, 12))}
                  placeholder="0"
                  aria-label="Harga (Rp)"
                  className={`!mr-0 w-full min-w-0 py-0.5 text-[28px] font-semibold tabular-nums tracking-[-0.015em] text-[#1B130D] sm:text-[30px] ${INLINE}`}
                />
              </label>
              <Err msg={errors.price} />
            </div>

            <div
              aria-hidden="true"
              className="mt-6 flex h-[52px] items-center justify-center gap-2 rounded-xl bg-[#1B130D] text-[15px] font-medium text-white opacity-35"
            >
              Pesan &amp; Antar Sekarang <ArrowRight size={17} />
            </div>

            <div className="mt-7 border-t border-[#1B130D]/12 pt-5">
              <p className="text-[15px] font-medium text-[#6E3F22]">Cerita produk</p>
              <AutoText
                value={values.description || ''}
                onChange={(v) => set('description', v)}
                placeholder="Ceritakan bahan, ukuran, finishing, dan cocok untuk ruangan apa."
                aria-label="Cerita produk"
                className={`mt-2 min-h-[6rem] py-1.5 text-[15px] leading-[1.75] text-[#1B130D]/80 ${INLINE}`}
              />
              <Err msg={errors.description} />
            </div>

            <div className="mt-6 grid gap-4 border-t border-[#1B130D]/12 pt-5 sm:grid-cols-2">
              <div>
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <label htmlFor="pe-category" className="text-[13px] font-medium text-[#1B130D]/60">
                    Kategori
                  </label>
                  {newCategory && (
                    <button
                      type="button"
                      onClick={() => {
                        setNewCategory(false);
                        set('category', initial?.category || categoryOptions[0] || '');
                      }}
                      className="text-[12px] font-medium text-[#6E3F22] hover:underline"
                    >
                      Pilih dari daftar
                    </button>
                  )}
                </div>
                {newCategory ? (
                  <input
                    id="pe-category"
                    autoFocus
                    value={values.category || ''}
                    onChange={(e) => set('category', e.target.value)}
                    placeholder="Nama kategori baru"
                    className={SMALL_FIELD}
                  />
                ) : (
                  <select
                    id="pe-category"
                    value={values.category || ''}
                    onChange={(e) => {
                      if (e.target.value === NEW_CATEGORY) {
                        setNewCategory(true);
                        set('category', '');
                      } else set('category', e.target.value);
                    }}
                    className={SMALL_FIELD}
                  >
                    {selectOptions.map((o) => (
                      <option key={o} value={o}>
                        {o}
                      </option>
                    ))}
                    <option value={NEW_CATEGORY}>+ Kategori baru…</option>
                  </select>
                )}
                <Err msg={errors.category} />
              </div>
              <div>
                <label htmlFor="pe-material" className="mb-1.5 block text-[13px] font-medium text-[#1B130D]/60">
                  Bahan
                </label>
                <input
                  id="pe-material"
                  value={values.material || ''}
                  onChange={(e) => set('material', e.target.value)}
                  placeholder="Kayu Jati Solid"
                  className={SMALL_FIELD}
                />
                <Err msg={errors.material} />
              </div>
            </div>

            <label className="mt-5 flex cursor-pointer items-center gap-3 text-[14px] text-[#1B130D]/80">
              <input
                type="checkbox"
                checked={!!values.featured}
                onChange={(e) => set('featured', e.target.checked)}
                className="h-[18px] w-[18px] accent-[#6E3F22]"
              />
              Tampilkan di Produk Unggulan (beranda)
            </label>
          </aside>
        </div>
      </motion.div>
    </motion.div>
  );
}
