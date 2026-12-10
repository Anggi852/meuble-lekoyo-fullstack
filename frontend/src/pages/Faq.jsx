import { useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, Clock, Plus, Search, Truck, Wallet } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { STORE } from '../data/store';
import { WA_BASE } from '../services/whatsapp';
import { ClipRevealText, Eyebrow, InViewRise } from '../components/about/primitives';
import { EASE_OUT_EXPO, HOVER_SPRING, useCanHover, useScrollParallax } from '../components/about/motionUtils';

// Foto serat jati HD (sumber & lisensi: public/images/kayu/KREDIT.txt).
const HERO_PHOTO = '/images/kayu/serat-bunga.webp';

const FACTS = [
  { icon: Clock, title: 'Lama pengerjaan', text: 'Sekitar 2 bulan (pesan jauh hari)' },
  { icon: Wallet, title: 'Pembayaran', text: 'Tunai, transfer, atau sistem tabung' },
  { icon: Truck, title: 'Pengiriman', text: 'Dalam & luar kota Jambi' },
];

// Topik ditentukan dari kata kunci pertanyaan, jadi FAQ baru dari Dashboard ikut terkelompok.
// Urutan di sini = urutan pencocokan; urutan tampil di TOPIC_ORDER.
const TOPICS = [
  { id: 'pembayaran', label: 'Pembayaran', test: /bayar|tabung|cicil|transfer|\bdp\b|harga/i },
  { id: 'pengiriman', label: 'Pengiriman', test: /kirim|ongkir|antar|luar jambi/i },
  { id: 'kayu', label: 'Kayu', test: /kayu|jati|bahan|serat|rayap/i },
  { id: 'pesanan', label: 'Pesanan', test: /pesan|lama|pembuatan|custom|model|ukuran|siap|keluhan|rusak|garansi/i },
];
const TOPIC_ORDER = ['kayu', 'pesanan', 'pembayaran', 'pengiriman'];
const topicOf = (q) => TOPICS.find((t) => t.test.test(q))?.id || 'lainnya';

/* ================================ BAGIAN ATAS ================================ */
function FaqHero() {
  const [ref, photoY] = useScrollParallax(['0%', '8%']);
  const canHover = useCanHover();
  return (
    <section ref={ref} className="grid gap-2 sm:gap-3 lg:grid-cols-[1.1fr_1fr]">
      <div className="flex flex-col justify-between rounded-[1.5rem] bg-[#F2ECE3] px-6 py-10 sm:rounded-[2rem] sm:px-10 sm:py-14 lg:min-h-[30rem]">
        <div>
          <Eyebrow>FAQ</Eyebrow>
          <h1 className="mt-5 text-[clamp(2.5rem,6vw,5.4rem)] font-medium leading-[0.92] tracking-[-0.03em] text-[#1B130D]">
            <ClipRevealText lines={['Hal yang sering', 'ditanyakan']} mode="mount" delay={0.1} />
          </h1>
        </div>
        <motion.p
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.45, ease: EASE_OUT_EXPO }}
          className="mt-10 max-w-md text-[17px] leading-relaxed text-[#4D4036]"
        >
          Jawaban ringkas sebelum Anda memesan furnitur siap pakai atau custom di galeri kami.
        </motion.p>
      </div>

      <div className="relative isolate min-h-[20rem] overflow-hidden rounded-[1.5rem] bg-[#1B130D] sm:rounded-[2rem]">
        <motion.img
          src={HERO_PHOTO}
          alt="Serat kayu jati"
          style={{ y: photoY }}
          className="absolute inset-x-0 -top-[10%] -z-10 h-[120%] w-full object-cover"
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-[#1B130D]/70 via-transparent to-transparent" />
        <div className="absolute inset-x-4 bottom-4 rounded-2xl border border-[#FAF6F0]/15 bg-[#1B130D]/45 p-4 text-[#FAF6F0] backdrop-blur-md sm:inset-x-auto sm:right-5 sm:bottom-5 sm:w-[20rem] sm:p-5">
          <p className="text-lg font-medium">{STORE.owner}</p>
          <p className="text-sm text-[#FAF6F0]/72">{STORE.phoneDisplay}</p>
          <motion.a
            href={WA_BASE}
            target="_blank"
            rel="noreferrer"
            initial="rest"
            animate="rest"
            whileHover={canHover ? 'hover' : undefined}
            className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#FAF6F0] px-4 py-2.5 text-sm font-medium text-[#1B130D] transition-colors [@media(hover:hover)]:hover:bg-[#E6C97A]"
          >
            Hubungi via WhatsApp
            <motion.span variants={{ rest: { x: 0 }, hover: { x: 5 } }} transition={HOVER_SPRING}>
              <ArrowRight size={15} />
            </motion.span>
          </motion.a>
        </div>
      </div>
    </section>
  );
}

/* ============================== DAFTAR PERTANYAAN ============================== */
function FaqItem({ no, q, a, open, onToggle }) {
  const reduce = useReducedMotion();
  return (
    <li className="relative border-b border-[#1B130D]/12">
      <motion.span
        aria-hidden="true"
        className="absolute left-0 top-0 h-full w-[3px] origin-top rounded-full bg-[#6E3F22]"
        initial={false}
        animate={{ scaleY: open ? 1 : 0 }}
        transition={{ duration: 0.45, ease: EASE_OUT_EXPO }}
      />
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="group flex w-full items-start gap-3 py-6 pl-4 pr-1 text-left sm:gap-6 sm:pl-7"
      >
        <span className={`w-5 shrink-0 pt-0.5 text-sm sm:w-6 tabular-nums transition-colors ${open ? 'text-[#6E3F22]' : 'text-[#1B130D]/40'}`}>
          {no}
        </span>
        <span
          className={`flex-1 text-[17px] font-medium leading-snug transition-colors sm:text-[19px] ${
            open ? 'text-[#1B130D]' : 'text-[#1B130D]/80 [@media(hover:hover)]:group-hover:text-[#1B130D]'
          }`}
        >
          {q}
        </span>
        <span
          className={`grid size-8 shrink-0 place-items-center rounded-full border transition-colors ${
            open
              ? 'border-[#1B130D] bg-[#1B130D] text-[#FAF6F0]'
              : 'border-[#1B130D]/20 text-[#1B130D] [@media(hover:hover)]:group-hover:border-[#1B130D]/50'
          }`}
        >
          <Plus size={16} className={`transition-transform duration-300 ${open ? 'rotate-45' : ''}`} />
        </span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            key="a"
            initial={reduce ? false : { height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.4, ease: EASE_OUT_EXPO }}
            className="overflow-hidden"
          >
            <p className="max-w-2xl pb-7 pl-[2.75rem] pr-2 text-[16px] sm:pl-[4.75rem] sm:pr-10 leading-relaxed text-[#4D4036] sm:pl-[4.75rem]">{a}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </li>
  );
}

function FaqList({ items }) {
  const [topic, setTopic] = useState('semua');
  const [query, setQuery] = useState('');
  const [openKey, setOpenKey] = useState(items[0]?.key ?? null);

  const tabs = useMemo(() => {
    const used = new Set(items.map((f) => f.topic));
    const list = [{ id: 'semua', label: 'Semua' }, ...TOPIC_ORDER.map((id) => TOPICS.find((t) => t.id === id)).filter((t) => used.has(t.id))];
    if (used.has('lainnya')) list.push({ id: 'lainnya', label: 'Lainnya' });
    return list;
  }, [items]);

  const shown = useMemo(() => {
    const s = query.trim().toLowerCase();
    return items.filter(
      (f) => (topic === 'semua' || f.topic === topic) && (!s || f.q.toLowerCase().includes(s) || f.a.toLowerCase().includes(s)),
    );
  }, [items, topic, query]);

  const pickTopic = (id) => {
    setTopic(id);
    const first = items.find((f) => id === 'semua' || f.topic === id);
    setOpenKey(first?.key ?? null);
  };

  return (
    <section className="grid gap-8 px-4 py-14 sm:px-8 sm:py-20 lg:grid-cols-[17rem_1fr] lg:gap-14 lg:px-10">
      <div className="min-w-0 lg:sticky lg:top-28 lg:self-start">
        <label className="flex items-center gap-2 rounded-full border border-[#1B130D]/15 bg-white/60 px-4 py-2.5 transition-colors focus-within:border-[#1B130D]/50">
          <Search size={16} className="shrink-0 text-[#1B130D]/50" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari pertanyaan"
            aria-label="Cari pertanyaan"
            className="w-full bg-transparent text-[15px] text-[#1B130D] outline-none placeholder:text-[#1B130D]/40"
          />
        </label>
        <div role="tablist" aria-label="Topik" className="-mx-4 mt-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0 lg:flex-col lg:gap-1 [&::-webkit-scrollbar]:hidden">
          {tabs.map((t) => {
            const active = topic === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => pickTopic(t.id)}
                className={`relative shrink-0 whitespace-nowrap rounded-full px-4 py-2 text-left text-[15px] transition-colors ${
                  active ? 'text-[#FAF6F0]' : 'text-[#1B130D]/70 [@media(hover:hover)]:hover:text-[#1B130D]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="faq-topic"
                    className="absolute inset-0 -z-0 rounded-full bg-[#1B130D]"
                    transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                  />
                )}
                <span className="relative">{t.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="min-w-0">
        {shown.length === 0 ? (
          <p className="border-t border-[#1B130D]/12 py-8 text-[#6B5E52]">
            {items.length === 0 ? 'Belum ada pertanyaan yang ditampilkan.' : 'Tidak ada pertanyaan yang cocok.'}
          </p>
        ) : (
          <motion.ul layout className="border-t border-[#1B130D]/12">
            {shown.map((f) => (
              <FaqItem
                key={f.key}
                no={f.no}
                q={f.q}
                a={f.a}
                open={openKey === f.key}
                onToggle={() => setOpenKey(openKey === f.key ? null : f.key)}
              />
            ))}
          </motion.ul>
        )}
      </div>
    </section>
  );
}

/* ================================ FAKTA SINGKAT ================================ */
function FactCards() {
  return (
    <section className="grid gap-2 sm:grid-cols-3 sm:gap-3">
      {FACTS.map((f, i) => (
        <InViewRise key={f.title} delay={i * 0.08} className="rounded-[1.5rem] bg-[#F2ECE3] p-7 sm:rounded-[2rem] sm:p-8">
          <span className="grid size-11 place-items-center rounded-full bg-[#FAF6F0] text-[#6E3F22]">
            <f.icon size={20} strokeWidth={1.6} />
          </span>
          <p className="mt-8 text-xl font-medium tracking-[-0.01em] text-[#1B130D]">{f.title}</p>
          <p className="mt-1 text-[15px] text-[#4D4036]">{f.text}</p>
        </InViewRise>
      ))}
    </section>
  );
}

/* ================================== PENUTUP ================================== */
function FaqContact() {
  const canHover = useCanHover();
  return (
    <section className="mt-2 flex flex-col gap-8 rounded-[1.5rem] bg-[#1B130D] px-6 py-12 text-[#FAF6F0] sm:mt-3 sm:flex-row sm:items-end sm:justify-between sm:rounded-[2rem] sm:px-10 sm:py-16">
      <h2 className="text-3xl font-medium leading-[0.98] tracking-[-0.02em] sm:text-5xl">
        <ClipRevealText lines={['Masih ada hal lain', 'yang ingin ditanyakan?']} />
      </h2>
      <motion.a
        href={WA_BASE}
        target="_blank"
        rel="noreferrer"
        initial="rest"
        animate="rest"
        whileHover={canHover ? 'hover' : undefined}
        className="inline-flex shrink-0 items-center gap-2 self-start rounded-full bg-[#FAF6F0] px-5 py-3 text-[15px] font-medium text-[#1B130D] transition-colors sm:self-auto [@media(hover:hover)]:hover:bg-[#E6C97A]"
      >
        Hubungi {STORE.owner.split(' ').slice(0, 2).join(' ')} via WhatsApp
        <motion.span variants={{ rest: { x: 0 }, hover: { x: 5 } }} transition={HOVER_SPRING}>
          <ArrowRight size={16} />
        </motion.span>
      </motion.a>
    </section>
  );
}

/**
 * Halaman FAQ: pertanyaan dikelola owner di Dashboard → FAQ.
 * Gaya mengikuti halaman Tentang (panel membulat, judul muncul dari balik masker).
 */
export default function Faq() {
  const { faqs } = useApp();
  const items = useMemo(
    () =>
      (Array.isArray(faqs) ? faqs : [])
        .filter((f) => f && (f.q || f.question))
        .map((f, i) => {
          const q = f.q || f.question;
          return { key: f.id ?? `${i}-${q}`, no: i + 1, q, a: f.a || f.answer || '', topic: topicOf(q) };
        }),
    [faqs],
  );

  return (
    <div className="overflow-x-clip bg-[#FAF6F0] px-2 pb-3 pt-2 sm:px-3 sm:pt-3">
      <FaqHero />
      <FaqList key={items.length} items={items} />
      <FactCards />
      <FaqContact />
    </div>
  );
}
