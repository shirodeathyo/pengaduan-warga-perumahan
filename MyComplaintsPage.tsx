import { useEffect, useState } from 'react';
import { Search, Megaphone, Plus } from 'lucide-react';
import StatusBadge from '@/components/StatusBadge';
import { Spinner, EmptyState } from '@/components/States';
import ComplaintDetailModal from '@/components/ComplaintDetailModal';
import { supabase } from '@/lib/supabase';
import { formatDate, type Complaint, type ComplaintStatus } from '@/lib/types';

interface Props {
  onCreate: () => void;
}

const filters: ('Semua' | ComplaintStatus)[] = ['Semua', 'Menunggu', 'Diproses', 'Selesai', 'Ditolak'];

export default function MyComplaintsPage({ onCreate }: Props) {
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<(typeof filters)[number]>('Semua');
  const [selected, setSelected] = useState<Complaint | null>(null);

  useEffect(() => {
    supabase
      .from('complaints')
      .select('*, categories(id, name)')
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        setComplaints((data as Complaint[]) ?? []);
        setLoading(false);
      });
  }, []);

  const filtered = complaints.filter((c) => {
    if (status !== 'Semua' && c.status !== status) return false;
    if (search) {
      const q = search.toLowerCase();
      return (
        c.title.toLowerCase().includes(q) ||
        c.ticket_number.toLowerCase().includes(q) ||
        (c.categories?.name ?? '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="page-enter max-w-6xl">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-xl font-semibold text-navy-950">Pengaduan Saya</h1>
          <p className="text-sm text-gray-400 mt-1">
            Seluruh pengaduan yang pernah Anda buat beserta status dan tanggapannya.
          </p>
        </div>
        <button
          onClick={onCreate}
          className="inline-flex items-center gap-2 bg-sky-600 hover:bg-sky-500 text-white text-sm font-medium px-4 py-2.5 rounded-xl transition-colors"
        >
          <Plus size={16} /> Buat Pengaduan
        </button>
      </div>

      {/* Filter bar */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 mb-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari judul, nomor tiket, atau kategori..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 focus:border-sky-500 focus:ring-2 focus:ring-sky-100 outline-none text-sm"
          />
        </div>
        <div className="flex gap-2 overflow-x-auto">
          {filters.map((f) => (
            <button
              key={f}
              onClick={() => setStatus(f)}
              className={`px-3.5 py-2 rounded-xl text-xs font-medium whitespace-nowrap transition-colors ${
                status === f
                  ? 'bg-navy-950 text-white'
                  : 'bg-gray-50 text-gray-500 hover:bg-gray-100'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* Table / list */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        {loading ? (
          <Spinner />
        ) : filtered.length === 0 ? (
          complaints.length === 0 ? (
            <EmptyState
              icon={<Megaphone size={26} />}
              title="Belum ada pengaduan"
              description="Anda belum membuat pengaduan apa pun. Klik tombol di bawah untuk membuat pengaduan pertama Anda."
              action={
                <button
                  onClick={onCreate}
                  className="inline-flex items-center gap-2 bg-sky-600 hover:bg-sky-500 text-white text-sm font-medium px-4 py-2.5 rounded-xl transition-colors"
                >
                  <Plus size={16} /> Buat Pengaduan
                </button>
              }
            />
          ) : (
            <EmptyState
              title="Tidak ditemukan"
              description="Tidak ada pengaduan yang cocok dengan pencarian atau filter Anda."
            />
          )
        ) : (
          <>
            {/* Desktop table */}
            <table className="w-full text-sm hidden md:table">
              <thead>
                <tr className="bg-gray-50 text-left">
                  <th className="px-6 py-3.5 text-xs font-medium uppercase tracking-wide text-gray-400">No. Tiket</th>
                  <th className="px-6 py-3.5 text-xs font-medium uppercase tracking-wide text-gray-400">Judul</th>
                  <th className="px-6 py-3.5 text-xs font-medium uppercase tracking-wide text-gray-400">Kategori</th>
                  <th className="px-6 py-3.5 text-xs font-medium uppercase tracking-wide text-gray-400">Tanggal</th>
                  <th className="px-6 py-3.5 text-xs font-medium uppercase tracking-wide text-gray-400">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filtered.map((c) => (
                  <tr
                    key={c.id}
                    onClick={() => setSelected(c)}
                    className="cursor-pointer hover:bg-gray-50 transition-colors"
                  >
                    <td className="px-6 py-4 font-mono text-xs font-medium text-navy-950">{c.ticket_number}</td>
                    <td className="px-6 py-4 text-navy-950 max-w-[240px]">
                      <span className="block truncate">{c.title}</span>
                    </td>
                    <td className="px-6 py-4 text-gray-500">{c.categories?.name ?? '-'}</td>
                    <td className="px-6 py-4 text-gray-500">{formatDate(c.created_at)}</td>
                    <td className="px-6 py-4">
                      <StatusBadge status={c.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Mobile cards */}
            <ul className="divide-y divide-gray-50 md:hidden">
              {filtered.map((c) => (
                <li key={c.id}>
                  <button onClick={() => setSelected(c)} className="w-full px-5 py-4 text-left hover:bg-gray-50 transition-colors">
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-mono text-xs text-gray-400">{c.ticket_number}</span>
                      <StatusBadge status={c.status} />
                    </div>
                    <p className="text-sm font-medium text-navy-950 mt-1.5">{c.title}</p>
                    <p className="text-xs text-gray-400 mt-1">
                      {c.categories?.name ?? '-'} · {formatDate(c.created_at)}
                    </p>
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>

      <ComplaintDetailModal complaint={selected} onClose={() => setSelected(null)} />
    </div>
  );
}
