import { useEffect, useState } from 'react';
import { Search, Users, MapPin, Phone, Mail } from 'lucide-react';
import Modal from '@/components/Modal';
import { Spinner, EmptyState } from '@/components/States';
import { supabase } from '@/lib/supabase';
import { formatDate, type AppUser } from '@/lib/types';

export default function AdminUsersPage() {
  const [users, setUsers] = useState<AppUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<AppUser | null>(null);

  useEffect(() => {
    supabase
      .from('users')
      .select('*')
      .eq('role', 'user')
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        setUsers((data as AppUser[]) ?? []);
        setLoading(false);
      });
  }, []);

  const filtered = users.filter(
    (u) =>
      !search ||
      u.full_name.toLowerCase().includes(search.toLowerCase()) ||
      u.email.toLowerCase().includes(search.toLowerCase()) ||
      u.address.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="page-enter max-w-6xl">
      <div className="mb-6">
        <h1 className="font-heading text-xl font-semibold text-navy-950">Data User</h1>
        <p className="text-sm text-gray-400 mt-1">Daftar seluruh warga perumahan yang terdaftar.</p>
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 mb-4">
        <div className="relative">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama, email, atau alamat..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 focus:border-sky-500 focus:ring-2 focus:ring-sky-100 outline-none text-sm"
          />
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        {loading ? (
          <Spinner />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<Users size={26} />}
            title={users.length === 0 ? 'Belum ada warga terdaftar' : 'Tidak ditemukan'}
            description={
              users.length === 0
                ? 'Warga yang mendaftar akan tampil di sini.'
                : 'Tidak ada warga yang cocok dengan pencarian Anda.'
            }
          />
        ) : (
          <>
            <table className="w-full text-sm hidden md:table">
              <thead>
                <tr className="bg-gray-50 text-left">
                  <th className="px-6 py-3.5 text-xs font-medium uppercase tracking-wide text-gray-400">Nama</th>
                  <th className="px-6 py-3.5 text-xs font-medium uppercase tracking-wide text-gray-400">Email</th>
                  <th className="px-6 py-3.5 text-xs font-medium uppercase tracking-wide text-gray-400">Telepon</th>
                  <th className="px-6 py-3.5 text-xs font-medium uppercase tracking-wide text-gray-400">Alamat</th>
                  <th className="px-6 py-3.5 text-xs font-medium uppercase tracking-wide text-gray-400">Terdaftar</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filtered.map((u) => (
                  <tr
                    key={u.id}
                    onClick={() => setSelected(u)}
                    className="cursor-pointer hover:bg-gray-50 transition-colors"
                  >
                    <td className="px-6 py-4 font-medium text-navy-950">{u.full_name}</td>
                    <td className="px-6 py-4 text-gray-500">{u.email}</td>
                    <td className="px-6 py-4 text-gray-500">{u.phone || '-'}</td>
                    <td className="px-6 py-4 text-gray-500">{u.address || '-'}</td>
                    <td className="px-6 py-4 text-gray-500">{formatDate(u.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Mobile cards */}
            <ul className="divide-y divide-gray-50 md:hidden">
              {filtered.map((u) => (
                <li key={u.id}>
                  <button onClick={() => setSelected(u)} className="w-full px-5 py-4 text-left hover:bg-gray-50 transition-colors">
                    <p className="text-sm font-medium text-navy-950">{u.full_name}</p>
                    <p className="text-xs text-gray-400 mt-0.5">{u.email}</p>
                    <p className="text-xs text-gray-400 mt-0.5">{u.address || '-'}</p>
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>

      <Modal open={!!selected} onClose={() => setSelected(null)} title="Detail Warga">
        {selected && (
          <div className="space-y-4">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-navy-950 text-white flex items-center justify-center font-heading text-xl font-semibold">
                {selected.full_name.charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0">
                <p className="font-heading font-semibold text-navy-950">{selected.full_name}</p>
                <p className="text-xs text-gray-400">Terdaftar {formatDate(selected.created_at)}</p>
              </div>
            </div>
            <div className="space-y-3 text-sm">
              <div className="flex items-center gap-3 text-gray-500">
                <Mail size={15} className="text-sky-600 shrink-0" /> {selected.email}
              </div>
              <div className="flex items-center gap-3 text-gray-500">
                <Phone size={15} className="text-sky-600 shrink-0" /> {selected.phone || '-'}
              </div>
              <div className="flex items-start gap-3 text-gray-500">
                <MapPin size={15} className="text-sky-600 shrink-0 mt-0.5" /> {selected.address || '-'}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
