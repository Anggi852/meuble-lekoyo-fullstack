import axios from 'axios';
import { env } from '../config/env.js';
import { db } from '../db/index.js';
import { generateFallbackKoyoReply } from './koyoFallbackEngine.js';

/**
 * Mengakses layanan Gen AI (FastAPI Railway) melalui Backend Express.
 * - Tidak pernah dipanggil langsung dari Frontend.
 * - Mengirim header x-internal-key sesuai spesifikasi AI Service.
 * - Menangani 400, 401, 429, 503, 504 dengan fallback aman.
 */
export async function processKoyoChat({
  message,
  history = [],
  activeProductId = null,
  sessionId = 'web-guest',
}) {
  const [products, faqs] = await Promise.all([db.getProducts(), db.getFaqs()]);
  const activeProduct = activeProductId
    ? products.find((p) => p.id === Number(activeProductId)) || null
    : null;

  let reply = null;
  let source = 'backend-engine';
  let warning = null;

  if (env.genaiApiUrl) {
    try {
      const headers = { 'Content-Type': 'application/json' };
      if (env.genaiApiKey) headers['x-internal-key'] = env.genaiApiKey;

      const payload = {
        message,
        history: Array.isArray(history) ? history : [],
        session_id: sessionId,
      };

      const { data } = await axios.post(
        `${env.genaiApiUrl}/api/v1/chat`,
        payload,
        { timeout: env.genaiTimeoutMs, headers },
      );

      const aiText = data?.reply || data?.answer || data?.text || data?.response;
      if (aiText && typeof aiText === 'string') {
        const recommendedIds = Array.isArray(data.product_ids) ? data.product_ids.map(Number) : [];
        const matchedProducts = recommendedIds.length > 0
          ? products.filter((p) => recommendedIds.includes(p.id)).slice(0, 3)
          : undefined;

        reply = {
          intent: data.intent || 'info_produk',
          text: aiText,
          reply: aiText,
          is_out_of_scope: Boolean(data.is_out_of_scope),
          sources: Array.isArray(data.sources) ? data.sources : [],
          whatsapp_action: data.whatsapp_action || null,
          cached: Boolean(data.cached),
          latency_ms: data.latency_ms ?? null,
          products: matchedProducts?.length ? matchedProducts : data.products,
          actions: data.actions,
          quickReplies: data.quickReplies || data.quick_replies || [
            'Lihat produk unggulan',
            'Cara sistem tabung',
            'Pesan custom',
          ],
          wa: Boolean(
            data.whatsapp_action?.recommended ||
            data.wa ||
            data.intent === 'keluhan' ||
            data.is_out_of_scope,
          ),
          waUrl: data.whatsapp_action?.url || null,
          startOrder: Boolean(data.startOrder || data.start_order),
        };
        source = 'genai-api';
      }
    } catch (err) {
      const status = err.response?.status;
      if (err.code === 'ECONNABORTED' || status === 504) {
        warning = 'Layanan AI terlalu lama merespons (timeout); dialihkan ke asisten cadangan toko.';
      } else if (status === 400) {
        warning = 'Format pesan tidak valid untuk AI Service; dialihkan ke asisten cadangan toko.';
      } else if (status === 401) {
        warning = 'Autentikasi internal AI Service gagal (cek x-internal-key); dialihkan ke asisten cadangan toko.';
      } else if (status === 429) {
        warning = 'Kuota layanan AI sedang penuh (rate limit); dialihkan ke asisten cadangan toko.';
      } else {
        warning = 'Layanan AI eksternal sedang tidak tersedia (503); menggunakan asisten cadangan toko.';
      }
      console.warn(`[GenAI Proxy Fallback] status=${status || err.code} msg=${err.message}`);
    }
  }

  if (!reply) {
    reply = generateFallbackKoyoReply(message, { products, faqs, activeProduct });
  }

  // Simpan riwayat percakapan & hasil layanan AI ke database persisten
  const savedLog = await db.createChatLog({
    user: 'Pengunjung',
    message,
    reply: reply.text,
    intent: reply.intent || 'lainnya',
    source,
  });

  return {
    ...reply,
    source,
    warning,
    log: savedLog,
  };
}