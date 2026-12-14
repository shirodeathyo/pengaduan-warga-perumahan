import { useEffect, useState } from 'react';
import { Search, Megaphone, Loader2, Send } from 'lucide-react';
import StatusBadge from '@/components/StatusBadge';
import { Spinner, EmptyState } from '@/components/States';
import ComplaintDetailModal from '@/components/ComplaintDetailModal';
import Modal from '@/components/Modal';
import { supabase } from '@/lib/supabase';
import { useToast } from '@/components/Toast';
import { formatDate, COMPLAINT_STATUSES, type Complaint, type ComplaintStatus } from '@/lib/types';

const filters: ('Semua' | ComplaintStatus)[] = ['Semua', 'Menunggu', 'Diproses', 'Selesai', 'Ditolak'];

export default function AdminComplaintsPage() {
  const { showToast } = useToast();
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<(typeof filters)[number]>('Semua');
  const [detail, setDetail] = useState<Complaint | null>(null);
  const [manage, setManage] = useState<Complaint | null>(null);
  const [newStatus, setNewStatus] = useState<ComplaintStatus>('Menunggu');
  const [response, setResponse] = useState('');
  const [saving, setSaving] = useState(false);

  async function load() {
    setLoading(true);
    const { data } = await supabase
      .from('complaints')
      .select('*, categories(id, name), users(id, full_name, email, phone, address)')
      .order('created_at', { ascending: false });
    setComplaints((data as Complaint[]) ?? []);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  const filtered = complaints.filter((c) => {
    if (status !== 'Semua' && c.status !== status) return false;
    if (search) {
      const q = search.toLowerCase();
      return (
        c.title.toLowerCase().includes(q) ||
        c.ticket_number.toLowerCase().includes(q) ||
        (c.users?.full_name ?? '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  async function handleUpdate() {
    if (!manage) return;
    setSaving(true);

    const { error: updErr } = await supabase
      .from('complaints')
      .update({ status: newStatus })
      .eq('id', manage.id);

    if (updErr) {
      setSaving(false);
      showToast('error', 'Gagal memperbarui status: ' + updErr.message);
      return;
    }

    if (response.trim()) {
      const { error: resErr } = await supabase
        .from('responses')
        .insert({ complaint_id: manage.id, message: response.trim() });
      if (resErr) {
        setSaving(false);
        showToast('error', 'Gagal menyimpan tanggapan: ' + resErr.message);
        return;
      }
    }

    setSaving(false);
    setManage(null);
    setResponse('');
    showToast('success', `Status pengaduan berhasil diperbarui menjadi "${newStatus}".`);
    load();
  }

  function openManage(c: Complaint) {
    setManage(c);
    setNewStatus(c.status);
    setResponse('');
  }

  return (
    <div className="page-enter max-w-6xl">
      <div className="mb-6">
        <h1 className="font-heading text-xl font-semibold text-navy-950">Data Pengaduan</h1>
        <p className="text-sm text-gray-400 mt-1">Kelola seluruh pengaduan dari warga perumahan.</p>
      </div>

      {/* Filter bar */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 mb-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari judul, nomor tiket, atau nama warga..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 focus:border-sky-500 focus:ring-2 focus:ring-sky-100 outline-none text-sm"
          />
        </div>
        <div className="flex gap-2 overflow-x-auto">
          {filters.map((f) => (
            <button
              key={f}
              onClick={() => setStatus(f)}
              className={`px-3.5 py-2 rounded-xl text-xs font-medium whitespace-nowrap transition-colors ${
                status === f ? 'bg-navy-950 text-white' : 'bg-gray-50 text-gray-500 hover:bg-gray-100'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        {loading ? (
          <Spinner />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<Megaphone size={26} />}
            title={complaints.length === 0 ? 'Belum ada pengaduan' : 'Tidak ditemukan'}
            description={
              complaints.length === 0
                ? 'Pengaduan dari warga akan tampil di sini.'
                : 'Tidak ada pengaduan yang cocok dengan pencarian atau filter Anda.'
            }
          />
        ) : (
          <>
            <table className="w-full text-sm hidden md:table">
              <thead>
                <tr className="bg-gray-50 text-left">
                  <th className="px-6 py-3.5 text-xs font-medium uppercase tracking-wide text-gray-400">No. Tiket</th>
                  <th className="px-6 py-3.5 text-xs font-medium uppercase tracking-wide text-gray-400">Warga</th>
                  <th className="px-6 py-3.5 text-xs font-medium uppercase tracking-wide text-gray-400">Judul</th>
                  <th className="px-6 py-3.5 text-xs font-medium uppercase tracking-wide text-gray-400">Tanggal</th>
                  <th className="px-6 py-3.5 text-xs font-medium uppercase tracking-wide text-gray-400">Status</th>
                  <th className="px-6 py-3.5 text-right text-xs font-medium uppercase tracking-wide text-gray-400">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filtered.map((c) => (
                  <tr key={c.id} className="hover:bg-gray-50/70 transition-colors">
                    <td className="px-6 py-4 font-mono text-xs font-medium text-navy-950">{c.ticket_number}</td>
                    <td className="px-6 py-4 text-navy-950">{c.users?.full_name ?? '-'}</td>
                    <td className="px-6 py-4 text-gray-500 max-w-[220px]">
                      <button onClick={() => setDetail(c)} className="block truncate hover:text-sky-600 transition-colors text-left">
                        {c.title}
                      </button>
                    </td>
                    <td className="px-6 py-4 text-gray-500">{formatDate(c.created_at)}</td>
                    <td className="px-6 py-4">
                      <StatusBadge status={c.status} />
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button
                        onClick={() => openManage(c)}
                        className="text-xs font-medium text-sky-600 hover:text-sky-700 bg-sky-50 hover:bg-sky-100 px-3 py-1.5 rounded-lg transition-colors"
                      >
                        Kelola
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Mobile cards */}
            <ul className="divide-y divide-gray-50 md:hidden">
              {filtered.map((c) => (
                <li key={c.id} className="px-5 py-4">
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-mono text-xs text-gray-400">{c.ticket_number}</span>
                    <StatusBadge status={c.status} />
                  </div>
                  <button onClick={() => setDetail(c)} className="text-sm font-medium text-navy-950 mt-1.5 text-left hover:text-sky-600">
                    {c.title}
                  </button>
                  <p className="text-xs text-gray-400 mt-1">
                    {c.users?.full_name ?? '-'} · {formatDate(c.created_at)}
                  </p>
                  <button
                    onClick={() => openManage(c)}
                    className="mt-3 text-xs font-medium text-sky-600 hover:text-sky-700 bg-sky-50 hover:bg-sky-100 px-3 py-1.5 rounded-lg transition-colors"
                  >
                    Kelola Pengaduan
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>

      <ComplaintDetailModal complaint={detail} showReporter onClose={() => setDetail(null)} />

      {/* Modal kelola */}
      <Modal open={!!manage} onClose={() => setManage(null)} title="Kelola Pengaduan">
        {manage && (
          <div className="space-y-5">
            <div className="bg-gray-50 rounded-xl p-4">
              <p className="font-medium text-navy-950 text-sm">{manage.title}</p>
              <p className="text-xs text-gray-400 mt-1">
                {manage.ticket_number} · {manage.users?.full_name ?? '-'} · {manage.categories?.name ?? '-'}
              </p>
              <div className="mt-2">
                <StatusBadge status={manage.status} />
              </div>
            </div>

            <div>
              <label htmlFor="newStatus" className="block text-sm font-medium text-navy-900 mb-1.5">
                Status Baru
              </label>
              <div className="grid grid-cols-2 gap-2">
                {COMPLAINT_STATUSES.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setNewStatus(s)}
                    className={`px-4 py-2.5 rounded-xl text-sm font-medium border transition-colors ${
                      newStatus === s
                        ? 'border-sky-500 bg-sky-50 text-sky-700'
                        : 'border-gray-200 text-gray-500 hover:bg-gray-50'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
              {newStatus !== manage.status && (
                <p className="mt-2 text-xs text-amber-600">
                  Status akan diubah dari "{manage.status}" menjadi "{newStatus}". Perubahan tercatat dalam riwayat.
                </p>
              )}
            </div>

            <div>
              <label htmlFor="response" className="block text-sm font-medium text-navy-900 mb-1.5">
                Tanggapan untuk Warga <span className="text-gray-400 font-normal">(opsional)</span>
              </label>
              <textarea
                id="response"
                rows={4}
                value={response}
                onChange={(e) => setResponse(e.target.value)}
                placeholder="Tulis tanggapan atau penjelasan kepada warga..."
                className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:border-sky-500 focus:ring-2 focus:ring-sky-100 outline-none text-sm resize-y"
              />
            </div>

            <div className="flex justify-end gap-3 pt-1">
              <button
                onClick={() => setManage(null)}
                className="px-4 py-2.5 rounded-xl text-sm font-medium text-gray-500 hover:bg-gray-100 transition-colors"
              >
                Batal
              </button>
              <button
                onClick={handleUpdate}
                disabled={saving}
                className="inline-flex items-center gap-2 bg-sky-600 hover:bg-sky-500 text-white text-sm font-medium px-5 py-2.5 rounded-xl transition-colors disabled:opacity-60"
              >
                {saving ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
                {saving ? 'Menyimpan...' : 'Simpan Perubahan'}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
