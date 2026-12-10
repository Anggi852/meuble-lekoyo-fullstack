import { useMemo } from 'react';
import { useApp } from '../context/AppContext';
import HeroPanorama from '../components/HeroPanorama';
import WhyLeKoyo from '../components/WhyLeKoyo';

/**
 * Beranda sengaja ringkas: galeri ruangan, lalu tiga slide ranting yang berakhir di ajakan
 * "lihat koleksi". Ulasan, peta & patokan ada di halaman Tentang; pertanyaan umum di FAQ
 * (keduanya ditautkan dari footer).
 */
export default function Home() {
  const { products } = useApp();

  const safeProducts = useMemo(() => (Array.isArray(products) ? products : []), [products]);

  return (
    <div>
      {/* HERO PANORAMA 4 RUANGAN */}
      <HeroPanorama products={safeProducts} />

      {/* KENAPA MEMILIH LE'KOYO (3 SLIDE RANTING) — bagian terakhir Beranda */}
      <WhyLeKoyo />
    </div>
  );
}
