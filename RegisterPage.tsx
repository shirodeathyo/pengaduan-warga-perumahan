import { useState, type FormEvent } from 'react';
import { Loader2 } from 'lucide-react';
import AuthLayout from './AuthLayout';
import { supabase } from '@/lib/supabase';
import { useToast } from '@/components/Toast';

interface Props {
  onSwitch: () => void;
}

interface FieldErrors {
  full_name?: string;
  email?: string;
  phone?: string;
  address?: string;
  password?: string;
  confirm?: string;
}

export default function RegisterPage({ onSwitch }: Props) {
  const { showToast } = useToast();
  const [form, setForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    address: '',
    password: '',
    confirm: '',
  });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(false);

  function set(field: keyof typeof form, value: string) {
    setForm((f) => ({ ...f, [field]: value }));
    setErrors((e) => ({ ...e, [field]: undefined }));
  }

  function validate(): boolean {
    const e: FieldErrors = {};
    if (!form.full_name.trim()) e.full_name = 'Nama lengkap wajib diisi.';
    if (!form.email.trim()) e.email = 'Email wajib diisi.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) e.email = 'Format email tidak valid.';
    if (!form.phone.trim()) e.phone = 'Nomor telepon wajib diisi.';
    else if (!/^[0-9+\-\s]{8,16}$/.test(form.phone.trim())) e.phone = 'Nomor telepon tidak valid.';
    if (!form.address.trim()) e.address = 'Alamat rumah / nomor blok wajib diisi.';
    if (!form.password) e.password = 'Password wajib diisi.';
    else if (form.password.length < 8) e.password = 'Password minimal 8 karakter.';
    if (!form.confirm) e.confirm = 'Konfirmasi password wajib diisi.';
    else if (form.confirm !== form.password) e.confirm = 'Konfirmasi password tidak cocok.';

    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function handleSubmit(ev: FormEvent) {
    ev.preventDefault();
    setServerError('');
    if (!validate()) return;

    setLoading(true);
    const { error } = await supabase.auth.signUp({
      email: form.email.trim(),
      password: form.password,
      options: {
        data: {
          full_name: form.full_name.trim(),
          phone: form.phone.trim(),
          address: form.address.trim(),
        },
      },
    });
    setLoading(false);

    if (error) {
      if (error.message.includes('already registered')) {
        setServerError('Email sudah terdaftar. Silakan masuk atau gunakan email lain.');
      } else {
        setServerError('Gagal mendaftar: ' + error.message);
      }
      return;
    }

    showToast('success', 'Registrasi berhasil! Anda akan diarahkan ke dashboard warga.');
    // Redirect ditangani App.tsx lewat onAuthStateChange.
  }

  const inputClass = (hasError?: string) =>
    `w-full px-4 py-2.5 rounded-xl border outline-none text-sm transition ${
      hasError
        ? 'border-red-300 focus:border-red-500 focus:ring-2 focus:ring-red-100'
        : 'border-gray-200 focus:border-sky-500 focus:ring-2 focus:ring-sky-100'
    }`;

  function field(label: string, key: keyof FieldErrors, node: React.ReactNode) {
    return (
      <div>
        <label className="block text-sm font-medium text-navy-900 mb-1.5">{label}</label>
        {node}
        {errors[key] && <p className="mt-1 text-xs text-red-500">{errors[key]}</p>}
      </div>
    );
  }

  return (
    <AuthLayout
      title="Daftar Akun Warga"
      subtitle="Buat akun untuk menyampaikan pengaduan Anda kepada developer perumahan."
      footer={
        <>
          Sudah punya akun?{' '}
          <button onClick={onSwitch} className="font-medium text-sky-600 hover:text-sky-700">
            Masuk di sini
          </button>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {serverError && (
          <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-xl px-4 py-3">
            {serverError}
          </div>
        )}

        {field(
          'Nama Lengkap',
          'full_name',
          <input
            type="text"
            value={form.full_name}
            onChange={(e) => set('full_name', e.target.value)}
            placeholder="Nama sesuai identitas"
            className={inputClass(errors.full_name)}
          />
        )}

        {field(
          'Email',
          'email',
          <input
            type="email"
            value={form.email}
            onChange={(e) => set('email', e.target.value)}
            placeholder="nama@email.com"
            className={inputClass(errors.email)}
          />
        )}

        {field(
          'Nomor Telepon',
          'phone',
          <input
            type="tel"
            value={form.phone}
            onChange={(e) => set('phone', e.target.value)}
            placeholder="08xxxxxxxxxx"
            className={inputClass(errors.phone)}
          />
        )}

        {field(
          'Alamat Rumah / Nomor Blok',
          'address',
          <input
            type="text"
            value={form.address}
            onChange={(e) => set('address', e.target.value)}
            placeholder="Contoh: Blok C2 No. 15"
            className={inputClass(errors.address)}
          />
        )}

        <div className="grid sm:grid-cols-2 gap-4">
          {field(
            'Password',
            'password',
            <input
              type="password"
              value={form.password}
              onChange={(e) => set('password', e.target.value)}
              placeholder="Min. 8 karakter"
              className={inputClass(errors.password)}
            />
          )}
          {field(
            'Konfirmasi Password',
            'confirm',
            <input
              type="password"
              value={form.confirm}
              onChange={(e) => set('confirm', e.target.value)}
              placeholder="Ulangi password"
              className={inputClass(errors.confirm)}
            />
          )}
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full flex items-center justify-center gap-2 bg-navy-950 hover:bg-navy-900 text-white font-medium text-sm py-2.5 rounded-xl transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {loading && <Loader2 size={16} className="animate-spin" />}
          {loading ? 'Mendaftarkan...' : 'Daftar'}
        </button>

        <p className="text-xs text-gray-400 text-center leading-relaxed">
          Pendaftaran hanya untuk warga perumahan. Akun admin dikelola langsung oleh developer.
        </p>
      </form>
    </AuthLayout>
  );
}
