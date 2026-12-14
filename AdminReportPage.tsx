import { useEffect, useMemo, useState } from 'react';
import { FileDown, FileSpreadsheet, Megaphone } from 'lucide-react';
import StatusBadge from '@/components/StatusBadge';
import { Spinner, EmptyState } from '@/components/States';
import { supabase } from '@/lib/supabase';
import { formatDate, COMPLAINT_STATUSES, type Complaint } from '@/lib/types';

export default function AdminReportPage() {
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  useEffect(() => {
    supabase
      .from('complaints')
      .select('*, categories(id, name), users(id, full_name, email, address)')
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        setComplaints((data as Complaint[]) ?? []);
        setLoading(false);
      });
  }, []);

  const filtered = useMemo(
    () =>
      complaints.filter((c) => {
        const d = c.created_at.slice(0, 10);
        if (from && d < from) return false;
        if (to && d > to) return false;
        return true;
      }),
    [complaints, from, to]
  );

  const byCategory = useMemo(() => {
    const map = new Map<string, number>();
    filtered.forEach((c) => {
      const name = c.categories?.name ?? 'Lainnya';
      map.set(name, (map.get(name) ?? 0) + 1);
    });
    return [...map.entries()].sort((a, b) => b[1] - a[1]);
  }, [filtered]);

  const byStatus = useMemo(() => {
    const map: Record<string, number> = {};
    COMPLAINT_STATUSES.forEach((s) => (map[s] = 0));
    filtered.forEach((c) => {
      map[c.status] = (map[c.status] ?? 0) + 1;
    });
    return map;
  }, [filtered]);

  function exportCsv() {
    const header = ['No. Tiket', 'Tanggal', 'Nama Warga', 'Email', 'Alamat', 'Kategori', 'Judul', 'Lokasi', 'Status'];
    const rows = filtered.map((c) => [
      c.ticket_number,
      formatDate(c.created_at),
      c.users?.full_name ?? '-',
      c.users?.email ?? '-',
      c.users?.address ?? '-',
      c.categories?.name ?? '-',
      c.title.replace(/\s+/g, ' '),
      c.location,
      c.status,
    ]);
    const csv = [header, ...rows]
      .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(';'))
      .join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `laporan-pengaduan-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function exportPdf() {
    const { default: jsPDF } = await import('jspdf');
    const { default: autoTable } = await import('jspdf-autotable');
    const doc = new jsPDF({ orientation: 'landscape' });

    doc.setFontSize(16);
    doc.text('Laporan Pengaduan Warga Perumahan', 14, 15);
    doc.setFontSize(10);
    doc.setTextColor(120);
    const periode = from || to ? `Periode: ${from || 'awal'} s/d ${to || 'sekarang'}` : 'Seluruh periode';
    doc.text(`${periode} · Total ${filtered.length} pengaduan · Dicetak ${formatDate(new Date().toISOString())}`, 14, 22);

    autoTable(doc, {
      startY: 27,
      head: [['No. Tiket', 'Tanggal', 'Warga', 'Kategori', 'Judul', 'Lokasi', 'Status']],
      body: filtered.map((c) => [
        c.ticket_number,
        formatDate(c.created_at),
        c.users?.full_name ?? '-',
        c.categories?.name ?? '-',
        c.title,
        c.location,
        c.status,
      ]),
      styles: { fontSize: 8 },
      headStyles: { fillColor: [15, 26, 46] },
    });

    doc.save(`laporan-pengaduan-${new Date().toISOString().slice(0, 10)}.pdf`);
  }

  const inputClass =
    'w-full px-3.5 py-2.5 rounded-xl border border-gray-200 focus:border-sky-500 focus:ring-2 focus:ring-sky-100 outline-none text-sm';

  return (
    <div className="page-enter max-w-6xl">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-heading text-xl font-semibold text-navy-950">Laporan Pengaduan</h1>
          <p className="text-sm text-gray-400 mt-1">Rekapitulasi seluruh pengaduan warga perumahan.</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={exportCsv}
            disabled={filtered.length === 0}
            className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium px-4 py-2.5 rounded-xl transition-colors disabled:opacity-50"
          >
            <FileSpreadsheet size={16} /> Export Excel (CSV)
          </button>
          <button
            onClick={exportPdf}
            disabled={filtered.length === 0}
            className="inline-flex items-center gap-2 bg-navy-950 hover:bg-navy-900 text-white text-sm font-medium px-4 py-2.5 rounded-xl transition-colors disabled:opacity-50"
          >
            <FileDown size={16} /> Export PDF
          </button>
        </div>
      </div>

      {/* Filter tanggal */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 mb-4 flex flex-col sm:flex-row sm:items-end gap-3">
        <div className="flex-1">
          <label htmlFor="from" className="block text-xs font-medium text-gray-400 mb-1.5">Dari Tanggal</label>
          <input id="from" type="date" value={from} onChange={(e) => setFrom(e.target.value)} className={inputClass} />
        </div>
        <div className="flex-1">
          <label htmlFor="to" className="block text-xs font-medium text-gray-400 mb-1.5">Sampai Tanggal</label>
          <input id="to" type="date" value={to} onChange={(e) => setTo(e.target.value)} className={inputClass} />
        </div>
        {(from || to) && (
          <button
            onClick={() => { setFrom(''); setTo(''); }}
            className="px-4 py-2.5 rounded-xl text-sm font-medium text-gray-500 hover:bg-gray-100 transition-colors"
          >
            Reset
          </button>
        )}
      </div>

      {/* Ringkasan */}
      <div className="grid sm:grid-cols-2 gap-4 mb-4">
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
          <h2 className="font-heading font-semibold text-navy-950 text-sm mb-4">Berdasarkan Kategori</h2>
          {byCategory.length === 0 ? (
            <p className="text-sm text-gray-400">Tidak ada data pada periode ini.</p>
          ) : (
            <ul className="space-y-2.5">
              {byCategory.map(([name, n]) => (
                <li key={name} className="flex justify-between text-sm">
                  <span className="text-gray-500">{name}</span>
                  <span className="font-medium text-navy-950">{n}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
          <h2 className="font-heading font-semibold text-navy-950 text-sm mb-4">Berdasarkan Status</h2>
          <ul className="space-y-2.5">
            {COMPLAINT_STATUSES.map((s) => (
              <li key={s} className="flex justify-between text-sm">
                <span className="text-gray-500">{s}</span>
                <span className="font-medium text-navy-950">{byStatus[s] ?? 0}</span>
              </li>
            ))}
            <li className="flex justify-between text-sm border-t border-gray-100 pt-2.5">
              <span className="font-medium text-navy-950">Total</span>
              <span className="font-bold text-navy-950">{filtered.length}</span>
            </li>
          </ul>
        </div>
      </div>

      {/* Tabel */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        {loading ? (
          <Spinner />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<Megaphone size={26} />}
            title="Tidak ada data"
            description="Tidak ada pengaduan pada periode yang dipilih."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[720px]">
              <thead>
                <tr className="bg-gray-50 text-left">
                  <th className="px-6 py-3.5 text-xs font-medium uppercase tracking-wide text-gray-400">No. Tiket</th>
                  <th className="px-6 py-3.5 text-xs font-medium uppercase tracking-wide text-gray-400">Tanggal</th>
                  <th className="px-6 py-3.5 text-xs font-medium uppercase tracking-wide text-gray-400">Warga</th>
                  <th className="px-6 py-3.5 text-xs font-medium uppercase tracking-wide text-gray-400">Kategori</th>
                  <th className="px-6 py-3.5 text-xs font-medium uppercase tracking-wide text-gray-400">Judul</th>
                  <th className="px-6 py-3.5 text-xs font-medium uppercase tracking-wide text-gray-400">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filtered.map((c) => (
                  <tr key={c.id} className="hover:bg-gray-50/70 transition-colors">
                    <td className="px-6 py-4 font-mono text-xs font-medium text-navy-950">{c.ticket_number}</td>
                    <td className="px-6 py-4 text-gray-500">{formatDate(c.created_at)}</td>
                    <td className="px-6 py-4 text-navy-950">{c.users?.full_name ?? '-'}</td>
                    <td className="px-6 py-4 text-gray-500">{c.categories?.name ?? '-'}</td>
                    <td className="px-6 py-4 text-gray-500 max-w-[240px]"><span className="block truncate">{c.title}</span></td>
                    <td className="px-6 py-4"><StatusBadge status={c.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
