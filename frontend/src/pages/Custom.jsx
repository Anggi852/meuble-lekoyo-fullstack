import Furniture3DPreview from '../components/Furniture3DPreview';
import { useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { toast } from 'sonner';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  Crown,
  History,
  ImagePlus,
  Info,
  MapPin,
  MessageCircle,
  RotateCcw,
  Ruler,
  Sparkles,
  User,
  Wand2,
  X,
  Calculator
} from 'lucide-react';
import LogoLoader from '../components/LogoLoader';
import FurniturePreview from '../components/FurniturePreview';
import Koyo from '../components/Koyo';
import { useApp } from '../context/AppContext';
import { buildCustomWhatsAppLink } from '../services/whatsapp';
import { api, extractApiError } from '../services/api';
import { formatRupiah } from '../utils/format';
import { ID_PHONE_REGEX, normalizePhone } from '../utils/phone';
import {
  CUSTOM_TYPE_KEYS,
  FINISHES,
  MIN_DAYS,
  SHEENS,
  TYPES,
  defaultsFor,
  describeSpec,
  getKoyoDesignTip,
  minDate,
} from '../data/custom';
import { useEffect } from 'react';

// Kompres gambar referensi di browser agar ringan disimpan ke database Neon
function compressImageToDataUrl(file, maxDim = 960, quality = 0.72) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Format gambar tidak didukung.'));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width >= height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

const Label = ({ htmlFor, children }) => (
  <label htmlFor={htmlFor} className="mb-1.5 block text-[15px] font-medium text-bark">
    {children}
  </label>
);

const Err = ({ e }) =>
  e ? (
    <p className="mt-1.5 text-sm font-medium text-red-600" role="alert">
      {e.message}
    </p>
  ) : null;

const StepHeader = ({ n, title, subtitle }) => (
  <div className="mb-3.5">
    <h2 className="font-heading flex items-center gap-2.5 text-xl font-bold text-bark">
      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-gold/45 bg-espresso font-heading text-sm font-bold text-gold-light shadow-soft">
        {n}
      </span>
      {title}
    </h2>
    {subtitle && <p className="mt-1 pl-9 text-sm text-muted">{subtitle}</p>}
  </div>
);

const TYPE_GROUPS = [
  { name: 'Satuan (1 Unit)', keys: ['kursi', 'sofa', 'meja', 'cermin', 'lemari', 'kamar', 'mimbar'] },
  { name: 'Set (Paket Multi-Unit)', keys: ['set_tamu', 'set_makan'] },
  { name: 'Interior & Bebas Request', keys: ['kitchen', 'buffet', 'partisi', 'lainnya','sketsa'] },
];
const KNOWN_REPLICA_REGEX =
  /(mimbar|podium|khotbah|khutbah|ceramah|pidato|gazebo|saung|pendopo|bale|kasir|bar|kafe|cafe|kopi|resepsionis|counter|resepsi|rak|buku|display|sepatu|pajang|etalase|perpustakaan|tingkat|susun|bunk|ranjang\s?anak|tangga|railing|undak|kursi|bangku|stool|chair)/i;

function isBlankSketchMode(type, opts) {
  if (type === 'sketsa') return true;
  if (type === 'lainnya') {
    const text = String(opts?.jenisBebas || '').trim();
    return !text || !KNOWN_REPLICA_REGEX.test(text);
  }
  return false;
}
const schema = yup
  .object({
    name: yup.string().trim().min(2, 'Nama minimal 2 huruf').required('Nama pemesan wajib diisi'),
    phone: yup
      .string()
      .trim()
      .matches(ID_PHONE_REGEX, 'Gunakan nomor WhatsApp Indonesia yang valid (contoh: 081234567890)')
      .required('Nomor WhatsApp aktif wajib diisi'),
    address: yup.string().trim().min(4, 'Tuliskan kota & alamat lebih lengkap').required('Kota & alamat pengiriman wajib diisi'),
    quantity: yup.number().typeError('Jumlah harus angka').min(1, 'Minimal 1 unit').max(50, 'Maksimal 50 unit').required(),
    payment: yup.string().oneOf(['Tunai', 'Tabung']).required(),
    needBy: yup
      .string()
      .test(
        'lead',
        `Pembuatan sekitar 2 bulan (tidak terima mendadak). Pilih minimal ${MIN_DAYS} hari dari sekarang.`,
        (v) => !v || v >= minDate(),
      ),
    note: yup.string().max(500, 'Maksimal 500 karakter'),
    agreedToTerms: yup
      .boolean()
      .oneOf([true], 'Centang persetujuan konfirmasi WhatsApp terlebih dahulu')
      .required(),
  })
  .required();

function resolveInitialState(navState) {
  const item = navState?.fromPortfolio;
  if (item) {
    const key = TYPES[item.typeKey]
      ? item.typeKey
      : CUSTOM_TYPE_KEYS.find((k) => TYPES[k].label === item.category) || 'lainnya';
    const def = defaultsFor(key);
    return {
      type: key,
      dims: { ...def.dims, ...(item.preset?.dims || {}) },
      opts: {
        ...def.opts,
        ...(key === 'lainnya' ? { jenisBebas: item.name } : {}),
        ...(item.preset?.opts || {}),
      },
      finish: item.preset?.finish || 'natural',
      activePreset: item.name,
    };
  }
  const initialKey = navState?.initialType && TYPES[navState.initialType] ? navState.initialType : 'kitchen';
  const def = defaultsFor(initialKey);
  return {
    type: initialKey,
    dims: def.dims,
    opts: def.opts,
    finish: 'natural',
    activePreset: '',
  };
}

const CATEGORY_MAP = {
  kursi: 'Kursi Tamu',
  sofa: 'Kursi Tamu',
  set_tamu: 'Kursi Tamu',
  meja: 'Meja Makan',
  set_makan: 'Meja Makan',
  lemari: 'Lemari Pakaian',
  kamar: 'Tempat Tidur',
  buffet: 'Bufet TV',
  kitchen: 'Kitchen Set',
  cermin: 'Cermin / Hiasan',
  mimbar: 'Mimbar',
  partisi: 'Partisi / Pintu',
};

function formatEstimateRange(val, isMoney = false) {
  if (val == null) return '-';
  if (typeof val === 'string' || typeof val === 'number') {
    return isMoney && typeof val === 'number' ? formatRupiah(val) : String(val);
  }
  if (Array.isArray(val) && val.length >= 2) {
    return isMoney
      ? `${formatRupiah(val[0])} – ${formatRupiah(val[1])}`
      : `${val[0]} – ${val[1]} hari`;
  }
  if (typeof val === 'object') {
    const low = val.min ?? val.min_idr ?? val.min_hari ?? val.lower;
    const high = val.max ?? val.max_idr ?? val.max_hari ?? val.upper;
    if (low != null && high != null) {
      return isMoney
        ? `${formatRupiah(low)} – ${formatRupiah(high)}`
        : `${low} – ${high} hari`;
    }
  }
  return '-';
}

export default function Custom() {
  const { addOrder, openKoyoWith, user, isOwner,profile } = useApp();
  const location = useLocation();
  const init = useMemo(() => resolveInitialState(location.state), [location.state]);

  const [type, setType] = useState(init.type);
  const [dims, setDims] = useState(init.dims);
  const [opts, setOpts] = useState(init.opts);
  const [finish, setFinish] = useState(init.finish);
  const [sheen, setSheen] = useState('doff');
  const [activePreset, setActivePreset] = useState(init.activePreset);
  const [view, setView] = useState('front');
  const [showScale, setShowScale] = useState(true);
  const [mobilePreviewOpen, setMobilePreviewOpen] = useState(true);
  const [photos, setPhotos] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [locating, setLocating] = useState(false);
  const [coords, setCoords] = useState(null);
  const [estInput, setEstInput] = useState({
    jenis_pesanan: 'Custom / Nempa',
    bahan_kayu: 'Kayu Jati Jepara',
    sistem_konstruksi: 'Paten (Lem & Baut)',
    penempatan_ruangan: 'Lantai 1',
    lokasi_pengiriman: 'Dalam Kota Jambi',
  });
  const [estimating, setEstimating] = useState(false);
  const [estimateResult, setEstimateResult] = useState(null);
  const [estimateError, setEstimateError] = useState('');

  const t = TYPES[type] || TYPES.meja;
  const isSketchOnly = isBlankSketchMode(type, opts);
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(schema),
    defaultValues: {
      name: user?.name || '',
      quantity: 1,
      payment: 'Tunai',
      needBy: '',
      note: '',
      phone: '',
      agreedToTerms: false,
    },
  });

  useEffect(() => {
    if (!profile) return;
    if (profile.fullName) setValue('name', profile.fullName);
    if (profile.phone) setValue('phone', profile.phone);
    if (profile.address) setValue('address', profile.address);
    if (profile.cityScope) {
      setEstInput((prev) => ({ ...prev, lokasi_pengiriman: profile.cityScope }));
    }
    if (profile.latitude != null && profile.longitude != null) {
      setCoords({ latitude: profile.latitude, longitude: profile.longitude });
    }
  }, [profile, setValue]);

  const spec = useMemo(
    () => describeSpec({ type, dims, opts, finish, sheen }),
    [type, dims, opts, finish, sheen],
  );

  const koyoTip = useMemo(
    () => getKoyoDesignTip({ type, dims, opts, finish }),
    [type, dims, opts, finish],
  );

  const pickType = (k) => {
  setType(k);
  const d = defaultsFor(k);
  setDims(d.dims);
  setOpts(d.opts);
  setActivePreset('');
  setView((prev) => (prev === '3d' ? '3d' : 'front'));
};

  const applyPreset = (preset) => {
    setDims({ ...defaultsFor(type).dims, ...preset.dims });
    setOpts({ ...defaultsFor(type).opts, ...preset.opts });
    setActivePreset(preset.name);
    toast.success(`Template "${preset.name}" diterapkan!`);
  };

  const resetDesign = () => {
    const d = defaultsFor(type);
    setDims(d.dims);
    setOpts(d.opts);
    setFinish('natural');
    setSheen('doff');
    setActivePreset('');
    setView('front');
  };

  const onPhotos = async (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (!files.length) return;
    const remaining = 3 - photos.length;
    if (remaining <= 0) {
      toast.error('Maksimal 3 foto referensi.');
      return;
    }

    const valid = [];
    for (const f of files.slice(0, remaining)) {
      if (!f.type.startsWith('image/') || f.size > 8 * 1024 * 1024) {
        toast.error(`File "${f.name}" harus berupa gambar maksimal 8 MB`);
        continue;
      }
      try {
        const dataUrl = await compressImageToDataUrl(f);
        valid.push({
          id: `${Date.now()}-${Math.random()}`,
          url: dataUrl,
          dataUrl,
          name: f.name,
        });
      } catch {
        toast.error(`Gagal memproses gambar "${f.name}".`);
      }
    }
    if (valid.length) setPhotos((prev) => [...prev, ...valid]);
  };

  const removePhoto = (id) => setPhotos((prev) => prev.filter((p) => p.id !== id));

  const askKoyoAboutDesign = () => {
    openKoyoWith(
      `Saya sedang merancang custom ${spec.title} (${spec.size}, finishing ${spec.finish}). Bisa pakai sistem tabung dan kirim ke luar Jambi?`,
    );
  };

  const handleGetLocation = () => {
    if (!navigator.geolocation) {
      toast.error('Browser Anda tidak mendukung fitur lokasi GPS.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({
          latitude: Number(pos.coords.latitude.toFixed(6)),
          longitude: Number(pos.coords.longitude.toFixed(6)),
        });
        setLocating(false);
        toast.success('Titik lokasi GPS berhasil ditandai.');
      },
      () => {
        setLocating(false);
        toast.error('Gagal mengambil lokasi. Pastikan izin lokasi browser diaktifkan.');
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };
  const handleEstimate = async () => {
    setEstimating(true);
    setEstimateError('');
    try {
      const payload = {
        kategori_produk: CATEGORY_MAP[type] || spec.categoryLabel || 'Kursi Tamu',
        nama_produk: spec.title || t.name,
        jenis_pesanan: estInput.jenis_pesanan,
        bahan_kayu: estInput.bahan_kayu,
        dimensi: spec.size || '200 x 100 cm',
        sistem_konstruksi: estInput.sistem_konstruksi,
        penempatan_ruangan: estInput.penempatan_ruangan,
        lokasi_pengiriman: estInput.lokasi_pengiriman,
        jumlah_unit: Math.max(1, Number(watch('quantity')) || 1),
      };
      const res = await api.estimatePrice(payload);
      setEstimateResult(res);
      toast.success('Estimasi harga & lama produksi berhasil dihitung.');
    } catch (err) {
      const msg = extractApiError(err, 'Gagal menghitung estimasi harga.');
      setEstimateError(msg);
      toast.error(msg);
    } finally {
      setEstimating(false);
    }
  };

  const onSubmit = async (data) => {
    if (isOwner || submitting) return;
    if (!user?.email) {
      toast.info('Silakan masuk dengan akun Google terlebih dahulu sebelum mengajukan pesanan.');
      return;
    }
    setSubmitting(true);
    const cleanPhone = normalizePhone(data.phone);
    try {
      await addOrder({
        name: data.name.trim(),
        phone: cleanPhone,
        address: data.address.trim(),
        quantity: Number(data.quantity),
        payment: data.payment,
        agreedToTerms: true,
        product: `Custom (${spec.categoryLabel}): ${spec.title} (${spec.size})`,
        productId: null,
        total: 0,
        customerEmail: user?.email || '',
        latitude: coords?.latitude ?? null,
        longitude: coords?.longitude ?? null,
        custom: {
          ...spec,
          design: {
            type,
            dims,
            opts,
            finish,
            sheen,
          },
          referencePhotos: photos.map((p) => ({
            name: p.name,
            dataUrl: p.dataUrl,
          })),
          needBy: data.needBy,
          note: data.note,
          hasPhoto: photos.length > 0,
          photoCount: photos.length,
        },
      });
      toast.success('Pesanan custom berhasil dibuat! Silakan pantau status & harga finalnya di halaman Pesanan Saya.');
    } catch {
      // Error validasi/anti-spam sudah ditampilkan
    } finally {
      setSubmitting(false);
    }
  };
  
  return (
    // viewTransitionName: kotak video di banner katalog "morph" membesar menjadi halaman ini.
    <div className="section" style={{ viewTransitionName: 'lk-studio' }}>
      {/* Header Studio Custom — Bersih, fokus merancang */}
      <div className="flex flex-col justify-between gap-4 border-b border-gold/25 pb-6 md:flex-row md:items-end">
        <div>
          <p className="kicker">Pesan Custom • Bisa Buat Jenis Apa Saja</p>
          <h1 className="font-heading mt-1 text-3xl font-bold text-espresso md:text-4xl">
            Rancang <span className="italic text-teak">furniturmu</span> sendiri
          </h1>
          <p className="mt-2 max-w-2xl text-muted">
            Pilih jenis furnitur apa saja — dari Kitchen Set, Buffet TV, Meja, Lemari, Kamar Set, Pintu &amp; Partisi, hingga Mimbar/Podium, Gazebo, atau Meja Kasir — lengkap pratinjau replika langsung.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 self-start md:self-end">
          <Link to="/catalog?tab=custom" className="btn-soft !min-h-[42px] text-sm">
            <History size={15} className="text-gold-dark" /> Lihat Pernah Dicustom di Katalog <ArrowRight size={14} />
          </Link>
          <button
            type="button"
            onClick={resetDesign}
            className="btn-outline !min-h-[42px] text-sm"
          >
            <RotateCcw size={15} /> Reset
          </button>
        </div>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-6 grid gap-7 lg:mt-8 lg:grid-cols-[1fr_435px] lg:gap-8">
        {/* PRATINJAU STICKY KHUSUS HP ANDROID/iOS & TABLET */}
        <div className="sticky top-[4.15rem] z-30 -mx-1 lg:hidden">
          <div className="overflow-hidden rounded-2xl border border-gold/40 bg-white/95 shadow-lift backdrop-blur-md">
            <div className="luxury-dark flex items-center justify-between gap-2 px-3 py-2">
              <div className="flex items-center gap-1" role="tablist" aria-label="Sudut pandang pratinjau mobile">
                <button
                  type="button"
                  role="tab"
                  aria-selected={view === 'front'}
                  onClick={() => { setView('front'); setMobilePreviewOpen(true); }}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                    view === 'front' ? 'bg-gold text-espresso' : 'text-cream/75 hover:bg-white/10'
                  }`}
                >
                  Depan
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={view === 'side'}
                  onClick={() => { setView('side'); setMobilePreviewOpen(true); }}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                    view === 'side' ? 'bg-gold text-espresso' : 'text-cream/75 hover:bg-white/10'
                  }`}
                >
                  Samping
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={view === '3d'}
                  onClick={() => { setView('3d'); setMobilePreviewOpen(true); }}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                    view === '3d' ? 'bg-gold text-espresso' : 'text-cream/75 hover:bg-white/10'
                  }`}
                >
                  3D
                </button>
                {type === 'lemari' && (
                  <button
                    type="button"
                    role="tab"
                    aria-selected={view === 'inside'}
                    onClick={() => { setView('inside'); setMobilePreviewOpen(true); }}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                      view === 'inside' ? 'bg-gold text-espresso' : 'text-cream/75 hover:bg-white/10'
                    }`}
                  >
                    Tata Dalam
                  </button>
                )}
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setShowScale((v) => !v)}
                  aria-pressed={showScale}
                  className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-semibold ${
                    showScale ? 'border-gold/50 bg-gold/20 text-gold-light' : 'border-white/20 text-cream/70'
                  }`}
                >
                  <User size={11} /> 170cm
                </button>
                <button
                  type="button"
                  onClick={() => setMobilePreviewOpen((v) => !v)}
                  className="inline-flex items-center gap-1 rounded-lg border border-white/20 bg-white/10 px-2 py-1 text-[11px] font-semibold text-cream"
                  aria-expanded={mobilePreviewOpen}
                >
                  {mobilePreviewOpen ? <><ChevronUp size={13} /> Lipat</> : <><ChevronDown size={13} /> Lihat</>}
                </button>
              </div>
            </div>

            {mobilePreviewOpen ? (
           <div className="mx-auto max-w-[340px] sm:max-w-[420px]">
             {view === '3d' ? (
               <Furniture3DPreview
                type={type}
                dims={dims}
                opts={opts}
                finish={finish}
                sheen={sheen}
                initialHeight={170}
              />
             ) : (
               <FurniturePreview
                 type={type}
                 dims={dims}
                 opts={opts}
                 finish={finish}
                 sheen={sheen}
                 view={view}
                 showScale={showScale}
               />
             )}
           </div>
         ) : (
              <div className="flex items-center justify-between gap-2 bg-cream/90 px-3.5 py-2 text-xs">
                <span className="truncate font-bold text-espresso">{spec.title}</span>
                <span className="shrink-0 font-semibold text-teak">{spec.size}</span>
              </div>
            )}
          </div>
        </div>

        {/* KOLOM KIRI: 4 LANGKAH SIMPEL */}
        <div className="space-y-8">
          {/* LANGKAH 1: PILIH JENIS */}
          <section>
            <StepHeader
              n={1}
              title="Pilih jenis furnitur"
              subtitle="Dipisahkan menurut jenisnya — dari Kitchen Set hingga Bebas Request (bisa buat model apa saja)."
            />

            <div className="card space-y-4 p-4 sm:p-5">
              {TYPE_GROUPS.map((grp) => (
                <div key={grp.name}>
                  <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.18em] text-gold-dark">{grp.name}</p>
                  <div className="flex flex-wrap gap-2">
                    {grp.keys.map((k) => {
                      const v = TYPES[k];
                      if (!v) return null;
                      const active = type === k;
                      return (
                        <button
                          key={k}
                          type="button"
                          onClick={() => pickType(k)}
                          aria-pressed={active}
                          className={`rounded-full border px-4 py-2 text-sm font-semibold transition ${
                            active
                              ? 'border-teak bg-gradient-to-br from-teak to-teak-dark text-white shadow-soft'
                              : 'border-line bg-cream/65 text-bark hover:border-teak hover:bg-white hover:text-teak'
                          }`}
                        >
                          {v.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}

              <p className="rounded-xl bg-cream px-3.5 py-2.5 text-xs leading-relaxed text-muted">
                <strong className="text-espresso">{t.name}:</strong> {t.tagline}
              </p>

              {t.presets && t.presets.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 border-t border-line/70 pt-3.5">
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-wood">
                    <Wand2 size={13} /> Contoh populer:
                  </span>
                  {t.presets.map((pr) => {
                    const isActive = activePreset === pr.name;
                    return (
                      <button
                        key={pr.name}
                        type="button"
                        onClick={() => applyPreset(pr)}
                        aria-pressed={isActive}
                        className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                          isActive
                            ? 'border-gold/70 bg-gradient-to-br from-teak to-teak-dark text-white shadow-soft'
                            : 'border-line bg-white text-bark hover:border-teak hover:bg-cream'
                        }`}
                      >
                        {isActive && <Check size={13} className="text-gold-light" />}
                        {pr.name}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </section>

          {/* LANGKAH 2: UKURAN & MODEL */}
          <section>
            <StepHeader
              n={2}
              title="Ukuran & model"
              subtitle="Geser ukuran (cm) dan pilih gaya yang kamu inginkan—replika langsung menyesuaikan."
            />
            <div className="card space-y-5 p-5">
              {t.dims.map(([k, label, min, max]) => (
                <div key={k}>
                  <div className="mb-1.5 flex items-center justify-between gap-3">
                    <label htmlFor={`d-${k}`} className="text-[15px] font-semibold text-bark">
                      {label}
                    </label>
                    <span className="flex items-center gap-1.5">
                      <input
                        type="number"
                        aria-label={`${label} (cm)`}
                        min={min}
                        max={max}
                        value={dims[k] ?? min}
                        onChange={(e) => {
                          setActivePreset('');
                          setDims((prev) => ({
                            ...prev,
                            [k]: Math.min(max, Math.max(min, Number(e.target.value) || min)),
                          }));
                        }}
                        className="field !w-24 !py-1.5 text-center font-semibold"
                      />
                      <span className="text-sm text-muted">cm</span>
                    </span>
                  </div>
                  <input
                    id={`d-${k}`}
                    type="range"
                    min={min}
                    max={max}
                    value={dims[k] ?? min}
                    onChange={(e) => {
                      setActivePreset('');
                      setDims((prev) => ({ ...prev, [k]: Number(e.target.value) }));
                    }}
                    className="w-full cursor-pointer accent-[#7A4A2B]"
                  />
                  <div className="flex justify-between text-xs text-muted">
                    <span>{min} cm</span>
                    <span>{max} cm</span>
                  </div>
                </div>
              ))}

              {t.opts.map((o) => {
                if (o.showIf && !o.showIf(opts)) return null;

                if (o.kind === 'text') {
                  return (
                    <div key={o.key}>
                      <label htmlFor={`opt-${o.key}`} className="mb-1.5 block text-[15px] font-semibold text-bark">
                        {o.label}
                      </label>
                      <input
                        id={`opt-${o.key}`}
                        type="text"
                        value={opts[o.key] ?? ''}
                        onChange={(e) => {
                          setActivePreset('');
                          setOpts((prev) => ({ ...prev, [o.key]: e.target.value }));
                        }}
                        placeholder={o.placeholder}
                        className="field"
                      />
                    </div>
                  );
                }

                if (o.kind === 'toggle') {
                  return (
                    <label
                      key={o.key}
                      className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-line/70 bg-cream/70 px-4 py-3 text-[15px] font-medium text-bark transition hover:border-wood"
                    >
                      <span>{o.label}</span>
                      <input
                        type="checkbox"
                        checked={Boolean(opts[o.key])}
                        onChange={(e) => {
                          setActivePreset('');
                          setOpts((prev) => ({ ...prev, [o.key]: e.target.checked }));
                        }}
                        className="h-5 w-5 shrink-0 cursor-pointer accent-[#7A4A2B]"
                      />
                    </label>
                  );
                }

                if (o.kind === 'swatch') {
                  return (
                    <div key={o.key}>
                      <p className="mb-2 text-[15px] font-semibold text-bark">{o.label}</p>
                      <div className="flex flex-wrap gap-2.5">
                        {o.choices.map((sw) => {
                          const active = opts[o.key] === sw.key;
                          return (
                            <button
                              key={sw.key}
                              type="button"
                              onClick={() => {
                                setActivePreset('');
                                setOpts((prev) => ({ ...prev, [o.key]: sw.key }));
                              }}
                              className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-sm font-medium transition ${
                                active
                                  ? 'border-teak bg-sand text-teak shadow-soft'
                                  : 'border-line bg-white text-bark hover:border-teak'
                              }`}
                            >
                              <span
                                className="h-4 w-4 rounded-full border border-bark/20"
                                style={{ backgroundColor: sw.hex }}
                              />
                              {sw.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                }

                return (
                  <div key={o.key}>
                    <p className="mb-2 text-[15px] font-semibold text-bark">{o.label}</p>
                    <div className="flex flex-wrap gap-2">
                      {o.choices.map((c) => {
                        const active = opts[o.key] === c;
                        return (
                          <button
                            key={c}
                            type="button"
                            aria-pressed={active}
                            onClick={() => {
                              setActivePreset('');
                              setOpts((prev) => {
                                const next = { ...prev, [o.key]: c };
                                if (type === 'meja' && o.key === 'versi') {
                                  if (c === 'Meja Tamu') {
                                    setDims({ w: 120, d: 62, h: 44 });
                                    next.laci = '2 Laci';
                                    next.rakBawah = false;
                                  } else if (c === 'Meja Belajar / Kerja') {
                                    setDims({ w: 130, d: 65, h: 75 });
                                    next.laci = '2 Laci';
                                    next.rakBawah = false;
                                  } else if (c === 'Meja Rias') {
                                    setDims({ w: 110, d: 48, h: 75 });
                                    next.laci = '2 Laci';
                                    next.rakBawah = false;
                                  } else if (c === 'Meja Makan') {
                                    setDims({ w: 180, d: 90, h: 76 });
                                    next.laci = 'Tanpa Laci';
                                    next.rakBawah = false;
                                  }
                                }
                                return next;
                              });
                            }}
                            className={`rounded-xl border px-4 py-2 text-sm font-semibold transition ${
                              active
                                ? 'border-teak bg-sand text-teak shadow-soft'
                                : 'border-line bg-white text-bark hover:border-teak'
                            }`}
                          >
                            {c}
                            {o.suffix ?? ''}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* LANGKAH 3: WARNA KAYU & REFERENSI */}
          <section>
            <StepHeader
              n={3}
              title="Warna kayu & catatan tambahan"
              subtitle="Pilih warna pelitur kayu jati dan sertakan catatan atau foto contoh jika ada."
            />
            <div className="card space-y-5 p-5">
              <div>
                <p className="mb-2.5 text-[15px] font-semibold text-bark">Warna Finishing Kayu Jati</p>
                <div className="flex flex-wrap gap-3">
                  {FINISHES.map((f) => {
                    const active = finish === f.key;
                    return (
                      <button
                        key={f.key}
                        type="button"
                        onClick={() => setFinish(f.key)}
                        aria-pressed={active}
                        className="group flex flex-col items-center gap-1.5"
                      >
                        <span
                          className={`grid h-12 w-12 place-items-center rounded-full border-2 transition ${
                            active ? 'border-teak ring-2 ring-teak/30' : 'border-line group-hover:border-teak'
                          }`}
                          style={{ background: f.color }}
                        >
                          {active && <Check size={18} className={f.key === 'putih' ? 'text-bark' : 'text-white'} />}
                        </span>
                        <span className={`text-xs font-semibold ${active ? 'text-teak' : 'text-bark'}`}>{f.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="mb-2 text-[15px] font-semibold text-bark">Hasil Akhir</p>
                <div className="flex flex-wrap gap-2">
                  {SHEENS.map((sh) => (
                    <button
                      key={sh.key}
                      type="button"
                      onClick={() => setSheen(sh.key)}
                      className={`rounded-xl border px-4 py-2 text-sm font-semibold transition ${
                        sheen === sh.key
                          ? 'border-teak bg-sand text-teak shadow-soft'
                          : 'border-line bg-white text-bark hover:border-teak'
                      }`}
                    >
                      {sh.label}
                    </button>
                  ))}
                </div>
              </div>

              {!isOwner && (
                <>
                  <div className="border-t border-line pt-4">
                    <Label htmlFor="note">Catatan tambahan (opsional)</Label>
                    <textarea
                      id="note"
                      rows={2}
                      className="field"
                      placeholder="Contoh: posisi kompor/wastafel sebelah kanan, minta ukiran kaligrafi di mimbar, atau request sekat khusus..."
                      {...register('note')}
                    />
                    <Err e={errors.note} />
                  </div>

                  <div>
                    <div className="mb-2 flex items-center justify-between">
                      <p className="text-[15px] font-medium text-bark">Foto / sketsa contoh (opsional, maks. 3)</p>
                      {photos.length > 0 && <span className="text-xs font-semibold text-muted">{photos.length}/3</span>}
                    </div>

                    {photos.length > 0 && (
                      <div className="mb-3 grid grid-cols-3 gap-2.5">
                        {photos.map((ph) => (
                          <div key={ph.id} className="relative overflow-hidden rounded-xl border border-line bg-cream">
                            <img src={ph.url} alt={ph.name} className="aspect-square w-full object-cover" />
                            <button
                              type="button"
                              onClick={() => removePhoto(ph.id)}
                              aria-label={`Hapus ${ph.name}`}
                              className="absolute right-1.5 top-1.5 grid h-7 w-7 place-items-center rounded-full bg-bark/80 text-white hover:bg-red-600"
                            >
                              <X size={14} />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}

                    {photos.length < 3 && (
                      <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-line py-4 text-sm font-medium text-muted transition hover:border-teak hover:bg-cream/60 hover:text-teak">
                        <ImagePlus size={18} /> Pilih gambar referensi
                        <input type="file" accept="image/*" multiple className="sr-only" onChange={onPhotos} />
                      </label>
                    )}

                    <p className="mt-2 flex gap-1.5 text-xs text-muted">
                      <Info size={15} className="mt-0.5 shrink-0 text-teak" />
                      Foto referensi &amp; pratinjau ukuran otomatis tersimpan ke Dashboard Pak Nanang saat diajukan.
                    </p>
                  </div>
                </>
              )}
            </div>
          </section>

          {/* LANGKAH 4: DATA PEMESAN (DISEMBUNYIKAN SAAT MODE OWNER) */}
          {isOwner ? (
            <section>
              <div className="rounded-2xl border border-gold/40 bg-espresso p-6 text-cream shadow-soft">
                <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-gold-light">
                  <Crown size={14} className="text-gold" /> Mode Pratinjau Owner
                </p>
                <h3 className="font-heading mt-1.5 text-xl font-bold text-cream">
                  Form Pengajuan Pesanan Dinonaktifkan
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-cream/80">
                  Anda tetap dapat menguji pilihan jenis furnitur, ukuran, dan warna finishing pada pratinjau di atas. Akun Owner tidak dapat mengajukan pesanan custom.
                </p>
                <Link to="/admin" className="btn-gold mt-4 inline-flex text-sm">
                  <Crown size={15} /> Kelola Pesanan Masuk di Dashboard Owner
                </Link>
              </div>
            </section>
          ) : (
            <section>
              <StepHeader
                n={4}
                title="Data pemesan & pengiriman"
                subtitle="Melayani pemesanan Jambi & luar daerah (Palembang, Padang, Pekanbaru, Batam, Medan, dll.)."
              />
              <div className="card space-y-4 p-5">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <Label htmlFor="name">Nama lengkap</Label>
                    <input id="name" className="field" placeholder="Nama kamu" autoComplete="name" {...register('name')} />
                    {user?.email && (
                      <p className="mt-1 text-xs text-muted">
                        Terhubung ke akun <strong className="text-espresso">{user.email}</strong> (otomatis masuk ke Pesanan Saya).
                      </p>
                    )}
                    <Err e={errors.name} />
                  </div>
                  <div>
                    <Label htmlFor="phone">Nomor WhatsApp aktif</Label>
                    <input id="phone" type="tel" inputMode="tel" className="field" placeholder="Contoh: 081234567890" autoComplete="tel" {...register('phone')} />
                    <Err e={errors.phone} />
                  </div>
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <label htmlFor="address" className="text-[15px] font-medium text-bark">
                      Kota &amp; alamat pengiriman
                    </label>
                    <button
                      type="button"
                      onClick={handleGetLocation}
                      disabled={locating || submitting}
                      className="inline-flex items-center gap-1 rounded-lg border border-gold/40 bg-sand px-2.5 py-1 text-xs font-semibold text-teak transition hover:bg-gold/20 disabled:opacity-60"
                    >
                      {locating ? <LogoLoader size={13} /> : <MapPin size={13} />}
                      {locating ? 'Mencari GPS...' : coords ? 'Perbarui GPS' : 'Tandai Lokasi GPS'}
                    </button>
                  </div>
                  <textarea
                    id="address"
                    rows={2}
                    className="field"
                    placeholder="Contoh: Jl. Sudirman No. 12, Palembang"
                    {...register('address')}
                  />
                  {coords && (
                    <div className="mt-2 flex items-center justify-between gap-2 rounded-lg border border-sage/30 bg-sage/10 px-3 py-1.5 text-xs text-espresso">
                      <a
                        href={`https://www.google.com/maps?q=${coords.latitude},${coords.longitude}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-teak underline"
                      >
                        <MapPin size={13} /> Titik GPS tersimpan ({coords.latitude}, {coords.longitude})
                      </a>
                      <button
                        type="button"
                        onClick={() => setCoords(null)}
                        aria-label="Hapus titik GPS"
                        className="rounded p-0.5 text-muted hover:text-red-600"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  )}
                  <Err e={errors.address} />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <Label htmlFor="quantity">Jumlah unit</Label>
                    <input id="quantity" type="number" min={1} className="field" {...register('quantity')} />
                    <Err e={errors.quantity} />
                  </div>
                  <div>
                    <Label htmlFor="payment">Pembayaran</Label>
                    <select id="payment" className="field" {...register('payment')}>
                      <option value="Tunai">Tunai / M-Banking</option>
                      <option value="Tabung">Sistem Tabung</option>
                    </select>
                  </div>
                  {watch('payment') === 'Tabung' && (
                  <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs leading-relaxed text-amber-950">
                    <p className="font-semibold">Ketentuan Sistem Tabung:</p>
                    <ul className="mt-1 list-disc space-y-1 pl-4">
                      <li>Waktu menabung fleksibel tanpa batas tanggal, dan pesanan tetap masuk antrean pengerjaan setelah harga disepakati.</li>
                      <li>Barang baru diantar setelah tabungan <strong>lunas 100%</strong>.</li>
                      <li>Jika barang sudah selesai dibuat sebelum tabungan lunas dan ada pembeli tunai di toko, unit akan diberikan ke pembeli tunai terlebih dahulu—lalu kami buatkan unit baru untuk Anda begitu tabungan lunas.</li>
                    </ul>
                  </div>
                )}
                </div>

                <div>
                  <Label htmlFor="needBy">Dibutuhkan sebelum (opsional)</Label>
                  <input id="needBy" type="date" min={minDate()} className="field" {...register('needBy')} />
                  <Err e={errors.needBy} />
                  <p className="mt-1.5 text-xs text-muted">
                    Estimasi pengerjaan ±2 bulan. Pesanan mendadak (1 minggu / 1 bulan) belum dapat diterima.
                  </p>
                </div>

                <div className="pt-1">
                  <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-gold/40 bg-cream/85 p-3.5 text-sm leading-relaxed text-bark">
                    <input
                      type="checkbox"
                      {...register('agreedToTerms')}
                      className="mt-0.5 h-5 w-5 shrink-0 accent-[#6E3F22]"
                    />
                    <span>
                      Saya mengisi data dengan benar dan memahami pengajuan custom ini berstatus <strong>Menunggu Konfirmasi WA</strong> (pengerjaan baru dimulai setelah harga akhir &amp; DP disepakati bersama Pak Nanang di WhatsApp).
                    </span>
                  </label>
                  <Err e={errors.agreedToTerms} />
                </div>
              </div>
            </section>
          )}
        </div>

        {/* KOLOM KANAN: PRATINJAU REPLIKA DESKTOP + KOYO LIVE */}
        <aside className="lg:sticky lg:top-20 lg:self-start">
          <div className="luxury-panel overflow-hidden border-gold/40 shadow-lift">
            <div className="hidden lg:block">
              {isSketchOnly ? (
                <div className="border-b border-line bg-cream/60 p-6 text-center">
                  {photos.length > 0 ? (
                    <div className="space-y-2.5">
                      <img
                        src={photos[0].url}
                        alt={photos[0].name}
                        className="mx-auto max-h-[240px] w-full rounded-xl border border-line bg-white object-contain"
                      />
                      <p className="text-xs font-semibold text-teak">
                        {photos.length} foto / sketsa referensi terlampir
                      </p>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-line bg-white/70 px-5 py-10">
                      <span className="grid h-12 w-12 place-items-center rounded-full bg-sand text-teak">
                        <ImagePlus size={22} />
                      </span>
                      <p className="mt-3 text-sm font-bold text-espresso">
                        Mode Bebas Tanpa Pratinjau 2D/3D
                      </p>
                      <p className="mt-1 max-w-xs text-xs leading-relaxed text-muted">
                        Cocok untuk desain khusus di luar daftar. Cukup isi perkiraan ukuran dan unggah foto atau sketsa contoh di Langkah 3.
                      </p>
                    </div>
                  )}
                </div>
              ) : (
                <>
                  <div className="luxury-dark flex items-center justify-between gap-2 border-b border-gold/30 px-3.5 py-2.5">
                    <div className="flex items-center gap-1" role="tablist" aria-label="Sudut pandang pratinjau">
                      <button
                        type="button"
                        role="tab"
                        aria-selected={view === 'front'}
                        onClick={() => setView('front')}
                        className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                          view === 'front' ? 'bg-gold text-espresso shadow-gold' : 'text-cream/75 hover:bg-white/10 hover:text-cream'
                        }`}
                      >
                        Tampak Depan
                      </button>
                      <button
                        type="button"
                        role="tab"
                        aria-selected={view === 'side'}
                        onClick={() => setView('side')}
                        className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                          view === 'side' ? 'bg-gold text-espresso shadow-gold' : 'text-cream/75 hover:bg-white/10 hover:text-cream'
                        }`}
                      >
                        Tampak Samping
                      </button>
                      <button
                        type="button"
                        role="tab"
                        aria-selected={view === '3d'}
                        onClick={() => setView('3d')}
                        className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                          view === '3d' ? 'bg-gold text-espresso shadow-gold' : 'text-cream/75 hover:bg-white/10 hover:text-cream'
                        }`}
                      >
                        Tampak 3D
                      </button>
                      {type === 'lemari' && (
                        <button
                          type="button"
                          role="tab"
                          aria-selected={view === 'inside'}
                          onClick={() => setView('inside')}
                          className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                            view === 'inside' ? 'bg-gold text-espresso shadow-gold' : 'text-cream/75 hover:bg-white/10 hover:text-cream'
                          }`}
                        >
                          Tata Dalam
                        </button>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => setShowScale((v) => !v)}
                      aria-pressed={showScale}
                      className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                        showScale ? 'border-gold/50 bg-gold/20 text-gold-light' : 'border-white/20 bg-white/5 text-cream/70 hover:border-gold/40'
                      }`}
                      title="Tampilkan pembanding tinggi manusia 170 cm"
                    >
                      <User size={13} /> 170cm
                    </button>
                  </div>

                  {view === '3d' ? (
                    <div className="p-3">
                      <Furniture3DPreview
                        type={type}
                        dims={dims}
                        opts={opts}
                        finish={finish}
                        sheen={sheen}
                        initialHeight={170}
                      />
                    </div>
                  ) : (
                    <FurniturePreview
                      type={type}
                      dims={dims}
                      opts={opts}
                      finish={finish}
                      sheen={sheen}
                      view={view}
                      showScale={showScale}
                    />
                  )}
                </>
              )}
            </div>

            {/* Saran Singkat dari Koyo */}
            <div className="flex items-start gap-3 border-y border-line bg-gradient-to-r from-cream via-white to-sand/50 px-4 py-3">
              <span className="h-11 w-11 shrink-0 overflow-hidden rounded-full border-2 border-white bg-sand shadow-soft">
                <Koyo face mood="excited" tracking={false} className="h-full w-full" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-teak">
                  <Sparkles size={11} className="text-gold" /> Kata Koyo
                </p>
                <AnimatePresence mode="wait">
                  <motion.p
                    key={koyoTip}
                    initial={{ opacity: 0, y: 3 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -3 }}
                    transition={{ duration: 0.2 }}
                    className="mt-0.5 text-xs leading-relaxed text-bark"
                  >
                    "{koyoTip}"
                  </motion.p>
                </AnimatePresence>
              </div>
            </div>

            {/* Ringkasan & Tombol Aksi */}
            <div className="space-y-3 p-5 text-[14.5px]">
              <div>
                <span className="inline-block rounded-full bg-sand px-2.5 py-0.5 text-[10.5px] font-bold uppercase tracking-wider text-teak">
                  {spec.categoryLabel}
                </span>
                <p className="font-heading mt-1 text-xl font-bold text-bark">{spec.title}</p>
                <p className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-teak">
                  <Ruler size={14} /> {spec.size}
                </p>
              </div>

              <div className="space-y-1 text-sm text-muted">
                <p>
                  <span className="font-semibold text-bark">Finishing:</span> {spec.finish}
                </p>
                <p>
                  <span className="font-semibold text-bark">Detail:</span> {spec.options}
                </p>
              </div>
              <div className="space-y-2.5 rounded-xl border border-gold/35 bg-cream/75 p-3.5">
                <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-teak">
                  <Calculator size={13} className="text-gold-dark" /> Simulasi Estimasi Harga &amp; Produksi (AI/DS)
                </p>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <label className="space-y-1">
                    <span className="font-semibold text-bark">Bahan Kayu</span>
                    <select
                      className="field !py-1.5 text-xs"
                      value={estInput.bahan_kayu}
                      onChange={(e) => setEstInput((p) => ({ ...p, bahan_kayu: e.target.value }))}
                    >
                      <option value="Kayu Jati Jepara">Kayu Jati Jepara</option>
                      <option value="Kayu Jati Lokal">Kayu Jati Lokal</option>
                      <option value="Kayu Mahoni">Kayu Mahoni</option>
                    </select>
                  </label>

                  <label className="space-y-1">
                    <span className="font-semibold text-bark">Lokasi Kirim</span>
                    <select
                      className="field !py-1.5 text-xs"
                      value={estInput.lokasi_pengiriman}
                      onChange={(e) => setEstInput((p) => ({ ...p, lokasi_pengiriman: e.target.value }))}
                    >
                      <option value="Dalam Kota Jambi">Dalam Kota Jambi</option>
                      <option value="Luar Kota Jambi">Luar Kota Jambi</option>
                    </select>
                  </label>

                  <label className="space-y-1">
                    <span className="font-semibold text-bark">Konstruksi</span>
                    <select
                      className="field !py-1.5 text-xs"
                      value={estInput.sistem_konstruksi}
                      onChange={(e) => setEstInput((p) => ({ ...p, sistem_konstruksi: e.target.value }))}
                    >
                      <option value="Paten (Lem & Baut)">Paten (Lem &amp; Baut)</option>
                      <option value="Knock-Down (Bongkar Pasang)">Knock-Down (Bongkar Pasang)</option>
                    </select>
                  </label>

                  <label className="space-y-1">
                    <span className="font-semibold text-bark">Penempatan</span>
                    <select
                      className="field !py-1.5 text-xs"
                      value={estInput.penempatan_ruangan}
                      onChange={(e) => setEstInput((p) => ({ ...p, penempatan_ruangan: e.target.value }))}
                    >
                      <option value="Lantai 1">Lantai 1</option>
                      <option value="Lantai 2">Lantai 2</option>
                    </select>
                  </label>
                </div>

                {estInput.lokasi_pengiriman === 'Luar Kota Jambi' && (
                  <p className="rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-[11px] text-amber-900">
                    Saran pengiriman <strong>Luar Kota Jambi</strong>: pertimbangkan opsi konstruksi <strong>Knock-Down</strong> agar lebih aman dan hemat ongkir.
                  </p>
                )}

                <button
                  type="button"
                  onClick={handleEstimate}
                  disabled={estimating}
                  className="btn-gold !min-h-[38px] w-full text-xs disabled:opacity-60"
                >
                  {estimating ? (
                    <>
                      <LogoLoader size={14} tone="ink" /> Menghitung estimasi...
                    </>
                  ) : (
                    <>
                      <Calculator size={14} /> Hitung Estimasi Harga &amp; Waktu
                    </>
                  )}
                </button>

                {estimateError && (
                  <p className="rounded-lg bg-red-50 px-2.5 py-1.5 text-xs font-medium text-red-700">
                    {estimateError}
                  </p>
                )}

                {estimateResult && (() => {
                  const pred = estimateResult.prediction || estimateResult;
                  const disclaimer =
                    estimateResult.disclaimer ||
                    pred.disclaimer ||
                    'Angka di atas merupakan estimasi awal model Data Science. Harga final tetap mengikuti kesepakatan dengan pemilik toko.';
                  return (
                    <div className="space-y-1.5 rounded-xl border border-gold/40 bg-white p-3 text-xs">
                      <div className="flex justify-between gap-2">
                        <span className="text-muted">Harga Satuan:</span>
                        <strong className="text-espresso">
                          {formatRupiah(pred.estimasi_harga_satuan_idr || 0)}
                        </strong>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="text-muted">Total Estimasi:</span>
                        <strong className="text-teak">
                          {formatRupiah(pred.estimasi_total_harga_idr || 0)}
                        </strong>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="text-muted">Rentang Total:</span>
                        <span className="font-semibold text-bark">
                          {formatEstimateRange(pred.rentang_total_harga_idr, true)}
                        </span>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="text-muted">Lama Produksi:</span>
                        <strong className="text-espresso">
                          {pred.estimasi_lama_produksi_hari ?? '-'} hari
                        </strong>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="text-muted">Rentang Produksi:</span>
                        <span className="font-semibold text-bark">
                          {formatEstimateRange(pred.rentang_lama_produksi_hari, false)}
                        </span>
                      </div>
                      {pred.customer_tier && (
                        <div className="flex justify-between gap-2">
                          <span className="text-muted">Customer Tier:</span>
                          <span className="font-semibold text-teak">{pred.customer_tier}</span>
                        </div>
                      )}
                      {pred.rekomendasi_konstruksi && (
                        <p className="rounded-lg bg-sand/70 px-2 py-1 text-[11px] text-bark">
                          <strong>Rekomendasi Konstruksi:</strong> {pred.rekomendasi_konstruksi}
                        </p>
                      )}
                      <p className="border-t border-line pt-1.5 text-[11px] leading-relaxed text-muted">
                        {disclaimer}
                      </p>
                    </div>
                  );
                })()}
              </div>
              <p className="rounded-xl bg-cream px-3 py-2 text-xs leading-relaxed text-muted">
                Gambar adalah ilustrasi pratinjau replika. Harga akhir, DP/sistem tabung, &amp; jadwal (±2 bulan) disepakati bersama Pak Nanang lewat WhatsApp.
              </p>

              {isOwner ? (
                <div className="rounded-xl border border-gold/40 bg-espresso p-4 text-cream">
                  <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-gold-light">
                    <Crown size={13} className="text-gold" /> Mode Pratinjau Owner
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-cream/80">
                    Akun Owner hanya melihat pratinjau replika dan tidak dapat mengajukan pesanan.
                  </p>
                  <Link to="/admin" className="btn-gold mt-3 !min-h-[40px] w-full text-xs">
                    Buka Dashboard Owner
                  </Link>
                </div>
              ) : (
                <div className="space-y-2 pt-1">
                  <button type="submit" disabled={submitting} className="btn-primary btn-shimmer w-full disabled:opacity-65">
                    {submitting ? (
                      <>
                        <LogoLoader size={18} /> Mengirim rancangan...
                      </>
                    ) : (
                      <>
                        <MessageCircle size={18} /> Ajukan Pesanan Custom
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={askKoyoAboutDesign}
                    className="btn-soft !min-h-[42px] w-full text-sm"
                  >
                    <Sparkles size={15} className="text-gold" /> Diskusikan Desain Ini ke Koyo
                  </button>
                </div>
              )}
            </div>
          </div>
        </aside>
      </form>
    </div>
  );
}