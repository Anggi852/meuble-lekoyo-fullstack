import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  BarChart2,
  Database,
  ExternalLink,
  MessageSquare,
  RefreshCw,
  Sparkles,
  Wallet,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { BENTO_BTN, BENTO_CARD, BentoBars, BentoEmpty, KpiCard, PageHeader, StatCard } from '../../components/admin/ui';
import { STREAMLIT_ENV_URL, SWAGGER_DOCS_URL } from '../../services/api';
import { INTENT_LABELS } from '../../services/koyoEngine';
import { formatRupiah } from '../../utils/format';

export default function Analytics({ embedded = false }) {
  const { analyticsSummary, refreshAnalytics } = useApp();
  const [refreshing, setRefreshing] = useState(false);
  const [iframeFailed, setIframeFailed] = useState(false);

  useEffect(() => {
    refreshAnalytics();
  }, [refreshAnalytics]);

  const handleRefresh = async () => {
    setRefreshing(true);
    setIframeFailed(false);
    await refreshAnalytics();
    setRefreshing(false);
  };

  const streamlitUrl = (
    STREAMLIT_ENV_URL ||
    analyticsSummary?.dsStatus?.streamlitUrl ||
    'https://meuble-lekoyo-analytics.streamlit.app'
  ).replace(/\/$/, '');
  const streamlitEmbedUrl = streamlitUrl.includes('embed=true')
    ? streamlitUrl
    : streamlitUrl.includes('?')
      ? `${streamlitUrl}&embed=true`
      : `${streamlitUrl}/?embed=true`;
  const kpi = analyticsSummary?.kpi;
  const intents = analyticsSummary?.topIntents || [];
  const categories = analyticsSummary?.categoryBreakdown || [];
  const pay = analyticsSummary?.paymentPreference || { Tunai: 0, Tabung: 0 };
  const totalPay = Math.max(1, (pay.Tunai || 0) + (pay.Tabung || 0));
  const maxIntent = Math.max(1, ...intents.map((i) => i.count));

  const actions = (
    <div className="flex flex-wrap gap-2">
      <button onClick={handleRefresh} disabled={refreshing} className="btn-soft !min-h-[42px] text-sm">
        <RefreshCw size={15} className={refreshing ? 'animate-spin' : ''} /> Muat Ulang
      </button>
      <a href={SWAGGER_DOCS_URL} target="_blank" rel="noreferrer" className="btn-outline !min-h-[42px] text-sm">
        Swagger API <ExternalLink size={14} />
      </a>
    </div>
  );

  if (embedded) {
    const panel = `${BENTO_CARD} p-5 sm:p-6`;
    const title = 'text-base font-semibold tracking-tight text-[#1A1410]';
    return (
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 className="text-lg font-semibold tracking-tight text-[#1A1410]">Bisnis &amp; Data Science</h2>
          <div className="flex flex-wrap gap-2">
            <button onClick={handleRefresh} disabled={refreshing} className={BENTO_BTN}>
              <RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} /> Muat Ulang
            </button>
            <a href={SWAGGER_DOCS_URL} target="_blank" rel="noreferrer" className={BENTO_BTN}>
              Swagger API <ExternalLink size={13} />
            </a>
          </div>
        </div>

        {kpi && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <KpiCard icon={Wallet} label="Omzet Tercatat" value={formatRupiah(kpi.estimatedRevenue)} focus index={0} />
            <KpiCard icon={BarChart2} label="Total Unit Terjual" value={`${kpi.unitsSold} unit`} index={1} />
            <KpiCard icon={MessageSquare} label="Total Chat Koyo (DB)" value={kpi.totalChats} index={2} />
            <KpiCard
              index={3}
              icon={Database}
              label="Mode Penyimpanan"
              value={analyticsSummary.databaseMode === 'postgresql' ? 'PostgreSQL' : 'JSON Disk'}
            />
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <section className={panel}>
            <h3 className={title}>Topik paling sering ditanyakan</h3>
            {intents.length === 0 ? (
              <BentoEmpty>Belum ada riwayat percakapan Koyo di database. Coba kirim pesan di widget Koyo untuk melihat distribusinya.</BentoEmpty>
            ) : (
              <BentoBars
                max={maxIntent}
                rows={intents.slice(0, 6).map((item) => ({
                  label: INTENT_LABELS[item.intent] || item.intent,
                  value: item.count,
                  text: `${item.count} chat`,
                }))}
              />
            )}
          </section>

          <section className={panel}>
            <h3 className={title}>Preferensi Pembayaran &amp; Kategori</h3>
            <div className="mt-5 grid grid-cols-2 gap-3">
              {[
                ['Tunai / M-Banking', pay.Tunai || 0],
                ['Sistem Tabung', pay.Tabung || 0],
              ].map(([label, n]) => (
                <div key={label} className="rounded-lg border border-[#EAE2D6] bg-[#FAF7F2] p-4">
                  <p className="text-[11px] font-medium uppercase tracking-wider text-[#7D7166]">{label}</p>
                  <p className="mt-1.5 text-2xl font-semibold tracking-tight tabular-nums text-[#1A1410]">{n} pesanan</p>
                  <p className="text-xs tabular-nums text-[#7D7166]">{Math.round((n / totalPay) * 100)}% dari pesanan</p>
                </div>
              ))}
            </div>
            {categories.length > 0 && (
              <ul className="mt-5 divide-y divide-[#EFE8DC] border-t border-[#EFE8DC]">
                {categories.slice(0, 5).map((cat) => (
                  <li key={cat.category} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                    <span className="truncate font-medium text-[#1A1410]">{cat.category}</span>
                    <span className="shrink-0 text-xs tabular-nums text-[#7D7166]">
                      <strong className="font-semibold text-[#1A1410]">{cat.views}</strong> dilihat ·{' '}
                      <strong className="font-semibold text-[#6B3F22]">{cat.unitsSold}</strong> terjual
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <section className={`${panel} w-full`}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <h3 className={title}>Dasbor Interaktif Streamlit</h3>
              <p className="mt-0.5 text-sm text-[#6E6258]">
                {analyticsSummary?.dsStatus?.message || 'Menampilkan analitik lanjutan dari tim Data Science.'}
              </p>
            </div>
            {streamlitUrl && (
              <a href={streamlitUrl} target="_blank" rel="noreferrer" className={BENTO_BTN}>
                Buka di tab baru <ExternalLink size={13} />
              </a>
            )}
          </div>
          {streamlitUrl && !iframeFailed ? (
            <div className="mt-4 w-full overflow-hidden rounded-xl border border-[#E6DDD0] bg-[#FAF7F2]">
              <iframe
                title="Dasbor Analitik Streamlit Meuble Le'Koyo"
                src={streamlitEmbedUrl}
                className="h-[78vh] min-h-[720px] w-full border-0"
                onError={() => setIframeFailed(true)}
              />
            </div>
          ) : (
            <div className="mt-4 rounded-xl border border-[#EAE2D6] bg-[#FAF7F2] p-6 text-center">
              <AlertTriangle size={26} className="mx-auto text-[#B8874D]" />
              <p className="mt-3 font-semibold text-[#1A1410]">
                {iframeFailed ? 'Dasbor Streamlit sedang tidak merespons' : 'URL Dasbor Streamlit belum dikonfigurasi'}
              </p>
              <p className="mx-auto mt-1.5 max-w-lg text-sm text-[#6E6258]">
                {iframeFailed
                  ? 'Layanan Streamlit free-tier mungkin sedang tertidur. Kamu tetap dapat memantau KPI live di atas atau membukanya di tab baru.'
                  : 'Tambahkan VITE_STREAMLIT_URL di frontend/.env (atau STREAMLIT_DASHBOARD_URL di backend/.env) untuk menyematkan dasbor Streamlit tim Data Science secara langsung di sini.'}
              </p>
            </div>
          )}
        </section>
      </section>
    );
  }

  return (
    <div className="space-y-6">
      {embedded ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-heading text-xl font-bold text-espresso">Bisnis &amp; Data Science</h2>
          {actions}
        </div>
      ) : (
        <PageHeader
          title="Analitik Bisnis & Data Science"
          desc="Ringkasan indikator bisnis real-time dari database serta integrasi dasbor Streamlit tim Data Science."
          action={actions}
        />
      )}

      {/* Ringkasan KPI Live dari Endpoint /api/v1/analytics/summary */}
      {kpi && (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatCard icon={Wallet} value={formatRupiah(kpi.estimatedRevenue)} label="Omzet Tercatat" small accent />
          <StatCard icon={BarChart2} value={`${kpi.unitsSold} unit`} label="Total Unit Terjual" />
          <StatCard icon={MessageSquare} value={kpi.totalChats} label="Total Chat Koyo (DB)" />
          <StatCard icon={Database} value={analyticsSummary.databaseMode === 'postgresql' ? 'PostgreSQL' : 'JSON Disk'} label="Mode Penyimpanan" small />
        </div>
      )}

      {/* Visualisasi Hasil Analitik & Topik Pertanyaan Koyo */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="luxury-panel p-6">
          <span className="kicker">
            <Sparkles size={12} className="text-gold-dark" /> Analisis Intent Chat Koyo
          </span>
          <h2 className="font-heading mt-1 text-xl font-bold text-espresso">Topik paling sering ditanyakan</h2>
          {intents.length === 0 ? (
            <p className="mt-4 rounded-xl bg-cream p-4 text-sm text-muted">
              Belum ada riwayat percakapan Koyo di database. Coba kirim pesan di widget Koyo untuk melihat distribusinya.
            </p>
          ) : (
            <ul className="mt-4 space-y-3.5">
              {intents.slice(0, 6).map((item) => (
                <li key={item.intent}>
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-semibold text-espresso">{INTENT_LABELS[item.intent] || item.intent}</span>
                    <span className="font-bold text-teak">{item.count} chat</span>
                  </div>
                  <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-sand">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-teak to-gold"
                      style={{ width: `${(item.count / maxIntent) * 100}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="luxury-panel p-6">
          <span className="kicker">Perilaku Pembeli</span>
          <h2 className="font-heading mt-1 text-xl font-bold text-espresso">Preferensi Pembayaran &amp; Kategori</h2>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <div className="rounded-2xl border border-line bg-cream/80 p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-muted">Tunai / M-Banking</p>
              <p className="font-heading mt-1 text-2xl font-bold text-espresso">{pay.Tunai} pesanan</p>
              <p className="text-xs text-muted">{Math.round(((pay.Tunai || 0) / totalPay) * 100)}% dari pesanan</p>
            </div>
            <div className="rounded-2xl border border-gold/40 bg-sand/70 p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-teak">Sistem Tabung</p>
              <p className="font-heading mt-1 text-2xl font-bold text-teak">{pay.Tabung} pesanan</p>
              <p className="text-xs text-muted">{Math.round(((pay.Tabung || 0) / totalPay) * 100)}% dari pesanan</p>
            </div>
          </div>

          {categories.length > 0 && (
            <div className="mt-5 space-y-2.5 border-t border-line/70 pt-4">
              <p className="text-xs font-bold uppercase tracking-wider text-gold-dark">Minat per Kategori</p>
              {categories.slice(0, 5).map((cat) => (
                <div key={cat.category} className="flex items-center justify-between text-sm">
                  <span className="font-semibold text-bark">{cat.category}</span>
                  <span className="text-xs text-muted">
                    <strong className="text-espresso">{cat.views}</strong> dilihat · <strong className="text-teak">{cat.unitsSold}</strong> terjual
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Integrasi Dasbor Streamlit Tim Data Science */}
      <section className="luxury-panel overflow-hidden p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
          <div>
            <span className="kicker">Integrasi Tim Data Science</span>
            <h2 className="font-heading mt-1 text-2xl font-bold text-espresso">Dasbor Interaktif Streamlit</h2>
            <p className="mt-1 text-sm text-muted">
              {analyticsSummary?.dsStatus?.message || 'Menampilkan analitik lanjutan dari tim Data Science.'}
            </p>
          </div>
          {/* === GANTI JADI INI === */}
          {streamlitUrl && (
            <a href={streamlitUrl} target="_blank" rel="noreferrer" className="btn-gold !min-h-[42px] text-sm">
              Buka Dashboard di Tab Baru <ExternalLink size={15} />
            </a>
          )}
        </div>

        {streamlitUrl && !iframeFailed ? (
          <div className="mt-5 overflow-hidden rounded-2xl border border-gold/35 bg-sand">
            <iframe
              title="Dasbor Analitik Streamlit Meuble Le'Koyo"
              src={streamlitEmbedUrl}
              className="h-[580px] w-full border-0"
              onError={() => setIframeFailed(true)}
            />
          </div>
        ) : (
          <div className="mt-5 rounded-2xl border border-gold/30 bg-cream/80 p-6 text-center">
            <AlertTriangle size={30} className="mx-auto text-gold-dark" />
            <p className="font-heading mt-3 text-lg font-bold text-espresso">
              {iframeFailed
                ? 'Dasbor Streamlit sedang tidak merespons'
                : 'URL Dasbor Streamlit belum dikonfigurasi'}
            </p>
            <p className="mx-auto mt-1.5 max-w-lg text-sm text-muted">
              {iframeFailed
                ? 'Layanan Streamlit free-tier mungkin sedang tertidur. Kamu tetap dapat memantau KPI live di atas atau membukanya di tab baru.'
                : 'Tambahkan VITE_STREAMLIT_URL di frontend/.env (atau STREAMLIT_DASHBOARD_URL di backend/.env) untuk menyematkan dasbor Streamlit tim Data Science secara langsung di sini.'}
            </p>
            {streamlitUrl && (
              <a href={streamlitUrl} target="_blank" rel="noreferrer" className="btn-primary mt-4 !min-h-[42px] text-sm">
                Buka Streamlit di Tab Baru <ExternalLink size={15} />
              </a>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
