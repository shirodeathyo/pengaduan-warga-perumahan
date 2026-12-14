import { useEffect, useState } from 'react';
import {
  Megaphone,
  Clock,
  CheckCircle2,
  Plus,
  History,
  Ticket,
  LayoutDashboard,
} from 'lucide-react';
import StatCard from '@/components/StatCard';
import StatusBadge from '@/components/StatusBadge';
import { Spinner, EmptyState } from '@/components/States';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { formatDate, type Complaint } from '@/lib/types';

export default function UserDashboard({ onCreate, onOpen }: { onCreate: () => void; onOpen: (c: Complaint) => void }) {
  const { profile } = useAuth();
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      setLoading(true);
      const { data, error } = await supabase
        .from('complaints')
        .select('*, categories(id, name)')
        .order('created_at', { ascending: false });
      if (!error && data) setComplaints(data as Complaint[]);
      setLoading(false);
    }
    load();
  }, []);

  const counts = {
    total: complaints.length,
    menunggu: complaints.filter((c) => c.status === 'Menunggu').length,
    diproses: complaints.filter((c) => c.status === 'Diproses').length,
    selesai: complaints.filter((c) => c.status === 'Selesai').length,
  };
  const recent = complaints.slice(0, 5);

  function greeting() {
    const h = new Date().getHours();
    if (h < 11) return 'Selamat pagi';
    if (h < 15) return 'Selamat siang';
    if (h < 19) return 'Selamat sore';
    return 'Selamat malam';
  }

  return (
    <div className="page-enter space-y-6 max-w-6xl">
      {/* Greeting banner */}
      <div className="bg-navy-950 rounded-2xl p-6 sm:p-8 text-white relative overflow-hidden">
        <div
          className="absolute inset-0 opacity-30"
          style={{
            backgroundImage:
              'radial-gradient(circle at 85% 20%, rgba(14,165,233,0.45) 0, transparent 45%)',
          }}
        />
        <div className="relative flex flex-col sm:flex-row sm:items-center gap-4 justify-between">
          <div>
            <p className="text-white/60 text-sm">{greeting()},</p>
            <h1 className="font-heading text-2xl font-semibold mt-0.5">
              {profile?.full_name || 'Warga'}
            </h1>
            <p className="text-white/60 text-sm mt-1">
              {profile?.address ? `Alamat terdaftar: ${profile.address}` : 'Warga Perumahan'}
            </p>
          </div>
          <button
            onClick={onCreate}
            className="inline-flex items-center justify-center gap-2 bg-sky-500 hover:bg-sky-400 text-white text-sm font-medium px-5 py-3 rounded-xl transition-colors shrink-0"
          >
            <Plus size={16} />
            Buat Pengaduan
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard icon={Megaphone} label="Total Pengaduan" value={counts.total} accent="navy" />
        <StatCard icon={Clock} label="Sedang Diproses / Menunggu" value={counts.menunggu + counts.diproses} accent="amber" />
        <StatCard icon={CheckCircle2} label="Selesai" value={counts.selesai} accent="emerald" />
      </div>

      {/* Recent complaints */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <h2 className="font-heading font-semibold text-navy-950">Pengaduan Terbaru</h2>
          <button onClick={onCreate} className="text-sm font-medium text-sky-600 hover:text-sky-700">
            Lihat semua
          </button>
        </div>

        {loading ? (
          <Spinner />
        ) : recent.length === 0 ? (
          <EmptyState
            icon={<History size={26} />}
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
          <ul className="divide-y divide-gray-50">
            {recent.map((c) => (
              <li key={c.id}>
                <button
                  onClick={() => onOpen(c)}
                  className="w-full flex items-center gap-4 px-6 py-4 hover:bg-gray-50 transition-colors text-left"
                >
                  <div className="w-10 h-10 rounded-xl bg-gray-100 flex items-center justify-center shrink-0 text-navy-950">
                    <Ticket size={18} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-navy-950 truncate">{c.title}</p>
                    <p className="text-xs text-gray-400 mt-0.5">
                      {c.ticket_number} · {c.categories?.name ?? '-'} · {formatDate(c.created_at)}
                    </p>
                  </div>
                  <StatusBadge status={c.status} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
