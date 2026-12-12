import { useRef } from 'react';
import { CheckCircle2, Printer, Receipt, ShieldCheck } from 'lucide-react';
import Modal from './Modal';
import { LogoMark } from './Navbar';
import { STORE } from '../data/store';
import { formatRupiah } from '../utils/format';
import { getPaymentSummary } from '../utils/payment';
import { tabungDueOf } from './orders/orderSteps';

const escapeHtml = (str) =>
  String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

export default function PaymentReceiptModal({ order, onClose }) {
  const logoRef = useRef(null);
  if (!order) return null;

  const summary = getPaymentSummary(order);
  const receiptNumber = `KWT-${String(order.orderCode || order.id).replace(/[^A-Z0-9-]/gi, '')}`;
  const due = summary.isTabung ? tabungDueOf(order) : null;
  const dueText = due ? due.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
  const printedDate = new Date().toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const handlePrint = () => {
    const stamp = summary.isPaidOff
      ? { text: 'LUNAS', cls: 'lunas' }
      : summary.paidAmount > 0
        ? { text: summary.statusLabel.toUpperCase(), cls: 'sebagian' }
        : { text: summary.bill > 0 ? 'BELUM BAYAR' : 'MENUNGGU HARGA', cls: 'belum' };
    const docTitle = summary.isPaidOff ? 'Bukti Pelunasan' : 'Kartu / Kwitansi Pembayaran';
    const logoSvg = logoRef.current?.innerHTML || '';
    const orderCode = order.orderCode || `#${order.id}`;

    const rowsHtml =
      summary.verifiedRecords.length > 0
        ? summary.verifiedRecords
            .map(
              (r, idx) => `
          <tr>
            <td>${r.stepNumber || idx + 1}</td>
            <td>${escapeHtml(r.date || (r.createdAt || '').slice(0, 10))}</td>
            <td>${escapeHtml(r.method)}${r.accountLabel ? ` (${escapeHtml(r.accountLabel)})` : ''}<div class="note">${escapeHtml(r.note || (summary.isTabung ? `Setoran tabungan ke-${idx + 1}` : 'Pembayaran tunai'))}</div></td>
            <td class="num paid">${escapeHtml(formatRupiah(r.amount))}</td>
            <td class="num">${r.balanceAfter === 0 ? 'Rp 0 (LUNAS)' : escapeHtml(formatRupiah(r.balanceAfter))}</td>
          </tr>`,
            )
            .join('')
        : `<tr><td colspan="5" class="empty">Belum ada pembayaran yang diverifikasi.</td></tr>`;

    const html = `<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(docTitle)} - ${escapeHtml(receiptNumber)}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700&display=swap" rel="stylesheet" />
  <style>
    @font-face { font-family: 'Aspekta'; src: url('/fonts/aspekta/AspektaVF.woff2') format('woff2'); font-weight: 50 1000; }
    @page { size: A4; margin: 14mm 16mm; }
    * { box-sizing: border-box; }
    html, body { margin: 0; background: #fff; }
    body { font-family: 'Aspekta', 'Segoe UI', Arial, sans-serif; color: #1b130d; font-size: 13px; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .sheet { max-width: 760px; margin: 0 auto; padding: 28px 0; min-height: calc(297mm - 28mm); display: flex; flex-direction: column; }
    .mono { font-family: ui-monospace, 'SFMono-Regular', Consolas, 'Courier New', monospace; }
    .label { font-size: 11px; font-weight: 600; letter-spacing: 0.12em; text-transform: uppercase; color: #8a6a3b; margin: 0 0 6px; }
    .head { display: flex; justify-content: space-between; gap: 24px; padding-bottom: 26px; border-bottom: 2px solid #1b130d; }
    .brand { display: flex; align-items: center; gap: 14px; }
    .brand .logo { width: 52px; height: 52px; flex: none; }
    .brand .logo svg { width: 100%; height: 100%; display: block; }
    .brand .logo > span { width: 100% !important; height: 100% !important; display: block; }
    .brand h1 { font-family: 'Playfair Display', Georgia, serif; font-size: 30px; font-weight: 700; margin: 0; letter-spacing: -0.01em; }
    .addr { margin: 14px 0 0; max-width: 340px; font-size: 12px; line-height: 1.55; color: #3d3029; }
    .addr span { display: block; margin-top: 6px; }
    .doc { text-align: right; }
    .doc h2 { margin: 6px 0 0; font-size: 19px; font-weight: 700; letter-spacing: 0.01em; text-transform: uppercase; }
    .doc .no { margin: 8px 0 0; font-size: 14px; }
    .doc .date { margin: 8px 0 0; font-size: 12px; color: #4a3d34; }
    .stamp { display: inline-block; margin-top: 18px; padding: 6px 12px; border: 1.5px solid; border-radius: 3px; font-size: 12px; font-weight: 700; letter-spacing: 0.1em; }
    .stamp.belum { color: #c2410c; border-color: #dc6b4a; }
    .stamp.sebagian { color: #a16207; border-color: #d4a017; }
    .stamp.lunas { color: #15803d; border-color: #22a35a; }
    .meta { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 6px 24px; padding: 26px 0 24px; border-bottom: 1px solid #e8e2d9; }
    .meta .v { font-size: 15px; font-weight: 700; margin: 0 0 16px; }
    .meta .v.mono { font-weight: 400; }
    .meta .right { text-align: right; }
    .meta .contact { grid-column: 1 / 3; }
    .meta .contact p:last-child { font-size: 12.5px; color: #3d3029; margin: 0; }
    .item { padding: 22px 0; border-bottom: 1px solid #e8e2d9; }
    .item .row { display: flex; justify-content: space-between; gap: 24px; font-size: 15px; font-weight: 700; }
    table { width: 100%; border-collapse: collapse; margin-top: 8px; }
    th { text-align: left; font-size: 11px; font-weight: 600; letter-spacing: 0.1em; text-transform: uppercase; padding: 18px 0 10px; border-bottom: 2px solid #e8e2d9; }
    td { padding: 12px 0; border-bottom: 1px solid #efeae2; vertical-align: top; }
    th.num, td.num { text-align: right; }
    td.paid { color: #15803d; font-weight: 600; }
    td .note { font-size: 11px; color: #7a6a5e; margin-top: 2px; }
    td.empty { text-align: center; font-style: italic; color: #6c5f55; padding: 22px 0; }
    .totals { margin: 22px 0 0 auto; width: 340px; font-size: 14px; }
    .totals .r { display: flex; justify-content: space-between; padding: 6px 0; color: #4a3d34; }
    .totals .r strong { font-weight: 500; color: #1b130d; }
    .totals .r .green { color: #15803d; font-weight: 500; }
    .totals .grand { margin-top: 10px; padding-top: 12px; border-top: 2px solid #1b130d; font-size: 18px; font-weight: 700; color: #1b130d; }
    .spacer { flex: 1; min-height: 60px; }
    .foot { border-top: 1px solid #e8e2d9; padding-top: 16px; }
    .foot .who { text-align: right; font-size: 12px; color: #6c5f55; }
    .foot .bottom { display: flex; justify-content: space-between; align-items: flex-end; gap: 24px; margin-top: 48px; }
    .foot .legal { font-size: 11px; line-height: 1.6; color: #6c5f55; max-width: 360px; margin: 0; }
    .foot .sig { min-width: 200px; text-align: right; border-top: 1.5px solid #1b130d; padding-top: 8px; font-weight: 700; font-size: 13px; }
    @media print { .sheet { padding: 0; max-width: none; } }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="head">
      <div>
        <div class="brand">${logoSvg ? `<div class="logo">${logoSvg}</div>` : ''}<h1>${escapeHtml(STORE.name)}</h1></div>
        <p class="addr">${escapeHtml(STORE.address)}<span>WhatsApp: ${escapeHtml(STORE.phoneDisplay)}</span></p>
      </div>
      <div class="doc">
        <h2>${escapeHtml(docTitle)}</h2>
        <p class="no mono">No: ${escapeHtml(receiptNumber)}</p>
        <p class="date">Tanggal cetak: ${escapeHtml(printedDate)}</p>
        <span class="stamp ${stamp.cls}">${escapeHtml(stamp.text)}</span>
      </div>
    </div>

    <div class="meta">
      <div><p class="label">Pemesan</p><p class="v">${escapeHtml(order.name)}</p></div>
      <div><p class="label">Kode Pesanan</p><p class="v mono">${escapeHtml(orderCode)}</p></div>
      <div class="right"><p class="label">Sistem Pembayaran</p><p class="v">${escapeHtml(order.payment)}</p></div>
      <div class="contact"><p class="label">WhatsApp / Alamat</p><p>${escapeHtml(order.phone || '-')} · ${escapeHtml(order.address || '-')}</p></div>
      ${dueText ? `<div class="right"><p class="label">Target Lunas</p><p class="v">${escapeHtml(dueText)}</p></div>` : ''}
    </div>

    <div class="item">
      <p class="label">Pesanan</p>
      <div class="row"><span>${escapeHtml(order.product)} (x${escapeHtml(order.quantity || 1)})</span><span>${summary.bill > 0 ? escapeHtml(formatRupiah(summary.bill)) : 'Menunggu harga'}</span></div>
    </div>

    <table>
      <thead>
        <tr>
          <th style="width:52px;">Ke</th>
          <th style="width:130px;">Tanggal</th>
          <th>Metode &amp; Keterangan</th>
          <th class="num" style="width:130px;">Dibayar</th>
          <th class="num" style="width:150px;">Sisa Tagihan</th>
        </tr>
      </thead>
      <tbody>${rowsHtml}</tbody>
    </table>

    <div class="totals">
      <div class="r"><span>Harga Barang</span><strong>${escapeHtml(formatRupiah(summary.bill))}</strong></div>
      <div class="r"><span>Total Terbayar</span><span class="green">${escapeHtml(formatRupiah(summary.paidAmount))}</span></div>
      <div class="r grand"><span>Sisa Tagihan</span><span>${summary.isPaidOff ? 'Rp 0 (LUNAS)' : escapeHtml(formatRupiah(summary.remaining))}</span></div>
    </div>

    <div class="spacer"></div>

    <div class="foot">
      <div class="who">Owner ${escapeHtml(STORE.name)}</div>
      <div class="bottom">
        <p class="legal">Kwitansi digital resmi ${escapeHtml(STORE.name)}. Simpan dokumen ini sebagai bukti setoran / pelunasan yang sah.</p>
        <div class="sig">${escapeHtml(STORE.owner)}</div>
      </div>
    </div>
  </div>
</body>
</html>`;

    // Cetak lewat iframe tersembunyi, bukan popup: popup + print() otomatis sering membuat tab Chrome macet/crash.
    document.getElementById('lekoyo-receipt-frame')?.remove();
    const frame = document.createElement('iframe');
    frame.id = 'lekoyo-receipt-frame';
    frame.title = 'Kwitansi';
    frame.setAttribute('aria-hidden', 'true');
    frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden;';
    frame.onload = () => {
      const w = frame.contentWindow;
      if (!w) return;
      w.addEventListener('afterprint', () => setTimeout(() => frame.remove(), 500));
      const go = () => {
        w.focus();
        w.print();
      };
      // Tunggu font (Playfair & Aspekta) termuat supaya hasil cetak sama dengan template.
      Promise.race([w.document.fonts?.ready, new Promise((r) => setTimeout(r, 1500))]).then(() => setTimeout(go, 100));
    };
    frame.srcdoc = html;
    document.body.appendChild(frame);
  };

  return (
    <Modal
      title={summary.isPaidOff ? 'Bukti Pelunasan Resmi' : 'Kartu Tabungan & Kwitansi'}
      onClose={onClose}
    >
      <div className="space-y-4">
        <div className="rounded-2xl border border-gold/40 bg-cream/75 p-4">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line pb-3">
            <div className="flex items-center gap-2.5">
              <span ref={logoRef} className="contents">
                <LogoMark size={34} />
              </span>
              <div>
              <p className="font-heading text-lg font-bold text-espresso">{STORE.name}</p>
              <p className="text-xs text-muted">{STORE.addressShort} · {STORE.phoneDisplay}</p>
              </div>
            </div>
            <div className="text-left sm:text-right">
              <span className="inline-flex items-center gap-1 rounded-lg bg-espresso px-2.5 py-0.5 font-mono text-xs font-bold text-gold-light">
                <Receipt size={12} /> {receiptNumber}
              </span>
              <div className="mt-1.5">
                {summary.isPaidOff ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-3 py-0.5 text-xs font-bold text-white">
                    <CheckCircle2 size={12} /> LUNAS
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-sand px-2.5 py-0.5 text-xs font-bold text-teak">
                    Sisa {formatRupiah(summary.remaining)}
                  </span>
                )}
              </div>
            </div>
          </div>

          <dl className="mt-3 grid gap-2 text-xs sm:grid-cols-2">
            <div>
              <dt className="text-muted">Pemesan</dt>
              <dd className="font-semibold text-espresso">{order.name}</dd>
            </div>
            <div>
              <dt className="text-muted">Produk</dt>
              <dd className="font-semibold text-espresso">{order.product} (x{order.quantity})</dd>
            </div>
            <div>
              <dt className="text-muted">Sistem Pembayaran</dt>
              <dd className="font-semibold text-teak">{order.payment}</dd>
            </div>
            {dueText && (
              <div>
                <dt className="text-muted">Target Lunas</dt>
                <dd className="font-semibold text-espresso">{dueText}</dd>
              </div>
            )}
            <div>
              <dt className="text-muted">Tanggal Cetak</dt>
              <dd className="font-semibold text-espresso">{printedDate}</dd>
            </div>
          </dl>
        </div>

        {/* Tabel Buku Tabungan / Riwayat Setoran Terverifikasi */}
        <div>
          <p className="mb-2 text-xs font-bold uppercase tracking-wider text-muted">
            Rincian Setoran Terverifikasi ({summary.verifiedRecords.length})
          </p>
          {summary.verifiedRecords.length === 0 ? (
            <p className="rounded-xl border border-line bg-cream/60 p-4 text-center text-xs text-muted">
              Belum ada pembayaran yang terverifikasi oleh Owner.
            </p>
          ) : (
            <div className="overflow-hidden rounded-xl border border-line bg-white text-xs">
              <div className="grid grid-cols-12 bg-sand/70 px-3 py-2 font-bold text-espresso">
                <span className="col-span-5">Setoran &amp; Tanggal</span>
                <span className="col-span-3 text-right">Dibayar</span>
                <span className="col-span-4 text-right">Sisa Tagihan</span>
              </div>
              <div className="divide-y divide-line/80">
                {summary.verifiedRecords.map((r, idx) => (
                  <div key={r.id || idx} className="grid grid-cols-12 items-center px-3 py-2.5">
                    <div className="col-span-5 pr-2">
                      <p className="font-semibold text-espresso">
                        Setoran #{r.stepNumber || idx + 1} · {r.method}
                      </p>
                      <p className="text-[11px] text-muted">
                        {r.date || (r.createdAt || '').slice(0, 10)}
                        {r.note ? ` · ${r.note}` : ''}
                      </p>
                    </div>
                    <span className="col-span-3 text-right font-bold text-emerald-700">
                      {formatRupiah(r.amount)}
                    </span>
                    <span className="col-span-4 text-right font-bold text-espresso">
                      {r.balanceAfter === 0 ? (
                        <span className="text-emerald-700">LUNAS</span>
                      ) : (
                        formatRupiah(r.balanceAfter)
                      )}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="space-y-1.5 rounded-xl bg-sand/70 p-4 text-sm">
          <div className="flex justify-between">
            <span className="text-muted">Harga Barang</span>
            <span className="font-semibold text-espresso">{formatRupiah(summary.bill)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted">Total Sudah Masuk</span>
            <span className="font-bold text-emerald-700">{formatRupiah(summary.paidAmount)}</span>
          </div>
          <div className="flex justify-between border-t border-gold/30 pt-2 text-base font-bold text-espresso">
            <span>Sisa Tagihan</span>
            <span className={summary.isPaidOff ? 'text-emerald-700' : 'text-teak'}>
              {summary.isPaidOff ? 'Rp 0 (LUNAS)' : formatRupiah(summary.remaining)}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <p className="inline-flex items-center gap-1 text-xs text-muted">
            <ShieldCheck size={14} className="text-sage" /> Dokumen sah {STORE.name}
          </p>
          <button type="button" onClick={handlePrint} className="btn-primary !min-h-[40px] text-sm">
            <Printer size={15} className="text-gold-light" /> Cetak / Simpan PDF
          </button>
        </div>
      </div>
    </Modal>
  );
}