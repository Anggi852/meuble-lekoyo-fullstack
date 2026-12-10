import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { GoogleLogin } from '@react-oauth/google';
import { AnimatePresence, motion } from 'framer-motion';
import { toast } from 'sonner';
import {
  ClipboardList,
  Crown,
  RefreshCw,
  MapPin,
  MessageCircle,
  Clock,
  CheckCircle2,
  XCircle,
  ArrowRight,
  ArrowUpRight,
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
  Lock,
  ShieldCheck,
  AlertTriangle,
  History,
} from 'lucide-react';
import Modal from '../components/Modal';
import PaymentReceiptModal from '../components/PaymentReceiptModal';
import { useApp } from '../context/AppContext';
import { extractApiError } from '../services/api';
import { WA_BASE } from '../services/whatsapp';
import { formatRupiah } from '../utils/format';
import { compressImageFile, getProductImages } from '../utils/image';
import { CompactOrderRow, OrderStepper, OrderThumb, StatusDot } from '../components/orders/OrderParts';
import { stepIndexOf } from '../components/orders/orderSteps';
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

  const [refreshing, setRefreshing] = useState(false);
  const [agreeingId, setAgreeingId] = useState(null);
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

  const [receiptOrder, setReceiptOrder] = useState(null);

  const [tab, setTab] = useState('semua');
  const [openIds, setOpenIds] = useState(() => new Set());
  const productById = useMemo(
    () => new Map((Array.isArray(products) ? products : []).map((p) => [Number(p.id), p])),
    [products],
  );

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

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadMyOrders();
    setRefreshing(false);
    toast.success('Daftar pesanan diperbarui.');
  };

  const handleGoogleSuccess = async (res) => {
    try {
      await loginWithGoogle(res.credential);
      toast.success('Berhasil masuk dengan Google.');
    } catch (err) {
      toast.error(extractApiError(err, 'Gagal masuk dengan Google.'));
    }
  };

  const handleAgreePrice = async (order) => {
    setAgreeingId(order.id);
    try {
      await agreeOrderPrice(order.id);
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

  // Mis. "Pre-order ±2 bulan · Natural Jati · Perkiraan selesai 12 Jan 2027"
  const subLineOf = (order, displayStatus, isLocked) => {
    const p = productById.get(Number(order.productId));
    const parts = [];
    const readyStock = !order.custom && p && p.stockStatus && p.stockStatus !== 'Terjual';
    if (order.custom) parts.push('Custom ±2 bulan');
    else parts.push(readyStock ? 'Stok siap' : 'Pre-order ±2 bulan');
    const finish = typeof order.custom?.finish === 'string' ? order.custom.finish : '';
    if (finish) parts.push(finish);
    if (Number(order.quantity) > 1) parts.push(`${order.quantity} unit`);
    if (!readyStock && isLocked && order.priceAgreedAt && displayStatus !== 'Selesai' && displayStatus !== 'Dibatalkan') {
      const est = new Date(order.priceAgreedAt);
      if (!Number.isNaN(est.getTime())) {
        est.setMonth(est.getMonth() + 2);
        parts.push(`Perkiraan selesai ${fmtDate(est)}`);
      }
    }
    return parts.join(' · ');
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
  const doneOrders = myOrders.filter((o) => normalizeStatus(o) === 'Selesai');
  const pastOrders = myOrders.filter((o) => !isActiveOrder(o));
  const tabs = [
    { id: 'semua', label: 'Semua', count: myOrders.length },
    { id: 'berjalan', label: 'Berjalan', count: activeOrders.length },
    { id: 'selesai', label: 'Selesai', count: doneOrders.length },
  ];
  const cardList = tab === 'selesai' ? [] : activeOrders;
  const rowList = tab === 'berjalan' ? [] : tab === 'selesai' ? doneOrders : pastOrders;

  const toggleOpen = (id) =>
    setOpenIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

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
    const step = stepIndexOf(displayStatus, isLocked);
    const showLedger = hasFinalPrice && !isCancelled && isLocked;

    return (
      <motion.article
        key={order.id}
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="rounded-[1.5rem] bg-[#F2ECE3]/80 p-5 sm:rounded-[1.75rem] sm:p-7"
      >
        {/* Baris info + status */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[13px] text-[#1B130D]/60">
            {order.orderCode || `#${order.id}`}
            {order.createdAt && <> · Dipesan {fmtDate(order.createdAt)}</>} · Sistem {order.payment}
          </p>
          <div className="flex items-center gap-4">
            {hasFinalPrice && isLocked && !isCancelled && (
              <span className="inline-flex items-center gap-1 text-[12px] text-emerald-700">
                <Lock size={11} /> Harga disepakati
              </span>
            )}
            <StatusDot status={displayStatus} />
          </div>
        </div>

        {/* Produk + garis tahap */}
        <div className="mt-5 grid items-center gap-6 md:grid-cols-[1.15fr_1fr] md:gap-10">
          <div className="flex gap-4">
            <OrderThumb src={thumbOf(order)} alt={order.product} className="h-[5.5rem] w-[7rem] sm:h-24 sm:w-32" />
            <div className="min-w-0">
              <h2 className="text-[17px] font-semibold leading-snug text-[#1B130D] sm:text-[19px]">{order.product}</h2>
              <p className="mt-1 text-[13px] text-[#1B130D]/60">{subLineOf(order, displayStatus, isLocked)}</p>
              <p className="mt-2 text-[17px] font-semibold text-[#1B130D]">
                {hasFinalPrice
                  ? formatRupiah(order.finalPrice)
                  : isCancelled
                    ? '—'
                    : estPrice > 0
                      ? `Est. ${formatRupiah(estPrice)}`
                      : 'Harga via owner'}
              </p>
            </div>
          </div>
          <OrderStepper index={step} cancelled={isCancelled} />
        </div>

        {/* Persetujuan harga final (sebelum pembayaran dibuka) */}
        {hasFinalPrice && !isCancelled && !isLocked && (
          <div className="mt-6 rounded-2xl border border-[#C69B3A]/45 bg-[#FAF6F0] p-4 sm:p-5">
            <p className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#6E3F22]">
              <ShieldCheck size={15} /> Konfirmasi harga final
            </p>
            <p className="mt-1.5 text-sm text-[#1B130D]">
              Pak Nanang menetapkan harga final <strong>{formatRupiah(order.finalPrice)}</strong>. Setujui untuk
              mengunci harga dan membuka pembayaran.
            </p>
            <ul className="mt-2 space-y-1 text-xs leading-relaxed text-[#1B130D]/60">
              <li>• Setelah disetujui, harga terkunci dan tidak dapat diubah sepihak oleh owner.</li>
              <li>
                • Untuk Sistem Tabung jangka panjang atau perubahan spesifikasi, penyesuaian harga bahan baku hanya
                berlaku bila diajukan resmi dan disetujui ulang oleh Anda.
              </li>
            </ul>
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => handleAgreePrice(order)}
                disabled={agreeingId === order.id}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#1B130D] px-4 text-sm font-medium text-[#FAF6F0] transition-colors hover:bg-[#3A2A1E] disabled:opacity-60"
              >
                <CheckCircle2 size={15} />
                {agreeingId === order.id ? 'Menyetujui...' : 'Setujui Harga & Lanjut Bayar'}
              </button>
              <a
                href={buildWaLink(order, 'Halo Pak Nanang, saya ingin berdiskusi / negosiasi harga final untuk pesanan ini:')}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[#1B130D]/20 px-4 text-sm text-[#1B130D] transition-colors hover:border-[#1B130D]/50"
              >
                <MessageCircle size={14} /> Negosiasi via WA
              </a>
            </div>
          </div>
        )}

        {/* Pengajuan penyesuaian harga dari owner */}
        {pendingAdj && !isCancelled && (
          <div className="mt-6 rounded-2xl border border-amber-300 bg-amber-50/70 p-4 sm:p-5">
            <p className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-amber-900">
              <AlertTriangle size={15} /> Pengajuan penyesuaian harga dari owner
            </p>
            <p className="mt-1.5 text-sm text-[#1B130D]">
              Harga sebelumnya <strong>{formatRupiah(pendingAdj.previousPrice)}</strong> diajukan menjadi{' '}
              <strong>{formatRupiah(pendingAdj.proposedPrice)}</strong> (
              {pendingAdj.proposedPrice > pendingAdj.previousPrice ? '+' : '-'}
              {formatRupiah(Math.abs(pendingAdj.proposedPrice - pendingAdj.previousPrice))}).
            </p>
            <p className="mt-2 rounded-xl bg-white/80 px-3 py-2 text-xs text-[#1B130D]/80">
              <strong>Alasan:</strong> {pendingAdj.reason}
            </p>
            <p className="mt-2 text-[11px] text-[#1B130D]/55">
              Harga baru hanya berlaku jika Anda menyetujuinya. Pembayaran dijeda sampai Anda memberi keputusan.
            </p>
            {rejectAdjOrderId === order.id ? (
              <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                <input
                  type="text"
                  value={rejectAdjNote}
                  onChange={(e) => setRejectAdjNote(e.target.value)}
                  placeholder="Catatan penolakan (opsional)"
                  className="field flex-1 !py-2 text-xs"
                />
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={respondingAdjId === order.id}
                    onClick={() => handleRespondAdjustment(order.id, 'reject', rejectAdjNote)}
                    className="rounded-lg bg-red-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-red-700"
                  >
                    Konfirmasi Tolak
                  </button>
                  <button
                    type="button"
                    onClick={() => setRejectAdjOrderId(null)}
                    className="rounded-lg border border-[#1B130D]/15 bg-white px-3 py-2 text-xs"
                  >
                    Batal
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={respondingAdjId === order.id}
                  onClick={() => handleRespondAdjustment(order.id, 'approve')}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-emerald-600 px-4 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-55"
                >
                  <CheckCircle2 size={14} /> Setujui Penyesuaian
                </button>
                <button
                  type="button"
                  disabled={respondingAdjId === order.id}
                  onClick={() => {
                    setRejectAdjOrderId(order.id);
                    setRejectAdjNote('');
                  }}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-red-300 bg-white px-4 text-xs font-semibold text-red-700 hover:bg-red-50"
                >
                  <XCircle size={14} /> Tolak Penyesuaian
                </button>
              </div>
            )}
          </div>
        )}

        {/* Buku tabungan / pembayaran */}
        {showLedger && (
          <div className="mt-6 grid gap-6 border-t border-[#1B130D]/10 pt-6 md:grid-cols-2 md:gap-10">
            <div>
              <div className="flex items-center justify-between gap-3">
                <p className="text-[15px] font-semibold text-[#1B130D]">
                  {paySummary.isTabung ? 'Buku Tabungan' : 'Pembayaran'}
                </p>
                <span className={`text-[13px] ${paySummary.isPaidOff ? 'text-emerald-700' : 'text-[#1B130D]/60'}`}>
                  {paySummary.isPaidOff ? 'Lunas' : `${paySummary.percent}%`}
                </span>
              </div>
              <div className="mt-3 h-[6px] overflow-hidden rounded-full bg-[#1B130D]/10">
                <motion.div
                  className={`h-full origin-left rounded-full ${paySummary.isPaidOff ? 'bg-emerald-600' : 'bg-[#1B130D]'}`}
                  initial={{ scaleX: 0 }}
                  whileInView={{ scaleX: paySummary.percent / 100 }}
                  viewport={{ once: true }}
                  transition={{ duration: 1, ease: [0.22, 1, 0.36, 1], delay: 0.2 }}
                />
              </div>
              <div className="mt-2 flex justify-between text-[13px] text-[#1B130D]/60">
                <span>
                  Terkumpul <strong className="font-semibold text-[#1B130D]">{formatRupiah(paySummary.paidAmount)}</strong>
                </span>
                <span>
                  Sisa <strong className="font-semibold text-[#1B130D]">{formatRupiah(paySummary.remaining)}</strong>
                </span>
              </div>
              {paySummary.pendingAmount > 0 && (
                <p className="mt-2 inline-flex items-center gap-1 text-xs text-amber-700">
                  <Clock size={12} /> Menunggu verifikasi owner: {formatRupiah(paySummary.pendingAmount)}
                </p>
              )}
              <div className="mt-4 flex flex-wrap items-center gap-4">
                {!paySummary.isPaidOff && !pendingAdj && (
                  <button
                    type="button"
                    onClick={() => openPayModal(order)}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[#1B130D] px-3.5 text-xs font-medium text-[#FAF6F0] transition-colors hover:bg-[#3A2A1E]"
                  >
                    <Upload size={13} /> {paySummary.isTabung ? 'Setor Tabungan' : 'Bayar Sekarang'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setReceiptOrder(order)}
                  className="inline-flex items-center gap-1.5 border-b border-[#1B130D]/40 pb-0.5 text-xs text-[#1B130D] transition-colors hover:border-[#1B130D]"
                >
                  <Receipt size={13} /> {paySummary.isPaidOff ? 'Bukti Pelunasan' : 'Kwitansi'}
                </button>
              </div>
            </div>

            <ul className="divide-y divide-[#1B130D]/10">
              {paySummary.ledger.length === 0 && (
                <li className="py-2 text-[13px] text-[#1B130D]/50">Belum ada setoran.</li>
              )}
              {paySummary.ledger.map((rec, idx) => {
                const label =
                  rec.note ||
                  (rec.stepNumber
                    ? `${paySummary.isTabung ? 'Setoran Tabung' : 'Pembayaran'} #${rec.stepNumber}`
                    : 'Pengajuan bayar');
                return (
                  <li key={rec.id || idx} className="flex items-start justify-between gap-3 py-2.5 first:pt-0">
                    <div className="min-w-0">
                      <p className="text-[13px] text-[#1B130D]/70">
                        {fmtDate(rec.date || rec.createdAt)} · {label}
                      </p>
                      {rec.status !== 'Terverifikasi' && (
                        <p className={`text-[11px] ${rec.status === 'Ditolak' ? 'text-red-600' : 'text-amber-700'}`}>
                          {rec.status}
                          {rec.status === 'Ditolak' && rec.rejectReason ? ` · ${rec.rejectReason}` : ''}
                        </p>
                      )}
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span
                        className={`text-[13px] font-semibold ${
                          rec.status === 'Terverifikasi' ? 'text-[#1B130D]' : 'text-[#1B130D]/45'
                        }`}
                      >
                        {formatRupiah(rec.amount)}
                      </span>
                      {rec.proofImage && (
                        <button
                          type="button"
                          onClick={() => setZoomPhoto({ src: rec.proofImage, label: `Bukti Bayar ${formatRupiah(rec.amount)}` })}
                          className="rounded-md p-1 text-[#1B130D]/50 transition-colors hover:bg-white hover:text-[#1B130D]"
                          title="Lihat bukti"
                        >
                          <ZoomIn size={13} />
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        {order.ownerNote && (
          <div className="mt-6 rounded-2xl bg-[#FAF6F0] p-4">
            <p className="text-[12px] font-medium text-[#6E3F22]">Catatan dari Pak Nanang</p>
            <p className="mt-1 text-sm text-[#1B130D]">{order.ownerNote}</p>
          </div>
        )}

        {Array.isArray(order.finishedPhotos) && order.finishedPhotos.length > 0 && (
          <div className="mt-6">
            <p className="mb-2 inline-flex items-center gap-1.5 text-[13px] font-medium text-[#1B130D]">
              <Camera size={14} /> Foto hasil jadi ({order.finishedPhotos.length})
            </p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {order.finishedPhotos.map((ph, idx) => (
                <button
                  key={`${ph.url?.slice(0, 24)}-${idx}`}
                  type="button"
                  onClick={() => setZoomPhoto({ src: ph.url, label: ph.label || `Hasil Jadi ${idx + 1}` })}
                  className="group overflow-hidden rounded-xl bg-[#E8DFD2]"
                >
                  <img
                    src={ph.url}
                    alt={ph.label || `Foto hasil jadi ${idx + 1}`}
                    className="aspect-[4/3] w-full object-cover transition duration-300 group-hover:scale-105"
                  />
                </button>
              ))}
            </div>
          </div>
        )}

        {existingReview && (
          <div className="mt-6 rounded-2xl bg-[#FAF6F0] p-4 text-sm">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1 text-[12px] font-medium text-emerald-800">
                <CheckCircle2 size={14} /> Ulasan Anda terkirim
              </span>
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
          </div>
        )}

        {/* Alamat & riwayat harga (dibuka bila perlu) */}
        <details className="group/det mt-6 border-t border-[#1B130D]/10 pt-4">
          <summary className="flex cursor-pointer list-none items-center gap-1.5 text-[13px] text-[#1B130D]/60 hover:text-[#1B130D] [&::-webkit-details-marker]:hidden">
            Alamat &amp; detail pesanan
            <ChevronDown size={14} className="transition-transform group-open/det:rotate-180" />
          </summary>
          <div className="mt-3 grid gap-4 text-sm sm:grid-cols-2">
            <div>
              <p className="text-[12px] text-[#1B130D]/50">Alamat pengiriman</p>
              <p className="mt-0.5 text-[#1B130D]">{order.address || '—'}</p>
              {order.latitude != null && order.longitude != null && (
                <a
                  href={`https://www.google.com/maps?q=${order.latitude},${order.longitude}`}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-1 inline-flex items-center gap-1 text-xs text-[#6E3F22] underline"
                >
                  <MapPin size={12} /> Lihat titik Maps
                </a>
              )}
            </div>
            <div>
              <p className="text-[12px] text-[#1B130D]/50">Jumlah</p>
              <p className="mt-0.5 text-[#1B130D]">{order.quantity} unit</p>
              {priceHistory.length > 0 && (
                <div className="mt-3">
                  <p className="inline-flex items-center gap-1 text-[12px] text-[#1B130D]/50">
                    <History size={12} /> Penyesuaian harga disetujui
                  </p>
                  {priceHistory.map((h, i) => (
                    <p key={h.id || i} className="text-xs text-[#1B130D]/80">
                      {formatRupiah(h.previousPrice)} → <strong>{formatRupiah(h.newPrice)}</strong>{' '}
                      <span className="text-[#1B130D]/50">({h.reason})</span>
                    </p>
                  ))}
                </div>
              )}
            </div>
          </div>
        </details>

        {/* Penutup kartu */}
        <div className="mt-4 flex flex-col gap-3 border-t border-[#1B130D]/10 pt-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[13px] text-[#1B130D]/65">
            {isDone || isCancelled ? 'Ada pertanyaan soal pesanan ini?' : 'Ingin catat setoran atau minta foto progres?'}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            {collapsible && (
              <button
                type="button"
                onClick={() => toggleOpen(order.id)}
                className="min-h-[38px] rounded-lg px-3 text-[13px] text-[#1B130D]/70 hover:text-[#1B130D]"
              >
                Tutup
              </button>
            )}
            {isDone && !existingReview && (
              <button
                type="button"
                onClick={() => openReviewModal(order)}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#1B130D]/20 px-4 text-[13px] text-[#1B130D] transition-colors hover:border-[#1B130D]/50"
              >
                <Star size={14} /> Beri Ulasan
              </button>
            )}
            <a
              href={buildWaLink(order)}
              target="_blank"
              rel="noreferrer"
              className="group inline-flex min-h-[38px] items-center gap-2 rounded-lg bg-[#1B130D] px-4 text-[13px] font-medium text-[#FAF6F0] transition-colors hover:bg-[#3A2A1E]"
            >
              Hubungi Pak Nanang via WhatsApp
              <ArrowUpRight size={14} className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </a>
          </div>
        </div>
      </motion.article>
    );
  };

  return (
    <section className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <h1 className="font-heading text-[30px] font-semibold tracking-[-0.02em] text-[#1B130D] sm:text-[36px]">
            Pesanan Saya
          </h1>
          <p className="mt-1 text-sm text-[#1B130D]/60">
            {[user.name, user.email].filter(Boolean).join(' · ')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 sm:gap-5">
          <div role="tablist" aria-label="Saring pesanan" className="flex">
            {tabs.map((t) => {
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setTab(t.id)}
                  className={`relative px-3 py-2 text-[13px] transition-colors ${
                    active ? 'font-semibold text-[#1B130D]' : 'text-[#1B130D]/55 hover:text-[#1B130D]'
                  }`}
                >
                  {t.label} ({t.count})
                  {active && (
                    <motion.span
                      layoutId="myorders-tab"
                      className="absolute inset-x-1 -bottom-px h-[2px] rounded-full bg-[#1B130D]"
                      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                    />
                  )}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshing}
            className="inline-flex min-h-[38px] items-center gap-2 rounded-lg border border-[#1B130D]/15 bg-white/70 px-3.5 text-[13px] text-[#1B130D] transition-colors hover:border-[#1B130D]/40 disabled:opacity-60"
          >
            <RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} />
            {refreshing ? 'Memuat...' : 'Segarkan'}
          </button>
        </div>
      </div>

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
          {cardList.length === 0 && rowList.length === 0 && (
            <p className="rounded-[1.5rem] bg-[#F2ECE3]/60 p-8 text-center text-sm text-[#1B130D]/60">
              {tab === 'berjalan' ? 'Tidak ada pesanan yang sedang berjalan.' : 'Belum ada pesanan yang selesai.'}
            </p>
          )}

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