import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { toast } from 'sonner';
import {
  CheckCircle2,
  Loader2,
  MapPin,
  Package,
  Save,
  ShieldCheck,
  User,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { extractApiError } from '../services/api';
import { ID_PHONE_REGEX, normalizePhone } from '../utils/phone';

const profileSchema = yup
  .object({
    fullName: yup.string().trim().min(3, 'Nama lengkap minimal 3 huruf').required('Nama lengkap wajib diisi'),
    phone: yup
      .string()
      .trim()
      .matches(ID_PHONE_REGEX, 'Gunakan nomor HP Indonesia yang valid (contoh: 081234567890)')
      .required('Nomor HP aktif wajib diisi'),
    cityScope: yup.string().oneOf(['Dalam Kota Jambi', 'Luar Kota Jambi']).required(),
    address: yup.string().trim().min(6, 'Tuliskan kota & alamat pengiriman lebih lengkap').required('Alamat pengiriman wajib diisi'),
  })
  .required();

export default function Profile() {
  const { user, profile, loadMyProfile, saveMyProfile } = useApp();
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [locating, setLocating] = useState(false);
  const [coords, setCoords] = useState(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(profileSchema),
    defaultValues: {
      fullName: user?.name || '',
      phone: '',
      cityScope: 'Dalam Kota Jambi',
      address: '',
    },
  });

  useEffect(() => {
    if (!user?.email) return;
    let active = true;

    const syncProfile = async () => {
      setLoading(true);
      try {
        const p = profile || (await loadMyProfile?.());
        if (!active || !p) return;
        reset({
          fullName: p.fullName || user.name || '',
          phone: p.phone || '',
          cityScope: p.cityScope || 'Dalam Kota Jambi',
          address: p.address || '',
        });
        if (p.latitude != null && p.longitude != null) {
          setCoords({ latitude: p.latitude, longitude: p.longitude });
        }
      } catch (err) {
        toast.error(extractApiError(err, 'Gagal memuat data profil.'));
      } finally {
        if (active) setLoading(false);
      }
    };

    syncProfile();
    return () => {
      active = false;
    };
  }, [user, profile, loadMyProfile, reset]);

  const handleGetLocation = () => {
    if (!navigator.geolocation) {
      toast.error('Browser tidak mendukung fitur lokasi GPS.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({
          latitude: Number(pos.coords.latitude.toFixed(6)),
          longitude: Number(pos.coords.longitude.toFixed(6)),
        });
        setLocating(false);
        toast.success('Titik lokasi GPS berhasil ditandai.');
      },
      () => {
        setLocating(false);
        toast.error('Gagal mengambil GPS. Pastikan izin lokasi di browser aktif.');
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  const onSubmit = async (data) => {
    setSaving(true);
    try {
      await saveMyProfile({
        fullName: data.fullName.trim(),
        phone: normalizePhone(data.phone),
        cityScope: data.cityScope,
        address: data.address.trim(),
        latitude: coords?.latitude ?? null,
        longitude: coords?.longitude ?? null,
      });
      toast.success('Profil berhasil disimpan! Form pemesanan akan terisi otomatis.');
    } catch (err) {
      toast.error(extractApiError(err, 'Gagal menyimpan perubahan profil.'));
    } finally {
      setSaving(false);
    }
  };

  if (!user) {
    return (
      <div className="section">
        <div className="card mx-auto max-w-lg p-8 text-center">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-sand text-teak">
            <User size={26} />
          </span>
          <h1 className="font-heading mt-4 text-2xl font-bold text-espresso">Masuk untuk Mengelola Profil</h1>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Masuk menggunakan tombol login Google di bagian atas halaman untuk menyimpan nama, nomor HP, dan alamat pengirimanmu.
          </p>
          <Link to="/" className="btn-primary mt-6 inline-flex">
            Kembali ke Beranda
          </Link>
        </div>
      </div>
    );
  }

  const isComplete = Boolean(profile?.isComplete);

  return (
    <div className="section">
      <div className="flex flex-col justify-between gap-4 border-b border-gold/25 pb-6 md:flex-row md:items-end">
        <div>
          <p className="kicker">Akun Pelanggan • Meuble Le&apos;Koyo</p>
          <h1 className="font-heading mt-1 text-3xl font-bold text-espresso md:text-4xl">
            Profil <span className="italic text-teak">Saya</span>
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-muted">
            Data kontak dan alamat ini otomatis mengisi formulir pesanan Ready Stock maupun Custom serta mempermudah pengantaran.
          </p>
        </div>
        <Link to="/orders" className="btn-outline !min-h-[42px] self-start text-sm md:self-end">
          <Package size={15} /> Lihat Pesanan Saya
        </Link>
      </div>

      <div className="mt-7 grid gap-7 lg:grid-cols-[320px_1fr]">
        <aside className="space-y-4">
          <div className="card p-5">
            <div className="flex items-center gap-3.5">
              {user.picture ? (
                <img
                  src={user.picture}
                  alt={user.name || 'Profil'}
                  className="h-14 w-14 rounded-full border-2 border-gold/50 object-cover"
                />
              ) : (
                <div className="grid h-14 w-14 place-items-center rounded-full bg-espresso font-heading text-xl font-bold text-gold-light">
                  {(user.name || user.email || 'U')[0].toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <p className="truncate font-heading text-lg font-bold text-espresso">{user.name}</p>
                <p className="truncate text-xs text-muted">{user.email}</p>
              </div>
            </div>

            <div className="mt-4 space-y-2 border-t border-line pt-4 text-xs">
              <div className="flex items-center gap-2 text-emerald-700">
                <ShieldCheck size={15} className="shrink-0" />
                <span className="font-semibold">Akun Google Terverifikasi</span>
              </div>
              <div className={`flex items-center gap-2 ${isComplete ? 'text-emerald-700' : 'text-amber-700'}`}>
                <CheckCircle2 size={15} className="shrink-0" />
                <span className="font-semibold">
                  {isComplete ? 'Kontak & Alamat Siap Pesan' : 'Lengkapi Nomor HP & Alamat'}
                </span>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-gold/35 bg-cream/80 p-4 text-xs leading-relaxed text-bark">
            <p className="font-bold text-espresso">Keamanan Data Pelanggan</p>
            <p className="mt-1 text-muted">
              Nama, nomor HP, dan alamat pengiriman hanya digunakan untuk keperluan pesanan dan pengantaran oleh Meuble Le&apos;Koyo.
            </p>
          </div>
        </aside>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="card space-y-5 p-6">
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-12 text-sm text-muted">
              <Loader2 size={18} className="animate-spin text-teak" /> Memuat profil...
            </div>
          ) : (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="fullName" className="mb-1.5 block text-[15px] font-medium text-bark">
                    Nama lengkap pemesan
                  </label>
                  <input id="fullName" className="field" placeholder="Nama lengkap" {...register('fullName')} />
                  {errors.fullName && <p className="mt-1 text-xs font-medium text-red-600">{errors.fullName.message}</p>}
                </div>

                <div>
                  <label htmlFor="phone" className="mb-1.5 block text-[15px] font-medium text-bark">
                    Nomor HP aktif
                  </label>
                  <input id="phone" type="tel" className="field" placeholder="Contoh: 081234567890" {...register('phone')} />
                  {errors.phone && <p className="mt-1 text-xs font-medium text-red-600">{errors.phone.message}</p>}
                </div>
              </div>

              <div>
                <label htmlFor="cityScope" className="mb-1.5 block text-[15px] font-medium text-bark">
                  Area pengiriman utama
                </label>
                <select id="cityScope" className="field" {...register('cityScope')}>
                  <option value="Dalam Kota Jambi">Dalam Kota Jambi</option>
                  <option value="Luar Kota Jambi">Luar Kota Jambi</option>
                </select>
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <label htmlFor="address" className="text-[15px] font-medium text-bark">
                    Kota &amp; alamat lengkap pengiriman
                  </label>
                  <button
                    type="button"
                    onClick={handleGetLocation}
                    disabled={locating || saving}
                    className="inline-flex items-center gap-1 rounded-lg border border-gold/40 bg-sand px-2.5 py-1 text-xs font-semibold text-teak transition hover:bg-gold/20 disabled:opacity-60"
                  >
                    {locating ? <Loader2 size={13} className="animate-spin" /> : <MapPin size={13} />}
                    {locating ? 'Mencari GPS...' : coords ? 'Perbarui GPS' : 'Tandai Lokasi GPS'}
                  </button>
                </div>
                <textarea
                  id="address"
                  rows={3}
                  className="field"
                  placeholder="Contoh: Jl. Sudirman No. 12, Kota Jambi"
                  {...register('address')}
                />
                {errors.address && <p className="mt-1 text-xs font-medium text-red-600">{errors.address.message}</p>}

                {coords && (
                  <div className="mt-2 flex items-center justify-between gap-2 rounded-lg border border-sage/30 bg-sage/10 px-3 py-1.5 text-xs text-espresso">
                    <a
                      href={`https://www.google.com/maps?q=${coords.latitude},${coords.longitude}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-teak underline"
                    >
                      <MapPin size={13} /> Pin GPS tersimpan ({coords.latitude}, {coords.longitude})
                    </a>
                    <button
                      type="button"
                      onClick={() => setCoords(null)}
                      aria-label="Hapus titik GPS"
                      className="rounded p-0.5 text-muted hover:text-red-600"
                    >
                      <X size={14} />
                    </button>
                  </div>
                )}
              </div>

              <div className="flex justify-end border-t border-line pt-4">
                <button type="submit" disabled={saving} className="btn-primary disabled:opacity-60">
                  {saving ? (
                    <>
                      <Loader2 size={16} className="animate-spin text-gold-light" /> Menyimpan...
                    </>
                  ) : (
                    <>
                      <Save size={16} /> Simpan Profil
                    </>
                  )}
                </button>
              </div>
            </>
          )}
        </form>
      </div>
    </div>
  );
}