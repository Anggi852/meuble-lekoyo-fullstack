import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { GoogleLogin } from '@react-oauth/google';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { toast } from 'sonner';
import {
  ClipboardList,
  Crown,
  MapPin,
  MessageCircle,
  ArrowRight,
  ArrowUpRight,
  Package,
  ChevronDown,
  Star,
  Camera,
  ZoomIn,
  X,
  Receipt,
  Upload,
  Copy,
  Check,
  Building2,
  QrCode,
  AlertCircle,
  History,
  LayoutGrid,
  Ruler,
  Palette,
  SlidersHorizontal,
  CalendarDays,
  StickyNote,
  PencilRuler,
  Wallet,
} from 'lucide-react';
import { STORE } from '../data/store';

// Kartu putih di bagian Detail pesanan: ikon + judul, lalu isinya.
function DetailCard({ icon: Icon, title, children, className = '' }) {
  return (
    <div className={`rounded-xl border border-[#E8DFD2] bg-white p-4 shadow-[0_1px_2px_rgba(27,19,13,0.04)] sm:p-5 ${className}`}>
      {title && (
        <p className="flex items-center gap-2 text-[14.5px] font-semibold text-[#1B130D]">
          {Icon && <Icon size={17} strokeWidth={1.7} className="text-[#6E3F22]" />}
          {title}
        </p>
      )}
      <div className={title ? 'mt-3' : ''}>{children}</div>
    </div>
  );
}

// "Label: isi" ditampilkan dengan isi tebal, satu pilihan per baris.
function OptionLines({ items }) {
  return (
    <div className="space-y-0.5">
      {items.map((it, i) => {
        const at = it.indexOf(': ');
        return (
          <p key={`${i}-${it}`}>
            {at > 0 ? (
              <>
                <span className="text-[#1B130D]/70">{it.slice(0, at)}:</span> <strong className="font-semibold">{it.slice(at + 2)}</strong>
              </>
            ) : (
              <strong className="font-semibold">{it.charAt(0).toUpperCase() + it.slice(1)}</strong>
            )}
          </p>
        );
      })}
    </div>
  );
}
import Modal from '../components/Modal';
import PaymentReceiptModal from '../components/PaymentReceiptModal';
import { useApp } from '../context/AppContext';
import { extractApiError } from '../services/api';
import { WA_BASE } from '../services/whatsapp';
import { formatRupiah } from '../utils/format';
import { compressImageFile, getProductImages } from '../utils/image';
import { CompactOrderRow, DeadlineRing, FadeImg, OrderCode, OrderStepper, StatusPill } from '../components/orders/OrderParts';
import CustomDesignVisual from '../components/orders/CustomDesignVisual';
import SketchReveal from '../components/orders/SketchReveal';
import ShopStamp from '../components/orders/ShopStamp';
import { ClipRevealText } from '../components/about/primitives';
import {
  buildSteps,
  buyerStatus,
  cashDeadlineOf,
  hasCustomVisual,
  monthsFromNow,
  tabungDateBounds,
  tabungDueOf,
  isReadyStock,
  lastVerifiedDate,
  sketchLevel,
  sketchOf,
  statusKeyOf,
} from '../components/orders/orderSteps';
import { getPaymentSummary } from '../utils/payment';

const hasActivePayments = (order) =>
  Array.isArray(order?.paymentRecords) &&
  order.paymentRecords.some(
    (r) => r.status === 'Terverifikasi' || r.status === 'Menunggu Verifikasi',
  );

const isOrderPriceLocked = (order) => Boolean(order?.priceAgreedAt) || hasActivePayments(order);

const normalizeStatus = (order) => {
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

const SEEN_KEY = 'lekoyo_orders_seen';

const onlyDigits = (val) => String(val ?? '').replace(/\D/g, '');

export default function MyOrders() {
  const {
    user,
    isOwner,
    myOrders,
    loadMyOrders,
    loginWithGoogle,
    testimonials,
    submitOrderReview,
    submitOrderPayment,
    agreeOrderPrice,
    respondPriceAdjustment,
    paymentSettings,
    products,
  } = useApp();

  const [agreeingId, setAgreeingId] = useState(null);
  // Tanggal target lunas Tabung yang dipilih pembeli sebelum menyetujui harga, per pesanan.
  const [dueDates, setDueDates] = useState({});
  const [respondingAdjId, setRespondingAdjId] = useState(null);
  const [rejectAdjOrderId, setRejectAdjOrderId] = useState(null);
  const [rejectAdjNote, setRejectAdjNote] = useState('');

  const [reviewOrder, setReviewOrder] = useState(null);
  const [rating, setRating] = useState(5);
  const [city, setCity] = useState('');
  const [reviewText, setReviewText] = useState('');
  const [sendingReview, setSendingReview] = useState(false);
  const [zoomPhoto, setZoomPhoto] = useState(null);

  const [payOrder, setPayOrder] = useState(null);
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState('Transfer Bank');
  const [payAccountLabel, setPayAccountLabel] = useState('');
  const [payDate, setPayDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [payNote, setPayNote] = useState('');
  const [payProof, setPayProof] = useState('');
  const [uploadingProof, setUploadingProof] = useState(false);
  const [submittingPay, setSubmittingPay] = useState(false);
  const [copiedAcc, setCopiedAcc] = useState('');
  const [copiedCode, setCopiedCode] = useState('');

  const [receiptOrder, setReceiptOrder] = useState(null);

  const [openIds, setOpenIds] = useState(() => new Set());
  const [openDetails, setOpenDetails] = useState(() => new Set());
  // Waktu saat halaman dibuka, untuk hitung mundur pelunasan.
  const [now] = useState(() => Date.now());
  const reduceMotion = useReducedMotion();
  // Status saat kunjungan sebelumnya, untuk penanda "Baru" (diambil sekali saat halaman dibuka).
  const [seenBefore] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(SEEN_KEY) || '{}') || {};
    } catch {
      return {};
    }
  });
  const productById = useMemo(
    () => new Map((Array.isArray(products) ? products : []).map((p) => [Number(p.id), p])),
    [products],
  );

  useEffect(() => {
    if (!Array.isArray(myOrders) || myOrders.length === 0) return;
    const nextSeen = {};
    myOrders.forEach((o) => {
      nextSeen[o.id] = statusKeyOf(o, normalizeStatus(o), getPaymentSummary(o));
    });
    try {
      localStorage.setItem(SEEN_KEY, JSON.stringify(nextSeen));
    } catch {
      // penyimpanan penuh / diblokir: penanda "Baru" dilewati
    }
  }, [myOrders]);

  useEffect(() => {
    if (!user || isOwner) return undefined;
    loadMyOrders();
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') {
        loadMyOrders();
      }
    }, 15000);
    return () => clearInterval(timer);
  }, [user, isOwner, loadMyOrders]);

  const handleGoogleSuccess = async (res) => {
    try {
      await loginWithGoogle(res.credential);
      toast.success('Berhasil masuk dengan Google.');
    } catch (err) {
      toast.error(extractApiError(err, 'Gagal masuk dengan Google.'));
    }
  };

  const handleAgreePrice = async (order) => {
    const isTabung = String(order.payment || '').toLowerCase().includes('tabung');
    const due = dueDates[order.id];
    if (isTabung && !due) {
      toast.error('Pilih dulu tanggal target lunas tabungan.');
      return;
    }
    setAgreeingId(order.id);
    try {
      await agreeOrderPrice(order.id, isTabung ? { tabungDueDate: due } : {});
      toast.success('Harga final disepakati & terkunci! Anda kini bisa lanjut membayar.');
    } catch {
      // Error sudah ditangani di AppContext
    } finally {
      setAgreeingId(null);
    }
  };

  const handleRespondAdjustment = async (orderId, decision, note = '') => {
    setRespondingAdjId(orderId);
    try {
      await respondPriceAdjustment(orderId, { decision, note: note.trim() });
      if (decision === 'approve') {
        toast.success('Penyesuaian harga disetujui. Total & sisa tagihan telah diperbarui.');
      } else {
        toast.info('Penyesuaian harga ditolak. Harga lama tetap berlaku; silakan diskusikan di WA.');
      }
      setRejectAdjOrderId(null);
      setRejectAdjNote('');
    } catch {
      // Error sudah ditangani di AppContext
    } finally {
      setRespondingAdjId(null);
    }
  };

  const openPayModal = (order) => {
    const summary = getPaymentSummary(order);
    const accounts = paymentSettings?.accounts || [];
    const defaultAcc = accounts[0]
      ? `${accounts[0].bankName} - ${accounts[0].accountNumber}`
      : '';
    setPayOrder(order);
    setPayAmount(summary.isTabung ? '' : summary.remaining > 0 ? String(summary.remaining) : '');
    setPayMethod(accounts.length > 0 ? 'Transfer Bank' : paymentSettings?.qrisImage ? 'QRIS' : 'Transfer Bank');
    setPayAccountLabel(defaultAcc);
    setPayDate(new Date().toISOString().slice(0, 10));
    setPayNote(
      summary.isTabung
        ? `Setoran Tabungan ke-${summary.verifiedRecords.length + 1}`
        : 'Pembayaran Tunai',
    );
    setPayProof('');
  };

  const handleProofFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('File bukti pembayaran harus berupa gambar.');
      return;
    }
    setUploadingProof(true);
    try {
      const dataUrl = await compressImageFile(file);
      setPayProof(dataUrl);
      toast.success('Foto bukti pembayaran siap dikirim.');
    } catch (err) {
      toast.error(err.message || 'Gagal memproses gambar bukti pembayaran.');
    } finally {
      setUploadingProof(false);
    }
  };

  const handleCopyOrderCode = async (code) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      toast.success(`Kode pesanan ${code} disalin.`);
      setTimeout(() => setCopiedCode((cur) => (cur === code ? '' : cur)), 1800);
    } catch {
      toast.error(`Kode tidak bisa disalin otomatis. Kode pesanan Anda: ${code}`);
    }
  };

  const handleCopyAccount = (accNumber) => {
    navigator.clipboard?.writeText(accNumber);
    setCopiedAcc(accNumber);
    toast.success(`Nomor rekening ${accNumber} disalin.`);
    setTimeout(() => setCopiedAcc(''), 2000);
  };

  const payOrderSummary = payOrder ? getPaymentSummary(payOrder) : null;
  const numericPayAmount = Number(onlyDigits(payAmount)) || 0;
  const isOverRemaining =
    Boolean(payOrderSummary) && numericPayAmount > payOrderSummary.remaining;

  const handleSubmitPayment = async (e) => {
    e.preventDefault();
    if (!payOrder || !payOrderSummary) return;
    if (!numericPayAmount || numericPayAmount < 1000) {
      toast.error('Masukkan nominal pembayaran minimal Rp 1.000 (hanya angka).');
      return;
    }
    if (numericPayAmount > payOrderSummary.remaining) {
      toast.error(
        `Nominal tidak boleh melebihi sisa tagihan (${formatRupiah(payOrderSummary.remaining)}).`,
      );
      return;
    }
    if (payMethod !== 'Tunai di Toko' && !payProof) {
      toast.error('Unggah foto bukti transfer / QRIS terlebih dahulu.');
      return;
    }
    setSubmittingPay(true);
    try {
      await submitOrderPayment(payOrder.id, {
        amount: numericPayAmount,
        date: payDate,
        method: payMethod,
        accountLabel: payMethod === 'Transfer Bank' ? payAccountLabel : '',
        note: payNote.trim(),
        proofImage: payProof,
      });
      toast.success('Bukti pembayaran terkirim! Menunggu verifikasi Pak Nanang.');
      setPayOrder(null);
    } catch {
      // Error sudah ditangani di AppContext
    } finally {
      setSubmittingPay(false);
    }
  };

  const openReviewModal = (order) => {
    const guessedCity = String(order.address || '').split(',').pop().trim().slice(0, 50);
    setReviewOrder(order);
    setRating(5);
    setCity(guessedCity || 'Jambi');
    setReviewText('');
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (reviewText.trim().length < 5) {
      toast.error('Tuliskan ulasan minimal 5 karakter.');
      return;
    }
    setSendingReview(true);
    try {
      await submitOrderReview({
        orderId: reviewOrder.id,
        rating,
        city: city.trim(),
        text: reviewText.trim(),
      });
      toast.success('Terima kasih! Ulasan Anda sudah tampil.');
      setReviewOrder(null);
    } catch {
      // Error sudah ditangani di AppContext
    } finally {
      setSendingReview(false);
    }
  };

  const buildWaLink = (order, customIntro = '') => {
    const summary = getPaymentSummary(order);
    const est = Number(order.estimatedPrice ?? order.total) || 0;
    const hargaText =
      order.finalPrice != null
        ? `Harga Final: ${formatRupiah(order.finalPrice)} (Terbayar: ${formatRupiah(summary.paidAmount)}, Sisa: ${formatRupiah(summary.remaining)})`
        : est > 0
          ? `Estimasi Awal: ${formatRupiah(est)}`
          : 'Harga: Menunggu konfirmasi Owner';
    const text = [
      customIntro || 'Halo Pak Nanang, saya ingin konfirmasi pesanan saya:',
      `• Kode Pesanan: ${order.orderCode || `#${order.id}`}`,
      `• Produk: ${order.product} (${order.quantity} unit)`,
      `• Sistem Bayar: ${order.payment}`,
      `• ${hargaText}`,
      `• Status: ${normalizeStatus(order)}`,
    ].join('\n');
    const sep = WA_BASE.includes('?') ? '&' : '?';
    return `${WA_BASE}${sep}text=${encodeURIComponent(text)}`;
  };

  const fmtDate = (v) => {
    const d = v ? new Date(v) : null;
    return d && !Number.isNaN(d.getTime())
      ? d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
      : '—';
  };

  // Foto: produk katalog, lalu foto hasil jadi (pesanan custom), selain itu ikon.
  const thumbOf = (order) => {
    const p = productById.get(Number(order.productId));
    const fromProduct = p ? getProductImages(p)[0]?.url || p.image : '';
    return fromProduct || order.finishedPhotos?.[0]?.url || '';
  };

  if (isOwner) {
    return (
      <section className="mx-auto max-w-2xl px-4 py-16 text-center sm:px-6">
        <div className="rounded-3xl border border-gold/35 bg-sand/60 p-8 shadow-soft">
          <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-espresso text-gold-light">
            <Crown size={28} className="text-gold" />
          </div>
          <h1 className="font-heading text-2xl font-bold text-espresso sm:text-3xl">
            Halaman Khusus Pelanggan
          </h1>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted">
            Anda sedang login sebagai Owner. Buka Dashboard Owner untuk mengelola pesanan &amp; verifikasi pembayaran.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link to="/admin/orders" className="btn-primary text-sm">
              <Crown size={16} className="text-gold-light" /> Buka Pesanan Masuk
            </Link>
            <Link to="/" className="btn-soft text-sm">
              Kembali ke Beranda
            </Link>
          </div>
        </div>
      </section>
    );
  }

  if (!user) {
    return (
      <section className="mx-auto max-w-2xl px-4 py-16 text-center sm:px-6">
        <div className="rounded-3xl border border-gold/30 bg-sand/60 p-8 shadow-soft">
          <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-espresso text-gold-light">
            <ClipboardList size={28} />
          </div>
          <h1 className="font-heading text-2xl font-bold text-espresso sm:text-3xl">
            Pesanan Saya
          </h1>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted">
            Masuk dengan akun Google Anda untuk melihat status pesanan, menyetujui harga final, memantau buku tabungan, dan mengunduh bukti pelunasan.
          </p>
          <div className="mt-6 flex justify-center">
            <GoogleLogin
              onSuccess={handleGoogleSuccess}
              onError={() => toast.error('Login Google dibatalkan atau gagal.')}
              shape="pill"
              text="signin_with"
              locale="id"
            />
          </div>
        </div>
      </section>
    );
  }

  const isActiveOrder = (o) => {
    const s = normalizeStatus(o);
    return s !== 'Selesai' && s !== 'Dibatalkan';
  };
  const activeOrders = myOrders.filter(isActiveOrder);
  const pastOrders = myOrders.filter((o) => !isActiveOrder(o));
  const cardList = activeOrders;
  const rowList = pastOrders;

  const toggleOpen = (id) =>
    setOpenIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const toggleDetail = (id) =>
    setOpenDetails((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const BTN_PRIMARY =
    'group inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#1B130D] px-4 text-[14px] font-medium text-[#FAF6F0] transition-colors duration-300 hover:bg-[#6E3F22] disabled:opacity-60';
  const BTN_SECONDARY =
    'group inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-[#DDD3C5] bg-transparent px-4 text-[14px] text-[#1B130D] transition-colors duration-300 hover:border-[#C8B9A6] hover:bg-[#EAE1D4]';
  const arrow = <ArrowRight size={15} className="transition-transform duration-300 group-hover:translate-x-1" />;
  const outArrow = (
    <ArrowUpRight size={15} className="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
  );

  // Kotak "Langkah berikutnya": isinya mengikuti tahap pesanan.
  const renderNextStep = (order, c) => {
    const chat = (label = 'Chat Pak Nanang', intro = '', primary = false) => (
      <a href={buildWaLink(order, intro)} target="_blank" rel="noreferrer" className={primary ? BTN_PRIMARY : BTN_SECONDARY}>
        {label} {outArrow}
      </a>
    );
    const receiptBtn = (
      <button type="button" onClick={() => setReceiptOrder(order)} className={BTN_SECONDARY}>
        <Receipt size={15} /> {c.paySummary.isPaidOff ? 'Bukti pelunasan' : 'Kwitansi'}
      </button>
    );

    if (c.isCancelled) {
      return { key: 'batal', text: 'Pesanan ini dibatalkan. Hubungi Pak Nanang bila ingin memesan ulang.', actions: chat() };
    }

    if (c.pendingAdj) {
      const adj = c.pendingAdj;
      return {
        key: 'adendum',
        body: (
          <>
            <p className="text-[15px] text-[#1B130D]">
              Pak Nanang mengajukan perubahan harga{' '}
              <span className="text-[#1B130D]/45 line-through">{formatRupiah(adj.previousPrice)}</span> →{' '}
              <strong className="font-semibold">{formatRupiah(adj.proposedPrice)}</strong>
            </p>
            <p className="mt-1 text-[13px] text-[#1B130D]/65">Alasan: {adj.reason}</p>
            <p className="mt-1 text-[12px] text-[#1B130D]/50">Harga baru hanya berlaku bila Anda setujui. Pembayaran dijeda sampai ada keputusan.</p>
            {rejectAdjOrderId === order.id && (
              <input
                type="text"
                value={rejectAdjNote}
                onChange={(e) => setRejectAdjNote(e.target.value)}
                placeholder="Catatan penolakan (opsional)"
                className="field mt-3 w-full !py-2 text-sm"
              />
            )}
          </>
        ),
        actions:
          rejectAdjOrderId === order.id ? (
            <>
              <button
                type="button"
                disabled={respondingAdjId === order.id}
                onClick={() => handleRespondAdjustment(order.id, 'reject', rejectAdjNote)}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-red-600 px-4 text-[14px] font-medium text-white hover:bg-red-700 disabled:opacity-60"
              >
                Konfirmasi tolak
              </button>
              <button type="button" onClick={() => setRejectAdjOrderId(null)} className={BTN_SECONDARY}>
                Batal
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                disabled={respondingAdjId === order.id}
                onClick={() => handleRespondAdjustment(order.id, 'approve')}
                className={BTN_PRIMARY}
              >
                Setujui perubahan {arrow}
              </button>
              <button
                type="button"
                disabled={respondingAdjId === order.id}
                onClick={() => {
                  setRejectAdjOrderId(order.id);
                  setRejectAdjNote('');
                }}
                className={BTN_SECONDARY}
              >
                Tolak
              </button>
            </>
          ),
      };
    }

    if (!c.hasFinalPrice) {
      return {
        key: 'hitung',
        text: `${order.custom ? 'Pak Nanang sedang menghitung harga dari rancangan Anda.' : 'Pak Nanang sedang menghitung harga final.'}${
          c.estPrice > 0 ? ` Estimasi awal ${formatRupiah(c.estPrice)}.` : ''
        }`,
        actions: chat(
          'Tanya Pak Nanang',
          order.custom?.size
            ? `Halo Pak Nanang, saya ingin menanyakan harga pesanan custom saya (${[order.custom.size, order.custom.finish].filter(Boolean).join(', ')}):`
            : '',
        ),
      };
    }

    if (!c.isLocked) {
      return {
        key: 'setujui',
        body: (
          <>
            <p className="text-[15px] text-[#1B130D]">Harga final dari Pak Nanang sudah masuk.</p>
            {c.paySummary.isTabung ? (
              <div className="mt-3">
                <p className="text-[13.5px] text-[#1B130D]/70">Target lunas tabungan</p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  {[3, 6, 12].map((m) => {
                    const v = monthsFromNow(m);
                    const on = dueDates[order.id] === v;
                    return (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setDueDates((d) => ({ ...d, [order.id]: v }))}
                        aria-pressed={on}
                        className={`rounded-full border px-3.5 py-1.5 text-[13px] font-medium transition ${
                          on ? 'border-[#1B130D] bg-[#1B130D] text-white' : 'border-[#1B130D]/20 text-[#1B130D]/75 hover:border-[#1B130D]/50'
                        }`}
                      >
                        {m} bulan
                      </button>
                    );
                  })}
                  <input
                    type="date"
                    {...tabungDateBounds()}
                    value={dueDates[order.id] || ''}
                    onChange={(e) => setDueDates((d) => ({ ...d, [order.id]: e.target.value }))}
                    aria-label="Tanggal target lunas tabungan"
                    className="rounded-full border border-[#1B130D]/20 bg-white px-3.5 py-1.5 text-[13px] text-[#1B130D] outline-none focus:border-[#1B130D]/60"
                  />
                </div>
                {dueDates[order.id] && (
                  <p className="mt-2 text-[13px] text-[#1B130D]/70">
                    Lunas paling lambat <strong className="font-semibold text-[#1B130D]">{fmtDate(`${dueDates[order.id]}T12:00:00`)}</strong>
                  </p>
                )}
              </div>
            ) : (
              <p className="mt-1 text-[13.5px] leading-relaxed text-[#1B130D]/60">
                Setelah disetujui harga terkunci, dan pelunasan tunai paling lambat 7 hari.
              </p>
            )}
          </>
        ),
        actions: (
          <>
            <button type="button" onClick={() => handleAgreePrice(order)} disabled={agreeingId === order.id} className={BTN_PRIMARY}>
              {agreeingId === order.id ? 'Menyetujui...' : 'Setujui & lanjut bayar'} {arrow}
            </button>
            {chat('Tanya dulu', 'Halo Pak Nanang, saya ingin bertanya / negosiasi harga final untuk pesanan ini:')}
          </>
        ),
      };
    }

    if (!c.paySummary.isPaidOff) {
      const ps = c.paySummary;
      const daysLeft = c.deadline ? Math.max(0, Math.ceil((c.deadline.getTime() - now) / 86400000)) : null;
      const overdue = c.deadline ? now > c.deadline.getTime() : false;
      return {
        key: 'bayar',
        body: (
          <>
            {c.deadline ? (
              <div className="flex items-center gap-3">
                <DeadlineRing daysLeft={daysLeft} total={c.deadlineTotal} overdue={overdue} />
                <div>
                  <p className="text-[15px] text-[#1B130D]">
                    Lunasi sebelum <strong className="font-semibold">{fmtDate(c.deadline)}</strong>
                  </p>
                  <p className={`text-[13px] tabular-nums ${overdue ? 'font-medium text-red-700' : 'text-[#6B5E52]'}`}>
                    {overdue ? 'Lewat jatuh tempo, hubungi Pak Nanang' : daysLeft > 1 ? `Sisa ${daysLeft} hari` : 'Hari terakhir'}
                  </p>
                </div>
              </div>
            ) : (
              <p className="text-[15px] text-[#1B130D]">{ps.isTabung ? 'Setor tabungan kapan saja sampai lunas.' : 'Lanjutkan pembayaran.'}</p>
            )}
            <div className="mt-3 h-[6px] overflow-hidden rounded-full bg-[#1B130D]/10">
              <motion.div
                className="h-full origin-left rounded-full bg-[#1B130D]"
                initial={{ scaleX: 0 }}
                animate={{ scaleX: ps.percent / 100 }}
                transition={{ duration: 1, ease: [0.22, 1, 0.36, 1], delay: 0.5 }}
              />
            </div>
            <p className="mt-1.5 flex justify-between text-[12.5px] text-[#1B130D]/60">
              <span>
                Terkumpul <strong className="font-semibold text-[#1B130D]">{formatRupiah(ps.paidAmount)}</strong>
              </span>
              <span>
                Sisa <strong className="font-semibold text-[#1B130D]">{formatRupiah(ps.remaining)}</strong>
              </span>
            </p>
            {ps.pendingAmount > 0 && (
              <p className="mt-1.5 text-[12.5px] text-amber-800">
                {formatRupiah(ps.pendingAmount)} sedang dicek Pak Nanang.
              </p>
            )}
          </>
        ),
        actions: (
          <>
            <button type="button" onClick={() => openPayModal(order)} className={BTN_PRIMARY}>
              {ps.isTabung ? 'Setor tabungan' : 'Bayar sekarang'} {arrow}
            </button>
            {receiptBtn}
          </>
        ),
      };
    }

    if (!c.isDone) {
      if (c.displayStatus === 'Dikirim') {
        return {
          key: 'kirim',
          text: 'Pesanan sedang dikirim ke alamat Anda.',
          actions: (
            <>
              {chat('Tanya pengiriman', 'Halo Pak Nanang, saya ingin menanyakan pengiriman pesanan saya:', true)}
              {receiptBtn}
            </>
          ),
        };
      }
      if (c.readyStock) {
        return {
          key: 'antar',
          text: 'Pembayaran lunas. Atur jadwal antar atau ambil barang lewat WhatsApp.',
          actions: (
            <>
              {chat('Atur pengantaran', 'Halo Pak Nanang, pesanan saya sudah lunas. Saya ingin mengatur jadwal antar / ambil:', true)}
              {receiptBtn}
            </>
          ),
        };
      }
      return {
        key: 'kerja',
        body: (
          <>
            <p className="text-[15px] text-[#1B130D]">
              {c.displayStatus === 'Diproses' ? 'Pesanan sedang dikerjakan.' : 'Pembayaran lunas. Pesanan masuk antrean pengerjaan.'}
              {c.eta && <span className="text-[#1B130D]/60"> Perkiraan selesai {fmtDate(c.eta)}.</span>}
            </p>
            {order.ownerNote && (
              <p className="mt-2 border-l-2 border-[#C69B3A] pl-3 text-[13.5px] text-[#1B130D]/75">{order.ownerNote}</p>
            )}
          </>
        ),
        actions: (
          <>
            {chat('Minta foto progres', 'Halo Pak Nanang, boleh minta foto progres pesanan saya?')}
            {receiptBtn}
          </>
        ),
      };
    }

    return {
      key: 'selesai',
      text: c.existingReview ? 'Pesanan selesai. Terima kasih, ulasan Anda sudah tampil.' : 'Pesanan selesai. Bagaimana hasilnya?',
      actions: (
        <>
          {!c.existingReview && (
            <button type="button" onClick={() => openReviewModal(order)} className={BTN_PRIMARY}>
              <Star size={15} /> Beri ulasan
            </button>
          )}
          {receiptBtn}
        </>
      ),
    };
  };

  const renderOrderCard = (order, { collapsible = false } = {}) => {
    const displayStatus = normalizeStatus(order);
    const hasFinalPrice =
      order.finalPrice !== null && order.finalPrice !== undefined && Number(order.finalPrice) > 0;
    const estPrice = Number(order.estimatedPrice ?? order.total) || 0;
    const isDone = displayStatus === 'Selesai';
    const isCancelled = displayStatus === 'Dibatalkan';
    const existingReview = testimonials.find((t) => Number(t.orderId) === Number(order.id));
    const paySummary = getPaymentSummary(order);
    const isLocked = isOrderPriceLocked(order);
    const pendingAdj = order.priceAdjustment?.status === 'pending' ? order.priceAdjustment : null;
    const priceHistory = Array.isArray(order.priceHistory) ? order.priceHistory : [];
    const product = productById.get(Number(order.productId));
    const readyStock = isReadyStock(order, product);
    const { steps, current } = buildSteps({ order, displayStatus, isLocked, paySummary, readyStock });
    const status = buyerStatus({ displayStatus, isLocked, paySummary, readyStock, hasFinalPrice });
    const tabungDue = !paySummary.isPaidOff && !isCancelled ? tabungDueOf(order) : null;
    const deadline = cashDeadlineOf(order, paySummary, isLocked) || tabungDue;
    const deadlineTotal = tabungDue
      ? Math.max(1, Math.ceil((tabungDue.getTime() - new Date(order.priceAgreedAt || tabungDue).getTime()) / 86400000))
      : 7;
    const eta = (() => {
      if (readyStock || !isLocked || !order.priceAgreedAt || isDone || isCancelled) return null;
      const d = new Date(order.priceAgreedAt);
      if (Number.isNaN(d.getTime())) return null;
      d.setMonth(d.getMonth() + 2);
      return d;
    })();
    const prevKey = seenBefore[order.id];
    const isNew = Boolean(prevKey) && prevKey !== statusKeyOf(order, displayStatus, paySummary);
    const photo = (isDone && order.finishedPhotos?.[0]?.url) || thumbOf(order);
    const sketchSent = Boolean(sketchOf(order.custom));
    const typeBadge = order.custom ? 'Custom' : readyStock ? 'Stok siap' : 'Pre-order';
    const detailOpen = openDetails.has(order.id);
    const showLedger = hasFinalPrice && isLocked && !isCancelled && paySummary.ledger.length > 0;
    const next = renderNextStep(order, {
      displayStatus, hasFinalPrice, estPrice, isDone, isCancelled, existingReview, paySummary, isLocked, pendingAdj, readyStock, deadline, deadlineTotal, eta,
    });
    const noteShownAbove = next.key === 'kerja';
    const detailLeft = Boolean(order.custom) || Boolean(order.ownerNote && !noteShownAbove) || showLedger;
    const custom = order.custom || null;
    const title = (typeof custom?.title === 'string' && custom.title) || order.product;
    const showCustomVisual = Boolean(custom) && !(isDone && order.finishedPhotos?.[0]?.url) && hasCustomVisual(custom);
    const visual = showCustomVisual ? (
      <CustomDesignVisual custom={custom} alt={title} />
    ) : photo ? (
      <FadeImg src={photo} alt={order.product} className="h-full w-full object-cover" />
    ) : null;
    const stampKind = isCancelled ? null : isDone ? 'selesai' : paySummary.isPaidOff ? 'lunas' : null;
    const priceText = hasFinalPrice ? formatRupiah(order.finalPrice) : estPrice > 0 ? `Est. ${formatRupiah(estPrice)}` : '';
    const priceChanged = hasFinalPrice && !isLocked && estPrice > 0 && estPrice !== Number(order.finalPrice);

    return (
      <motion.div
        key={order.id}
        initial={reduceMotion ? false : { opacity: 0, y: 26 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      >
        {/* Tepi cokelat transparan yang menggelap ke pinggir, sama seperti kartu katalog (.lk-card-edge); sudut siku */}
        <div className="relative shadow-[0_1px_2px_rgba(20,20,20,0.04)] transition-[transform,box-shadow] duration-300 [@media(hover:hover)]:hover:-translate-y-0.5 [@media(hover:hover)]:hover:shadow-[0_30px_60px_-30px_rgba(27,19,13,0.45)]">
          <article className="lk-card-edge group/card relative overflow-hidden bg-[#FFFCF7] md:grid md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
            {/* Satu gambar penuh warna yang menempel ke tepi kartu: foto hasil jadi bila selesai;
                custom = sketsa pembeli atau gambar 2D rancangan; selain itu foto katalog. Tampil sebagai sketsa pensil,
                lalu warna aslinya naik dari bawah sampai tahap pesanan (penuh saat selesai). */}
            <div className="relative aspect-[4/3] overflow-hidden bg-[#EFE7DB] md:aspect-auto md:min-h-[23rem]">
              {visual ? (
                <motion.div
                  key={stampKind || 'polos'}
                  className="absolute inset-0"
                  animate={stampKind && !reduceMotion ? { scale: [1, 0.992, 1] } : undefined}
                  transition={{ delay: 1.45, duration: 0.3, ease: 'easeOut' }}
                >
                  <div className="absolute inset-0 transition-transform duration-700 ease-out [@media(hover:hover)]:group-hover/card:scale-[1.03]">
                    <SketchReveal level={sketchLevel(current, steps.length)}>{visual}</SketchReveal>
                  </div>
                </motion.div>
              ) : (
                <div className="absolute inset-0 grid place-items-center text-[#6E3F22]/50">
                  <Package size={34} strokeWidth={1.3} />
                </div>
              )}
              {stampKind && <ShopStamp kind={stampKind} date={stampKind === 'lunas' ? lastVerifiedDate(paySummary) : null} delay={1.35} />}
              <span className="absolute left-4 top-4 z-[3] rounded-full bg-[#FAF6F0]/90 px-3 py-1 text-[12px] font-medium text-[#1B130D] ring-1 ring-[#1B130D]/10 backdrop-blur-md">
                {custom ? (sketchSent ? 'Custom · Sketsa Anda' : 'Custom · Rancangan Anda') : typeBadge}
              </span>
            </div>

            <div className="flex min-w-0 flex-col p-5 sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <OrderCode code={order.orderCode || `#${order.id}`} copied={copiedCode === (order.orderCode || `#${order.id}`)} onCopy={handleCopyOrderCode} />
                <StatusPill label={status.label} tone={status.tone} pulse={isNew} />
              </div>

              <div className="mt-4 flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
                <h2 className="min-w-0 flex-1 basis-[15rem] text-[22px] font-semibold leading-[1.18] tracking-[-0.02em] text-[#1B130D] sm:text-[25px]">
                  <ClipRevealText lines={[title]} mode="mount" delay={0.25} />
                </h2>
                <div className="shrink-0 text-right">
                  {priceChanged && <s className="block text-[13px] tabular-nums text-[#1B130D]/40">Est. {formatRupiah(estPrice)}</s>}
                  <motion.p
                    key={priceText || 'menyusul'}
                    initial={reduceMotion ? false : { opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1], delay: 0.2 }}
                    className={priceText ? 'text-[20px] font-semibold tabular-nums tracking-[-0.01em] text-[#1B130D] sm:text-[22px]' : 'text-[14px] text-[#6B5E52]'}
                  >
                    {priceText || 'Harga menyusul'}
                  </motion.p>
                </div>
              </div>

              <div className="mt-7">
                <OrderStepper steps={steps} current={current} />
              </div>

              <div className="mt-6 rounded-lg bg-[#F5EEE4] p-4 sm:p-5">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={next.key}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.22 }}
                  >
                    {next.body || <p className="text-[15px] leading-relaxed text-[#1B130D]">{next.text}</p>}
                    <div className="mt-4 flex flex-wrap gap-2.5">{next.actions}</div>
                  </motion.div>
                </AnimatePresence>
              </div>

              <div className="mt-auto pt-5">
                <div className="flex items-center justify-between gap-3">
                  {collapsible ? (
                    <button type="button" onClick={() => toggleOpen(order.id)} className="text-[13px] text-[#1B130D]/60 hover:text-[#1B130D]">
                      Tutup
                    </button>
                  ) : (
                    <span />
                  )}
                  <button
                    type="button"
                    onClick={() => toggleDetail(order.id)}
                    aria-expanded={detailOpen}
                    className="inline-flex items-center gap-1.5 text-[14px] font-medium text-[#1B130D]"
                  >
                    Detail pesanan
                    <motion.span animate={{ rotate: detailOpen ? 180 : 0 }} transition={{ type: 'spring', stiffness: 300, damping: 22 }}>
                      <ChevronDown size={16} />
                    </motion.span>
                  </button>
                </div>
              </div>
            </div>

            {/* Detail pesanan dibuka di bawah, selebar kartu: gambar di kiri tidak ikut memanjang */}
            <AnimatePresence initial={false}>
              {detailOpen && (
                <motion.div
                  key="detail"
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                  className="overflow-hidden md:col-span-2"
                >
                  <div
                    className={`grid gap-4 border-t border-[#E8DFD2] bg-[#FAF6F0]/60 px-4 pb-6 pt-5 text-sm sm:px-6 ${
                      detailLeft ? 'md:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]' : 'md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]'
                    }`}
                  >
                    {detailLeft && (
                      <div className="min-w-0 space-y-4">
                        {custom && (
                          <DetailCard icon={PencilRuler} title="Spesifikasi Rancangan">
                            <dl className="divide-y divide-[#1B130D]/[0.07]">
                              {[
                                [LayoutGrid, 'Jenis Produk', custom.categoryLabel],
                                [Ruler, 'Ukuran', custom.size],
                                [Palette, 'Warna & Hasil Akhir', custom.finish],
                                [
                                  SlidersHorizontal,
                                  'Konfigurasi & Detail',
                                  Array.isArray(custom.detailsList) && custom.detailsList.length ? (
                                    <OptionLines items={custom.detailsList} />
                                  ) : (
                                    ''
                                  ),
                                ],
                                [CalendarDays, 'Dibutuhkan Sebelum', custom.needBy ? fmtDate(custom.needBy) : ''],
                                [StickyNote, 'Catatan', custom.note],
                              ]
                                .filter(([, , v]) => (typeof v === 'string' ? v.trim() : Boolean(v)))
                                .map(([Icon, k, v]) => (
                                  <div key={k} className="grid grid-cols-[8.5rem_minmax(0,1fr)] gap-3 py-2.5 sm:grid-cols-[12rem_minmax(0,1fr)]">
                                    <dt className="flex items-start gap-2 text-[13px] text-[#1B130D]/60">
                                      <Icon size={15} strokeWidth={1.6} className="mt-[1px] shrink-0 text-[#1B130D]/45" />
                                      {k}
                                    </dt>
                                    <dd className="text-[13.5px] font-medium text-[#1B130D]">{v}</dd>
                                  </div>
                                ))}
                            </dl>
                            {sketchSent && (
                              <div className="mt-3 flex flex-wrap gap-2 border-t border-[#1B130D]/[0.07] pt-3">
                                {custom.referencePhotos
                                  .filter((ph) => ph?.dataUrl)
                                  .map((ph, idx) => (
                                    <button
                                      key={`${ph.name || 'sketsa'}-${idx}`}
                                      type="button"
                                      onClick={() => setZoomPhoto({ src: ph.dataUrl, label: ph.name || `Sketsa ${idx + 1}` })}
                                      className="size-16 overflow-hidden rounded-lg bg-[#E8DFD2]"
                                    >
                                      <img src={ph.dataUrl} alt={ph.name || `Sketsa ${idx + 1}`} className="h-full w-full object-cover transition duration-300 hover:scale-105" />
                                    </button>
                                  ))}
                              </div>
                            )}
                          </DetailCard>
                        )}

                        {order.ownerNote && !noteShownAbove && (
                          <DetailCard icon={MessageCircle} title="Catatan dari Pak Nanang">
                            <p className="text-[13.5px] leading-relaxed text-[#1B130D]">{order.ownerNote}</p>
                          </DetailCard>
                        )}

                        {showLedger && (
                          <DetailCard icon={Wallet} title={paySummary.isTabung ? 'Buku Tabungan' : 'Riwayat Pembayaran'}>
                            <ul className="divide-y divide-[#1B130D]/[0.07]">
                              {paySummary.ledger.map((rec, idx) => (
                                <li key={rec.id || idx} className="flex items-start justify-between gap-3 py-2.5">
                                  <div className="min-w-0">
                                    <p className="text-[13px] text-[#1B130D]/75">
                                      {fmtDate(rec.date || rec.createdAt)} ·{' '}
                                      {rec.note ||
                                        (rec.stepNumber
                                          ? `${paySummary.isTabung ? 'Setoran' : 'Pembayaran'} #${rec.stepNumber}`
                                          : 'Pengajuan bayar')}
                                    </p>
                                    {rec.status !== 'Terverifikasi' && (
                                      <p className={`text-[11.5px] ${rec.status === 'Ditolak' ? 'text-red-600' : 'text-amber-700'}`}>
                                        {rec.status}
                                        {rec.status === 'Ditolak' && rec.rejectReason ? ` · ${rec.rejectReason}` : ''}
                                      </p>
                                    )}
                                  </div>
                                  <div className="flex shrink-0 items-center gap-1.5">
                                    <span className={`text-[13.5px] font-semibold ${rec.status === 'Terverifikasi' ? 'text-[#1B130D]' : 'text-[#1B130D]/45'}`}>
                                      {formatRupiah(rec.amount)}
                                    </span>
                                    {rec.proofImage && (
                                      <button
                                        type="button"
                                        onClick={() => setZoomPhoto({ src: rec.proofImage, label: `Bukti Bayar ${formatRupiah(rec.amount)}` })}
                                        className="rounded-md p-1 text-[#1B130D]/50 hover:bg-[#FAF6F0] hover:text-[#1B130D]"
                                        title="Lihat bukti"
                                      >
                                        <ZoomIn size={13} />
                                      </button>
                                    )}
                                  </div>
                                </li>
                              ))}
                            </ul>
                          </DetailCard>
                        )}
                      </div>
                    )}

                    <div className="min-w-0 space-y-4">
                      <DetailCard>
                        <p className="flex items-center gap-2 text-[14.5px] font-semibold text-[#1B130D]">
                          <MapPin size={17} strokeWidth={1.7} className="text-[#6E3F22]" /> Alamat Pengiriman
                        </p>
                        <p className="mt-3 text-[13.5px] font-medium leading-relaxed text-[#1B130D]">{order.address || '—'}</p>
                        {order.latitude != null && order.longitude != null && (
                          <a
                            href={`https://www.google.com/maps?q=${order.latitude},${order.longitude}`}
                            target="_blank"
                            rel="noreferrer"
                            className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-[#E8DFD2] bg-white px-3 py-1.5 text-[12.5px] font-medium text-[#1B130D] transition hover:border-[#1B130D]/30"
                          >
                            <MapPin size={13} /> Buka Titik Maps
                          </a>
                        )}

                        <div className="mt-5 border-t border-[#1B130D]/[0.07] pt-4">
                          <p className="flex items-center gap-2 text-[14.5px] font-semibold text-[#1B130D]">
                            <MessageCircle size={17} strokeWidth={1.7} className="text-[#6E3F22]" /> Hubungi Workshop
                          </p>
                          <p className="mt-3 text-[13.5px] font-medium text-[#1B130D]">{STORE.owner}</p>
                          <p className="text-[12.5px] text-[#1B130D]/55">Owner {STORE.name}</p>
                          <a
                            href={buildWaLink(order)}
                            target="_blank"
                            rel="noreferrer"
                            className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-[#E8DFD2] bg-white px-3 py-1.5 text-[12.5px] font-medium text-[#1B130D] transition hover:border-[#1B130D]/30"
                          >
                            <MessageCircle size={13} /> Hubungi Pak Nanang soal pesanan ini
                          </a>
                        </div>
                      </DetailCard>

                      {priceHistory.length > 0 && (
                        <DetailCard icon={History} title="Perubahan Harga Disetujui">
                          {priceHistory.map((h, i) => (
                            <p key={h.id || i} className="text-[13px] text-[#1B130D]/80">
                              {formatRupiah(h.previousPrice)} → <strong>{formatRupiah(h.newPrice)}</strong>{' '}
                              <span className="text-[#1B130D]/50">({h.reason})</span>
                            </p>
                          ))}
                        </DetailCard>
                      )}

                      {Array.isArray(order.finishedPhotos) && order.finishedPhotos.length > 0 && (
                        <DetailCard icon={Camera} title="Foto Hasil Jadi">
                          <div className="grid grid-cols-3 gap-2">
                            {order.finishedPhotos.map((ph, idx) => (
                              <button
                                key={`${ph.url?.slice(0, 24)}-${idx}`}
                                type="button"
                                onClick={() => setZoomPhoto({ src: ph.url, label: ph.label || `Hasil Jadi ${idx + 1}` })}
                                className="overflow-hidden rounded-lg bg-[#E8DFD2]"
                              >
                                <img src={ph.url} alt={ph.label || `Foto hasil jadi ${idx + 1}`} className="aspect-square w-full object-cover transition duration-300 hover:scale-105" />
                              </button>
                            ))}
                          </div>
                        </DetailCard>
                      )}

                      {existingReview && (
                        <DetailCard>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[13px] font-medium text-emerald-800">Ulasan Anda</span>
                            <span className="flex gap-0.5">
                              {[...Array(5)].map((_, k) => (
                                <Star
                                  key={k}
                                  size={13}
                                  fill={k < existingReview.rating ? 'currentColor' : 'none'}
                                  className={k < existingReview.rating ? 'text-gold' : 'text-line'}
                                />
                              ))}
                            </span>
                          </div>
                          <p className="mt-1 italic text-[#1B130D]/75">&ldquo;{existingReview.text}&rdquo;</p>
                        </DetailCard>
                      )}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </article>
        </div>
      </motion.div>
    );
  };

  return (
    <section className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14">
      <h1 className="font-heading text-[30px] font-semibold tracking-[-0.02em] text-[#1B130D] sm:text-[36px]">
        Pesanan Saya
      </h1>

      {myOrders.length === 0 ? (
        <div className="mt-8 rounded-[1.75rem] bg-[#F2ECE3]/80 p-10 text-center">
          <h2 className="text-xl font-semibold text-[#1B130D]">Belum ada pesanan tercatat</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-[#1B130D]/60">
            Pesanan yang Anda ajukan saat sudah login Google akan otomatis muncul di sini.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link to="/catalog" className="btn-primary text-sm">
              Jelajahi Katalog <ArrowRight size={16} />
            </Link>
            <Link to="/custom" className="btn-soft text-sm">
              Rancang Custom
            </Link>
          </div>
        </div>
      ) : (
        <div className="mt-8">
          <div className="space-y-5">{cardList.map((order) => renderOrderCard(order))}</div>

          {rowList.length > 0 && (
            <div className={cardList.length > 0 ? 'mt-8' : ''}>
              {rowList.map((order) =>
                openIds.has(order.id) ? (
                  <div key={order.id} className="py-3">
                    {renderOrderCard(order, { collapsible: true })}
                  </div>
                ) : (
                  <CompactOrderRow
                    key={order.id}
                    order={order}
                    thumb={thumbOf(order)}
                    payLabel={
                      normalizeStatus(order) === 'Dibatalkan'
                        ? order.payment || '—'
                        : `${order.payment || '—'} · ${getPaymentSummary(order).statusLabel}`
                    }
                    price={Number(order.finalPrice) || 0}
                    status={normalizeStatus(order)}
                    onOpen={() => toggleOpen(order.id)}
                    copied={copiedCode === (order.orderCode || `#${order.id}`)}
                    onCopy={handleCopyOrderCode}
                  />
                ),
              )}
            </div>
          )}
        </div>
      )}

      {/* MODAL SETOR TABUNGAN / BAYAR TUNAI */}
      <AnimatePresence>
        {payOrder && payOrderSummary && (
          <Modal
            title={payOrderSummary.isTabung ? 'Setor Sistem Tabung' : 'Pembayaran & Upload Bukti'}
            onClose={() => setPayOrder(null)}
          >
            <div className="space-y-4">
              <div className="rounded-xl bg-cream p-3.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-mono font-bold text-teak">{payOrder.orderCode}</span>
                  <span className="font-bold text-espresso">{payOrder.payment}</span>
                </div>
                <p className="mt-1 font-semibold text-espresso">{payOrder.product}</p>
                <p className="mt-1 text-muted">
                  Sisa tagihan saat ini:{' '}
                  <strong className="text-teak">{formatRupiah(payOrderSummary.remaining)}</strong>
                </p>
              </div>

              {paymentSettings?.accounts?.length > 0 || paymentSettings?.qrisImage ? (
                <div className="space-y-2.5 rounded-xl border border-gold/35 bg-sand/45 p-3.5 text-xs">
                  <p className="font-bold uppercase tracking-wider text-espresso">
                    Rekening Resmi Meuble Le&apos;Koyo
                  </p>
                  {paymentSettings.accounts?.map((acc) => (
                    <div
                      key={acc.id || acc.accountNumber}
                      className="flex items-center justify-between gap-2 rounded-lg border border-line bg-white px-3 py-2"
                    >
                      <div>
                        <p className="flex items-center gap-1 font-bold text-espresso">
                          <Building2 size={13} className="text-teak" /> {acc.bankName}
                        </p>
                        <p className="font-mono text-sm font-bold text-teak">{acc.accountNumber}</p>
                        <p className="text-muted">a.n. {acc.accountHolder}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopyAccount(acc.accountNumber)}
                        className="inline-flex items-center gap-1 rounded-lg border border-gold/40 bg-cream px-2.5 py-1.5 font-semibold text-espresso hover:bg-gold/20"
                      >
                        {copiedAcc === acc.accountNumber ? (
                          <>
                            <Check size={13} className="text-emerald-700" /> Tersalin
                          </>
                        ) : (
                          <>
                            <Copy size={13} /> Salin
                          </>
                        )}
                      </button>
                    </div>
                  ))}

                  {paymentSettings.qrisImage && (
                    <div className="rounded-lg border border-line bg-white p-2.5 text-center">
                      <p className="mb-1.5 inline-flex items-center gap-1 font-bold text-espresso">
                        <QrCode size={13} className="text-teak" /> Scan QRIS Toko
                      </p>
                      <img
                        src={paymentSettings.qrisImage}
                        alt="QRIS Meuble Le'Koyo"
                        onClick={() =>
                          setZoomPhoto({ src: paymentSettings.qrisImage, label: "QRIS Meuble Le'Koyo" })
                        }
                        className="mx-auto max-h-44 cursor-zoom-in rounded-lg object-contain"
                      />
                    </div>
                  )}

                  <p className="text-muted">
                    {payOrderSummary.isTabung ? paymentSettings.tabungNote : paymentSettings.cashNote}
                  </p>
                </div>
              ) : (
                <div className="flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">
                  <AlertCircle size={15} className="mt-0.5 shrink-0" />
                  <span>
                    Nomor rekening belum ditambahkan di dashboard. Konfirmasi rekening tujuan ke Pak Nanang di WhatsApp lalu unggah bukti transfernya di sini.
                  </span>
                </div>
              )}

              <form onSubmit={handleSubmitPayment} className="space-y-3.5">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-bark">
                      Nominal Setoran (Angka)
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      autoComplete="off"
                      value={payAmount}
                      onChange={(e) => setPayAmount(onlyDigits(e.target.value))}
                      placeholder={`Maks. ${payOrderSummary.remaining}`}
                      className={`field !py-2 font-mono text-sm font-bold ${
                        isOverRemaining ? '!border-red-500 !bg-red-50/40 !text-red-700' : ''
                      }`}
                      required
                    />
                    {numericPayAmount > 0 && (
                      <p className="mt-1 text-[11px] font-semibold text-teak">
                        = {formatRupiah(numericPayAmount)}
                      </p>
                    )}
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-bark">Tanggal</label>
                    <input
                      type="date"
                      value={payDate}
                      onChange={(e) => setPayDate(e.target.value)}
                      className="field !py-2 text-sm"
                      required
                    />
                  </div>
                </div>

                {isOverRemaining ? (
                  <p className="flex items-start gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
                    <AlertCircle size={14} className="mt-0.5 shrink-0" />
                    <span>
                      Nominal melebihi sisa tagihan! Maksimal yang dapat dibayar adalah{' '}
                      <strong>{formatRupiah(payOrderSummary.remaining)}</strong>.
                    </span>
                  </p>
                ) : numericPayAmount > 0 ? (
                  <p className="rounded-lg bg-sand/70 px-3 py-2 text-xs text-bark">
                    Jika setoran <strong>{formatRupiah(numericPayAmount)}</strong> ini diverifikasi, sisa tagihan Anda tinggal{' '}
                    <strong className="text-teak">
                      {payOrderSummary.remaining - numericPayAmount === 0
                        ? 'Rp 0 (LUNAS)'
                        : formatRupiah(payOrderSummary.remaining - numericPayAmount)}
                    </strong>
                    .
                  </p>
                ) : null}

                {payOrderSummary.remaining > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => setPayAmount(String(payOrderSummary.remaining))}
                      className="rounded-full border border-gold/40 bg-sand px-3 py-1 text-xs font-semibold text-teak hover:bg-gold/25"
                    >
                      Lunasi ({formatRupiah(payOrderSummary.remaining)})
                    </button>
                    {payOrderSummary.isTabung && (
                      <>
                        {payOrderSummary.remaining >= 500000 && (
                          <button
                            type="button"
                            onClick={() => setPayAmount('500000')}
                            className="rounded-full border border-line bg-white px-3 py-1 text-xs font-semibold text-bark hover:border-gold"
                          >
                            Rp 500.000
                          </button>
                        )}
                        {payOrderSummary.remaining >= 1000000 && (
                          <button
                            type="button"
                            onClick={() => setPayAmount('1000000')}
                            className="rounded-full border border-line bg-white px-3 py-1 text-xs font-semibold text-bark hover:border-gold"
                          >
                            Rp 1.000.000
                          </button>
                        )}
                      </>
                    )}
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-bark">Metode</label>
                    <select
                      value={payMethod}
                      onChange={(e) => setPayMethod(e.target.value)}
                      className="field !py-2 text-sm"
                    >
                      <option value="Transfer Bank">Transfer Bank</option>
                      <option value="QRIS">QRIS</option>
                      <option value="Tunai di Toko">Tunai di Toko</option>
                    </select>
                  </div>

                  {payMethod === 'Transfer Bank' && paymentSettings?.accounts?.length > 0 && (
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-bark">Bank Tujuan</label>
                      <select
                        value={payAccountLabel}
                        onChange={(e) => setPayAccountLabel(e.target.value)}
                        className="field !py-2 text-sm"
                      >
                        {paymentSettings.accounts.map((acc) => {
                          const label = `${acc.bankName} - ${acc.accountNumber}`;
                          return (
                            <option key={acc.id || acc.accountNumber} value={label}>
                              {label}
                            </option>
                          );
                        })}
                      </select>
                    </div>
                  )}
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-bark">Catatan (opsional)</label>
                  <input
                    type="text"
                    value={payNote}
                    onChange={(e) => setPayNote(e.target.value)}
                    placeholder="Contoh: Setoran tabungan ke-1"
                    className="field !py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-bark">
                    Foto Bukti Transfer {payMethod === 'Tunai di Toko' ? '(opsional)' : '(wajib)'}
                  </label>
                  {payProof ? (
                    <div className="relative overflow-hidden rounded-xl border border-gold/40 bg-sand p-2">
                      <img src={payProof} alt="Bukti bayar" className="mx-auto max-h-44 rounded-lg object-contain" />
                      <button
                        type="button"
                        onClick={() => setPayProof('')}
                        className="absolute right-3 top-3 grid h-7 w-7 place-items-center rounded-full bg-espresso text-white hover:bg-red-600"
                        aria-label="Hapus bukti"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  ) : (
                    <label className="flex cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-gold/45 bg-cream/70 px-4 py-4 text-center transition hover:border-teak">
                      <Upload size={19} className="text-teak" />
                      <span className="text-xs font-bold text-espresso">
                        {uploadingProof ? 'Memproses gambar...' : 'Pilih Foto Bukti Pembayaran'}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleProofFile}
                        disabled={uploadingProof}
                        className="sr-only"
                      />
                    </label>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={submittingPay || uploadingProof || isOverRemaining || numericPayAmount < 1000}
                  className="btn-primary w-full disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {submittingPay ? 'Mengirim...' : 'Kirim Bukti Pembayaran'}
                </button>
              </form>
            </div>
          </Modal>
        )}
      </AnimatePresence>

      {/* MODAL ULASAN */}
      <AnimatePresence>
        {reviewOrder && (
          <Modal title="Beri Ulasan Pesanan" onClose={() => setReviewOrder(null)}>
            <div className="rounded-xl bg-cream p-3.5 text-sm">
              <p className="text-xs font-bold uppercase tracking-wider text-gold-dark">
                {reviewOrder.orderCode || `#${reviewOrder.id}`}
              </p>
              <p className="mt-0.5 font-semibold text-espresso">{reviewOrder.product}</p>
            </div>

            <form onSubmit={handleSubmitReview} className="mt-4 space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-bark">
                  Seberapa puas Anda dengan hasilnya?
                </label>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setRating(n)}
                      className="rounded-lg p-1.5 transition hover:bg-sand"
                      aria-label={`${n} bintang`}
                    >
                      <Star
                        size={26}
                        fill={n <= rating ? '#C9A227' : 'none'}
                        className={n <= rating ? 'text-gold' : 'text-line'}
                      />
                    </button>
                  ))}
                  <span className="ml-2 text-sm font-bold text-teak">{rating} / 5</span>
                </div>
              </div>

              <div>
                <label htmlFor="rev-city" className="mb-1.5 block text-sm font-medium text-bark">
                  Kota Anda
                </label>
                <input
                  id="rev-city"
                  className="field"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Contoh: Kota Jambi"
                  required
                />
              </div>

              <div>
                <label htmlFor="rev-text" className="mb-1.5 block text-sm font-medium text-bark">
                  Ceritakan pengalaman Anda
                </label>
                <textarea
                  id="rev-text"
                  rows={3}
                  className="field"
                  value={reviewText}
                  onChange={(e) => setReviewText(e.target.value)}
                  placeholder="Contoh: Kayu jatinya tebal, ukiran rapi..."
                  required
                />
              </div>

              <button type="submit" disabled={sendingReview} className="btn-primary w-full">
                {sendingReview ? 'Mengirim ulasan...' : 'Kirim Ulasan'}
              </button>
            </form>
          </Modal>
        )}
      </AnimatePresence>

      {/* MODAL KWITANSI / BUKTI PELUNASAN */}
      <AnimatePresence>
        {receiptOrder && (
          <PaymentReceiptModal order={receiptOrder} onClose={() => setReceiptOrder(null)} />
        )}
      </AnimatePresence>

      {zoomPhoto && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-espresso/85 p-4 backdrop-blur-sm"
          onClick={() => setZoomPhoto(null)}
        >
          <div
            className="relative max-h-[90vh] max-w-3xl overflow-hidden rounded-2xl border border-gold/40 bg-cream p-3 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-2 flex items-center justify-between gap-4 px-1">
              <p className="text-sm font-bold text-espresso">{zoomPhoto.label}</p>
              <button
                type="button"
                onClick={() => setZoomPhoto(null)}
                className="grid h-8 w-8 place-items-center rounded-full bg-sand text-espresso hover:bg-espresso hover:text-gold-light"
                aria-label="Tutup foto"
              >
                <X size={16} />
              </button>
            </div>
            <img
              src={zoomPhoto.src}
              alt={zoomPhoto.label}
              className="max-h-[78vh] w-auto rounded-xl object-contain"
            />
          </div>
        </div>
      )}
    </section>
  );
}