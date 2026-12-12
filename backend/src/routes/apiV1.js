import { Router } from 'express';
import { env, STORE } from '../config/env.js';
import { db } from '../db/index.js';
import {
  requireAdmin,
  requireAuth,
  optionalAuth,
  signAdminToken,
  signToken,
  verifyGoogleCredential,
} from '../middleware/auth.js';
import { orderRateLimiter, loginRateLimiter } from '../middleware/rateLimit.js';
import {
  validate,
  loginSchema,
  productSchema,
  productStockSchema,
  customPortfolioSchema,
  orderCreateSchema,
  orderUpdateSchema,
  priceAdjustmentCreateSchema,
  priceAdjustmentRespondSchema,
  paymentRecordCreateSchema,
  paymentRecordUpdateSchema,
  paymentSettingsSchema,
  saleCreateSchema,
  faqSchema,
  chatRequestSchema,
  viewMetricSchema,
} from '../validators/schemas.js';
import { processKoyoChat } from '../services/genaiService.js';
import { buildAnalyticsSummary } from '../services/analyticsService.js';

const router = Router();

const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

async function logActivitySafe(payload) {
  if (!payload?.userEmail) return null;
  try {
    return await db.createActivity(payload);
  } catch (err) {
    console.warn('[activity-log] gagal mencatat aktivitas:', err?.message);
    return null;
  }
}

function hasActivePayments(order) {
  const records = Array.isArray(order?.paymentRecords) ? order.paymentRecords : [];
  return records.some((r) => r.status === 'Terverifikasi' || r.status === 'Menunggu Verifikasi');
}

function isOrderPriceLocked(order) {
  return Boolean(order?.priceAgreedAt) || hasActivePayments(order);
}

function getVerifiedPaidTotal(order) {
  const records = Array.isArray(order?.paymentRecords) ? order.paymentRecords : [];
  return records
    .filter((r) => r.status === 'Terverifikasi')
    .reduce((sum, r) => sum + (Number(r.amount) || 0), 0);
}

/* -------------------- HEALTH & BOOTSTRAP -------------------- */
router.get('/health', (_req, res) => {
  res.json({
    success: true,
    service: "Meuble Le'Koyo API v1",
    status: 'ok',
    databaseMode: db.mode,
    genaiConfigured: Boolean(env.genaiApiUrl),
    streamlitConfigured: Boolean(env.streamlitDashboardUrl),
    timestamp: new Date().toISOString(),
  });
});

router.get('/store', (_req, res) => {
  res.json({ success: true, data: STORE });
});

router.get(
  '/bootstrap',
  optionalAuth,
  asyncHandler(async (req, res) => {
    const isOwner = req.user?.role === 'owner';
    const [products, rawCustomPortfolio, faqs, testimonials, metrics, paymentSettings] =
      await Promise.all([
        db.getProducts(),
        db.getCustomPortfolio(),
        db.getFaqs(),
        db.getTestimonials(),
        db.getMetrics(),
        db.getPaymentSettings(),
      ]);
    const customPortfolio = isOwner
      ? rawCustomPortfolio
      : rawCustomPortfolio.filter((c) => c.isPublished !== false);
    res.json({
      success: true,
      data: { products, customPortfolio, faqs, testimonials, metrics, paymentSettings, store: STORE },
    });
  }),
);

/* -------------------- PENGATURAN PEMBAYARAN (REKENING & QRIS) -------------------- */
router.get(
  '/settings/payment',
  asyncHandler(async (_req, res) => {
    const data = await db.getPaymentSettings();
    res.json({ success: true, data });
  }),
);

router.put(
  '/settings/payment',
  requireAdmin,
  validate(paymentSettingsSchema),
  asyncHandler(async (req, res) => {
    const updated = await db.updatePaymentSettings(req.body);
    res.json({
      success: true,
      message: 'Pengaturan rekening & pembayaran berhasil disimpan.',
      data: updated,
    });
  }),
);

/* -------------------- AUTH (OWNER & CUSTOMER GOOGLE) -------------------- */
router.post('/auth/login', (_req, res) => {
  return res.status(403).json({
    success: false,
    code: 'PASSWORD_LOGIN_DISABLED',
    message: 'Login dengan kode akses darurat dinonaktifkan. Gunakan akun Google Owner resmi.',
  });
});

router.post(
  '/auth/google',
  loginRateLimiter,
  asyncHandler(async (req, res) => {
    const { credential } = req.body || {};
    if (!credential || typeof credential !== 'string') {
      return res.status(400).json({
        success: false,
        code: 'MISSING_CREDENTIAL',
        message: 'Token login Google tidak ditemukan.',
      });
    }
    try {
      const user = await verifyGoogleCredential(credential);
      const token = signToken(user);
      await logActivitySafe({
        userEmail: user.email,
        userName: user.name,
        action: 'login',
        targetType: 'auth',
        label: user.role === 'owner' ? 'Masuk sebagai Owner via Google' : 'Masuk dengan akun Google',
        metadata: { role: user.role },
      });
      return res.json({
        success: true,
        message: user.role === 'owner' ? 'Login Owner via Google berhasil.' : 'Login Google berhasil.',
        data: { token, user },
      });
    } catch (err) {
      return res.status(401).json({
        success: false,
        code: 'GOOGLE_AUTH_FAILED',
        message: err.message || 'Verifikasi akun Google gagal.',
      });
    }
  }),
);

router.get('/auth/me', requireAuth, (req, res) => {
  res.json({ success: true, data: req.user });
});
const VALID_ID_PREFIXES = new Set([
  '0811', '0812', '0813', '0821', '0822', '0823', '0851', '0852', '0853', // Telkomsel / by.U
  '0814', '0815', '0816', '0855', '0856', '0857', '0858', // Indosat
  '0817', '0818', '0819', '0859', '0877', '0878', // XL
  '0831', '0832', '0833', '0838', // Axis
  '0895', '0896', '0897', '0898', '0899', // Tri
  '0881', '0882', '0883', '0884', '0885', '0886', '0887', '0888', '0889', // Smartfren
]);

function validateRealPhone(raw) {
  let num = String(raw || '').replace(/[\s-]+/g, '');
  if (num.startsWith('+62')) num = `0${num.slice(3)}`;
  else if (num.startsWith('62')) num = `0${num.slice(2)}`;
  if (!/^08\d{8,11}$/.test(num)) return { ok: false, message: 'Format nomor HP Indonesia tidak valid.' };
  if (!VALID_ID_PREFIXES.has(num.slice(0, 4))) {
    return { ok: false, message: 'Kode operator nomor HP Indonesia tidak dikenali.' };
  }
  const body = num.slice(2);
  if (/^(\d)\1{6,}$/.test(body) || '123456789012'.includes(body.slice(0, 8))) {
    return { ok: false, message: 'Nomor HP terlihat tidak valid. Gunakan nomor aktif Anda.' };
  }
  return { ok: true, phone: num };
}

function validateRealName(raw) {
  const name = String(raw || '').trim();
  if (name.length < 3 || !/^[a-zA-Z\s.'-]+$/.test(name)) {
    return { ok: false, message: 'Nama lengkap minimal 3 huruf dan tidak boleh berisi angka/simbol.' };
  }
  if (/^(test|testing|asdf|qwer|admin|user|guest|anonim|coba)$/i.test(name) || /(.)\1{4,}/.test(name)) {
    return { ok: false, message: 'Gunakan nama asli pemesan.' };
  }
  return { ok: true, name };
}

/* -------------------- PROFIL PELANGGAN -------------------- */
router.get(
  '/profile/me',
  requireAuth,
  asyncHandler(async (req, res) => {
    const profile = await db.getProfileByEmail(req.user.email, {
      name: req.user.name,
      picture: req.user.picture,
    });
    const isComplete = Boolean(profile?.fullName?.trim() && profile?.phone?.trim() && profile?.address?.trim());
    return res.json({ success: true, data: { ...profile, isComplete } });
  }),
);

router.put(
  '/profile/me',
  requireAuth,
  asyncHandler(async (req, res) => {
    const nameCheck = validateRealName(req.body?.fullName);
    if (!nameCheck.ok) return res.status(400).json({ success: false, message: nameCheck.message });

    const phoneCheck = validateRealPhone(req.body?.phone);
    if (!phoneCheck.ok) return res.status(400).json({ success: false, message: phoneCheck.message });

    const address = String(req.body?.address || '').trim();
    if (address.length < 6) {
      return res.status(400).json({ success: false, message: 'Alamat pengiriman minimal 6 karakter.' });
    }

    const updated = await db.upsertProfile(req.user.email, {
      fullName: nameCheck.name,
      avatarUrl: req.user.picture || '',
      phone: phoneCheck.phone,
      address,
      cityScope: req.body?.cityScope === 'Luar Kota Jambi' ? 'Luar Kota Jambi' : 'Dalam Kota Jambi',
      latitude: req.body?.latitude != null ? Number(req.body.latitude) : null,
      longitude: req.body?.longitude != null ? Number(req.body.longitude) : null,
    });

    return res.json({
      success: true,
      message: 'Profil berhasil disimpan.',
      data: { ...updated, isComplete: true },
    });
  }),
);
/* -------------------- WISHLIST PER AKUN -------------------- */
router.get(
  '/wishlist/me',
  requireAuth,
  asyncHandler(async (req, res) => {
    const wishlist = await db.getWishlistByEmail(req.user.email);
    res.json({ success: true, data: wishlist });
  }),
);

router.post(
  '/wishlist/toggle',
  requireAuth,
  asyncHandler(async (req, res) => {
    const productId = Number(req.body?.productId);
    if (!Number.isInteger(productId) || productId <= 0) {
      return res.status(400).json({
        success: false,
        message: 'productId tidak valid.',
      });
    }
    const product = await db.getProductById(productId);
    const result = await db.toggleWishlist(req.user.email, productId);

    await logActivitySafe({
      userEmail: req.user.email,
      userName: req.user.name,
      action: result.active ? 'wishlist_add' : 'wishlist_remove',
      targetType: 'product',
      targetId: String(productId),
      label: result.active
        ? `Menambahkan ${product?.name || `Produk #${productId}`} ke Favorit`
        : `Menghapus ${product?.name || `Produk #${productId}`} dari Favorit`,
      metadata: {
        productId,
        productName: product?.name || '',
        category: product?.category || '',
        price: product?.price || 0,
      },
    });

    return res.json({
      success: true,
      message: result.active ? 'Ditambahkan ke Favorit akun.' : 'Dihapus dari Favorit akun.',
      data: result,
    });
  }),
);

/* -------------------- USER ACTIVITIES -------------------- */
router.get(
  '/activities/me',
  requireAuth,
  asyncHandler(async (req, res) => {
    const list = await db.getActivitiesByEmail(req.user.email, req.query.limit);
    res.json({ success: true, data: list });
  }),
);

router.post(
  '/activities',
  requireAuth,
  asyncHandler(async (req, res) => {
    const { action, targetType, targetId, label, metadata } = req.body || {};
    if (!action || typeof action !== 'string') {
      return res.status(400).json({ success: false, message: 'Field action wajib diisi.' });
    }
    const created = await db.createActivity({
      userEmail: req.user.email,
      userName: req.user.name,
      action: action.trim().slice(0, 60),
      targetType: String(targetType || '').trim().slice(0, 40),
      targetId: targetId != null ? String(targetId).trim().slice(0, 80) : '',
      label: String(label || '').trim().slice(0, 240),
      metadata: metadata && typeof metadata === 'object' ? metadata : {},
    });
    return res.status(201).json({ success: true, data: created });
  }),
);

router.get(
  '/activities',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const list = await db.getAllActivities({
      email: req.query.email,
      action: req.query.action,
      limit: req.query.limit,
    });
    res.json({ success: true, data: list });
  }),
);

/* -------------------- PRODUCTS -------------------- */
router.get(
  '/products',
  asyncHandler(async (req, res) => {
    let list = await db.getProducts();
    const { category, q } = req.query;
    if (category && category !== 'Semua') {
      list = list.filter((p) => p.category.toLowerCase() === String(category).toLowerCase());
    }
    if (q) {
      const needle = String(q).toLowerCase();
      list = list.filter(
        (p) => p.name.toLowerCase().includes(needle) || p.description.toLowerCase().includes(needle),
      );
    }
    res.json({ success: true, data: list });
  }),
);

router.get(
  '/products/:id',
  asyncHandler(async (req, res) => {
    const item = await db.getProductById(req.params.id);
    if (!item) return res.status(404).json({ success: false, message: 'Produk tidak ditemukan.' });
    return res.json({ success: true, data: item });
  }),
);

router.post(
  '/products',
  requireAdmin,
  validate(productSchema),
  asyncHandler(async (req, res) => {
    const created = await db.createProduct(req.body);
    res.status(201).json({ success: true, message: 'Produk berhasil ditambahkan.', data: created });
  }),
);

router.put(
  '/products/:id',
  requireAdmin,
  validate(productSchema),
  asyncHandler(async (req, res) => {
    const updated = await db.updateProduct(req.params.id, req.body);
    if (!updated) return res.status(404).json({ success: false, message: 'Produk tidak ditemukan.' });
    return res.json({ success: true, message: 'Produk berhasil diperbarui.', data: updated });
  }),
);

router.patch(
  '/products/:id/stock',
  requireAdmin,
  validate(productStockSchema),
  asyncHandler(async (req, res) => {
    const updated = await db.updateProduct(req.params.id, { stockStatus: req.body.stockStatus });
    if (!updated) return res.status(404).json({ success: false, message: 'Produk tidak ditemukan.' });
    return res.json({ success: true, message: 'Status stok diperbarui.', data: updated });
  }),
);

router.delete(
  '/products/:id',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const ok = await db.deleteProduct(req.params.id);
    if (!ok) return res.status(404).json({ success: false, message: 'Produk tidak ditemukan.' });
    return res.json({ success: true, message: 'Produk berhasil dihapus.' });
  }),
);

/* -------------------- CUSTOM PORTFOLIO (PERNAH DICUSTOM) -------------------- */
router.get(
  '/custom-portfolio',
  optionalAuth,
  asyncHandler(async (req, res) => {
    const isOwner = req.user?.role === 'owner';
    let list = await db.getCustomPortfolio();
    if (!isOwner) {
      list = list.filter((c) => c.isPublished !== false);
    }
    if (req.query.category && req.query.category !== 'Semua') {
      list = list.filter((c) => c.category.toLowerCase() === String(req.query.category).toLowerCase());
    }
    res.json({ success: true, data: list });
  }),
);

router.post(
  '/custom-portfolio',
  requireAdmin,
  validate(customPortfolioSchema),
  asyncHandler(async (req, res) => {
    const created = await db.createCustomPortfolio(req.body);
    res.status(201).json({ success: true, message: 'Karya custom berhasil ditambahkan.', data: created });
  }),
);

router.put(
  '/custom-portfolio/:id',
  requireAdmin,
  validate(customPortfolioSchema),
  asyncHandler(async (req, res) => {
    const updated = await db.updateCustomPortfolio(req.params.id, req.body);
    if (!updated) return res.status(404).json({ success: false, message: 'Karya custom tidak ditemukan.' });
    return res.json({ success: true, message: 'Karya custom diperbarui.', data: updated });
  }),
);

router.delete(
  '/custom-portfolio/:id',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const ok = await db.deleteCustomPortfolio(req.params.id);
    if (!ok) return res.status(404).json({ success: false, message: 'Karya custom tidak ditemukan.' });
    return res.json({ success: true, message: 'Karya custom dihapus.' });
  }),
);
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
// Sistem Tabung: pembeli memilih sendiri tanggal lunas, paling lama 12 bulan dari hari ini.
const TABUNG_MAX_MONTHS = 12;

function jakartaToday() {
  return new Date(Date.now() + 7 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

function checkTabungDueDate(value) {
  const due = String(value || '').trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(due) || Number.isNaN(new Date(`${due}T00:00:00Z`).getTime())) {
    return { error: 'Pilih tanggal target lunas tabungan terlebih dahulu.' };
  }
  const today = jakartaToday();
  const max = new Date(`${today}T00:00:00Z`);
  max.setUTCMonth(max.getUTCMonth() + TABUNG_MAX_MONTHS);
  if (due <= today) return { error: 'Tanggal lunas harus setelah hari ini.' };
  if (due > max.toISOString().slice(0, 10)) {
    return { error: `Tanggal lunas paling lama ${TABUNG_MAX_MONTHS} bulan dari hari ini.` };
  }
  return { due };
}
const EIGHT_DAYS_MS = 8 * 24 * 60 * 60 * 1000;

async function cleanupExpiredCashOrders(orders) {
  const now = Date.now();
  const activeOrders = [];

  for (const order of orders) {
    const isTabung = String(order.payment || '').toLowerCase().includes('tabung');
    if (isTabung || !order.priceAgreedAt || order.status === 'Selesai' || order.status === 'Dikirim') {
      activeOrders.push(order);
      continue;
    }

    const agreedMs = new Date(order.priceAgreedAt).getTime();
    if (!Number.isFinite(agreedMs)) {
      activeOrders.push(order);
      continue;
    }

    const elapsed = now - agreedMs;
    const bill = Number(order.finalPrice || order.total || 0);
    const records = Array.isArray(order.paymentRecords) ? order.paymentRecords : [];
    const paid = records
      .filter((r) => r.status === 'Terverifikasi')
      .reduce((sum, r) => sum + (Number(r.amount) || 0), 0);
    const hasPending = records.some((r) => r.status === 'Menunggu Verifikasi');
    const isPaidOff = bill > 0 && paid >= bill;

    if (isPaidOff || hasPending) {
      activeOrders.push(order);
      continue;
    }

    // 1 hari setelah dibatalkan (hari ke-8) -> hapus permanen
    if (order.status === 'Dibatalkan' && elapsed >= EIGHT_DAYS_MS) {
      await db.deleteOrder(order.id);
      continue;
    }

    // Lewat 7 hari belum lunas -> otomatis batalkan
    if (order.status !== 'Dibatalkan' && elapsed >= SEVEN_DAYS_MS) {
      const note = order.ownerNote
        ? `${order.ownerNote} | Dibatalkan otomatis: melewati batas pelunasan tunai 7 hari.`
        : 'Dibatalkan otomatis: melewati batas pelunasan tunai 7 hari.';
      const updated = await db.updateOrder(order.id, { status: 'Dibatalkan', ownerNote: note });
      activeOrders.push(updated || { ...order, status: 'Dibatalkan', ownerNote: note });
      continue;
    }

    activeOrders.push(order);
  }

  return activeOrders;
}
/* -------------------- ORDERS, KESEPAKATAN HARGA & PEMBAYARAN -------------------- */

router.get(
  '/orders',
  requireAdmin,
  asyncHandler(async (_req, res) => {
    const rawList = await db.getOrders();
    const list = await cleanupExpiredCashOrders(rawList);
    res.json({ success: true, data: list });
  }),
);

router.get(
  '/orders/me',
  requireAuth,
  asyncHandler(async (req, res) => {
    const rawList = await db.getOrdersByEmail(req.user.email);
    const list = await cleanupExpiredCashOrders(rawList);
    res.json({ success: true, data: list });
  }),
);

router.post(
  '/orders',
  requireAuth,
  orderRateLimiter,
  validate(orderCreateSchema),
  asyncHandler(async (req, res) => {
    const nameCheck = validateRealName(req.body.name);
    if (!nameCheck.ok) return res.status(400).json({ success: false, message: nameCheck.message });

    const phoneCheck = validateRealPhone(req.body.phone);
    if (!phoneCheck.ok) return res.status(400).json({ success: false, message: phoneCheck.message });

    const customerEmail = req.user.email;

    // Rem anti-spam: maksimal 3 pesanan aktif yang belum ditetapkan/disepakati harganya
    const existingMine = await db.getOrdersByEmail(customerEmail);
    const pendingCount = existingMine.filter((o) =>
      ['Menunggu Harga Owner', 'Baru', 'Menunggu Konfirmasi WA', 'Harga Ditetapkan'].includes(o.status),
    ).length;
    if (pendingCount >= 3) {
      return res.status(429).json({
        success: false,
        message: 'Anda masih memiliki 3 pesanan yang menunggu konfirmasi/kesepakatan harga. Selesaikan atau batalkan salah satu di Pesanan Saya.',
      });
    }

    const estimatedPrice = Number(req.body.estimatedPrice ?? req.body.total) || 0;
    const created = await db.createOrder({
      ...req.body,
      name: nameCheck.name,
      phone: phoneCheck.phone,
      estimatedPrice,
      customerEmail,
    });

    // Otomatis simpan kontak terbaru ke profil pengguna agar pesanan berikutnya auto-fill
    if (typeof db.upsertProfile === 'function') {
      await db
        .upsertProfile(customerEmail, {
          fullName: nameCheck.name,
          avatarUrl: req.user.picture || '',
          phone: phoneCheck.phone,
          address: String(req.body.address || '').trim(),
          latitude: req.body.latitude ?? null,
          longitude: req.body.longitude ?? null,
        })
        .catch(() => {});
    }

    await logActivitySafe({
      userEmail: customerEmail,
      userName: req.user?.name || created.name,
      action: created.custom ? 'custom_order_create' : 'order_create',
      targetType: 'order',
      targetId: String(created.orderCode || created.id),
      label: `Mengajukan pesanan ${created.product} (${created.orderCode})`,
      metadata: {
        orderId: created.id,
        orderCode: created.orderCode,
        product: created.product,
        productId: created.productId,
        quantity: created.quantity,
        payment: created.payment,
        estimatedPrice: created.estimatedPrice,
        isCustom: Boolean(created.custom),
        hasGps: created.latitude != null && created.longitude != null,
      },
    });

    res.status(201).json({
      success: true,
      message: `Pengajuan pesanan (${created.orderCode}) tercatat. Menunggu penetapan harga dari owner.`,
      data: created,
    });
  }),
);

router.patch(
  '/orders/:id',
  requireAdmin,
  validate(orderUpdateSchema),
  asyncHandler(async (req, res) => {
    const existing = await db.getOrderById(req.params.id);
    if (!existing) return res.status(404).json({ success: false, message: 'Pesanan tidak ditemukan.' });

    const patch = { ...req.body };
    if (patch.status && patch.status !== existing.status) {
      // Diproses hanya boleh maju ke Dikirim (diantar ke rumah) atau langsung Selesai (diambil di toko).
      if (existing.status === 'Diproses' && !['Dikirim', 'Selesai'].includes(patch.status)) {
        return res.status(400).json({
          success: false,
          message: 'Pesanan yang sedang Diproses tidak dapat dibatalkan atau dikembalikan ke status sebelumnya.',
        });
      }
      if (existing.status === 'Dikirim' && patch.status !== 'Selesai') {
        return res.status(400).json({
          success: false,
          message: 'Pesanan yang sedang Dikirim hanya dapat diubah menjadi Selesai.',
        });
      }
      if (existing.status === 'Selesai' || existing.status === 'Dibatalkan') {
        return res.status(400).json({
          success: false,
          message: `Pesanan yang sudah ${existing.status} tidak dapat diubah statusnya.`,
        });
      }
      // Barang hanya boleh dikirim / diselesaikan setelah lunas (pembayaran terverifikasi >= harga final).
      if (['Dikirim', 'Selesai'].includes(patch.status)) {
        const bill = Number(patch.finalPrice ?? existing.finalPrice ?? 0);
        const paid = getVerifiedPaidTotal(existing);
        if (bill > 0 && paid < bill) {
          return res.status(400).json({
            success: false,
            message: `Pesanan belum lunas (sisa Rp ${(bill - paid).toLocaleString('id-ID')}). Catat atau verifikasi pembayaran dulu sebelum ${patch.status === 'Dikirim' ? 'mengirim' : 'menyelesaikan'} pesanan.`,
          });
        }
      }
      if (
        ['Diproses', 'Dikirim', 'Selesai'].includes(patch.status) &&
        !existing.priceAgreedAt
      ) {
        return res.status(400).json({
          success: false,
          message: 'Pesanan belum bisa diproses sebelum pelanggan menyetujui harga final.',
        });
      }
    }
    const nextFinalPrice =
      patch.finalPrice !== undefined ? patch.finalPrice : existing.finalPrice;
    const willHaveFinal = nextFinalPrice != null && Number(nextFinalPrice) > 0;
    const hasFinal = existing.finalPrice != null && Number(existing.finalPrice) > 0;
    const locked = isOrderPriceLocked(existing);

    // Blokir maju ke Harga Ditetapkan / Diproses / Selesai sebelum Harga Final disimpan
    if (
      patch.status &&
      ['Harga Ditetapkan', 'Diproses', 'Dikirim', 'Selesai'].includes(patch.status) &&
      !willHaveFinal
    ) {
      return res.status(400).json({
        success: false,
        message:
          'Isi dan simpan Harga Final terlebih dahulu sebelum mengubah status ke Harga Ditetapkan, Diproses, atau Selesai.',
      });
    }

    // Blokir mundur ke status Menunggu Harga Owner jika harga sudah ditetapkan atau ada pembayaran
    if (
      patch.status &&
      ['Menunggu Harga Owner', 'Baru', 'Menunggu Konfirmasi WA'].includes(patch.status) &&
      (hasFinal || locked)
    ) {
      return res.status(400).json({
        success: false,
        message: 'Status tidak dapat dikembalikan ke Menunggu Harga Owner karena harga sudah ditetapkan.',
      });
    }
    if (
      patch.status &&
      ['Menunggu Harga Owner', 'Baru', 'Menunggu Konfirmasi WA'].includes(patch.status) &&
      (hasFinal || locked)
    ) {
      return res.status(400).json({
        success: false,
        message: 'Status tidak dapat dikembalikan ke Menunggu Harga Owner karena harga sudah ditetapkan.',
      });
    }

    // Blokir ubah harga sepihak jika harga sudah disepakati pelanggan atau ada pembayaran masuk
    if (
      patch.finalPrice !== undefined &&
      patch.finalPrice !== null &&
      locked &&
      Number(patch.finalPrice) !== Number(existing.finalPrice)
    ) {
      return res.status(400).json({
        success: false,
        message: 'Harga sudah disepakati dan terkunci. Gunakan fitur Ajukan Penyesuaian Harga agar disetujui pelanggan terlebih dahulu.',
      });
    }

    // Otomatis majukan status ke Harga Ditetapkan saat Owner menetapkan harga final
    if (
      patch.finalPrice !== undefined &&
      patch.finalPrice !== null &&
      !patch.status &&
      existing.status !== 'Diproses' &&
      existing.status !== 'Dikirim' &&
      existing.status !== 'Selesai'
    ) {
      patch.status = 'Harga Ditetapkan';
    }

    const updated = await db.updateOrder(req.params.id, patch);
    return res.json({ success: true, message: 'Pesanan diperbarui.', data: updated });
  }),
);

// Pelanggan menyetujui Harga Final -> harga terkunci & pembayaran terbuka
router.post(
  '/orders/:id/agree-price',
  requireAuth,
  asyncHandler(async (req, res) => {
    const order = await db.getOrderById(req.params.id);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Pesanan tidak ditemukan.' });
    }
    if (String(order.customerEmail || '').toLowerCase() !== String(req.user?.email || '').toLowerCase()) {
      return res.status(403).json({
        success: false,
        message: 'Anda tidak berhak menyetujui harga untuk pesanan ini.',
      });
    }
    if (order.status === 'Dibatalkan') {
      return res.status(400).json({
        success: false,
        message: 'Pesanan yang dibatalkan tidak dapat disetujui.',
      });
    }
    if (order.finalPrice == null || Number(order.finalPrice) <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Menunggu Owner menetapkan Harga Final terlebih dahulu.',
      });
    }
    if (order.priceAgreedAt) {
      return res.json({
        success: true,
        message: 'Harga sudah disepakati sebelumnya.',
        data: order,
      });
    }

    const nowIso = new Date().toISOString();
    const patch = { priceAgreedAt: nowIso };
    if (String(order.payment || '').toLowerCase().includes('tabung')) {
      const check = checkTabungDueDate(req.body?.tabungDueDate);
      if (check.error) return res.status(400).json({ success: false, message: check.error });
      patch.tabungDueDate = check.due;
    }
    if (
      ['Menunggu Harga Owner', 'Baru', 'Menunggu Konfirmasi WA', 'Harga Ditetapkan'].includes(
        order.status,
      )
    ) {
      patch.status = 'Diproses';
    }
    const updated = await db.updateOrder(order.id, patch);

    await logActivitySafe({
      userEmail: req.user.email,
      userName: req.user.name,
      action: 'price_agree',
      targetType: 'order',
      targetId: String(order.orderCode || order.id),
      label: `Menyetujui harga final Rp ${Number(order.finalPrice).toLocaleString('id-ID')} untuk ${order.product}`,
      metadata: {
        orderId: order.id,
        orderCode: order.orderCode,
        finalPrice: Number(order.finalPrice),
      },
    });

    return res.json({
      success: true,
      message: 'Harga final disepakati dan terkunci! Pesanan Anda kini masuk tahap Diproses.',
      data: updated,
    });
  }),
);

// Owner mengajukan penyesuaian harga (adendum) dengan alasan wajib
router.post(
  '/orders/:id/price-adjustment',
  requireAdmin,
  validate(priceAdjustmentCreateSchema),
  asyncHandler(async (req, res) => {
    const order = await db.getOrderById(req.params.id);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Pesanan tidak ditemukan.' });
    }
    if (order.status === 'Dibatalkan' || order.status === 'Selesai') {
      return res.status(400).json({
        success: false,
        message: 'Tidak dapat mengajukan penyesuaian harga pada pesanan yang sudah Selesai atau Dibatalkan.',
      });
    }
    const currentPrice = Number(order.finalPrice) || 0;
    if (currentPrice <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Tetapkan Harga Final awal terlebih dahulu.',
      });
    }

    const proposedPrice = Number(req.body.proposedPrice);
    if (proposedPrice === currentPrice) {
      return res.status(400).json({
        success: false,
        message: 'Harga penyesuaian harus berbeda dari harga saat ini.',
      });
    }

    const verifiedPaid = getVerifiedPaidTotal(order);
    if (proposedPrice < verifiedPaid) {
      return res.status(400).json({
        success: false,
        message: `Harga baru tidak boleh lebih kecil dari total pembayaran yang sudah diverifikasi (Rp ${verifiedPaid.toLocaleString('id-ID')}).`,
      });
    }

    const adjustment = {
      id: Date.now(),
      previousPrice: currentPrice,
      proposedPrice,
      reason: req.body.reason.trim(),
      status: 'pending',
      requestedAt: new Date().toISOString(),
      requestedBy: req.user?.name || STORE.owner,
      respondedAt: null,
      customerNote: '',
    };

    const updated = await db.updateOrder(order.id, { priceAdjustment: adjustment });
    return res.status(201).json({
      success: true,
      message: 'Pengajuan penyesuaian harga terkirim ke pelanggan untuk disetujui.',
      data: updated,
    });
  }),
);

// Owner membatalkan pengajuan penyesuaian harga yang belum direspon pelanggan
router.delete(
  '/orders/:id/price-adjustment',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const order = await db.getOrderById(req.params.id);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Pesanan tidak ditemukan.' });
    }
    const updated = await db.updateOrder(order.id, { priceAdjustment: null });
    return res.json({
      success: true,
      message: 'Pengajuan penyesuaian harga dibatalkan.',
      data: updated,
    });
  }),
);

// Pelanggan menyetujui atau menolak pengajuan penyesuaian harga dari Owner
router.post(
  '/orders/:id/price-adjustment/respond',
  requireAuth,
  validate(priceAdjustmentRespondSchema),
  asyncHandler(async (req, res) => {
    const order = await db.getOrderById(req.params.id);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Pesanan tidak ditemukan.' });
    }
    if (String(order.customerEmail || '').toLowerCase() !== String(req.user?.email || '').toLowerCase()) {
      return res.status(403).json({
        success: false,
        message: 'Anda tidak berhak merespons penyesuaian harga untuk pesanan ini.',
      });
    }
    const adj = order.priceAdjustment;
    if (!adj || adj.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: 'Tidak ada pengajuan penyesuaian harga yang sedang menunggu persetujuan.',
      });
    }

    const nowIso = new Date().toISOString();
    const { decision, note } = req.body;

    if (decision === 'approve') {
      const verifiedPaid = getVerifiedPaidTotal(order);
      if (Number(adj.proposedPrice) < verifiedPaid) {
        return res.status(400).json({
          success: false,
          message: 'Harga baru lebih kecil dari pembayaran yang sudah terverifikasi. Hubungi Owner via WhatsApp.',
        });
      }

      const historyEntry = {
        id: adj.id || Date.now(),
        previousPrice: Number(adj.previousPrice),
        newPrice: Number(adj.proposedPrice),
        reason: adj.reason,
        requestedAt: adj.requestedAt,
        approvedAt: nowIso,
        customerNote: note || '',
      };
      const nextHistory = [...(Array.isArray(order.priceHistory) ? order.priceHistory : []), historyEntry];

      const updated = await db.updateOrder(order.id, {
        finalPrice: Number(adj.proposedPrice),
        priceAgreedAt: order.priceAgreedAt || nowIso,
        priceAdjustment: null,
        priceHistory: nextHistory,
      });

      await logActivitySafe({
        userEmail: req.user.email,
        userName: req.user.name,
        action: 'price_adjustment_approve',
        targetType: 'order',
        targetId: String(order.orderCode || order.id),
        label: `Menyetujui penyesuaian harga menjadi Rp ${Number(adj.proposedPrice).toLocaleString('id-ID')}`,
        metadata: { orderId: order.id, previousPrice: adj.previousPrice, newPrice: adj.proposedPrice },
      });

      return res.json({
        success: true,
        message: 'Penyesuaian harga disetujui. Tagihan & sisa pembayaran telah diperbarui.',
        data: updated,
      });
    }

    const rejectedAdj = {
      ...adj,
      status: 'rejected',
      respondedAt: nowIso,
      customerNote: note || '',
    };
    const updated = await db.updateOrder(order.id, { priceAdjustment: rejectedAdj });

    await logActivitySafe({
      userEmail: req.user.email,
      userName: req.user.name,
      action: 'price_adjustment_reject',
      targetType: 'order',
      targetId: String(order.orderCode || order.id),
      label: `Menolak penyesuaian harga menjadi Rp ${Number(adj.proposedPrice).toLocaleString('id-ID')}`,
      metadata: { orderId: order.id, proposedPrice: adj.proposedPrice, note: note || '' },
    });

    return res.json({
      success: true,
      message: 'Penyesuaian harga ditolak. Harga lama tetap berlaku; silakan diskusikan dengan Pak Nanang via WhatsApp.',
      data: updated,
    });
  }),
);

// Tambah setoran tabungan / pembayaran tunai (tidak boleh melebihi sisa tagihan)
router.post(
  '/orders/:id/payments',
  requireAuth,
  validate(paymentRecordCreateSchema),
  asyncHandler(async (req, res) => {
    const order = await db.getOrderById(req.params.id);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Pesanan tidak ditemukan.' });
    }

    const isOwner = req.user?.role === 'owner';
    if (!isOwner) {
      if (String(order.customerEmail || '').toLowerCase() !== String(req.user?.email || '').toLowerCase()) {
        return res.status(403).json({
          success: false,
          message: 'Anda tidak berhak mengirim pembayaran untuk pesanan ini.',
        });
      }
      if (order.status === 'Dibatalkan') {
        return res.status(400).json({
          success: false,
          message: 'Pesanan yang dibatalkan tidak dapat menerima pembayaran.',
        });
      }
      if (!isOrderPriceLocked(order)) {
        return res.status(400).json({
          success: false,
          message: 'Silakan tekan tombol Setujui Harga terlebih dahulu sebelum melakukan pembayaran.',
        });
      }
      if (order.priceAdjustment?.status === 'pending') {
        return res.status(400).json({
          success: false,
          message: 'Ada pengajuan penyesuaian harga dari Owner. Mohon setujui atau tolak terlebih dahulu sebelum mengirim pembayaran.',
        });
      }
      if (req.body.method !== 'Tunai di Toko' && !req.body.proofImage) {
        return res.status(400).json({
          success: false,
          message: 'Mohon unggah foto bukti transfer / pembayaran QRIS.',
        });
      }
    }

    const bill = Number(order.finalPrice) || 0;
    if (bill <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Menunggu Pak Nanang menetapkan Harga Final terlebih dahulu sebelum melakukan pembayaran.',
      });
    }

    const existingRecords = Array.isArray(order.paymentRecords) ? order.paymentRecords : [];
    const verifiedPaid = getVerifiedPaidTotal(order);
    const remaining = Math.max(0, bill - verifiedPaid);

    if (remaining <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Pesanan ini sudah LUNAS dan tidak memiliki sisa tagihan.',
      });
    }

    if (Number(req.body.amount) > remaining) {
      return res.status(400).json({
        success: false,
        message: `Nominal pembayaran tidak boleh melebihi sisa tagihan (maksimal Rp ${remaining.toLocaleString('id-ID')}).`,
      });
    }

    const nowIso = new Date().toISOString();
    const record = {
      id: Date.now(),
      amount: Number(req.body.amount),
      date: req.body.date || nowIso.slice(0, 10),
      method: req.body.method || 'Transfer Bank',
      accountLabel: req.body.accountLabel || '',
      note: req.body.note || '',
      proofImage: req.body.proofImage || '',
      status: isOwner ? 'Terverifikasi' : 'Menunggu Verifikasi',
      verifiedBy: isOwner ? req.user?.name || STORE.owner : '',
      verifiedAt: isOwner ? nowIso : '',
      rejectReason: '',
      recordedBy: isOwner ? 'owner' : 'customer',
      createdAt: nowIso,
    };

    const nextRecords = [...existingRecords, record];
    const patch = {
      paymentRecords: nextRecords,
      priceAgreedAt: order.priceAgreedAt || nowIso,
    };
    if (['Menunggu Harga Owner', 'Baru', 'Menunggu Konfirmasi WA'].includes(order.status)) {
      patch.status = 'Harga Ditetapkan';
    }
    const updated = await db.updateOrder(order.id, patch);

    if (!isOwner && req.user?.email) {
      await logActivitySafe({
        userEmail: req.user.email,
        userName: req.user.name,
        action: 'payment_submit',
        targetType: 'order',
        targetId: String(order.orderCode || order.id),
        label: `Mengirim bukti bayar Rp ${record.amount.toLocaleString('id-ID')} untuk ${order.product}`,
        metadata: {
          orderId: order.id,
          orderCode: order.orderCode,
          amount: record.amount,
          method: record.method,
        },
      });
    }

    return res.status(201).json({
      success: true,
      message: isOwner
        ? 'Pembayaran berhasil dicatat & terverifikasi.'
        : 'Bukti pembayaran terkirim! Menunggu verifikasi Pak Nanang.',
      data: updated,
    });
  }),
);

// Verifikasi atau tolak bukti pembayaran oleh Owner
router.patch(
  '/orders/:id/payments/:paymentId',
  requireAdmin,
  validate(paymentRecordUpdateSchema),
  asyncHandler(async (req, res) => {
    const order = await db.getOrderById(req.params.id);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Pesanan tidak ditemukan.' });
    }
    const targetId = Number(req.params.paymentId);
    const records = Array.isArray(order.paymentRecords) ? order.paymentRecords : [];
    const idx = records.findIndex((r) => Number(r.id) === targetId);
    if (idx === -1) {
      return res.status(404).json({ success: false, message: 'Catatan pembayaran tidak ditemukan.' });
    }

    if (req.body.status === 'Terverifikasi') {
      const bill = Number(order.finalPrice) || 0;
      const otherVerified = records
        .filter((r, i) => i !== idx && r.status === 'Terverifikasi')
        .reduce((sum, r) => sum + (Number(r.amount) || 0), 0);
      const remaining = Math.max(0, bill - otherVerified);
      if (bill > 0 && Number(records[idx].amount) > remaining) {
        return res.status(400).json({
          success: false,
          message: `Tidak dapat diverifikasi: nominal (Rp ${Number(records[idx].amount).toLocaleString('id-ID')}) melebihi sisa tagihan (Rp ${remaining.toLocaleString('id-ID')}).`,
        });
      }
    }

    const nowIso = new Date().toISOString();
    const updatedRecord = {
      ...records[idx],
      status: req.body.status,
      rejectReason: req.body.status === 'Ditolak' ? req.body.rejectReason || '' : '',
      verifiedBy: req.user?.name || STORE.owner,
      verifiedAt: nowIso,
    };
    const nextRecords = records.map((r, i) => (i === idx ? updatedRecord : r));
    const updated = await db.updateOrder(order.id, { paymentRecords: nextRecords });

    return res.json({
      success: true,
      message:
        req.body.status === 'Terverifikasi'
          ? 'Pembayaran berhasil diverifikasi.'
          : 'Pembayaran ditolak.',
      data: updated,
    });
  }),
);

// Hapus catatan pembayaran (Owner)
router.delete(
  '/orders/:id/payments/:paymentId',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const order = await db.getOrderById(req.params.id);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Pesanan tidak ditemukan.' });
    }
    const targetId = Number(req.params.paymentId);
    const records = Array.isArray(order.paymentRecords) ? order.paymentRecords : [];
    const nextRecords = records.filter((r) => Number(r.id) !== targetId);
    if (nextRecords.length === records.length) {
      return res.status(404).json({ success: false, message: 'Catatan pembayaran tidak ditemukan.' });
    }
    const updated = await db.updateOrder(order.id, { paymentRecords: nextRecords });
    return res.json({
      success: true,
      message: 'Catatan pembayaran dihapus.',
      data: updated,
    });
  }),
);

router.delete(
  '/orders/:id',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const ok = await db.deleteOrder(req.params.id);
    if (!ok) return res.status(404).json({ success: false, message: 'Pesanan tidak ditemukan.' });
    return res.json({ success: true, message: 'Pesanan dihapus.' });
  }),
);

/* -------------------- SALES -------------------- */
router.get(
  '/sales',
  requireAdmin,
  asyncHandler(async (_req, res) => {
    const list = await db.getSales();
    res.json({ success: true, data: list });
  }),
);

router.post(
  '/sales',
  requireAdmin,
  validate(saleCreateSchema),
  asyncHandler(async (req, res) => {
    const created = await db.createSale(req.body);
    res.status(201).json({ success: true, message: 'Penjualan berhasil dicatat.', data: created });
  }),
);

router.delete(
  '/sales/:id',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const ok = await db.deleteSale(req.params.id);
    if (!ok) return res.status(404).json({ success: false, message: 'Catatan penjualan tidak ditemukan.' });
    return res.json({ success: true, message: 'Catatan penjualan dihapus.' });
  }),
);

/* -------------------- FAQS -------------------- */
router.get(
  '/faqs',
  asyncHandler(async (_req, res) => {
    res.json({ success: true, data: await db.getFaqs() });
  }),
);

router.post(
  '/faqs',
  requireAdmin,
  validate(faqSchema),
  asyncHandler(async (req, res) => {
    const created = await db.createFaq(req.body);
    res.status(201).json({ success: true, message: 'FAQ ditambahkan.', data: created });
  }),
);

router.put(
  '/faqs/:id',
  requireAdmin,
  validate(faqSchema),
  asyncHandler(async (req, res) => {
    const updated = await db.updateFaq(req.params.id, req.body);
    if (!updated) return res.status(404).json({ success: false, message: 'FAQ tidak ditemukan.' });
    return res.json({ success: true, message: 'FAQ diperbarui.', data: updated });
  }),
);

router.delete(
  '/faqs/:id',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const ok = await db.deleteFaq(req.params.id);
    if (!ok) return res.status(404).json({ success: false, message: 'FAQ tidak ditemukan.' });
    return res.json({ success: true, message: 'FAQ dihapus.' });
  }),
);

/* -------------------- TESTIMONIALS & PRODUCT REVIEWS -------------------- */
router.get(
  '/testimonials',
  asyncHandler(async (req, res) => {
    let list = await db.getTestimonials();
    if (req.query.productId) {
      list = list.filter((t) => Number(t.productId) === Number(req.query.productId));
    }
    if (req.query.home === 'true') {
      list = list.filter((t) => t.showOnHome !== false);
    }
    res.json({ success: true, data: list });
  }),
);

router.post(
  '/testimonials',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const name = String(req.body?.name || '').trim();
    const city = String(req.body?.city || '').trim();
    const text = String(req.body?.text || '').trim();
    if (name.length < 2 || city.length < 2 || text.length < 5) {
      return res.status(400).json({
        success: false,
        message: 'Nama, kota asal, dan isi testimoni wajib diisi dengan lengkap.',
      });
    }
    const rawPid = req.body?.productId;
    const productId = rawPid !== null && rawPid !== undefined && rawPid !== '' ? Number(rawPid) : null;
    let productName = String(req.body?.productName || '').trim();
    if (productId && !productName) {
      const prod = await db.getProductById(productId);
      if (prod) productName = prod.name;
    }
    const rating = Math.min(5, Math.max(1, Number(req.body?.rating) || 5));
    const showOnHome = req.body?.showOnHome === undefined ? true : Boolean(req.body.showOnHome);

    const created = await db.createTestimonial({
      name,
      city,
      text,
      rating,
      productId,
      productName,
      source: 'owner',
      showOnHome,
    });
    return res.status(201).json({ success: true, message: 'Testimoni ditambahkan.', data: created });
  }),
);

router.post(
  '/testimonials/review',
  requireAuth,
  asyncHandler(async (req, res) => {
    const orderId = Number(req.body?.orderId);
    const rating = Math.min(5, Math.max(1, Math.round(Number(req.body?.rating) || 5)));
    const text = String(req.body?.text || '').trim();
    const cityInput = String(req.body?.city || '').trim();

    if (!Number.isFinite(orderId) || orderId <= 0) {
      return res.status(400).json({ success: false, message: 'ID pesanan tidak valid.' });
    }
    if (text.length < 5 || text.length > 600) {
      return res.status(400).json({
        success: false,
        message: 'Isi ulasan minimal 5 karakter dan maksimal 600 karakter.',
      });
    }

    const order = await db.getOrderById(orderId);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Pesanan tidak ditemukan.' });
    }
    if (String(order.customerEmail || '').toLowerCase() !== String(req.user.email || '').toLowerCase()) {
      return res.status(403).json({ success: false, message: 'Anda tidak berhak mengulas pesanan ini.' });
    }
    if (order.status !== 'Selesai') {
      return res.status(400).json({
        success: false,
        message: 'Ulasan hanya dapat diberikan untuk pesanan yang sudah berstatus Selesai.',
      });
    }

    const existing = await db.getTestimonialByOrderId(order.id);
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'Anda sudah memberikan ulasan untuk pesanan ini.',
      });
    }

    const city =
      cityInput ||
      String(order.address || '')
        .split(',')
        .pop()
        .trim()
        .slice(0, 60) ||
      'Jambi';

    const created = await db.createTestimonial({
      name: order.name || req.user.name || 'Pelanggan',
      city,
      text,
      rating,
      productId: order.productId ?? null,
      productName: order.product || '',
      orderId: order.id,
      userEmail: req.user.email,
      source: 'customer',
      showOnHome: true,
    });

    try {
      const linkedPortfolio = await db.getCustomPortfolioByOrderId(order.id);
      if (linkedPortfolio) {
        await db.updateCustomPortfolio(linkedPortfolio.id, {
          customerFeedback: text,
          customerRating: rating,
          customerName: linkedPortfolio.customerName || order.name || req.user.name || 'Pelanggan',
        });
      }
    } catch {
      /* abaikan bila gagal sinkronisasi */
    }

    await logActivitySafe({
      userEmail: req.user.email,
      userName: req.user.name,
      action: 'review_create',
      targetType: order.productId ? 'product' : 'order',
      targetId: String(order.productId || order.orderCode || order.id),
      label: `Memberi ulasan bintang ${rating} untuk ${order.product}`,
      metadata: {
        orderId: order.id,
        orderCode: order.orderCode,
        productId: order.productId ?? null,
        rating,
      },
    });

    return res.status(201).json({
      success: true,
      message: 'Terima kasih! Ulasan Anda berhasil dikirim.',
      data: created,
    });
  }),
);

router.put(
  '/testimonials/:id',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const patch = {};
    if (req.body?.name !== undefined) patch.name = String(req.body.name).trim();
    if (req.body?.city !== undefined) patch.city = String(req.body.city).trim();
    if (req.body?.text !== undefined) patch.text = String(req.body.text).trim();
    if (req.body?.rating !== undefined) patch.rating = Math.min(5, Math.max(1, Number(req.body.rating) || 5));
    if (req.body?.productId !== undefined) {
      const rawPid = req.body.productId;
      patch.productId = rawPid !== null && rawPid !== '' ? Number(rawPid) : null;
    }
    if (req.body?.productName !== undefined) patch.productName = String(req.body.productName).trim();
    if (req.body?.showOnHome !== undefined) patch.showOnHome = Boolean(req.body.showOnHome);

    const updated = await db.updateTestimonial(req.params.id, patch);
    if (!updated) return res.status(404).json({ success: false, message: 'Testimoni tidak ditemukan.' });
    return res.json({ success: true, message: 'Testimoni diperbarui.', data: updated });
  }),
);

router.delete(
  '/testimonials/:id',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const ok = await db.deleteTestimonial(req.params.id);
    if (!ok) return res.status(404).json({ success: false, message: 'Testimoni tidak ditemukan.' });
    return res.json({ success: true, message: 'Testimoni dihapus.' });
  }),
);

/* -------------------- GEN AI CHAT PROXY & LOGS -------------------- */
router.get(
  '/chats',
  requireAdmin,
  asyncHandler(async (_req, res) => {
    res.json({ success: true, data: await db.getChatLogs() });
  }),
);

router.post(
  '/chats',
  optionalAuth,
  validate(chatRequestSchema),
  asyncHandler(async (req, res) => {
    const { message, history = [], activeProductId, sessionId, logOnly, intent } = req.body;
    const userLabel = req.user?.name || req.user?.email || 'Pengunjung';

    if (logOnly) {
      const saved = await db.createChatLog({
        user: userLabel,
        message,
        intent: intent || 'pemesanan',
        source: 'order-flow',
      });
      await logActivitySafe({
        userEmail: req.user?.email,
        userName: req.user?.name,
        action: 'chat_koyo',
        targetType: 'chat',
        targetId: String(saved.id),
        label: `Mengirim pesan ke Koyo: "${String(message || '').slice(0, 80)}"`,
        metadata: { intent: intent || 'pemesanan', source: 'order-flow' },
      });
      return res.status(201).json({ success: true, data: { log: saved } });
    }

    const result = await processKoyoChat({ message, history, activeProductId, sessionId });
    await logActivitySafe({
      userEmail: req.user?.email,
      userName: req.user?.name,
      action: 'chat_koyo',
      targetType: 'chat',
      targetId: String(activeProductId || ''),
      label: `Berkonsultasi dengan Koyo: "${String(message || '').slice(0, 80)}"`,
      metadata: {
        intent: result?.intent || 'lainnya',
        source: result?.source || 'fallback',
        activeProductId: activeProductId || null,
      },
    });
    return res.status(201).json({ success: true, data: result });
  }),
);

router.delete(
  '/chats',
  requireAdmin,
  asyncHandler(async (_req, res) => {
    await db.clearChatLogs();
    res.json({ success: true, message: 'Semua riwayat chat dibersihkan.' });
  }),
);

/* -------------------- METRICS & ANALYTICS -------------------- */
router.get(
  '/metrics',
  asyncHandler(async (_req, res) => {
    res.json({ success: true, data: await db.getMetrics() });
  }),
);

router.post(
  '/metrics/visit',
  asyncHandler(async (_req, res) => {
    const data = await db.incrementVisits();
    res.json({ success: true, data });
  }),
);

router.post(
  '/metrics/view',
  optionalAuth,
  validate(viewMetricSchema),
  asyncHandler(async (req, res) => {
    const productId = Number(req.body.productId);
    const data = await db.incrementProductView(productId);

    if (req.user?.email) {
      const product = await db.getProductById(productId);
      await logActivitySafe({
        userEmail: req.user.email,
        userName: req.user.name,
        action: 'view_product',
        targetType: 'product',
        targetId: String(productId),
        label: `Melihat produk ${product?.name || `#${productId}`}`,
        metadata: {
          productId,
          productName: product?.name || '',
          category: product?.category || '',
          price: product?.price || 0,
        },
      });
    }

    res.json({ success: true, data });
  }),
);

router.get(
  '/analytics/summary',
  requireAdmin,
  asyncHandler(async (_req, res) => {
    const summary = await buildAnalyticsSummary();
    res.json({ success: true, data: summary });
  }),
);


/* -------------------- DATA SCIENCE ESTIMATION PROXY -------------------- */
router.post(
  '/estimate',
  asyncHandler(async (req, res) => {
    const dsApiUrl = (
      env.dsApiUrl ||
      process.env.DS_API_URL ||
      'https://meuble-lekoyo-prediction-api.vercel.app'
    ).replace(/\/$/, '');

    try {
      const response = await fetch(`${dsApiUrl}/api/v1/predict`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req.body),
        signal: AbortSignal.timeout(15000),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        return res.status(response.status).json({
          success: false,
          message: 'Input estimasi tidak valid atau layanan prediksi gagal memproses.',
          detail: data,
        });
      }

      return res.json(data);
    } catch (err) {
      return res.status(503).json({
        success: false,
        message: 'Layanan estimasi harga sedang tidak dapat dihubungi. Silakan coba lagi.',
      });
    }
  }),
);

export default router;

