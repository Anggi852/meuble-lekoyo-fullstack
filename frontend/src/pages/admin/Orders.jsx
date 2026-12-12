import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ShoppingBag,
  MapPin,
  Wallet,
  History,
  Phone,
  MessageCircle,
  Tag,
  CheckCircle2,
  Mail,
  User,
  Image as ImageIcon,
  ZoomIn,
  X,
  Camera,
  Star,
  Globe,
  EyeOff,
  Receipt,
  Plus,
  Trash2,
  Building2,
  QrCode,
  XCircle,
  Upload,
  ChevronDown,
  ChevronUp,
  SlidersHorizontal,
  Search,
  AlertCircle,
  Bell,
  ArrowRight,
  Lock,
  AlertTriangle,
  FileText,
  Landmark,
  Save,
  RefreshCw,
  Clock,
  Package,
  Hammer,
  Truck,
} from 'lucide-react';
import { toast } from 'sonner';
import { useApp } from '../../context/AppContext';
import { confirmDelete } from '../../components/admin/ui';
import PhotoUploader from '../../components/admin/PhotoUploader';
import FurniturePreview from '../../components/FurniturePreview';
import PaymentReceiptModal from '../../components/PaymentReceiptModal';
import { CUSTOM_CATEGORIES, CUSTOM_TYPE_KEYS, TYPES } from '../../data/custom';
import { formatRupiah } from '../../utils/format';
import { compressImageFile } from '../../utils/image';
import { getPaymentSummary } from '../../utils/payment';
import { customKey } from '../../utils/sales';
import { buildCustomerWhatsAppReplyLink } from '../../utils/phone';

const ALL_STATUSES = [
  'Menunggu Harga Owner',
  'Harga Ditetapkan',
  'Diproses',
  'Dikirim',
  'Selesai',
  'Dibatalkan',
];

const FORWARD_STATUSES = ['Harga Ditetapkan', 'Diproses', 'Dikirim', 'Selesai', 'Dibatalkan'];

const TAB_ITEMS = [
  { key: 'Belum Direspon', label: 'Belum Direspon', icon: Bell },
  { key: 'Harga Ditetapkan', label: 'Harga Ditetapkan', icon: Tag },
  { key: 'Diproses', label: 'Diproses', icon: Hammer },
  { key: 'Dikirim', label: 'Dikirim', icon: Truck },
  { key: 'Selesai', label: 'Selesai', icon: CheckCircle2 },
  { key: 'Dibatalkan', label: 'Dibatalkan', icon: XCircle },
];

const CATEGORY_OPTIONS = CUSTOM_CATEGORIES.filter((c) => c !== 'Semua');
const onlyDigits = (val) => String(val ?? '').replace(/\D/g, '');

const hasActivePayments = (order) =>
  Array.isArray(order?.paymentRecords) &&
  order.paymentRecords.some(
    (r) => r.status === 'Terverifikasi' || r.status === 'Menunggu Verifikasi',
  );

const isOrderPriceLocked = (order) => Boolean(order?.priceAgreedAt) || hasActivePayments(order);

const normalizeOrderStatus = (order) => {
  const s = order?.status;
  const hasFinal = order?.finalPrice != null && Number(order.finalPrice) > 0;
  const locked = isOrderPriceLocked(order);
  if (s === 'Harga Ditetapkan' && !hasFinal && !locked) {
    return 'Menunggu Harga Owner';
  }
  if (s === 'Baru' || s === 'Menunggu Konfirmasi WA' || s === 'Menunggu Harga Owner') {
    return hasFinal || locked ? 'Harga Ditetapkan' : 'Menunggu Harga Owner';
  }
  return s || 'Menunggu Harga Owner';
};

const statusToFilterTab = (order) => {
  const st = normalizeOrderStatus(order);
  return st === 'Menunggu Harga Owner' ? 'Belum Direspon' : st;
};

const statusStyle = {
  'Menunggu Harga Owner': 'bg-amber-50 text-amber-800 border-amber-200',
  'Harga Ditetapkan': 'bg-sand text-teak border-gold/40',
  Diproses: 'bg-espresso/10 text-espresso border-espresso/20',
  Selesai: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  Dibatalkan: 'bg-red-50 text-red-700 border-red-200',
};

const KEYWORD_CATEGORY_MAP = [
  ['kitchen', 'Kitchen Set'],
  ['dapur', 'Kitchen Set'],
  ['minibar', 'Kitchen Set'],
  ['lemari', 'Lemari'],
  ['almari', 'Lemari'],
  ['wardrobe', 'Lemari'],
  ['meja', 'Meja'],
  ['kursi', 'Kursi & Sofa'],
  ['sofa', 'Kursi & Sofa'],
  ['bangku', 'Kursi & Sofa'],
  ['dipan', 'Kamar Set & Dipan'],
  ['ranjang', 'Kamar Set & Dipan'],
  ['tempat tidur', 'Kamar Set & Dipan'],
  ['kamar set', 'Kamar Set & Dipan'],
  ['pintu', 'Pintu, Kusen & Partisi'],
  ['kusen', 'Pintu, Kusen & Partisi'],
  ['partisi', 'Pintu, Kusen & Partisi'],
  ['penyekat', 'Pintu, Kusen & Partisi'],
  ['buffet', 'Buffet & Backdrop TV'],
  ['bufet', 'Buffet & Backdrop TV'],
  ['backdrop', 'Buffet & Backdrop TV'],
  ['rak', 'Rak, Credenza & Nakas'],
  ['credenza', 'Rak, Credenza & Nakas'],
  ['nakas', 'Rak, Credenza & Nakas'],
  ['mimbar', 'Mimbar & Podium'],
  ['podium', 'Mimbar & Podium'],
  ['gazebo', 'Gazebo & Outdoor'],
  ['pendopo', 'Gazebo & Outdoor'],
  ['cermin', 'Cermin & Rias'],
  ['rias', 'Cermin & Rias'],
];

function guessCategoryForOrder(order) {
  const designType = order?.custom?.design?.type;
  if (designType && designType !== 'lainnya') {
    const fromType = TYPES[designType]?.label;
    if (fromType && CATEGORY_OPTIONS.includes(fromType)) return fromType;
  }
  const fromLabel = order?.custom?.categoryLabel;
  if (fromLabel && fromLabel !== 'Bebas Request' && CATEGORY_OPTIONS.includes(fromLabel)) {
    return fromLabel;
  }
  const haystack = [
    order?.custom?.title,
    order?.product,
    order?.custom?.options,
    order?.custom?.note,
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  for (const [kw, cat] of KEYWORD_CATEGORY_MAP) {
    if (haystack.includes(kw) && CATEGORY_OPTIONS.includes(cat)) {
      return cat;
    }
  }
  return 'Bebas Request';
}

function guessCityFromAddress(address = '') {
  const parts = String(address).split(',').map((s) => s.trim()).filter(Boolean);
  return parts[parts.length - 1] || 'Kota Jambi';
}

/* ==================== MODAL KONFIRMASI PINDAH STOK READY -> PERNAH DIBUAT ==================== */
function MoveStockPromptModal({ prompt, onConfirmMove, onKeepReady }) {
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !busy) onKeepReady();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [busy, onKeepReady]);

  const handleMove = async () => {
    setBusy(true);
    try {
      await onConfirmMove(prompt.product);
    } finally {
      setBusy(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={() => !busy && onKeepReady()}
      className="fixed inset-0 z-50 flex items-center justify-center bg-espresso/65 p-4 backdrop-blur-sm"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 10 }}
        transition={{ duration: 0.18 }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="move-stock-title"
        className="w-full max-w-md overflow-hidden rounded-3xl border border-gold/35 bg-white shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3 border-b border-line bg-gradient-to-r from-cream via-white to-sand/50 px-5 py-4">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-espresso text-gold-light shadow-soft">
              <Package size={18} />
            </span>
            <div>
              <h2 id="move-stock-title" className="font-heading text-lg font-bold text-espresso">
                Perbarui Status Stok Toko?
              </h2>
              <p className="text-xs text-muted">
                Pesanan {prompt.order.orderCode || `#${prompt.order.id}`} →{' '}
                <strong className="text-espresso">{prompt.nextStatus}</strong>
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={onKeepReady}
            aria-label="Tutup"
            className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-line bg-white text-muted transition hover:border-espresso hover:bg-espresso hover:text-gold-light"
          >
            <X size={15} />
          </button>
        </div>

        <div className="space-y-3.5 px-5 py-5 text-sm leading-relaxed text-bark">
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-800">
              Saat ini masih berstatus Ready di Toko
            </p>
            <p className="font-heading mt-0.5 text-base font-bold text-espresso">
              {prompt.product.name}
            </p>
            <p className="text-xs font-semibold text-teak">
              {formatRupiah(prompt.product.price)} · {prompt.product.category}
            </p>
          </div>

          <p className="text-xs leading-relaxed text-muted sm:text-[13.5px]">
            Jika unit fisik di showroom sudah habis terjual oleh pesanan ini, pindahkan ke tab{' '}
            <strong className="text-espresso">Pernah Dibuat (Pre-Order)</strong> agar pelanggan berikutnya tahu barang perlu dibuatkan baru.
            Jika masih ada unit cadangan di showroom, pilih <strong className="text-espresso">Tetap Ready</strong>.
          </p>
        </div>

        <div className="flex flex-col-reverse gap-2 border-t border-line bg-cream/70 px-5 py-4 sm:flex-row sm:justify-end">
          <button
            type="button"
            disabled={busy}
            onClick={onKeepReady}
            className="btn-soft !min-h-[40px] !px-4 text-xs sm:text-sm"
          >
            Tetap Ready di Toko
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={handleMove}
            className="btn-primary !min-h-[40px] !px-4 text-xs sm:text-sm disabled:opacity-55"
          >
            <Clock size={14} className="text-gold-light" />
            {busy ? 'Memindahkan...' : 'Ya, Pindah ke Pernah Dibuat'}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

/* ==================== MODAL PENGATURAN REKENING & QRIS (DESAIN LEGA & RAPI) ==================== */
function PaymentSettingsModal({ settings, onSave, onClose }) {
  const [accounts, setAccounts] = useState(settings?.accounts || []);
  const [qrisImage, setQrisImage] = useState(settings?.qrisImage || '');
  // Catatan tunai/tabung tidak lagi diubah di sini; nilai lama tetap ikut tersimpan.
  const [cashNote] = useState(settings?.cashNote || '');
  const [tabungNote] = useState(settings?.tabungNote || '');
  const [saving, setSaving] = useState(false);
  const [uploadingQris, setUploadingQris] = useState(false);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const addAccountRow = () => {
    setAccounts((prev) => [
      ...prev,
      { id: `acc-${Date.now()}`, bankName: '', accountNumber: '', accountHolder: '' },
    ]);
  };

  const updateAccountRow = (idx, field, val) => {
    setAccounts((prev) => prev.map((a, i) => (i === idx ? { ...a, [field]: val } : a)));
  };

  const removeAccountRow = (idx) => {
    setAccounts((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleQrisUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('File QRIS harus berupa gambar (JPG/PNG).');
      return;
    }
    setUploadingQris(true);
    try {
      const dataUrl = await compressImageFile(file);
      setQrisImage(dataUrl);
      toast.success('Gambar QRIS siap disimpan.');
    } catch (err) {
      toast.error(err.message || 'Gagal memproses gambar QRIS.');
    } finally {
      setUploadingQris(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const validAccounts = accounts.filter(
      (a) => a.bankName.trim() && a.accountNumber.trim() && a.accountHolder.trim(),
    );
    setSaving(true);
    try {
      await onSave({
        accounts: validAccounts,
        qrisImage,
        cashNote: cashNote.trim(),
        tabungNote: tabungNote.trim(),
      });
      toast.success('Pengaturan rekening & QRIS berhasil disimpan.');
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-espresso/65 p-3 backdrop-blur-sm sm:p-5"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 12 }}
        transition={{ duration: 0.2 }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="pay-settings-title"
        className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-gold/35 bg-white shadow-2xl"
      >
        {/* Header Modal */}
        <div className="flex items-start justify-between gap-4 border-b border-line bg-gradient-to-r from-cream via-white to-sand/55 px-5 py-4 sm:px-7 sm:py-5">
          <div className="flex items-center gap-3.5">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-espresso text-gold-light shadow-soft">
              <Landmark size={20} />
            </span>
            <div>
              <h2
                id="pay-settings-title"
                className="font-heading text-lg font-bold text-espresso sm:text-xl"
              >
                Rekening Bank &amp; QRIS Toko
              </h2>
              <p className="mt-0.5 text-xs text-muted">
                Tujuan pembayaran resmi yang tampil otomatis di halaman Pesanan Saya pelanggan.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pengaturan"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-line bg-white text-muted transition hover:border-espresso hover:bg-espresso hover:text-gold-light"
          >
            <X size={16} />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSave} className="flex min-h-0 flex-1 flex-col">
          <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5 sm:px-7 sm:py-6">
            {/* SEKSI 1: REKENING BANK */}
            <section>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Building2 size={15} className="text-gold-dark" />
                  <h3 className="text-xs font-bold uppercase tracking-wider text-espresso">
                    Daftar Rekening Transfer ({accounts.length})
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={addAccountRow}
                  className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full border border-gold/50 bg-cream px-3.5 text-xs font-bold text-teak transition hover:border-espresso hover:bg-espresso hover:text-gold-light"
                >
                  <Plus size={14} /> Tambah Rekening
                </button>
              </div>

              {accounts.length === 0 ? (
                <div className="rounded-2xl border-2 border-dashed border-line bg-cream/45 px-5 py-7 text-center">
                  <Building2 size={24} className="mx-auto text-wood" />
                  <p className="mt-2 text-sm font-semibold text-espresso">
                    Belum ada rekening bank terdaftar
                  </p>
                  <p className="mx-auto mt-1 max-w-sm text-xs text-muted">
                    Tambahkan nomor rekening BRI, BCA, Mandiri, atau Bank Jambi agar pelanggan bisa langsung menyalin rekening saat membayar.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {accounts.map((acc, idx) => (
                    <div
                      key={acc.id || idx}
                      className="rounded-2xl border border-line bg-cream/40 p-4 transition hover:border-gold/50"
                    >
                      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-line/70 pb-2.5">
                        <div className="flex min-w-0 items-center gap-2">
                          <span className="rounded-lg bg-espresso px-2 py-0.5 text-[11px] font-bold text-gold-light">
                            #{idx + 1}
                          </span>
                          <p className="truncate text-xs font-semibold text-bark">
                            {acc.bankName || acc.accountNumber ? (
                              <>
                                <span className="font-bold text-espresso">
                                  {acc.bankName || 'Bank'}
                                </span>
                                {acc.accountNumber && (
                                  <span className="font-mono text-teak"> · {acc.accountNumber}</span>
                                )}
                                {acc.accountHolder && (
                                  <span className="text-muted"> · a.n. {acc.accountHolder}</span>
                                )}
                              </>
                            ) : (
                              'Isi detail rekening di bawah'
                            )}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => removeAccountRow(idx)}
                          className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-red-600 transition hover:bg-red-50"
                        >
                          <Trash2 size={13} /> Hapus
                        </button>
                      </div>

                      <div className="grid gap-3 sm:grid-cols-12">
                        <div className="sm:col-span-5">
                          <label className="mb-1 block text-xs font-semibold text-bark">
                            Nama Bank
                          </label>
                          <input
                            type="text"
                            value={acc.bankName}
                            onChange={(e) => updateAccountRow(idx, 'bankName', e.target.value)}
                            placeholder="Contoh: BRI, BCA, Bank Jambi"
                            className="field !py-2.5 text-sm"
                            required
                          />
                        </div>

                        <div className="sm:col-span-7">
                          <label className="mb-1 block text-xs font-semibold text-bark">
                            Nomor Rekening
                          </label>
                          <input
                            type="text"
                            inputMode="numeric"
                            autoComplete="off"
                            value={acc.accountNumber}
                            onChange={(e) =>
                              updateAccountRow(idx, 'accountNumber', onlyDigits(e.target.value))
                            }
                            placeholder="Masukkan nomor rekening (angka saja)"
                            className="field !py-2.5 font-mono text-sm font-semibold tracking-wide"
                            required
                          />
                        </div>

                        <div className="sm:col-span-12">
                          <label className="mb-1 block text-xs font-semibold text-bark">
                            Nama Pemilik Rekening (Atas Nama)
                          </label>
                          <input
                            type="text"
                            value={acc.accountHolder}
                            onChange={(e) => updateAccountRow(idx, 'accountHolder', e.target.value)}
                            placeholder="Contoh: Nanang Suryadi"
                            className="field !py-2.5 text-sm"
                            required
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* SEKSI 2: KODE QRIS TOKO */}
            <section>
              <div className="mb-3 flex items-center gap-2">
                <QrCode size={15} className="text-gold-dark" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-espresso">
                  Kode QRIS Toko <span className="font-normal normal-case text-muted">(Opsional)</span>
                </h3>
              </div>

              {qrisImage ? (
                <div className="flex flex-col items-center gap-5 rounded-2xl border border-gold/35 bg-cream/45 p-4 sm:flex-row">
                  <div className="grid h-36 w-36 shrink-0 place-items-center overflow-hidden rounded-2xl border border-line bg-white p-2 shadow-soft">
                    <img
                      src={qrisImage}
                      alt="QRIS Toko"
                      className="max-h-full max-w-full rounded-lg object-contain"
                    />
                  </div>
                  <div className="flex-1 text-center sm:text-left">
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                      <CheckCircle2 size={12} /> QRIS Aktif
                    </span>
                    <p className="mt-1.5 text-sm font-bold text-espresso">
                      Siap dipindai pelanggan saat bayar
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed text-muted">
                      Gambar QRIS ini otomatis muncul di form pembayaran Tunai maupun setoran Sistem Tabung.
                    </p>
                    <div className="mt-3 flex flex-wrap justify-center gap-2 sm:justify-start">
                      <label className="inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-xl border border-line bg-white px-3 text-xs font-semibold text-bark transition hover:border-gold hover:text-espresso">
                        <RefreshCw size={13} />
                        <span>{uploadingQris ? 'Memproses...' : 'Ganti Gambar'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleQrisUpload}
                          disabled={uploadingQris}
                          className="sr-only"
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() => setQrisImage('')}
                        className="inline-flex min-h-[34px] items-center gap-1.5 rounded-xl border border-red-200 bg-white px-3 text-xs font-semibold text-red-600 transition hover:bg-red-50"
                      >
                        <Trash2 size={13} /> Hapus QRIS
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <label className="flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed border-gold/45 bg-cream/40 px-5 py-6 text-center transition hover:border-teak hover:bg-sand/35">
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-white text-teak shadow-soft">
                    <Upload size={18} />
                  </span>
                  <span className="text-sm font-bold text-espresso">
                    {uploadingQris ? 'Memproses gambar QRIS...' : 'Upload Foto Kode QRIS Toko'}
                  </span>
                  <span className="text-xs text-muted">
                    Format JPG atau PNG · Otomatis dikompresi agar ringan dibuka di HP pelanggan
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleQrisUpload}
                    disabled={uploadingQris}
                    className="sr-only"
                  />
                </label>
              )}
            </section>

          </div>

          {/* Footer Modal */}
          <div className="flex flex-wrap items-center justify-end gap-3 border-t border-line bg-cream/70 px-5 py-4 sm:px-7">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                disabled={saving}
                className="btn-soft !min-h-[42px] !px-4 text-xs sm:text-sm"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={saving || uploadingQris}
                className="btn-primary !min-h-[42px] !px-5 text-xs sm:text-sm disabled:opacity-55"
              >
                <Save size={15} className="text-gold-light" />
                {saving ? 'Menyimpan...' : 'Simpan Pengaturan'}
              </button>
            </div>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
}

/* ==================== TAB 1: DETAIL DESAIN, KUNCI HARGA & ADENDUM ==================== */
function CustomDesignPanel({ custom, onOpenPhoto }) {
  const [view, setView] = useState('front');
  const [showScale, setShowScale] = useState(true);

  const design = custom?.design;
  const photos = Array.isArray(custom?.referencePhotos) ? custom.referencePhotos : [];
  if (!design && photos.length === 0) return null;

  return (
    <div className="mt-3 grid gap-3 lg:grid-cols-2">
      {design?.type && design?.dims && (
        <div className="overflow-hidden rounded-xl border border-line bg-white">
          <div className="luxury-dark flex items-center justify-between gap-2 px-3 py-2">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setView('front')}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                  view === 'front' ? 'bg-gold text-espresso' : 'text-cream/75 hover:bg-white/10'
                }`}
              >
                Tampak Depan
              </button>
              <button
                type="button"
                onClick={() => setView('side')}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                  view === 'side' ? 'bg-gold text-espresso' : 'text-cream/75 hover:bg-white/10'
                }`}
              >
                Tampak Samping
              </button>
              {design.type === 'lemari' && (
                <button
                  type="button"
                  onClick={() => setView('inside')}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                    view === 'inside' ? 'bg-gold text-espresso' : 'text-cream/75 hover:bg-white/10'
                  }`}
                >
                  Tata Dalam
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={() => setShowScale((v) => !v)}
              className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-semibold ${
                showScale
                  ? 'border-gold/50 bg-gold/20 text-gold-light'
                  : 'border-white/20 text-cream/70'
              }`}
            >
              <User size={11} /> 170cm
            </button>
          </div>
          <div className="mx-auto max-w-[340px]">
            <FurniturePreview
              type={design.type}
              dims={design.dims}
              opts={design.opts || {}}
              finish={design.finish || 'natural'}
              sheen={design.sheen || 'doff'}
              view={view}
              showScale={showScale}
            />
          </div>
        </div>
      )}

      {photos.length > 0 && (
        <div className="rounded-xl border border-line bg-white p-3.5">
          <p className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted">
            <ImageIcon size={13} /> Referensi Pelanggan ({photos.length})
          </p>
          <div className="grid grid-cols-3 gap-2">
            {photos.map((ph, idx) => {
              const src = ph?.dataUrl || ph?.url || ph;
              const name = ph?.name || `Referensi ${idx + 1}`;
              return (
                <button
                  key={`${name}-${idx}`}
                  type="button"
                  onClick={() => onOpenPhoto({ src, name })}
                  className="group relative overflow-hidden rounded-lg border border-line bg-cream"
                >
                  <img src={src} alt={name} className="aspect-square w-full object-cover" />
                  <span className="absolute inset-0 grid place-items-center bg-espresso/0 text-white opacity-0 transition group-hover:bg-espresso/45 group-hover:opacity-100">
                    <ZoomIn size={16} />
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

function OwnerPricingForm({ order, onSave, onProposeAdjustment, onCancelAdjustment }) {
  const isLocked = isOrderPriceLocked(order);
  const displayStatus = normalizeOrderStatus(order);
  const paySummary = getPaymentSummary(order);
  const adj = order.priceAdjustment || null;
  const priceHistory = Array.isArray(order.priceHistory) ? order.priceHistory : [];

  const [priceInput, setPriceInput] = useState(
    order.finalPrice != null
      ? onlyDigits(order.finalPrice)
      : onlyDigits(order.estimatedPrice || order.total || ''),
  );
  const [noteInput, setNoteInput] = useState(order.ownerNote || '');
  const [saving, setSaving] = useState(false);

  const [showAdjForm, setShowAdjForm] = useState(false);
  const [adjPrice, setAdjPrice] = useState('');
  const [adjReason, setAdjReason] = useState('');
  const [submittingAdj, setSubmittingAdj] = useState(false);

  useEffect(() => {
    setPriceInput(
      order.finalPrice != null
        ? onlyDigits(order.finalPrice)
        : onlyDigits(order.estimatedPrice || order.total || ''),
    );
    setNoteInput(order.ownerNote || '');
  }, [order.finalPrice, order.ownerNote, order.estimatedPrice, order.total]);

  const numericPrice = Number(onlyDigits(priceInput)) || 0;
  const numericAdjPrice = Number(onlyDigits(adjPrice)) || 0;
  const adjTooLow = numericAdjPrice > 0 && numericAdjPrice < paySummary.paidAmount;

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (isLocked) {
        await onSave(order.id, { ownerNote: noteInput.trim() });
        toast.success('Catatan untuk pelanggan diperbarui.');
      } else {
        if (!numericPrice || numericPrice <= 0) {
          toast.error('Masukkan nominal harga final (angka saja).');
          return;
        }
        await onSave(order.id, {
          finalPrice: numericPrice,
          ownerNote: noteInput.trim(),
        });
        toast.success(
          `Harga final ${order.orderCode || `#${order.id}`} disimpan & menunggu persetujuan pelanggan.`,
        );
      }
    } finally {
      setSaving(false);
    }
  };

  const handleProposeAdjustment = async (e) => {
    e.preventDefault();
    if (!numericAdjPrice || numericAdjPrice < 1000) {
      toast.error('Masukkan nominal harga penyesuaian yang valid.');
      return;
    }
    if (numericAdjPrice === Number(order.finalPrice)) {
      toast.error('Harga penyesuaian harus berbeda dari harga saat ini.');
      return;
    }
    if (numericAdjPrice < paySummary.paidAmount) {
      toast.error(
        `Harga baru tidak boleh lebih kecil dari pembayaran yang sudah terverifikasi (${formatRupiah(paySummary.paidAmount)}).`,
      );
      return;
    }
    if (adjReason.trim().length < 5) {
      toast.error('Tuliskan alasan penyesuaian harga minimal 5 karakter.');
      return;
    }
    setSubmittingAdj(true);
    try {
      await onProposeAdjustment(order.id, {
        proposedPrice: numericAdjPrice,
        reason: adjReason.trim(),
      });
      toast.success('Pengajuan penyesuaian harga terkirim ke pelanggan untuk disetujui.');
      setShowAdjForm(false);
      setAdjPrice('');
      setAdjReason('');
    } finally {
      setSubmittingAdj(false);
    }
  };

  const canProposeAdj =
    isLocked &&
    displayStatus !== 'Selesai' &&
    displayStatus !== 'Dibatalkan' &&
    adj?.status !== 'pending';

  return (
    <div className="mt-4 space-y-3">
      <form onSubmit={handleSave} className="rounded-xl border border-line bg-cream/60 p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-espresso">
            {isLocked ? (
              <>
                <Lock size={13} className="text-emerald-700" /> Harga Final Disepakati &amp; Terkunci
              </>
            ) : (
              <>
                <Tag size={13} className="text-gold-dark" /> Penetapan Harga Final Owner
              </>
            )}
          </p>

          {isLocked ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
              <CheckCircle2 size={12} /> {formatRupiah(order.finalPrice)}
              {order.priceAgreedAt && (
                <span className="font-normal">
                  · {new Date(order.priceAgreedAt).toLocaleDateString('id-ID', { dateStyle: 'medium' })}
                </span>
              )}
            </span>
          ) : order.finalPrice != null ? (
            <span className="text-xs font-semibold text-amber-800">
              Menunggu persetujuan pelanggan (masih bisa direvisi)
            </span>
          ) : null}
        </div>

        <div className="grid gap-3 sm:grid-cols-12">
          <div className="sm:col-span-4">
            <label className="mb-1 block text-xs text-muted">
              {isLocked ? 'Harga Final (Terkunci)' : 'Harga Final (Angka)'}
            </label>
            {isLocked ? (
              <div className="flex min-h-[40px] items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50/60 px-3 py-2 font-mono text-sm font-bold text-espresso">
                <span>{formatRupiah(order.finalPrice)}</span>
                <Lock size={14} className="text-emerald-700" />
              </div>
            ) : (
              <>
                <input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  autoComplete="off"
                  value={priceInput}
                  onChange={(e) => setPriceInput(onlyDigits(e.target.value))}
                  placeholder="Contoh: 5000000"
                  className="field !py-2 font-mono text-sm font-semibold"
                />
                {numericPrice > 0 && (
                  <p className="mt-1 text-[11px] font-semibold text-teak">
                    = {formatRupiah(numericPrice)}
                  </p>
                )}
              </>
            )}
          </div>

          <div className="sm:col-span-6">
            <label className="mb-1 block text-xs text-muted">Catatan untuk Pelanggan</label>
            <input
              type="text"
              value={noteInput}
              onChange={(e) => setNoteInput(e.target.value)}
              placeholder="Mis. Sudah termasuk ongkir Kota Jambi"
              className="field !py-2 text-sm"
            />
          </div>

          <div className="flex items-start sm:col-span-2 sm:pt-[22px]">
            <button type="submit" disabled={saving} className="btn-primary !min-h-[40px] w-full text-xs">
              {saving ? '...' : isLocked ? 'Simpan Catatan' : 'Simpan'}
            </button>
          </div>
        </div>

        {canProposeAdj && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line/70 pt-3">
            <p className="text-[11px] text-muted">
              Harga kayu jati melonjak atau ada perubahan spesifikasi? Ajukan adendum resmi agar disetujui pelanggan.
            </p>
            <button
              type="button"
              onClick={() => {
                setShowAdjForm((v) => !v);
                if (!adjPrice) setAdjPrice(onlyDigits(order.finalPrice));
              }}
              className="btn-soft !min-h-[34px] !px-3 text-xs"
            >
              <FileText size={13} className="text-gold-dark" />
              {showAdjForm ? 'Tutup Form Adendum' : 'Ajukan Penyesuaian Harga'}
            </button>
          </div>
        )}
      </form>

      {showAdjForm && canProposeAdj && (
        <form onSubmit={handleProposeAdjustment} className="rounded-xl border border-amber-300 bg-amber-50/60 p-4">
          <p className="mb-2.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-900">
            <AlertTriangle size={14} className="text-amber-700" />
            Ajukan Penyesuaian Harga Resmi (Menunggu Persetujuan Pelanggan)
          </p>
          <div className="grid gap-3 sm:grid-cols-12">
            <div className="sm:col-span-4">
              <label className="mb-1 block text-xs font-semibold text-bark">
                Harga Baru Usulan (Angka)
              </label>
              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                autoComplete="off"
                value={adjPrice}
                onChange={(e) => setAdjPrice(onlyDigits(e.target.value))}
                placeholder="Mis. 5500000"
                className={`field !py-2 font-mono text-sm font-bold ${
                  adjTooLow ? '!border-red-500 !bg-red-50' : ''
                }`}
                required
              />
              {numericAdjPrice > 0 && (
                <p className="mt-1 text-[11px] font-semibold text-teak">
                  = {formatRupiah(numericAdjPrice)}
                </p>
              )}
              {adjTooLow && (
                <p className="mt-1 text-[11px] font-semibold text-red-600">
                  Min. {formatRupiah(paySummary.paidAmount)} (sudah terbayar).
                </p>
              )}
            </div>
            <div className="sm:col-span-6">
              <label className="mb-1 block text-xs font-semibold text-bark">
                Alasan Penyesuaian (wajib jelas bagi pelanggan)
              </label>
              <input
                type="text"
                value={adjReason}
                onChange={(e) => setAdjReason(e.target.value)}
                placeholder="Mis. Kenaikan bahan baku kayu jati / tambahan ukuran sesuai diskusi WA"
                className="field !py-2 text-sm"
                required
              />
            </div>
            <div className="flex items-start sm:col-span-2 sm:pt-[22px]">
              <button
                type="submit"
                disabled={submittingAdj || adjTooLow || numericAdjPrice < 1000}
                className="btn-primary !min-h-[40px] w-full text-xs disabled:opacity-50"
              >
                {submittingAdj ? '...' : 'Ajukan'}
              </button>
            </div>
          </div>
        </form>
      )}

      {adj?.status === 'pending' && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs">
          <div>
            <p className="font-bold text-amber-900">
              Menunggu Persetujuan Pelanggan: {formatRupiah(adj.previousPrice)} →{' '}
              {formatRupiah(adj.proposedPrice)}
            </p>
            <p className="mt-0.5 text-bark">Alasan: {adj.reason}</p>
          </div>
          <button
            type="button"
            onClick={async () => {
              await onCancelAdjustment(order.id);
              toast.info('Pengajuan penyesuaian harga dibatalkan.');
            }}
            className="rounded-lg border border-amber-400 bg-white px-3 py-1.5 font-bold text-amber-900 hover:bg-amber-100"
          >
            Batalkan Pengajuan
          </button>
        </div>
      )}

      {adj?.status === 'rejected' && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs">
          <div>
            <p className="font-bold text-red-800">
              Pelanggan Menolak Penyesuaian Harga ({formatRupiah(adj.proposedPrice)})
            </p>
            <p className="mt-0.5 text-red-700">
              Harga tetap {formatRupiah(order.finalPrice)}.
              {adj.customerNote ? ` Catatan pelanggan: "${adj.customerNote}"` : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={async () => {
              await onCancelAdjustment(order.id);
              toast.info('Notifikasi penolakan ditutup.');
            }}
            className="rounded-lg border border-red-300 bg-white px-3 py-1.5 font-semibold text-red-700 hover:bg-red-100"
          >
            Tutup
          </button>
        </div>
      )}

      {priceHistory.length > 0 && (
        <div className="rounded-xl border border-line bg-white p-3 text-xs">
          <p className="flex items-center gap-1 font-bold uppercase tracking-wider text-muted">
            <History size={12} /> Riwayat Adendum Harga Disetujui ({priceHistory.length})
          </p>
          <div className="mt-1.5 space-y-1">
            {priceHistory.map((h, i) => (
              <p key={h.id || i} className="text-bark">
                • {formatRupiah(h.previousPrice)} → <strong>{formatRupiah(h.newPrice)}</strong>{' '}
                <span className="text-muted">({h.reason})</span>
              </p>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/* ==================== TAB 2: BUKU TABUNGAN & VERIFIKASI PEMBAYARAN ==================== */
function PaymentTabPanel({
  order,
  onRecordPayment,
  onVerifyPayment,
  onDeletePayment,
  onOpenReceipt,
  onOpenPhoto,
}) {
  const summary = getPaymentSummary(order);
  const [showAdd, setShowAdd] = useState(false);
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState('Tunai di Toko');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [rejectingId, setRejectingId] = useState(null);
  const [rejectReason, setRejectReason] = useState('');

  if (summary.bill <= 0) {
    return (
      <div className="rounded-xl border border-dashed border-line bg-cream/60 p-5 text-center text-sm text-muted">
        Tetapkan <strong>Harga Final</strong> terlebih dahulu pada tab <strong>Detail &amp; Harga</strong> untuk mulai mencatat atau memverifikasi pembayaran.
      </div>
    );
  }

  const numericAmount = Number(onlyDigits(amount)) || 0;
  const isOverRemaining = numericAmount > summary.remaining;

  const handleManualAdd = async (e) => {
    e.preventDefault();
    if (!numericAmount || numericAmount < 1000) {
      toast.error('Masukkan nominal minimal Rp 1.000 (angka saja).');
      return;
    }
    if (numericAmount > summary.remaining) {
      toast.error(
        `Nominal tidak boleh melebihi sisa tagihan (${formatRupiah(summary.remaining)}).`,
      );
      return;
    }
    setSaving(true);
    try {
      await onRecordPayment(order.id, {
        amount: numericAmount,
        date,
        method,
        note:
          note.trim() ||
          (summary.isTabung
            ? `Setoran ke-${summary.verifiedRecords.length + 1}`
            : 'Pembayaran Tunai'),
      });
      toast.success('Pembayaran dicatat, harga terkunci & sisa tagihan diperbarui.');
      setAmount('');
      setNote('');
      setShowAdd(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-line bg-cream/60 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="grid flex-1 grid-cols-3 gap-3">
            <div>
              <p className="text-[11px] font-medium text-muted">Harga Barang</p>
              <p className="text-sm font-bold text-espresso sm:text-base">{formatRupiah(summary.bill)}</p>
            </div>
            <div>
              <p className="text-[11px] font-medium text-muted">Sudah Masuk</p>
              <p className="text-sm font-bold text-emerald-700 sm:text-base">{formatRupiah(summary.paidAmount)}</p>
            </div>
            <div>
              <p className="text-[11px] font-medium text-muted">Sisa Tagihan</p>
              <p className={`text-sm font-extrabold sm:text-base ${summary.isPaidOff ? 'text-emerald-700' : 'text-teak'}`}>
                {summary.isPaidOff ? 'LUNAS' : formatRupiah(summary.remaining)}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {!summary.isPaidOff && (
              <button
                type="button"
                onClick={() => {
                  setShowAdd((v) => !v);
                  if (!amount && summary.remaining > 0) {
                    setAmount(summary.isTabung ? '' : String(summary.remaining));
                  }
                }}
                className="btn-primary !min-h-[36px] !px-3.5 text-xs"
              >
                <Plus size={13} className="text-gold-light" />
                {summary.isTabung ? 'Catat Setoran' : 'Catat Bayar'}
              </button>
            )}
            <button
              type="button"
              onClick={() => onOpenReceipt(order)}
              className="btn-soft !min-h-[36px] !px-3.5 text-xs"
            >
              <Receipt size={13} className="text-gold-dark" />
              {summary.isPaidOff ? 'Bukti Pelunasan' : 'Kwitansi'}
            </button>
          </div>
        </div>

        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-sand">
          <div
            className={`h-full rounded-full transition-all ${summary.isPaidOff ? 'bg-emerald-600' : 'bg-espresso'}`}
            style={{ width: `${summary.percent}%` }}
          />
        </div>
      </div>

      {showAdd && (
        <form onSubmit={handleManualAdd} className="rounded-xl border border-gold/40 bg-white p-3.5">
          <p className="mb-2.5 text-xs font-bold text-espresso">
            Catat Pembayaran Baru (maks. {formatRupiah(summary.remaining)})
          </p>
          <div className="grid gap-2.5 sm:grid-cols-12">
            <div className="sm:col-span-3">
              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                autoComplete="off"
                value={amount}
                onChange={(e) => setAmount(onlyDigits(e.target.value))}
                placeholder={`Maks. ${summary.remaining}`}
                className={`field !py-2 font-mono text-xs font-bold ${
                  isOverRemaining ? '!border-red-500 !bg-red-50/40 !text-red-700' : ''
                }`}
                required
              />
              {numericAmount > 0 && (
                <p className="mt-1 text-[10.5px] font-semibold text-teak">= {formatRupiah(numericAmount)}</p>
              )}
            </div>
            <div className="sm:col-span-3">
              <select value={method} onChange={(e) => setMethod(e.target.value)} className="field !py-2 text-xs">
                <option value="Tunai di Toko">Tunai di Toko</option>
                <option value="Transfer Bank">Transfer Bank</option>
                <option value="QRIS">QRIS</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="field !py-2 text-xs" required />
            </div>
            <div className="flex items-start gap-2 sm:col-span-4">
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Catatan (opsional)"
                className="field flex-1 !py-2 text-xs"
              />
              <button
                type="submit"
                disabled={saving || isOverRemaining || numericAmount < 1000}
                className="btn-primary !min-h-[36px] !px-3.5 text-xs disabled:opacity-50"
              >
                {saving ? '...' : 'Simpan'}
              </button>
            </div>
          </div>
          {isOverRemaining && (
            <p className="mt-2 text-xs font-semibold text-red-600">
              Nominal melebihi sisa tagihan ({formatRupiah(summary.remaining)}).
            </p>
          )}
        </form>
      )}

      {summary.ledger.length === 0 ? (
        <p className="py-3 text-center text-xs text-muted">Belum ada setoran atau pembayaran tercatat.</p>
      ) : (
        <div className="overflow-hidden rounded-xl border border-line bg-white">
          <div className="hidden grid-cols-12 bg-sand/60 px-3.5 py-2 text-[11px] font-bold uppercase tracking-wider text-muted sm:grid">
            <span className="col-span-4">Setoran &amp; Metode</span>
            <span className="col-span-2 text-right">Nominal</span>
            <span className="col-span-3 text-right">Sisa Setelah Bayar</span>
            <span className="col-span-3 text-right">Aksi</span>
          </div>

          <div className="divide-y divide-line/70">
            {summary.ledger.map((rec, idx) => (
              <div key={rec.id || idx} className="px-3.5 py-3 text-xs">
                <div className="grid items-center gap-2 sm:grid-cols-12">
                  <div className="sm:col-span-4">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-bold text-espresso">
                        {rec.stepNumber ? `Setoran #${rec.stepNumber}` : 'Pengajuan Bayar'}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          rec.status === 'Terverifikasi'
                            ? 'bg-emerald-50 text-emerald-700'
                            : rec.status === 'Ditolak'
                              ? 'bg-red-50 text-red-700'
                              : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {rec.status}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-muted">
                      {rec.date || (rec.createdAt || '').slice(0, 10)} · {rec.method}
                      {rec.note ? ` · ${rec.note}` : ''}
                    </p>
                  </div>

                  <div className="flex justify-between sm:col-span-2 sm:block sm:text-right">
                    <span className="text-muted sm:hidden">Bayar:</span>
                    <span className="font-bold text-emerald-700">{formatRupiah(rec.amount)}</span>
                  </div>

                  <div className="flex justify-between sm:col-span-3 sm:block sm:text-right">
                    <span className="text-muted sm:hidden">Sisa Tagihan:</span>
                    {rec.status === 'Terverifikasi' ? (
                      <span className={`font-bold ${rec.balanceAfter === 0 ? 'text-emerald-700' : 'text-espresso'}`}>
                        {rec.balanceAfter === 0 ? 'Rp 0 (LUNAS)' : `Tinggal ${formatRupiah(rec.balanceAfter)}`}
                      </span>
                    ) : (
                      <span className="text-muted">—</span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-end gap-1.5 sm:col-span-3">
                    {rec.proofImage && (
                      <button
                        type="button"
                        onClick={() =>
                          onOpenPhoto({
                            src: rec.proofImage,
                            name: `Bukti Bayar ${order.name} — ${formatRupiah(rec.amount)}`,
                          })
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-line bg-cream px-2 py-1 font-semibold text-teak hover:border-gold"
                      >
                        <ZoomIn size={12} /> Bukti
                      </button>
                    )}

                    {rec.status === 'Menunggu Verifikasi' && (
                      <>
                        <button
                          type="button"
                          onClick={async () => {
                            await onVerifyPayment(order.id, rec.id, { status: 'Terverifikasi' });
                            toast.success('Setoran diverifikasi & sisa tagihan diperbarui.');
                          }}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 font-bold text-white hover:bg-emerald-700"
                        >
                          <CheckCircle2 size={12} /> Terima
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setRejectingId(rec.id);
                            setRejectReason('');
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2 py-1 font-semibold text-red-700 hover:bg-red-100"
                        >
                          <XCircle size={12} /> Tolak
                        </button>
                      </>
                    )}

                    <button
                      type="button"
                      onClick={() =>
                        confirmDelete(`setoran ${formatRupiah(rec.amount)}`, () =>
                          onDeletePayment(order.id, rec.id),
                        )
                      }
                      aria-label="Hapus setoran"
                      className="rounded-lg p-1.5 text-muted hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>

                {rec.status === 'Ditolak' && rec.rejectReason && (
                  <p className="mt-1.5 text-[11px] font-medium text-red-600">
                    Alasan ditolak: {rec.rejectReason}
                  </p>
                )}

                {rejectingId === rec.id && (
                  <div className="mt-2 flex gap-1.5 border-t border-line pt-2">
                    <input
                      type="text"
                      value={rejectReason}
                      onChange={(e) => setRejectReason(e.target.value)}
                      placeholder="Alasan penolakan (mis. Foto buram / nominal beda)"
                      className="field flex-1 !py-1.5 text-xs"
                    />
                    <button
                      type="button"
                      onClick={async () => {
                        await onVerifyPayment(order.id, rec.id, {
                          status: 'Ditolak',
                          rejectReason: rejectReason.trim() || 'Bukti transfer tidak sesuai',
                        });
                        setRejectingId(null);
                        toast.info('Bukti pembayaran ditolak.');
                      }}
                      className="rounded-lg bg-red-600 px-3 py-1 text-xs font-bold text-white"
                    >
                      Tolak
                    </button>
                    <button
                      type="button"
                      onClick={() => setRejectingId(null)}
                      className="rounded-lg border border-line px-2.5 py-1 text-xs"
                    >
                      Batal
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/* ==================== TAB 3: FOTO HASIL JADI & PUBLIKASI KARYA ==================== */
function FinishedTabPanel({
  order,
  review,
  linkedPortfolio,
  onSaveFinishedPhotos,
  onPublishOrder,
  onTogglePublish,
}) {
  const isCustom = Boolean(order.custom);
  const [photos, setPhotos] = useState(
    Array.isArray(order.finishedPhotos) && order.finishedPhotos.length > 0
      ? order.finishedPhotos
      : linkedPortfolio?.images || [],
  );
  const [title, setTitle] = useState(linkedPortfolio?.name || order.custom?.title || order.product);
  const [category, setCategory] = useState(linkedPortfolio?.category || guessCategoryForOrder(order));
  const [city, setCity] = useState(linkedPortfolio?.city || review?.city || guessCityFromAddress(order.address));
  const [description, setDescription] = useState(
    linkedPortfolio?.description ||
      [order.custom?.options, order.custom?.note ? `Catatan: ${order.custom.note}` : '']
        .filter(Boolean)
        .join(' · ') ||
      `Hasil pengerjaan custom ${order.custom?.title || order.product} kayu jati solid.`,
  );
  const [showFeedback, setShowFeedback] = useState(
    linkedPortfolio ? linkedPortfolio.showFeedback !== false : true,
  );
  const [savingPhotos, setSavingPhotos] = useState(false);
  const [publishing, setPublishing] = useState(false);

  useEffect(() => {
    if (Array.isArray(order.finishedPhotos) && order.finishedPhotos.length > 0) {
      setPhotos(order.finishedPhotos);
    }
  }, [order.finishedPhotos]);

  const isPublished = Boolean(linkedPortfolio && linkedPortfolio.isPublished !== false);
  const needsCategoryCheck =
    category === 'Bebas Request' || /tangga\s*&\s*railing/i.test(String(title || ''));

  const handleSavePhotosOnly = async () => {
    if (photos.length === 0) {
      toast.error('Upload minimal 1 foto produk jadi.');
      return;
    }
    setSavingPhotos(true);
    try {
      await onSaveFinishedPhotos(order.id, { finishedPhotos: photos });
      toast.success('Foto produk hasil jadi disimpan.');
    } finally {
      setSavingPhotos(false);
    }
  };

  const handleApproveAndPublish = async () => {
    if (photos.length === 0) {
      toast.error('Upload minimal 1 foto produk jadi sebelum publikasi.');
      return;
    }
    if (title.trim().length < 2) {
      toast.error('Isi nama karya yang jelas sesuai produk jadinya.');
      return;
    }
    setPublishing(true);
    try {
      const typeKey =
        CUSTOM_TYPE_KEYS.find((k) => TYPES[k].label === category) ||
        order.custom?.design?.type ||
        'lainnya';
      const preset = order.custom?.design
        ? {
            dims: order.custom.design.dims,
            opts: order.custom.design.opts,
            finish: order.custom.design.finish,
          }
        : undefined;

      await onPublishOrder(order, {
        name: title.trim(),
        typeKey,
        category,
        size: order.custom?.size || 'Sesuai pesanan',
        finish: order.custom?.finish || 'Natural Jati (Doff)',
        city: city.trim() || 'Kota Jambi',
        year: String(new Date().getFullYear()),
        description: description.trim(),
        images: photos,
        image: photos[0]?.url || '',
        preset,
        customerName: order.name,
        customerFeedback: review?.text || linkedPortfolio?.customerFeedback || '',
        customerRating: review?.rating || linkedPortfolio?.customerRating || null,
        showFeedback,
        price: order.finalPrice ?? order.total ?? null,
        isPublished: true,
      });
      toast.success(`Disetujui & tayang di Karya Pernah Dicustom (${category}).`);
    } finally {
      setPublishing(false);
    }
  };

  const handleUnpublish = async () => {
    if (!linkedPortfolio) return;
    setPublishing(true);
    try {
      await onTogglePublish(linkedPortfolio, false);
      toast.info('Karya disembunyikan dari publik.');
    } finally {
      setPublishing(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-line bg-cream/60 p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-bold uppercase tracking-wider text-espresso">
            Foto Produk Hasil Jadi (tampil ke pelanggan)
          </p>
          {isCustom && (
            <span
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                isPublished ? 'bg-emerald-600 text-white' : 'bg-white text-muted border border-line'
              }`}
            >
              {isPublished ? 'Tayang di Galeri Custom' : 'Belum Tayang Publik'}
            </span>
          )}
        </div>

        <PhotoUploader value={photos} onChange={setPhotos} max={4} />

        <div className="mt-3 flex justify-end">
          <button
            type="button"
            onClick={handleSavePhotosOnly}
            disabled={savingPhotos || photos.length === 0}
            className="btn-soft !min-h-[36px] !px-4 text-xs disabled:opacity-50"
          >
            {savingPhotos ? 'Menyimpan...' : 'Simpan Foto Saja'}
          </button>
        </div>
      </div>

      {review && (
        <div className="rounded-xl border border-line bg-white p-3.5 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="font-bold text-espresso">
              Feedback {review.name || order.name} ({review.city || city})
            </span>
            <span className="flex gap-0.5 text-gold">
              {[...Array(5)].map((_, k) => (
                <Star
                  key={k}
                  size={12}
                  fill={k < (Number(review.rating) || 5) ? 'currentColor' : 'none'}
                  className={k < (Number(review.rating) || 5) ? 'text-gold' : 'text-line'}
                />
              ))}
            </span>
          </div>
          <p className="mt-1 italic text-bark">"{review.text}"</p>
        </div>
      )}

      {isCustom && (
        <div className="space-y-3 rounded-xl border border-line bg-white p-4">
          <p className="text-xs font-bold uppercase tracking-wider text-teak">
            Publikasi ke Karya Pernah Dicustom
          </p>

          {needsCategoryCheck && (
            <div className="flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">
              <AlertCircle size={15} className="mt-0.5 shrink-0" />
              <span>
                Periksa <strong>Nama Karya</strong> dan <strong>Kategori Furnitur</strong> sebelum dipublikasikan agar masuk ke kategori yang tepat.
              </span>
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-bark">
                Nama Karya (tampil di Katalog &amp; Dashboard)
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Contoh: Lemari Pakaian 3 Pintu Jati / Meja Makan Custom"
                className="field !py-2 text-xs font-medium"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-bark">
                Kategori Furnitur
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="field !py-2 text-xs font-semibold"
              >
                {CATEGORY_OPTIONS.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-bark">
                Kota Pemesan
              </label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Contoh: Kota Jambi"
                className="field !py-2 text-xs"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-bark">
                Deskripsi Singkat Produk Jadi
              </label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Ceritakan bahan, finishing, dan spesifikasi barang jadi"
                className="field !py-2 text-xs"
              />
            </div>
          </div>

          <label className="flex cursor-pointer items-center gap-2 text-xs text-bark">
            <input
              type="checkbox"
              checked={showFeedback}
              onChange={(e) => setShowFeedback(e.target.checked)}
              className="h-4 w-4 accent-teak"
            />
            Tampilkan nama &amp; feedback pemesan di galeri publik
          </label>

          <div className="flex flex-wrap justify-end gap-2 pt-1">
            {isPublished && (
              <button
                type="button"
                onClick={handleUnpublish}
                disabled={publishing}
                className="btn-soft !min-h-[36px] !px-3.5 text-xs text-red-700"
              >
                <EyeOff size={13} /> Sembunyikan
              </button>
            )}
            <button
              type="button"
              onClick={handleApproveAndPublish}
              disabled={publishing || photos.length === 0}
              className="btn-primary !min-h-[36px] !px-4 text-xs disabled:opacity-50"
            >
              <Globe size={13} className="text-gold-light" />
              {publishing ? 'Memproses...' : isPublished ? 'Perbarui Publikasi' : 'Setujui & Publikasikan'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ==================== KARTU PESANAN RINGKAS DENGAN TAB BERSIH ==================== */
function OrderCard({
  order,
  riseIndex = 0,
  orders,
  review,
  linkedPortfolio,
  focusedTab,
  isHighlighted,
  onUpdateStatus,
  onUpdateOrder,
  onProposeAdjustment,
  onCancelAdjustment,
  onRemoveOrder,
  onPublishOrder,
  onTogglePublish,
  onRecordPayment,
  onVerifyPayment,
  onDeletePayment,
  onOpenReceipt,
  onOpenPhoto,
}) {
  const displayStatus = normalizeOrderStatus(order);
  const paySummary = getPaymentSummary(order);
  const pendingPayCount = paySummary.pendingRecords.length;
  const customerWaLink = buildCustomerWhatsAppReplyLink(order);
  const hasFinal = order.finalPrice != null && Number(order.finalPrice) > 0;
  const isLocked = isOrderPriceLocked(order);

  const resolvedStatus = normalizeOrderStatus(order);
  const isAgreed = Boolean(order.priceAgreedAt) || isLocked;
  const allowedStatuses =
    resolvedStatus === 'Diproses'
      ? ['Diproses', 'Dikirim', 'Selesai']
      : resolvedStatus === 'Dikirim'
        ? ['Dikirim', 'Selesai']
      : resolvedStatus === 'Selesai'
        ? ['Selesai']
        : resolvedStatus === 'Dibatalkan'
          ? ['Dibatalkan']
          : hasFinal && !isAgreed
            ? ['Harga Ditetapkan', 'Dibatalkan']
            : hasFinal || isLocked
              ? FORWARD_STATUSES
              : ALL_STATUSES;

  const [activeTab, setActiveTab] = useState(focusedTab || (pendingPayCount > 0 ? 'payment' : null));

  useEffect(() => {
    if (focusedTab) {
      setActiveTab(focusedTab);
    }
  }, [focusedTab]);

  const toggleTab = (tab) => setActiveTab((prev) => (prev === tab ? null : tab));

  const same = order.custom
    ? orders.filter((x) => x.id !== order.id && customKey(x) === customKey(order))
    : [];
  const sameDone = same.filter((x) => x.status === 'Selesai' || x.madeBefore).length;

  return (
    <article
      id={`order-card-${order.id}`}
      style={{ '--i': riseIndex }}
      className={`admin-rise overflow-hidden rounded-2xl border bg-white shadow-soft transition-all duration-300 ${
        isHighlighted
          ? 'border-gold ring-4 ring-gold/30'
          : 'border-line hover:border-gold/50'
      }`}
    >
      <div className="p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              {order.orderCode && (
                <span className="rounded-md bg-espresso px-2 py-0.5 font-mono text-[11px] font-bold tracking-wider text-gold-light">
                  {order.orderCode}
                </span>
              )}
              {order.custom && (
                <span className="rounded-full bg-sand px-2.5 py-0.5 text-[11px] font-bold text-teak">
                  Custom
                </span>
              )}
              <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${statusStyle[displayStatus] || 'bg-sand text-bark border-line'}`}>
                {displayStatus}
              </span>
              {hasFinal && isLocked && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                  <Lock size={10} /> Harga Terkunci
                </span>
              )}
              {pendingPayCount > 0 && (
                <span className="rounded-full bg-amber-500 px-2.5 py-0.5 text-[11px] font-bold text-white">
                  {pendingPayCount} Bukti Bayar Perlu Dicek
                </span>
              )}
              {order.priceAdjustment?.status === 'pending' && (
                <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-900">
                  Adendum Harga Menunggu
                </span>
              )}
              {order.priceAdjustment?.status === 'rejected' && (
                <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-[11px] font-bold text-red-700">
                  Adendum Ditolak
                </span>
              )}
            </div>

            <h2 className="mt-2 text-base font-bold text-espresso sm:text-lg">
              {order.product} <span className="font-normal text-muted">×{order.quantity}</span>
            </h2>

            <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
              <span className="font-semibold text-bark">{order.name}</span>
              <span>{order.phone || 'Tanpa WA'}</span>
              <span>
                {new Date(order.createdAt).toLocaleDateString('id-ID', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                })}
              </span>
            </div>
          </div>

          <div className="text-left sm:text-right">
            <p className="font-heading text-lg font-bold text-espresso">
              {order.finalPrice != null
                ? formatRupiah(order.finalPrice)
                : order.total > 0
                  ? `Est. ${formatRupiah(order.total)}`
                  : 'Belum ada harga'}
            </p>
            <p className="mt-0.5 text-xs font-semibold">
              <span className="text-muted">{order.payment} · </span>
              {paySummary.bill <= 0 ? (
                <span className="text-amber-700">Menunggu Harga</span>
              ) : !isLocked ? (
                <span className="text-amber-700">Menunggu Setuju Pelanggan</span>
              ) : paySummary.isPaidOff ? (
                <span className="text-emerald-700">LUNAS</span>
              ) : (
                <span className="text-teak">Sisa {formatRupiah(paySummary.remaining)}</span>
              )}
            </p>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-line/80 pt-3.5">
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => toggleTab('detail')}
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition ${
                activeTab === 'detail'
                  ? 'border-espresso bg-espresso text-gold-light'
                  : 'border-line bg-cream/70 text-bark hover:border-gold'
              }`}
            >
              <SlidersHorizontal size={13} />
              Detail &amp; Harga
              {activeTab === 'detail' ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
            </button>

            <button
              type="button"
              disabled={!isAgreed}
              title={!isAgreed ? 'Menunggu pelanggan menyetujui harga final' : undefined}
              onClick={() => {
                if (isAgreed) toggleTab('payment');
              }}
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition ${
                !isAgreed
                  ? 'cursor-not-allowed border-line/60 bg-cream/40 text-muted/60 opacity-60'
                  : activeTab === 'payment'
                    ? 'border-espresso bg-espresso text-gold-light'
                    : pendingPayCount > 0
                      ? 'border-amber-400 bg-amber-50 text-amber-900'
                      : 'border-line bg-cream/70 text-bark hover:border-gold'
              }`}
            >
              <Wallet size={13} />
              {paySummary.isTabung ? 'Buku Tabungan' : 'Pembayaran'}
              {pendingPayCount > 0 && (
                <span className="rounded-full bg-amber-500 px-1.5 py-0.2 text-[10px] font-bold text-white">
                  {pendingPayCount}
                </span>
              )}
              {activeTab === 'payment' ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
            </button>

            {displayStatus === 'Selesai' && (
              <button
                type="button"
                onClick={() => toggleTab('finished')}
                className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition ${
                  activeTab === 'finished'
                    ? 'border-espresso bg-espresso text-gold-light'
                    : 'border-line bg-cream/70 text-bark hover:border-gold'
                }`}
              >
                <Camera size={13} />
                Foto Jadi {order.custom ? '& Galeri' : ''}
                {activeTab === 'finished' ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Ubah status pesanan"
              value={displayStatus}
              onChange={async (e) => {
                const nextStatus = e.target.value;
                if (
                  (nextStatus === 'Harga Ditetapkan' ||
                    nextStatus === 'Diproses' ||
                    nextStatus === 'Dikirim' ||
                    nextStatus === 'Selesai') &&
                  !hasFinal
                ) {
                  toast.error('Isi dan simpan Harga Final dulu di tab Detail & Harga.');
                  setActiveTab('detail');
                  return;
                }
                if ((nextStatus === 'Dikirim' || nextStatus === 'Selesai') && hasFinal && !paySummary.isPaidOff) {
                  toast.error(`Pesanan belum lunas (sisa ${formatRupiah(paySummary.remaining)}). Catat atau verifikasi pembayaran dulu.`);
                  setActiveTab('payment');
                  return;
                }
                if (nextStatus === 'Dikirim' || nextStatus === 'Selesai') {
                  const ok = window.confirm(
                    nextStatus === 'Dikirim'
                      ? `Kirim pesanan ${order.orderCode || `#${order.id}`} (${order.name}) sekarang? Status tidak bisa dikembalikan ke Diproses.`
                      : `Tandai pesanan ${order.orderCode || `#${order.id}`} (${order.name}) sebagai Selesai? Status tidak bisa diubah lagi.`,
                  );
                  if (!ok) return;
                }
                if (nextStatus === 'Dibatalkan' && paySummary.paidAmount > 0) {
                  const ok = window.confirm(
                    `Pesanan ini sudah memiliki pembayaran terverifikasi sebesar ${formatRupiah(paySummary.paidAmount)}. Pastikan pengembalian dana (refund) telah disepakati dengan pelanggan. Tetap batalkan pesanan?`,
                  );
                  if (!ok) return;
                }
                try {
                  await onUpdateStatus(order, nextStatus);
                } catch {
                  // Error sudah ditangani di AppContext
                }
              }}
              className="field !min-h-[36px] !w-auto !py-1.5 text-xs font-semibold"
            >
              {allowedStatuses.map((s) => {
                const needPrice = !hasFinal && (s === 'Harga Ditetapkan' || s === 'Diproses' || s === 'Dikirim' || s === 'Selesai');
                const lockedPriceOption = s === 'Harga Ditetapkan' && isLocked;
                // Dikirim / Selesai hanya setelah lunas (kecuali status itu yang sedang dipakai).
                const needPaid =
                  !needPrice && (s === 'Dikirim' || s === 'Selesai') && s !== displayStatus && !paySummary.isPaidOff;
                return (
                    <option key={s} value={s} disabled={needPrice || lockedPriceOption || needPaid}>
              {needPrice ? `${s} (simpan harga dulu)` : needPaid ? `${s} (belum lunas)` : s}
    </option>
  );
})}
            </select>

            {customerWaLink && (
              <a
                href={customerWaLink}
                target="_blank"
                rel="noreferrer"
                title="Hubungi pemesan lewat WhatsApp"
                className="inline-flex min-h-[36px] items-center gap-1 rounded-xl bg-sage px-3 text-xs font-semibold text-white transition hover:opacity-90"
              >
                <MessageCircle size={13} /> WA
              </a>
            )}

            <button
              type="button"
              onClick={() => confirmDelete(`pesanan ${order.name}`, () => onRemoveOrder(order.id))}
              title="Hapus pesanan"
              className="grid h-9 w-9 place-items-center rounded-xl border border-line text-muted transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
            >
              <Trash2 size={14} />
            </button>
          </div>
        </div>
      </div>

      {activeTab && (
        <div className="border-t border-line bg-cream/35 p-4 sm:p-5">
          {activeTab === 'detail' && (
            <div>
              <dl className="grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
                <div>
                  <dt className="text-xs text-muted">Pemesan</dt>
                  <dd className="font-semibold text-espresso">{order.name}</dd>
                  {order.customerEmail && (
                    <dd className="mt-0.5 flex items-center gap-1 text-xs text-muted">
                      <Mail size={11} /> {order.customerEmail}
                    </dd>
                  )}
                </div>
                <div>
                  <dt className="text-xs text-muted">WhatsApp</dt>
                  <dd className="flex items-center gap-1 font-semibold text-espresso">
                    <Phone size={12} className="text-muted" /> {order.phone || '-'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted">Alamat Pengiriman</dt>
                  <dd className="font-medium text-espresso">{order.address}</dd>
                  {order.latitude != null && order.longitude != null && (
                    <a
                      href={`https://www.google.com/maps?q=${order.latitude},${order.longitude}`}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-0.5 inline-flex items-center gap-1 text-xs font-semibold text-teak underline"
                    >
                      <MapPin size={11} /> Buka Titik Maps
                    </a>
                  )}
                </div>
              </dl>

              {order.custom && (
                <div className="mt-4 space-y-1 rounded-xl border border-line bg-white p-3.5 text-xs text-bark">
                  <p>
                    <b>Finishing:</b> {order.custom.finish}
                    {order.custom.wood ? <> · <b>Konstruksi:</b> {order.custom.wood}</> : null}
                  </p>
                  <p><b>Spesifikasi:</b> {order.custom.options}</p>
                  {order.custom.needBy && <p><b>Target selesai:</b> {order.custom.needBy}</p>}
                  {order.custom.note && <p><b>Catatan pemesan:</b> {order.custom.note}</p>}
                </div>
              )}

              {order.custom && <CustomDesignPanel custom={order.custom} onOpenPhoto={onOpenPhoto} />}

              {order.custom && same.length > 0 && (
                <p className="mt-3 flex items-center gap-2 rounded-xl bg-sand/70 px-3.5 py-2.5 text-xs text-bark">
                  <History size={14} className="shrink-0 text-teak" />
                  Rancangan serupa sudah pernah dipesan <b>{same.length}×</b>
                  {sameDone > 0 && <> ({sameDone}× selesai)</>}.
                </p>
              )}

              <OwnerPricingForm
                order={order}
                onSave={onUpdateOrder}
                onProposeAdjustment={onProposeAdjustment}
                onCancelAdjustment={onCancelAdjustment}
              />
            </div>
          )}

          {activeTab === 'payment' && (
            <PaymentTabPanel
              order={order}
              onRecordPayment={onRecordPayment}
              onVerifyPayment={onVerifyPayment}
              onDeletePayment={onDeletePayment}
              onOpenReceipt={onOpenReceipt}
              onOpenPhoto={onOpenPhoto}
            />
          )}

          {activeTab === 'finished' && (
            <FinishedTabPanel
              order={order}
              review={review}
              linkedPortfolio={linkedPortfolio}
              onSaveFinishedPhotos={onUpdateOrder}
              onPublishOrder={onPublishOrder}
              onTogglePublish={onTogglePublish}
            />
          )}
        </div>
      )}
    </article>
  );
}

export default function Orders() {
  const {
    products,
    setStock,
    orders,
    testimonials,
    customPortfolio,
    updateOrderStatus,
    updateOrder,
    proposePriceAdjustment,
    cancelPriceAdjustment,
    removeOrder,
    publishCustomOrder,
    togglePortfolioPublish,
    submitOrderPayment,
    verifyOrderPayment,
    deleteOrderPayment,
    paymentSettings,
    savePaymentSettings,
  } = useApp();

  const [searchParams, setSearchParams] = useSearchParams();
  // ?status=… (dari kartu Ringkasan) langsung membuka tab yang sesuai.
  const [filter, setFilter] = useState(() => {
    const q = searchParams.get('status');
    return TAB_ITEMS.some((t) => t.key === q) ? q : 'Belum Direspon';
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [stockPrompt, setStockPrompt] = useState(null);
  const [lightboxPhoto, setLightboxPhoto] = useState(null);
  const [receiptOrder, setReceiptOrder] = useState(null);
  const [focusState, setFocusState] = useState({ orderId: null, tab: null, stamp: 0 });
  const [highlightedId, setHighlightedId] = useState(null);

  const findLinkedReadyProduct = useCallback(
    (order) => {
      if (!order || order.custom) return null;
      let matched = null;
      if (order.productId != null) {
        matched = products.find((p) => Number(p.id) === Number(order.productId)) || null;
      }
      if (!matched && order.product) {
        const targetName = String(order.product).trim().toLowerCase();
        matched =
          products.find((p) => String(p.name || '').trim().toLowerCase() === targetName) || null;
      }
      if (!matched || matched.stockStatus === 'Terjual') return null;
      return matched;
    },
    [products],
  );

  const handleUpdateOrderStatus = useCallback(
    async (order, nextStatus) => {
      await updateOrderStatus(order.id, nextStatus);
      toast.success(`Status diubah ke ${nextStatus}`);

      if (nextStatus === 'Diproses' || nextStatus === 'Dikirim' || nextStatus === 'Selesai') {
        const readyProduct = findLinkedReadyProduct(order);
        if (readyProduct) {
          setStockPrompt({ product: readyProduct, order, nextStatus });
        }
      }
    },
    [updateOrderStatus, findLinkedReadyProduct],
  );

  const handleConfirmMoveToMade = async (product) => {
    await setStock(product.id, 'Terjual');
    toast.success(`"${product.name}" dipindahkan ke Pernah Dibuat (Pre-Order).`);
    setStockPrompt(null);
  };

  const jumpToOrder = useCallback(
    (orderId, tab = 'payment') => {
      const target = orders.find((o) => Number(o.id) === Number(orderId));
      if (!target) return;
      setSearchQuery('');
      setFilter(statusToFilterTab(target));
      setFocusState({ orderId: Number(target.id), tab, stamp: Date.now() });
      setHighlightedId(Number(target.id));

      setTimeout(() => {
        const el = document.getElementById(`order-card-${target.id}`);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 120);

      setTimeout(() => {
        setHighlightedId((cur) => (cur === Number(target.id) ? null : cur));
      }, 3200);
    },
    [orders],
  );

  useEffect(() => {
    const qOrderId = searchParams.get('orderId');
    const qTab = searchParams.get('tab') || 'payment';
    if (!qOrderId || orders.length === 0) return;
    jumpToOrder(Number(qOrderId), qTab);
    setSearchParams({}, { replace: true });
  }, [searchParams, orders.length, jumpToOrder, setSearchParams]);

  const pendingPaymentAlerts = useMemo(() => {
    const items = [];
    orders.forEach((order) => {
      const summary = getPaymentSummary(order);
      summary.pendingRecords.forEach((rec) => {
        const isFull = summary.remaining > 0 && Number(rec.amount) >= summary.remaining;
        items.push({
          key: `${order.id}-${rec.id}`,
          orderId: order.id,
          orderCode: order.orderCode || `#${order.id}`,
          name: order.name,
          product: order.product,
          amount: rec.amount,
          method: rec.method,
          label: summary.isTabung
            ? isFull
              ? 'Pelunasan Tabung'
              : 'Cicilan Tabung'
            : 'Bayar Tunai',
        });
      });
    });
    return items;
  }, [orders]);

  const trimmedQuery = searchQuery.trim().toLowerCase();

  const list = useMemo(() => {
    if (trimmedQuery) {
      return orders.filter((o) => {
        const hay = [
          o.orderCode,
          String(o.id),
          o.name,
          o.phone,
          o.customerEmail,
          o.product,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        return hay.includes(trimmedQuery);
      });
    }

    return orders.filter((o) => statusToFilterTab(o) === filter);
  }, [orders, filter, trimmedQuery]);

  const countForTab = (key) => orders.filter((o) => statusToFilterTab(o) === key).length;
  const bankCount = paymentSettings?.accounts?.length || 0;
  const hasQris = Boolean(paymentSettings?.qrisImage);

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-tight text-[#1A1410]">Pesanan</h1>
          <button
            type="button"
            onClick={() => setShowSettingsModal(true)}
            className="group inline-flex min-h-[46px] items-center gap-3 rounded-2xl border border-gold/40 bg-white px-3.5 py-2 text-left shadow-soft transition hover:border-gold hover:bg-cream"
          >
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-espresso text-gold-light transition group-hover:scale-105">
              <Landmark size={15} />
            </span>
            <span className="leading-tight">
              <span className="block text-xs font-bold text-espresso">Rekening &amp; QRIS</span>
              <span className="block text-[11px] text-muted">
                {bankCount > 0 ? `${bankCount} rekening` : 'Belum diatur'}
                {hasQris ? ' · QRIS aktif' : ''}
              </span>
            </span>
          </button>
      </div>

      {pendingPaymentAlerts.length > 0 && (
        <div className="mb-4 rounded-2xl border border-amber-300 bg-amber-50/80 p-3.5 shadow-soft">
          <p className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-900">
            <Bell size={14} className="text-amber-700" />
            {pendingPaymentAlerts.length} Konfirmasi Pembayaran / Cicilan Menunggu Dicek
          </p>
          <div className="flex flex-col gap-2">
            {pendingPaymentAlerts.map((al) => (
              <button
                key={al.key}
                type="button"
                onClick={() => jumpToOrder(al.orderId, 'payment')}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-white px-3.5 py-2.5 text-left text-xs transition hover:border-gold hover:bg-cream"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded bg-espresso px-1.5 py-0.5 font-mono text-[10px] font-bold text-gold-light">
                      {al.orderCode}
                    </span>
                    <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                      {al.label}
                    </span>
                    <span className="font-bold text-espresso">{al.name}</span>
                  </div>
                  <p className="mt-0.5 truncate text-muted">
                    Mengirim <strong className="text-emerald-700">{formatRupiah(al.amount)}</strong> ({al.method}) · {al.product}
                  </p>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1 font-bold text-teak">
                  Cek Bukti <ArrowRight size={13} />
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Kotak Pencarian Cepat berdasarkan Kode/ID Pesanan */}
      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search
            size={16}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari ID / Kode Pesanan (mis. MLK-261125-...), nama pemesan, WA, atau produk..."
            className="field !min-h-[42px] !py-2 !pl-10 !pr-9 text-sm"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Hapus pencarian"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-muted hover:bg-sand hover:text-espresso"
            >
              <X size={14} />
            </button>
          )}
        </div>
        {trimmedQuery && (
          <p className="text-xs font-semibold text-teak">
            Hasil lintas semua status: <strong>{list.length}</strong> pesanan
          </p>
        )}
      </div>

      {/* Filter Status Terpisah */}
      {!trimmedQuery && (
        <div
          role="group"
          aria-label="Saring status pesanan"
          className="no-scrollbar mb-5 flex items-stretch gap-1 overflow-x-auto border-y border-[#1B130D]/12"
        >
          {TAB_ITEMS.map((t) => {
            const count = countForTab(t.key);
            const active = filter === t.key;
            const Icon = t.icon;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setFilter(t.key)}
                aria-pressed={active}
                className={`group relative flex min-w-[96px] shrink-0 flex-1 flex-col items-center justify-center gap-2 border-b-2 px-3 py-3 text-center transition-colors duration-200 sm:py-4 ${
                  active
                    ? 'border-[#6E3F22] text-[#1B130D]'
                    : `border-transparent hover:text-[#1B130D] ${count ? 'text-[#1B130D]/55' : 'text-[#1B130D]/30'}`
                }`}
              >
                <span className="relative">
                  <Icon
                    size={22}
                    strokeWidth={1.6}
                    className={`transition-transform duration-300 ease-out group-hover:-translate-y-0.5 ${
                      active ? 'text-[#6E3F22]' : 'text-current'
                    }`}
                  />
                  {count > 0 && (
                    <span className="absolute -right-3 -top-2 rounded-full bg-[#D8A85A] px-1.5 text-[10px] font-semibold tabular-nums text-[#19130F]">
                      {count}
                    </span>
                  )}
                </span>
                <span className={`whitespace-nowrap text-[11.5px] tracking-wide ${active ? 'font-semibold' : 'font-medium'}`}>
                  {t.label}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {list.length === 0 ? (
        <div className="card px-6 py-14 text-center">
          <ShoppingBag size={36} className="mx-auto text-wood" />
          <p className="mt-3 text-base font-semibold text-espresso">
            {trimmedQuery
              ? `Tidak ditemukan pesanan untuk "${searchQuery}"`
              : filter === 'Belum Direspon'
                ? 'Semua pesanan masuk sudah direspon'
                : `Tidak ada pesanan pada tab ${filter}`}
          </p>
          <p className="mx-auto mt-1 max-w-md text-xs text-muted">
            {trimmedQuery
              ? 'Pastikan kode pesanan (mis. MLK-261125-...) atau nama pemesan sudah benar.'
              : filter === 'Belum Direspon'
                ? 'Pilih tab Harga Ditetapkan, Diproses, Selesai, Dibatalkan, atau cari langsung lewat ID pesanan di atas.'
                : 'Pesanan akan otomatis muncul di sini saat statusnya diperbarui.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3.5">
          {list.map((o, oi) => {
            const orderReview = testimonials.find((t) => Number(t.orderId) === Number(o.id));
            const linkedPortfolio =
              customPortfolio.find((c) => Number(c.id) === Number(o.publishedPortfolioId)) ||
              customPortfolio.find((c) => Number(c.orderId) === Number(o.id)) ||
              null;
            const isFocused = Number(focusState.orderId) === Number(o.id);

            return (
              <OrderCard
                key={`${o.id}-${isFocused ? focusState.stamp : 0}`}
                order={o}
                riseIndex={oi}
                orders={orders}
                review={orderReview}
                linkedPortfolio={linkedPortfolio}
                focusedTab={isFocused ? focusState.tab : null}
                isHighlighted={Number(highlightedId) === Number(o.id)}
                onUpdateStatus={handleUpdateOrderStatus}
                onUpdateOrder={updateOrder}
                onProposeAdjustment={proposePriceAdjustment}
                onCancelAdjustment={cancelPriceAdjustment}
                onRemoveOrder={removeOrder}
                onPublishOrder={publishCustomOrder}
                onTogglePublish={togglePortfolioPublish}
                onRecordPayment={submitOrderPayment}
                onVerifyPayment={verifyOrderPayment}
                onDeletePayment={deleteOrderPayment}
                onOpenReceipt={setReceiptOrder}
                onOpenPhoto={setLightboxPhoto}
              />
            );
          })}
        </div>
      )}

      <AnimatePresence>
        {stockPrompt && (
          <MoveStockPromptModal
            prompt={stockPrompt}
            onConfirmMove={handleConfirmMoveToMade}
            onKeepReady={() => setStockPrompt(null)}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showSettingsModal && (
          <PaymentSettingsModal
            settings={paymentSettings}
            onSave={savePaymentSettings}
            onClose={() => setShowSettingsModal(false)}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {receiptOrder && (
          <PaymentReceiptModal order={receiptOrder} onClose={() => setReceiptOrder(null)} />
        )}
      </AnimatePresence>

      {lightboxPhoto && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-espresso/85 p-4 backdrop-blur-sm"
          onClick={() => setLightboxPhoto(null)}
        >
          <div
            className="relative max-h-[90vh] max-w-3xl overflow-hidden rounded-2xl border border-gold/40 bg-cream p-3 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-2 flex items-center justify-between gap-4 px-1">
              <p className="truncate text-sm font-bold text-espresso">{lightboxPhoto.name}</p>
              <button
                type="button"
                onClick={() => setLightboxPhoto(null)}
                className="grid h-8 w-8 place-items-center rounded-full bg-sand text-espresso hover:bg-espresso hover:text-gold-light"
                aria-label="Tutup pratinjau"
              >
                <X size={16} />
              </button>
            </div>
            <img
              src={lightboxPhoto.src}
              alt={lightboxPhoto.name}
              className="max-h-[78vh] w-auto rounded-xl object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
}