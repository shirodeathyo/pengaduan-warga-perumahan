import { useEffect, useMemo, useState } from 'react';
import {
  Megaphone, Clock, Loader as LoaderIcon, CheckCircle2, XCircle,
  BarChart3, PieChart as PieChartIcon, Users,
} from 'lucide-react';
import StatCard from '@/components/StatCard';
import StatusBadge from '@/components/StatusBadge';
import { Spinner, EmptyState } from '@/components/States';
import { supabase } from '@/lib/supabase';
import type { Complaint, ComplaintStatus } from '@/lib/types';

interface CategoryCount {
  name: string;
  count: number;
}

export default function AdminDashboard({ onOpenComplaints }: { onOpenComplaints: () => void }) {
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [userCount, setUserCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      supabase.from('complaints').select('*, categories(id, name)').order('created_at', { ascending: false }),
      supabase.from('users').select('id', { count: 'exact' }).eq('role', 'user'),
    ]).then(([c, u]) => {
      setComplaints((c.data as Complaint[]) ?? []);
      setUserCount(u.count ?? 0);
      setLoading(false);
    });
  }, []);

  const byStatus = useMemo(() => {
    const map: Record<ComplaintStatus, number> = { Menunggu: 0, Diproses: 0, Selesai: 0, Ditolak: 0 };
    complaints.forEach((c) => {
      if (c.status in map) map[c.status as ComplaintStatus]++;
    });
    return map;
  }, [complaints]);

  const byCategory = useMemo<CategoryCount[]>(() => {
    const map = new Map<string, number>();
    complaints.forEach((c) => {
      const name = c.categories?.name ?? 'Lainnya';
      map.set(name, (map.get(name) ?? 0) + 1);
    });
    return [...map.entries()].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count);
  }, [complaints]);

  const maxCat = Math.max(1, ...byCategory.map((c) => c.count));
  const maxStatus = Math.max(1, ...Object.values(byStatus));

  const statusColors: Record<ComplaintStatus, string> = {
    Menunggu: 'bg-amber-400',
    Diproses: 'bg-sky-500',
    Selesai: 'bg-emerald-500',
    Ditolak: 'bg-red-400',
  };

  if (loading) return <Spinner label="Memuat statistik..." />;

  const recent = complaints.slice(0, 6);

  return (
    <div className="page-enter space-y-6 max-w-6xl">
      <div>
        <h1 className="font-heading text-xl font-semibold text-navy-950">Dashboard Admin</h1>
        <p className="text-sm text-gray-400 mt-1">Ringkasan pengaduan warga perumahan.</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
        <StatCard icon={Megaphone} label="Total Pengaduan" value={complaints.length} accent="navy" />
        <StatCard icon={Clock} label="Menunggu" value={byStatus.Menunggu} accent="amber" />
        <StatCard icon={LoaderIcon} label="Diproses" value={byStatus.Diproses} accent="sky" />
        <StatCard icon={CheckCircle2} label="Selesai" value={byStatus.Selesai} accent="emerald" />
        <StatCard icon={XCircle} label="Ditolak" value={byStatus.Ditolak} accent="red" />
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        {/* Bar chart kategori */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
          <h2 className="font-heading font-semibold text-navy-950 flex items-center gap-2 text-sm">
            <BarChart3 size={16} className="text-sky-600" /> Pengaduan per Kategori
          </h2>
          {byCategory.length === 0 ? (
            <EmptyState title="Belum ada data" description="Grafik akan muncul setelah ada pengaduan." />
          ) : (
            <div className="mt-5 space-y-3.5">
              {byCategory.map((c) => (
                <div key={c.name}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-navy-950 font-medium">{c.name}</span>
                    <span className="text-gray-400">{c.count}</span>
                  </div>
                  <div className="h-2.5 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-sky-500 rounded-full transition-all duration-700"
                      style={{ width: `${(c.count / maxCat) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Bar chart status */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
          <h2 className="font-heading font-semibold text-navy-950 flex items-center gap-2 text-sm">
            <PieChartIcon size={16} className="text-sky-600" /> Pengaduan per Status
          </h2>
          {complaints.length === 0 ? (
            <EmptyState title="Belum ada data" description="Grafik akan muncul setelah ada pengaduan." />
          ) : (
            <div className="mt-5 space-y-3.5">
              {(Object.entries(byStatus) as [ComplaintStatus, number][]).map(([s, n]) => (
                <div key={s}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-navy-950 font-medium">{s}</span>
                    <span className="text-gray-400">{n}</span>
                  </div>
                  <div className="h-2.5 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-700 ${statusColors[s]}`}
                      style={{ width: `${(n / maxStatus) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Ringkasan + recent */}
      <div className="grid lg:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
          <h2 className="font-heading font-semibold text-navy-950 flex items-center gap-2 text-sm">
            <Users size={16} className="text-sky-600" /> Warga Terdaftar
          </h2>
          <p className="font-heading text-4xl font-bold text-navy-950 mt-4">{userCount}</p>
          <p className="text-xs text-gray-400 mt-1">Warga telah mendaftar dalam sistem.</p>
        </div>

        <div className="lg:col-span-2 bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
            <h2 className="font-heading font-semibold text-navy-950 text-sm">Pengaduan Terbaru</h2>
            <button onClick={onOpenComplaints} className="text-xs font-medium text-sky-600 hover:text-sky-700">
              Kelola pengaduan
            </button>
          </div>
          {recent.length === 0 ? (
            <EmptyState title="Belum ada pengaduan" description="Pengaduan dari warga akan tampil di sini." />
          ) : (
            <ul className="divide-y divide-gray-50">
              {recent.map((c) => (
                <li key={c.id} className="flex items-center gap-3 px-6 py-3.5">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-navy-950 truncate">{c.title}</p>
                    <p className="text-xs text-gray-400 mt-0.5">
                      {c.ticket_number} · {c.users?.full_name ?? 'Warga'} · {c.categories?.name ?? '-'}
                    </p>
                  </div>
                  <StatusBadge status={c.status} />
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
