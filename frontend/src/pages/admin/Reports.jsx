import { useSearchParams } from 'react-router-dom';
import { ExternalLink } from 'lucide-react';
import { STREAMLIT_ENV_URL } from '../../services/api';
import { BENTO_BTN } from '../../components/admin/ui';
import DsDashboard from './DsDashboard';
import Sales from './Sales';
import Analytics from './Analytics';

const STREAMLIT_URL = (STREAMLIT_ENV_URL || 'https://meuble-lekoyo-analytics.streamlit.app').replace(/\/$/, '');
const STREAMLIT_EMBED = STREAMLIT_URL.includes('?') ? `${STREAMLIT_URL}&embed=true` : `${STREAMLIT_URL}/?embed=true`;

const VIEWS = [
  { key: 'kita', label: 'Versi kita' },
  { key: 'streamlit', label: 'Streamlit asli' },
  { key: 'website', label: 'Data website' },
];

// Analitik: dasbor tim Data Science dalam dua tampilan (versi kita & Streamlit asli),
// plus data penjualan asli dari website.
export default function Reports() {
  const [params, setParams] = useSearchParams();
  const view = VIEWS.some((v) => v.key === params.get('view')) ? params.get('view') : 'kita';
  const choose = (key) => setParams(key === 'kita' ? {} : { view: key }, { replace: true });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-tight text-[#1A1410]">Analitik</h1>
        <div
          role="tablist"
          aria-label="Tampilan analitik"
          className="no-scrollbar flex max-w-full overflow-x-auto rounded-full border border-[#E5DACB] bg-[#EFE8DC] p-1"
        >
          {VIEWS.map((v) => (
            <button
              key={v.key}
              type="button"
              role="tab"
              aria-selected={view === v.key}
              onClick={() => choose(v.key)}
              className={`whitespace-nowrap rounded-full px-4 py-1.5 text-sm font-medium transition duration-300 ${
                view === v.key ? 'bg-[#1A1410] text-[#FAF7F2] shadow-sm' : 'text-[#574C43] hover:text-[#1A1410]'
              }`}
            >
              {v.label}
            </button>
          ))}
        </div>
      </div>

      {view === 'kita' && <DsDashboard streamlitUrl={STREAMLIT_URL} />}

      {view === 'streamlit' && (
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-[#6E6258]">Dasbor asli tim Data Science di Streamlit.</p>
            <a href={STREAMLIT_URL} target="_blank" rel="noreferrer" className={BENTO_BTN}>
              Buka di tab baru <ExternalLink size={13} />
            </a>
          </div>
          <div className="overflow-hidden rounded-2xl border border-[#E6DDD0] bg-white">
            <iframe
              title="Dasbor Analitik Streamlit Meuble Le'Koyo"
              src={STREAMLIT_EMBED}
              className="h-[82vh] min-h-[720px] w-full border-0"
            />
          </div>
        </section>
      )}

      {view === 'website' && (
        <div className="space-y-10">
          <Sales embedded />
          <Analytics embedded />
        </div>
      )}
    </div>
  );
}
