import { useEffect, useState, type FormEvent } from 'react';
import { Loader2, User, Mail, Phone, Home, ShieldCheck } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/components/Toast';
import { formatDate } from '@/lib/types';

export default function ProfilePage() {
  const { profile, refreshProfile } = useAuth();
  const { showToast } = useToast();
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name);
      setPhone(profile.phone);
      setAddress(profile.address);
    }
  }, [profile]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!fullName.trim()) errs.fullName = 'Nama lengkap wajib diisi.';
    if (!phone.trim()) errs.phone = 'Nomor telepon wajib diisi.';
    else if (!/^[0-9+\-\s]{8,16}$/.test(phone.trim())) errs.phone = 'Nomor telepon tidak valid.';
    if (!address.trim()) errs.address = 'Alamat wajib diisi.';
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSaving(true);
    const { error } = await supabase
      .from('users')
      .update({ full_name: fullName.trim(), phone: phone.trim(), address: address.trim() })
      .eq('id', profile!.id);
    setSaving(false);

    if (error) {
      showToast('error', 'Gagal menyimpan profil: ' + error.message);
      return;
    }
    await refreshProfile();
    showToast('success', 'Profil berhasil diperbarui.');
  }

  if (!profile) return null;

  const inputClass = (hasError?: string) =>
    `w-full pl-10 pr-4 py-2.5 rounded-xl border outline-none text-sm transition bg-white ${
      hasError
        ? 'border-red-300 focus:border-red-500 focus:ring-2 focus:ring-red-100'
        : 'border-gray-200 focus:border-sky-500 focus:ring-2 focus:ring-sky-100'
    }`;

  return (
    <div className="page-enter max-w-3xl">
      <div className="mb-6">
        <h1 className="font-heading text-xl font-semibold text-navy-950">Profil Saya</h1>
        <p className="text-sm text-gray-400 mt-1">Kelola informasi pribadi Anda.</p>
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="bg-navy-950 p-6 sm:p-8 flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-sky-500 flex items-center justify-center text-white font-heading text-2xl font-semibold shrink-0">
            {profile.full_name.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0">
            <p className="font-heading text-lg font-semibold text-white truncate">{profile.full_name}</p>
            <p className="text-sm text-white/60 truncate">{profile.email}</p>
            <span className="inline-flex items-center gap-1.5 mt-2 text-xs bg-white/10 text-white/80 px-2.5 py-1 rounded-full">
              <ShieldCheck size={12} />
              {profile.role === 'admin' ? 'Admin (Developer)' : 'Warga Perumahan'}
            </span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 sm:p-8 space-y-5" noValidate>
          <div>
            <label className="block text-sm font-medium text-navy-900 mb-1.5">Email</label>
            <div className="relative">
              <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
              <input value={profile.email} disabled className={`${inputClass()} bg-gray-50 text-gray-400 cursor-not-allowed`} />
            </div>
            <p className="mt-1 text-xs text-gray-400">Email tidak dapat diubah.</p>
          </div>

          <div>
            <label htmlFor="fullName" className="block text-sm font-medium text-navy-900 mb-1.5">
              Nama Lengkap
            </label>
            <div className="relative">
              <User size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                id="fullName"
                type="text"
                value={fullName}
                onChange={(e) => {
                  setFullName(e.target.value);
                  setErrors((er) => ({ ...er, fullName: undefined }));
                }}
                className={inputClass(errors.fullName)}
              />
            </div>
            {errors.fullName && <p className="mt-1 text-xs text-red-500">{errors.fullName}</p>}
          </div>

          <div>
            <label htmlFor="phone" className="block text-sm font-medium text-navy-900 mb-1.5">
              Nomor Telepon
            </label>
            <div className="relative">
              <Phone size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                id="phone"
                type="tel"
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value);
                  setErrors((er) => ({ ...er, phone: undefined }));
                }}
                className={inputClass(errors.phone)}
              />
            </div>
            {errors.phone && <p className="mt-1 text-xs text-red-500">{errors.phone}</p>}
          </div>

          <div>
            <label htmlFor="address" className="block text-sm font-medium text-navy-900 mb-1.5">
              Alamat Rumah / Nomor Blok
            </label>
            <div className="relative">
              <Home size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                id="address"
                type="text"
                value={address}
                onChange={(e) => {
                  setAddress(e.target.value);
                  setErrors((er) => ({ ...er, address: undefined }));
                }}
                className={inputClass(errors.address)}
              />
            </div>
            {errors.address && <p className="mt-1 text-xs text-red-500">{errors.address}</p>}
          </div>

          <p className="text-xs text-gray-400">Anggota sejak {formatDate(profile.created_at)}</p>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 bg-navy-950 hover:bg-navy-900 text-white text-sm font-medium px-6 py-2.5 rounded-xl transition-colors disabled:opacity-60"
            >
              {saving && <Loader2 size={16} className="animate-spin" />}
              {saving ? 'Menyimpan...' : 'Simpan Perubahan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
