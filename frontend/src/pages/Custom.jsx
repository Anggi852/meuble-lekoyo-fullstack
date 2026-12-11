import Furniture3DPreview from '../components/Furniture3DPreview';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { toast } from 'sonner';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Armchair,
  ArrowLeft,
  ArrowRight,
  Check,
  ClipboardList,
  Crown,
  ImagePlus,
  MapPin,
  Pencil,
  RotateCcw,
  Ruler,
  Upload,
  X,
  Calculator
} from 'lucide-react';
import LogoLoader from '../components/LogoLoader';
import WoodRuler from '../components/WoodRuler';
import FurniturePreview from '../components/FurniturePreview';
import CategoryIcon from '../components/CategoryIcon';
import { useApp } from '../context/AppContext';
import { buildCustomWhatsAppLink } from '../services/whatsapp';
import { api, extractApiError } from '../services/api';
import { formatRupiah } from '../utils/format';
import { ID_PHONE_REGEX, normalizePhone } from '../utils/phone';
import {
  CUSTOM_TYPE_KEYS,
  FINISHES,
  MIN_DAYS,
  TYPES,
  defaultsFor,
  describeSpec,
  minDate,
  dimsFor,
  clampDims,
} from '../data/custom';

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
  // Label selalu satu baris (dipotong "…" bila sempit) agar kotak isian berdampingan tetap sejajar.
  <label htmlFor={htmlFor} title={typeof children === 'string' ? children : undefined} className="mb-1.5 block truncate whitespace-nowrap text-[15px] font-medium text-bark">
    {children}
  </label>
);

const Err = ({ e }) =>
  e ? (
    <p className="mt-1.5 text-sm font-medium text-red-600" role="alert">
      {e.message}
    </p>
  ) : null;

// Lima langkah merancang, ditampilkan satu per satu.
// Rel warna di tepi pratinjau: bulatan warna saja; namanya muncul selama kursor di atasnya
// (fokus keyboard juga), atau sebentar setelah diketuk di layar sentuh, lalu hilang lagi.
function ColorRail({ side, label, items, value, onPick }) {
  const [peek, setPeek] = useState(null);
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  const hide = (key) => setPeek((p) => (p === key ? null : p));
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={`absolute top-[45%] z-10 flex -translate-y-1/2 flex-col gap-1.5 sm:top-1/2 sm:gap-2 ${side === 'right' ? 'right-3 items-end sm:right-4' : 'left-3 items-start sm:left-4'}`}
    >
      {items.map((it) => {
        const active = value === it.key;
        const open = peek === it.key;
        return (
          <button
            key={it.key}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={it.label}
            onClick={(e) => {
              onPick(it.key);
              if (e.nativeEvent.pointerType && e.nativeEvent.pointerType !== 'mouse') {
                setPeek(it.key);
                clearTimeout(timer.current);
                timer.current = setTimeout(() => hide(it.key), 1200);
              }
            }}
            onPointerEnter={(e) => e.pointerType === 'mouse' && setPeek(it.key)}
            onPointerLeave={(e) => e.pointerType === 'mouse' && hide(it.key)}
            onFocus={(e) => e.currentTarget.matches(':focus-visible') && setPeek(it.key)}
            onBlur={() => hide(it.key)}
            // Saat tertutup hanya bulatan warna di atas latar tembus pandang; latar putih baru muncul
            // saat nama warna ditampilkan (agar teksnya terbaca).
            className={`flex h-8 items-center overflow-hidden rounded-full border p-[3px] transition-[max-width,background-color,border-color] duration-300 ease-out motion-reduce:transition-none sm:h-9 ${
              side === 'right' ? 'flex-row-reverse' : ''
            } ${open ? 'bg-white/85 backdrop-blur-sm' : 'bg-transparent'} ${
              active ? 'border-[#1B130D]/80' : open ? 'border-[#1B130D]/15' : 'border-transparent'
            }`}
            style={{ maxWidth: open ? 200 : 40 }}
          >
            <span
              className="h-6 w-6 shrink-0 rounded-full border border-white/70 shadow-[0_2px_6px_rgba(27,19,13,0.28)] sm:h-7 sm:w-7"
              style={{ background: it.swatch }}
            />
            <span
              className={`whitespace-nowrap px-2.5 text-[12.5px] font-medium text-[#1B130D] transition-opacity duration-200 ${open ? 'opacity-100' : 'opacity-0'}`}
            >
              {it.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}

const STEPS = [
  { short: 'Jenis Furnitur', label: 'Jenis furnitur', title: 'Pilih jenis furnitur' },
  { short: 'Ukuran & Desain', label: 'Ukuran & desain', title: 'Ukuran & desain' },
  { short: 'Catatan & Harga', label: 'Catatan & harga', title: 'Catatan & simulasi harga' },
  { short: 'Pesanan', label: 'Data pesanan', title: 'Data pemesanan & pengiriman' },
];
// Alat di ujung meteran langkah: pilih jenis, ukur, gambar detail, isi data pesanan.
const STEP_ICONS = [Armchair, Ruler, Pencil, ClipboardList];
// Ikon untuk jenis yang namanya tidak dikenali komponen ikon kategori.
const TYPE_ICON = { mimbar: 'Meja' };

// Isi tab pemilih jenis. Item "Custom" seperti Meja Kasir & Gazebo memakai contoh siap pakai
// dari jenis Bebas Request (preset), jadi pratinjaunya langsung sesuai.
const TYPE_GROUPS = [
  { name: 'Satuan', short: 'Satuan', items: [
    { type: 'kursi', label: 'Kursi' },
    { type: 'meja', label: 'Meja' },
    { type: 'sofa', label: 'Sofa' },
    { type: 'lemari', label: 'Lemari' },
    { type: 'kamar', label: 'Tempat Tidur' },
    { type: 'cermin', label: 'Cermin' },
    { type: 'buffet', label: 'Buffet' },
  ] },
  { name: 'Paket Set', short: 'Paket Set', items: [
    { type: 'set_tamu', label: 'Ruang Tamu Set' },
    { type: 'set_makan', label: 'Meja Makan Set' },
    { type: 'set_kamar', label: 'Kamar Set' },
  ] },
  { name: 'Custom', short: 'Custom', items: [
    { type: 'kitchen', label: 'Kitchen Set' },
    { type: 'partisi', label: 'Pintu' },
    { type: 'lainnya', preset: 'Meja Kasir / Bar Kafe', label: 'Meja Kasir' },
    { type: 'lainnya', preset: 'Gazebo Taman Jati', label: 'Gazebo' },
    { type: 'lainnya', preset: 'Rak Buku / Display Tinggi', label: 'Rak Buku' },
    { type: 'lainnya', preset: 'Dipan Tingkat Jati', label: 'Dipan' },
    { type: 'lainnya', preset: 'Tangga & Railing Jati', label: 'Tangga' },
  ] },
];
const groupOfType = (k) => {
  if (k === 'lainnya' || k === 'sketsa') return 2;
  const i = TYPE_GROUPS.findIndex((g) => g.items.some((it) => it.type === k));
  return i < 0 ? 0 : i;
};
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
    const startOpts = {
      ...def.opts,
      ...(key === 'lainnya' ? { jenisBebas: item.name } : {}),
      ...(item.preset?.opts || {}),
    };
    const startDims = { ...def.dims, ...(item.preset?.dims || {}) };
    return {
      type: key,
      dims: key === 'lainnya' ? clampDims(dimsFor(key, startOpts), startDims) : startDims,
      opts: startOpts,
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

// Kategori yang dikenal model prediksi tim Data Science (GET /api/v1/model-info → valid_categories).
// Jenis yang tidak ada di data latih dipetakan ke kategori terdekat; selain itu ditolak (422).
const ESTIMATE_CATEGORY = {
  kursi: 'Kursi Tamu',
  sofa: 'Kursi Tamu',
  set_tamu: 'Kursi Tamu',
  set_makan: 'Meja Makan',
  lemari: 'Lemari Pakaian',
  kamar: 'Kamar Set',
  set_kamar: 'Kamar Set',
  buffet: 'Lemari Hias & Bufet',
  partisi: 'Bangunan Kayu',
  kitchen: 'Custom / Nempa',
  cermin: 'Custom / Nempa',
  mimbar: 'Custom / Nempa',
};

function estimateCategory(type, opts) {
  if (type === 'meja') {
    if (opts?.versi === 'Meja Makan') return 'Meja Makan';
    if (opts?.versi === 'Meja Belajar / Kerja') return 'Meja Kerja & Kantor';
    if (opts?.versi === 'Meja Tamu') return 'Kursi Tamu';
    return 'Custom / Nempa';
  }
  if (type === 'lainnya') {
    const s = String(opts?.jenisBebas || '').toLowerCase();
    if (/(gazebo|saung|pendopo|bale|tangga|railing|pintu|kusen|partisi)/.test(s)) return 'Bangunan Kayu';
    if (/(tingkat|susun|dipan|ranjang)/.test(s)) return 'Kamar Set';
    if (/(rak|buku|display|bufet|buffet)/.test(s)) return 'Lemari Hias & Bufet';
    if (/(teras|taman|outdoor)/.test(s)) return 'Kursi Teras';
    return 'Custom / Nempa';
  }
  return ESTIMATE_CATEGORY[type] || 'Custom / Nempa';
}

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
  const { addOrder, user, isOwner, profile } = useApp();
  const location = useLocation();
  const init = useMemo(() => resolveInitialState(location.state), [location.state]);

  const [type, setType] = useState(init.type);
  const [dims, setDims] = useState(init.dims);
  const [opts, setOpts] = useState(init.opts);
  const [finish, setFinish] = useState(init.finish);
  const [sheen, setSheen] = useState('doff');
  const [, setActivePreset] = useState(init.activePreset);
  const [view, setView] = useState('front');
  const [showScale, setShowScale] = useState(true);
  const [typeGroup, setTypeGroup] = useState(() => groupOfType(init.type));
  // Studio mengisi tepat sisa jendela di bawah navbar (laptop), diukur langsung dari jendela
  // agar tidak tersisa ruang kosong di bawah pada zoom/ukuran jendela apa pun.
  const [studioH, setStudioH] = useState(() => (typeof window === 'undefined' ? 0 : window.innerHeight - 72));
  useEffect(() => {
    const header = document.querySelector('header');
    const measure = () => {
      const hh = header ? Math.round(header.getBoundingClientRect().height) : 0;
      setStudioH(Math.max(0, Math.round(window.visualViewport?.height || window.innerHeight) - hh));
    };
    measure();
    const ro = header && typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    if (ro) ro.observe(header);
    window.addEventListener('resize', measure);
    window.visualViewport?.addEventListener('resize', measure);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', measure);
      window.visualViewport?.removeEventListener('resize', measure);
    };
  }, []);
  const [step, setStep] = useState(0);
  const [personHeight, setPersonHeight] = useState(170);
  // 3D baru dibuat saat pertama kali dibuka (berat), lalu dipertahankan.
  const [has3D, setHas3D] = useState(false);
  const [ready3D, setReady3D] = useState(false);
  const open3D = () => {
    setView('3d');
    // Biarkan tombol & tanda "memuat" tampil dulu, baru bangun 3D di bingkai berikutnya.
    if (!has3D) window.setTimeout(() => setHas3D(true), 60);
  };

  // Siapkan 3D diam-diam di latar belakang saat pengunjung sedang diam (tidak mengklik, mengetik,
  // atau menggulir), supaya saat tombol "3D" ditekan ruangnya sudah siap.
  useEffect(() => {
    if (has3D) return undefined;
    let lastInput = performance.now();
    let timer = 0;
    let idleId = 0;
    const QUIET_MS = 1200;
    const markInput = () => {
      lastInput = performance.now();
    };
    const events = ['pointerdown', 'keydown', 'wheel', 'touchstart', 'scroll'];
    events.forEach((ev) => window.addEventListener(ev, markInput, { passive: true, capture: true }));
    const attempt = () => {
      const quietFor = performance.now() - lastInput;
      if (quietFor < QUIET_MS) {
        timer = window.setTimeout(attempt, QUIET_MS - quietFor + 50);
        return;
      }
      setHas3D(true);
    };
    timer = window.setTimeout(() => {
      if ('requestIdleCallback' in window) idleId = window.requestIdleCallback(attempt, { timeout: 4000 });
      else attempt();
    }, 1800);
    return () => {
      window.clearTimeout(timer);
      if (idleId && 'cancelIdleCallback' in window) window.cancelIdleCallback(idleId);
      events.forEach((ev) => window.removeEventListener(ev, markInput, { capture: true }));
    };
  }, [has3D]);
  const stepPanelRef = useRef(null);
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

  const pickType = (k) => {
  setType(k);
  const d = defaultsFor(k);
  setDims(d.dims);
  setOpts(d.opts);
  setActivePreset('');
  setView((prev) => (prev === '3d' ? '3d' : 'front'));
};


  // Pilih item di pemilih jenis; item dengan preset langsung memakai contoh tersebut.
  const presetOf = (it) => (it.preset ? (TYPES[it.type]?.presets || []).find((p) => p.name === it.preset) : null);
  const pickItem = (it) => {
    const preset = presetOf(it);
    if (!preset) {
      pickType(it.type);
      return;
    }
    const d = defaultsFor(it.type);
    setType(it.type);
    setDims({ ...d.dims, ...preset.dims });
    setOpts({ ...d.opts, ...preset.opts });
    setActivePreset(preset.name);
  };
  const isItemActive = (it) => {
    if (it.type !== type) return false;
    const preset = presetOf(it);
    return preset ? opts.jenisBebas === preset.opts?.jenisBebas : true;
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
        kategori_produk: estimateCategory(type, opts),
        nama_produk: spec.title || t.name,
        jenis_pesanan: estInput.jenis_pesanan,
        bahan_kayu: estInput.bahan_kayu,
        // keterangan dalam kurung (mis. tinggi dudukan) tidak dikirim ke model prediksi, hanya ukurannya
        dimensi: (spec.size || '').replace(/\s*\([^)]*\)/g, '').trim() || '200 x 100 cm',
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
  
  const goStep = (n) => {
    setStep(Math.max(0, Math.min(STEPS.length - 1, n)));
    window.requestAnimationFrame(() => {
      const el = stepPanelRef.current;
      if (!el) return;
      // Laptop: panel kanan punya gulir sendiri, kembalikan ke atas.
      const scroller = el.querySelector('[data-step-scroll]');
      if (scroller) scroller.scrollTop = 0;
      // HP: naik ke awal panel langkah agar isi langkah baru langsung terlihat.
      const top = el.getBoundingClientRect().top + window.scrollY - 70;
      if (window.innerWidth < 1024 && window.scrollY > top) window.scrollTo({ top, behavior: 'smooth' });
    });
  };

  // Validasi gagal saat kirim: buka langkah tempat isian yang salah.
  const onInvalid = (errs) => {
    const keys = Object.keys(errs);
    if (keys.length > 0 && keys.every((k) => k === 'note' || k === 'quantity')) goStep(2);
    else goStep(3);
    toast.error('Periksa kembali isian yang ditandai merah.');
  };

  // Enter di kolom isian langkah 1–4 jangan langsung mengirim pesanan.
  const onFormKeyDown = (e) => {
    if (e.key === 'Enter' && step < STEPS.length - 1 && e.target.tagName === 'INPUT') e.preventDefault();
  };

  const swatchOpts = t.opts.filter((o) => o.kind === 'swatch' && (!o.showIf || o.showIf(opts)));
  const designOpts = t.opts.filter((o) => o.kind !== 'swatch' && o.section !== 'ukuran' && (!o.showIf || o.showIf(opts)));
  // Slider ukuran yang punya syarat (elemen ke-6, mis. tinggi kitchen set hanya bila ada kabinet atas).
  const visibleDims = dimsFor(type, opts).filter(([, , , , , showIf]) => !showIf || showIf(opts));
  // Pilihan ukuran berupa pilihan tetap (mis. ukuran kasur) tampil di bagian Ukuran bersama slider.
  const sizeOpts = t.opts.filter((o) => o.section === 'ukuran' && (!o.showIf || o.showIf(opts)));
  const estimatePred = estimateResult ? estimateResult.prediction || estimateResult : null;

  const chip = (active) =>
    `rounded-md border px-3.5 py-2 text-sm font-medium transition duration-200 hover:-translate-y-px active:translate-y-0 active:scale-[0.97] motion-reduce:transform-none ${
      active
        ? 'border-[#1B130D] bg-[#1B130D] text-white'
        : 'border-[#1B130D]/15 bg-white text-[#1B130D] hover:border-[#1B130D]/45'
    }`;

  const renderStep = () => {
    switch (step) {
      case 0: {
        const group = TYPE_GROUPS[typeGroup] || TYPE_GROUPS[0];
        return (
          <div className="space-y-6">
            <div className="grid grid-cols-3 border border-[#1B130D]/15 bg-white p-1" role="tablist" aria-label="Kelompok furnitur">
              {TYPE_GROUPS.map((g, i) => (
                <button
                  key={g.name}
                  type="button"
                  role="tab"
                  aria-selected={typeGroup === i}
                  onClick={() => setTypeGroup(i)}
                  className={`relative px-1.5 py-2.5 text-[13px] font-medium leading-tight transition-colors duration-200 ${
                    typeGroup === i ? 'text-white' : 'text-[#1B130D] hover:bg-[#1B130D]/[0.06]'
                  }`}
                >
                  {typeGroup === i && (
                    <motion.span layoutId="lk-group-pill" className="absolute inset-0 bg-[#1B130D]" transition={{ type: 'spring', stiffness: 520, damping: 40 }} />
                  )}
                  <span className="relative">{g.short}</span>
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {group.items.map((it) => {
                const active = isItemActive(it);
                return (
                  <button
                    key={`${it.type}-${it.label}`}
                    type="button"
                    onClick={() => pickItem(it)}
                    aria-pressed={active}
                    className={`group relative flex min-h-[64px] items-center gap-3 border bg-white py-3 pl-4 pr-8 text-left transition duration-300 ease-out hover:-translate-y-0.5 hover:shadow-[0_12px_26px_-18px_rgba(27,19,13,0.55)] active:translate-y-0 active:scale-[0.985] motion-reduce:transform-none ${
                      active ? 'border-[#1B130D] ring-1 ring-[#1B130D]' : 'border-[#1B130D]/12 hover:border-[#1B130D]/40'
                    }`}
                  >
                    <CategoryIcon
                      name={TYPE_ICON[it.type] || it.label}
                      className="h-7 w-7 shrink-0 text-[#1B130D] transition-transform duration-300 ease-out group-hover:-rotate-3 group-hover:scale-110 motion-reduce:transform-none"
                    />
                    <span className="text-[14.5px] font-medium leading-snug text-[#1B130D]">{it.label}</span>
                    {active && (
                      <motion.span
                        initial={{ scale: 0, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ type: 'spring', stiffness: 520, damping: 40 }}
                        className="absolute right-2.5 top-2.5 grid h-5 w-5 place-items-center rounded-full bg-[#1B130D] text-white"
                      >
                        <Check size={12} strokeWidth={3} />
                      </motion.span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Kirim sketsa: tombol tersendiri, bukan kartu jenis */}
            <button
              type="button"
              onClick={() => pickType('sketsa')}
              aria-pressed={type === 'sketsa'}
              className={`flex w-full items-center justify-center gap-2.5 border border-dashed px-4 py-3.5 text-sm font-medium transition duration-300 hover:-translate-y-0.5 hover:shadow-[0_12px_26px_-18px_rgba(27,19,13,0.55)] active:translate-y-0 active:scale-[0.985] motion-reduce:transform-none ${
                type === 'sketsa'
                  ? 'border-[#1B130D] bg-[#1B130D] text-white'
                  : 'border-[#1B130D]/35 bg-transparent text-[#1B130D] hover:border-[#1B130D] hover:bg-white'
              }`}
            >
              <Upload size={17} strokeWidth={1.6} /> Kirim sketsa sendiri
            </button>

          </div>
        );
      }

      case 1:
        return (
          <div className="space-y-6">
            {(visibleDims.length > 0 || sizeOpts.length > 0) && (
            <div className="space-y-5 border-t border-[#1B130D]/10 pt-6 first:border-t-0 first:pt-0">
              <p className="text-sm font-semibold text-[#1B130D]">Ukuran (cm)</p>
            {sizeOpts.map((o) => (
              <div key={o.key}>
                <p className="mb-2 text-sm font-medium text-[#1B130D]">{o.label}</p>
                <div className="flex flex-wrap gap-2">
                  {o.choices.map((c) => (
                    <button
                      key={c}
                      type="button"
                      aria-pressed={opts[o.key] === c}
                      onClick={() => {
                        setActivePreset('');
                        setOpts((prev) => ({ ...prev, [o.key]: c }));
                      }}
                      className={chip(opts[o.key] === c)}
                    >
                      {c}
                      {o.suffix ?? ''}
                    </button>
                  ))}
                </div>
              </div>
            ))}
            {visibleDims.map(([k, label, min, max]) => (
              <div key={k} className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1.5 sm:grid-cols-[110px_1fr_auto] lg:grid-cols-[1fr_auto]">
                <label htmlFor={`d-${k}`} className="text-sm font-medium text-[#1B130D]">
                  {label}
                </label>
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
                  className="order-3 col-span-2 w-full cursor-pointer accent-[#3B2617] sm:order-none sm:col-span-1 lg:order-3 lg:col-span-2"
                />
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
                    className="w-20 border border-[#1B130D]/15 bg-white px-2 py-1.5 text-center text-sm font-medium focus:border-[#6E3F22] focus:outline-none"
                  />
                  <span className="text-xs text-[#6B5E52]">cm</span>
                </span>
              </div>
            ))}
            </div>
            )}

            {designOpts.length > 0 && (
              <div className="space-y-5 border-t border-[#1B130D]/10 pt-6 first:border-t-0 first:pt-0">
                <p className="text-sm font-semibold text-[#1B130D]">Detail desain</p>
            {designOpts.map((o) => {
              if (o.kind === 'text') {
                return (
                  <div key={o.key}>
                    <label htmlFor={`opt-${o.key}`} className="mb-1.5 block text-sm font-semibold text-[#1B130D]">
                      {o.label}
                    </label>
                    <input
                      id={`opt-${o.key}`}
                      type="text"
                      value={opts[o.key] ?? ''}
                      onChange={(e) => {
                        setActivePreset('');
                        const nextOpts = { ...opts, [o.key]: e.target.value };
                        setOpts((prev) => ({ ...prev, [o.key]: e.target.value }));
                        // mis. permintaan berubah jadi gazebo: ukuran ikut batas gazebo
                        setDims((prev) => clampDims(dimsFor(type, nextOpts), prev));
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
                    className="flex cursor-pointer items-center justify-between gap-4 border border-[#1B130D]/12 bg-white px-4 py-3 text-sm text-[#1B130D] transition duration-300 hover:border-[#1B130D]/40 hover:-translate-y-0.5 hover:shadow-[0_12px_26px_-18px_rgba(27,19,13,0.55)] active:translate-y-0 active:scale-[0.985] motion-reduce:transform-none"
                  >
                    <span>{o.label}</span>
                    <input
                      type="checkbox"
                      checked={Boolean(opts[o.key])}
                      onChange={(e) => {
                        setActivePreset('');
                        setOpts((prev) => ({ ...prev, [o.key]: e.target.checked }));
                      }}
                      className="h-5 w-5 shrink-0 cursor-pointer accent-[#3B2617]"
                    />
                  </label>
                );
              }
              return (
                <div key={o.key}>
                  <p className="mb-2 text-sm font-semibold text-[#1B130D]">{o.label}</p>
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
                          className={chip(active)}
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
            )}
          </div>
        );

      case 2:
        return (
          <div className="space-y-5">
            {!isOwner && (
              <div className="space-y-4">
                <div>
                  <Label htmlFor="note">Catatan tambahan (opsional)</Label>
                  <textarea
                    id="note"
                    rows={2}
                    className="field"
                    placeholder="Contoh: posisi kompor/wastafel sebelah kanan, minta ukiran kaligrafi, atau request sekat khusus..."
                    {...register('note')}
                  />
                  <Err e={errors.note} />
                </div>

                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <p className="text-sm font-semibold text-[#1B130D]">Unggah sketsa / foto referensi (opsional, maks. 3)</p>
                    {photos.length > 0 && <span className="text-xs font-semibold text-[#6B5E52]">{photos.length}/3</span>}
                  </div>
                  {photos.length > 0 && (
                    <div className="mb-3 grid grid-cols-3 gap-2.5">
                      {photos.map((ph) => (
                        <div key={ph.id} className="relative overflow-hidden border border-[#1B130D]/12 bg-[#F4EFE7]">
                          <img src={ph.url} alt={ph.name} className="aspect-square w-full object-cover" />
                          <button
                            type="button"
                            onClick={() => removePhoto(ph.id)}
                            aria-label={`Hapus ${ph.name}`}
                            className="absolute right-1.5 top-1.5 grid h-7 w-7 place-items-center rounded-full bg-black/70 text-white hover:bg-red-600"
                          >
                            <X size={14} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                  {photos.length < 3 && (
                    <label className="flex cursor-pointer flex-col items-center justify-center gap-1 border border-dashed border-[#1B130D]/25 bg-white/60 py-5 text-center text-sm text-[#6B5E52] transition hover:border-[#6E3F22] hover:text-[#6E3F22]">
                      <span className="inline-flex items-center gap-2 font-medium text-[#1B130D]">
                        <ImagePlus size={17} /> Pilih sketsa atau foto ide
                      </span>
                      <span className="text-xs">JPG atau PNG, maksimal 8 MB per gambar</span>
                      <input type="file" accept="image/*" multiple className="sr-only" onChange={onPhotos} />
                    </label>
                  )}
                </div>
              </div>
            )}

            <div>
              <Label htmlFor="quantity">Jumlah unit</Label>
              <input id="quantity" type="number" min={1} className="field max-w-[10rem]" {...register('quantity')} />
              <Err e={errors.quantity} />
            </div>

            {/* Simulasi estimasi harga & lama produksi */}
            <div className="space-y-2.5 border border-[#1B130D]/10 bg-[#FAF6F0] p-4">
              <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#8A6A2F]">
                <Calculator size={13} /> Simulasi estimasi harga &amp; produksi
              </p>
              <div className="grid grid-cols-2 gap-2 text-xs">
                {[
                  ['bahan_kayu', 'Bahan kayu', ['Kayu Jati Jepara', 'Kayu Jati Lokal', 'Kayu Mahoni']],
                  ['lokasi_pengiriman', 'Lokasi kirim', ['Dalam Kota Jambi', 'Luar Kota Jambi']],
                  ['sistem_konstruksi', 'Konstruksi', ['Paten (Lem & Baut)', 'Knock-Down (Bongkar Pasang)']],
                  ['penempatan_ruangan', 'Penempatan', ['Lantai 1', 'Lantai 2']],
                ].map(([key, label, choices]) => (
                  <label key={key} className="space-y-1">
                    <span className="font-semibold text-bark">{label}</span>
                    <select
                      className="field !py-1.5 text-xs"
                      value={estInput[key]}
                      onChange={(e) => setEstInput((p) => ({ ...p, [key]: e.target.value }))}
                    >
                      {choices.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </label>
                ))}
              </div>
              {estInput.lokasi_pengiriman === 'Luar Kota Jambi' && (
                <p className="border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-[11px] text-amber-900">
                  Saran untuk pengiriman <strong>luar kota Jambi</strong>: pertimbangkan konstruksi <strong>Knock-Down</strong> agar lebih aman dan hemat ongkir.
                </p>
              )}
              <button type="button" onClick={handleEstimate} disabled={estimating} className="btn-outline !min-h-[38px] w-full text-xs disabled:opacity-60">
                {estimating ? (
                  <>
                    <LogoLoader size={14} tone="ink" /> Menghitung estimasi...
                  </>
                ) : (
                  <>
                    <Calculator size={14} /> Hitung estimasi harga &amp; waktu
                  </>
                )}
              </button>
              {estimateError && <p className="bg-red-50 px-2.5 py-1.5 text-xs font-medium text-red-700">{estimateError}</p>}
              {estimatePred && (
                <div className="space-y-1.5 border border-[#1B130D]/10 bg-white p-3 text-xs">
                  {[
                    ['Harga satuan', formatRupiah(estimatePred.estimasi_harga_satuan_idr || 0)],
                    ['Total estimasi', formatRupiah(estimatePred.estimasi_total_harga_idr || 0)],
                    ['Rentang total', formatEstimateRange(estimatePred.rentang_total_harga_idr, true)],
                    ['Lama produksi', `${estimatePred.estimasi_lama_produksi_hari ?? '-'} hari`],
                    ['Rentang produksi', formatEstimateRange(estimatePred.rentang_lama_produksi_hari, false)],
                    ...(estimatePred.customer_tier ? [['Customer tier', estimatePred.customer_tier]] : []),
                  ].map(([k, v]) => (
                    <div key={k} className="flex justify-between gap-2">
                      <span className="text-muted">{k}</span>
                      <strong className="text-espresso">{v}</strong>
                    </div>
                  ))}
                  {estimatePred.rekomendasi_konstruksi && (
                    <p className="bg-sand/70 px-2 py-1 text-[11px] text-bark">
                      <strong>Rekomendasi konstruksi:</strong> {estimatePred.rekomendasi_konstruksi}
                    </p>
                  )}
                  <p className="border-t border-line pt-1.5 text-[11px] leading-relaxed text-muted">
                    {estimateResult.disclaimer ||
                      estimatePred.disclaimer ||
                      'Angka di atas merupakan estimasi awal model Data Science. Harga final tetap mengikuti kesepakatan dengan pemilik toko.'}
                  </p>
                </div>
              )}
            </div>

          </div>
        );

      default:
        if (isOwner) {
          return (
            <div className="bg-espresso p-5 text-cream">
              <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-gold-light">
                <Crown size={14} className="text-gold" /> Mode pratinjau owner
              </p>
              <p className="mt-2 text-sm leading-relaxed text-cream/80">
                Akun owner dapat menguji pilihan jenis, warna, ukuran, dan desain, tetapi tidak dapat mengajukan pesanan custom.
              </p>
              <Link to="/admin" className="btn-gold mt-4 inline-flex text-sm">
                <Crown size={15} /> Kelola pesanan di Dashboard Owner
              </Link>
            </div>
          );
        }
        return (
          <div className="space-y-4">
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
                <Label htmlFor="phone">Nomor WhatsApp</Label>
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
                  className="inline-flex items-center gap-1 border border-[#1B130D]/15 bg-white px-2.5 py-1 text-xs font-semibold text-[#6E3F22] transition hover:border-[#6E3F22] disabled:opacity-60"
                >
                  {locating ? <LogoLoader size={13} /> : <MapPin size={13} />}
                  {locating ? 'Mencari GPS...' : coords ? 'Perbarui GPS' : 'Tandai lokasi GPS'}
                </button>
              </div>
              <textarea id="address" rows={2} className="field" placeholder="Contoh: Jl. Sudirman No. 12, Palembang" {...register('address')} />
              {coords && (
                <div className="mt-2 flex items-center justify-between gap-2 border border-sage/30 bg-sage/10 px-3 py-1.5 text-xs text-espresso">
                  <a
                    href={`https://www.google.com/maps?q=${coords.latitude},${coords.longitude}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-teak underline"
                  >
                    <MapPin size={13} /> Titik GPS tersimpan ({coords.latitude}, {coords.longitude})
                  </a>
                  <button type="button" onClick={() => setCoords(null)} aria-label="Hapus titik GPS" className="rounded p-0.5 text-muted hover:text-red-600">
                    <X size={14} />
                  </button>
                </div>
              )}
              <Err e={errors.address} />
            </div>

            <div>
              <div>
                <Label htmlFor="payment">Pembayaran</Label>
                <select id="payment" className="field" {...register('payment')}>
                  <option value="Tunai">Tunai / M-Banking</option>
                  <option value="Tabung">Sistem Tabung</option>
                </select>
              </div>
            </div>
            {watch('payment') === 'Tabung' && (
              <div className="border border-amber-300 bg-amber-50 p-3 text-xs leading-relaxed text-amber-950">
                <p className="font-semibold">Ketentuan Sistem Tabung:</p>
                <ul className="mt-1 list-disc space-y-1 pl-4">
                  <li>Waktu menabung fleksibel tanpa batas tanggal, dan pesanan tetap masuk antrean pengerjaan setelah harga disepakati.</li>
                  <li>Barang baru diantar setelah tabungan <strong>lunas 100%</strong>.</li>
                  <li>Jika barang sudah selesai dibuat sebelum tabungan lunas dan ada pembeli tunai di toko, unit akan diberikan ke pembeli tunai terlebih dahulu—lalu kami buatkan unit baru untuk Anda begitu tabungan lunas.</li>
                </ul>
              </div>
            )}

            <div>
              <Label htmlFor="needBy">Dibutuhkan sebelum (opsional)</Label>
              <input id="needBy" type="date" min={minDate()} className="field" {...register('needBy')} />
              <Err e={errors.needBy} />
              <p className="mt-1.5 text-xs text-muted">Estimasi pengerjaan ±2 bulan. Pesanan mendadak (1 minggu / 1 bulan) belum dapat diterima.</p>
            </div>

            <div>
              <label className="flex cursor-pointer items-start gap-3 border border-[#1B130D]/12 bg-white p-3.5 text-sm leading-relaxed text-bark">
                <input type="checkbox" {...register('agreedToTerms')} className="mt-0.5 h-5 w-5 shrink-0 accent-[#3B2617]" />
                <span>
                  Saya mengisi data dengan benar dan memahami pengajuan custom ini berstatus <strong>Menunggu Konfirmasi WA</strong> (pengerjaan baru dimulai setelah harga akhir &amp; DP disepakati bersama Pak Nanang di WhatsApp).
                </span>
              </label>
              <Err e={errors.agreedToTerms} />
            </div>
          </div>
        );
    }
  };

  const isLast = step === STEPS.length - 1;

  // Tombol pil; penanda gelap "meluncur" ke tombol aktif (pillId sama = satu kelompok).
  const toolBtn = (active, onClick, label, extra = {}, pillId = null) => (
    <button
      type="button"
      onClick={onClick}
      className={`relative whitespace-nowrap rounded-full px-3.5 py-1.5 text-[13px] transition-colors duration-200 ${
        active ? 'text-white' : 'text-[#1B130D]/75 hover:bg-[#1B130D]/[0.07] hover:text-[#1B130D]'
      } ${active && !pillId ? 'bg-[#1B130D]' : ''}`}
      {...extra}
    >
      {active && pillId && (
        <motion.span layoutId={pillId} className="absolute inset-0 rounded-full bg-[#1B130D]" transition={{ type: 'spring', stiffness: 520, damping: 40 }} />
      )}
      <span className="relative">{label}</span>
    </button>
  );

  return (
    <form
      onSubmit={handleSubmit(onSubmit, onInvalid)}
      onKeyDown={onFormKeyDown}
      noValidate
      className="grid bg-[#FBF8F3] lg:h-[max(var(--studio-h),620px)] lg:grid-cols-[minmax(0,65fr)_minmax(0,35fr)]"
      style={{ '--studio-h': `${studioH}px` }}
    >
      {/* KIRI: PANGGUNG PRATINJAU */}
      <div
        className="relative flex min-h-[46vh] flex-col sm:min-h-[60vh] lg:min-h-0"
        // Warna panggung mengikuti dinding & lantai gambar pratinjau agar menyatu tanpa tepi.
        style={{ background: 'linear-gradient(to bottom, #FCF8F1 0%, #F1E7D6 62%, #E6D5BA 100%)' }}
      >
        <div className="relative flex min-h-0 flex-1 items-center justify-center px-4 pb-28 pt-20 sm:px-8 lg:px-10">
          {isSketchOnly ? (
            photos.length > 0 ? (
              <img src={photos[0].url} alt={photos[0].name} className="max-h-full max-w-full object-contain" />
            ) : (
              <div className="flex flex-col items-center text-center text-[#1B130D]/60">
                <Upload size={30} strokeWidth={1.3} />
                <p className="mt-3 text-sm">Unggah sketsa di langkah Detail</p>
              </div>
            )
          ) : view === '3d' ? null : (
            <div
              className="w-full max-w-[min(100%,calc((var(--studio-h,100dvh)-13rem)*1.54))]"
              style={{
                WebkitMaskImage: 'radial-gradient(ellipse 72% 78% at 50% 50%, #000 62%, transparent 100%)',
                maskImage: 'radial-gradient(ellipse 72% 78% at 50% 50%, #000 62%, transparent 100%)',
              }}
            >
              <FurniturePreview type={type} dims={dims} opts={opts} finish={finish} sheen={sheen} view={view} showScale={showScale} personHeight={personHeight} />
            </div>
          )}
        </div>

        {/* Lapisan 3D: dibuat sekali saat pertama dibuka, lalu disimpan (disembunyikan saat 2D) agar
            pindah Depan/Samping/3D tidak membangun ulang ruang 3D yang berat. */}
        {has3D && !isSketchOnly && (
          <div
            className={
              view === '3d'
                ? 'absolute inset-0'
                : ready3D
                  ? 'hidden'
                  : 'pointer-events-none absolute inset-0 opacity-0' // sedang disiapkan di latar belakang
            }
            aria-hidden={view !== '3d'}
          >
            <Furniture3DPreview
              fill
              type={type}
              dims={dims}
              opts={opts}
              finish={finish}
              sheen={sheen}
              personHeight={personHeight}
              showPerson={showScale}
              onReady={() => setReady3D(true)}
            />
          </div>
        )}
        {view === '3d' && !isSketchOnly && !ready3D && (
          <div className="absolute inset-0 z-[5] grid place-items-center bg-[#FBF8F3]/70 backdrop-blur-[2px]">
            <div className="flex flex-col items-center gap-3 text-sm text-[#1B130D]/70">
              <LogoLoader size={34} />
              Memuat 3D…
            </div>
          </div>
        )}

        {/* Atas: pilihan sudut pandang */}
        {!isSketchOnly && (
          <div
            className="absolute left-1/2 top-4 z-10 flex -translate-x-1/2 items-center gap-0.5 rounded-full p-1 border border-[#1B130D]/10 bg-white/95 shadow-[0_8px_24px_-12px_rgba(27,19,13,0.35)] backdrop-blur"
            role="tablist"
            aria-label="Sudut pandang pratinjau"
          >
            {toolBtn(view === 'front', () => setView('front'), 'Depan', { role: 'tab', 'aria-selected': view === 'front' }, 'lk-view-pill')}
            {toolBtn(view === 'side', () => setView('side'), 'Samping', { role: 'tab', 'aria-selected': view === 'side' }, 'lk-view-pill')}
            {toolBtn(view === '3d', open3D, '3D', { role: 'tab', 'aria-selected': view === '3d' }, 'lk-view-pill')}
            {type === 'lemari' &&
              toolBtn(view === 'inside', () => setView('inside'), 'Tata dalam', { role: 'tab', 'aria-selected': view === 'inside' }, 'lk-view-pill')}
          </div>
        )}

        {/* Warna langsung di pratinjau: pelitur kayu di kanan, kain di kiri. Nama warna muncul hanya saat
            kursor di atasnya (atau sebentar setelah diketuk di HP). */}
        {!isSketchOnly && (
          <ColorRail
            side="right"
            label="Warna pelitur kayu jati"
            value={finish}
            onPick={setFinish}
            items={FINISHES.map((f) => ({
              key: f.key,
              label: f.label,
              swatch: `repeating-linear-gradient(100deg, ${f.color} 0 5px, ${f.grain} 5px 6px, ${f.color} 6px 11px)`,
            }))}
          />
        )}
        {!isSketchOnly &&
          swatchOpts.map((o) => (
            <ColorRail
              key={o.key}
              side="left"
              label={o.label}
              value={opts[o.key]}
              onPick={(k) => {
                setActivePreset('');
                setOpts((prev) => ({ ...prev, [o.key]: k }));
              }}
              items={o.choices.map((sw) => ({ key: sw.key, label: sw.label, swatch: sw.hex }))}
            />
          ))}

        {/* Bawah: orang pembanding + tingginya (berlaku untuk 2D & 3D) */}
        {!isSketchOnly && (
          <div className={`absolute bottom-14 left-1/2 z-10 flex -translate-x-1/2 items-center gap-3 rounded-full py-1 pl-1 border border-[#1B130D]/10 bg-white/95 shadow-[0_8px_24px_-12px_rgba(27,19,13,0.35)] backdrop-blur ${showScale ? 'w-[min(92%,420px)] pr-4' : 'pr-1'}`}>
            {toolBtn(showScale, () => setShowScale((v) => !v), showScale ? 'Orang' : 'Tampilkan orang', { 'aria-pressed': showScale })}
            {showScale && (
              <>
                <input
                  type="range"
                  min={140}
                  max={200}
                  step={1}
                  value={personHeight}
                  onChange={(e) => setPersonHeight(Number(e.target.value))}
                  aria-label="Tinggi orang"
                  className="h-1.5 w-full cursor-pointer accent-[#1B130D]"
                />
                <span className="w-14 shrink-0 text-right text-[12.5px] font-semibold tabular-nums text-[#1B130D]">{personHeight} cm</span>
              </>
            )}
          </div>
        )}

        {/* Baris status */}
        <div className="absolute bottom-0 right-0 z-10 flex items-center px-4 py-4 text-[11px] text-[#1B130D]/60 sm:px-6">
          <button type="button" onClick={resetDesign} className="inline-flex shrink-0 items-center gap-1.5 text-[12px] text-[#1B130D]/75 transition hover:text-[#1B130D]">
            <RotateCcw size={13} /> Ulang dari awal
          </button>
        </div>
      </div>

      {/* KANAN: PANEL LANGKAH */}
      <section ref={stepPanelRef} className="flex min-h-0 flex-col border-t border-[#1B130D]/10 bg-[#FBF8F3] lg:border-l lg:border-t-0">
        <div data-step-scroll className="min-h-0 flex-1 overflow-y-auto px-5 pb-8 pt-7 sm:px-8">
          {/* Penunjuk langkah: meteran kayu yang sama dengan halaman Pesanan Saya; label bisa diklik untuk pindah langkah */}
          <div className="pt-3">
            <WoodRuler
              items={STEPS.map((s, i) => ({ label: s.short, icon: STEP_ICONS[i], motion: i === 2 ? 'pencil' : undefined }))}
              current={step}
              onSelect={goStep}
              ringColor="#FBF8F3"
              ariaLabel="Langkah merancang"
            />
          </div>

          <h2 className="font-heading mt-8 text-[26px] font-medium tracking-tight text-[#1B130D]">{STEPS[step].title}</h2>

          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={step}
              initial={{ opacity: 0, x: 14 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -14 }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
              className="mt-6"
            >
              {renderStep()}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Tombol bawah */}
        <div className="sticky bottom-0 flex gap-2.5 border-t border-[#1B130D]/10 bg-[#FBF8F3] px-5 py-4 sm:px-8">
          {step > 0 && (
            <button
              type="button"
              onClick={() => goStep(step - 1)}
              aria-label="Kembali"
              className="group grid h-12 w-12 shrink-0 place-items-center border border-[#1B130D]/15 bg-white text-[#1B130D] transition hover:border-[#1B130D]/45"
            >
              <ArrowLeft size={17} className="transition-transform duration-300 group-hover:-translate-x-1" />
            </button>
          )}
          {!isLast ? (
            <button
              key="next"
              type="button"
              onClick={(e) => {
                // Jangan sampai klik ini ikut mengirim formulir saat tombol berganti jadi "Ajukan pesanan".
                e.preventDefault();
                goStep(step + 1);
              }}
              className="group inline-flex h-12 flex-1 items-center justify-center gap-2 bg-[#1B130D] text-sm font-medium text-white transition hover:bg-[#3B2617] active:scale-[0.99]"
            >
              Selanjutnya <ArrowRight size={16} className="transition-transform duration-300 group-hover:translate-x-1" />
            </button>
          ) : isOwner ? (
            <Link to="/admin" className="inline-flex h-12 flex-1 items-center justify-center gap-2 bg-[#1B130D] text-sm font-medium text-white">
              <Crown size={15} /> Dashboard Owner
            </Link>
          ) : (
            <button
              key="submit"
              type="submit"
              disabled={submitting}
              className="group inline-flex h-12 flex-1 items-center justify-center gap-2 bg-[#1B130D] text-sm font-medium text-white transition hover:bg-[#3B2617] active:scale-[0.99] disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <LogoLoader size={16} /> Mengirim...
                </>
              ) : (
                <>
                  Ajukan pesanan <ArrowRight size={16} className="transition-transform duration-300 group-hover:translate-x-1" />
                </>
              )}
            </button>
          )}
        </div>
      </section>
    </form>
  );
}