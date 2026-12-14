import { useEffect, useState } from 'react';
import { MapPin, CalendarDays, Hash, Tag, Image as ImageIcon, MessageSquare, History } from 'lucide-react';
import Modal from '@/components/Modal';
import StatusBadge from '@/components/StatusBadge';
import { Spinner } from '@/components/States';
import { supabase } from '@/lib/supabase';
import { formatDateTime, type Complaint, type Response, type StatusHistory } from '@/lib/types';

interface Props {
  complaint: Complaint | null;
  showReporter?: boolean;
  onClose: () => void;
}

export default function ComplaintDetailModal({ complaint, showReporter, onClose }: Props) {
  const [responses, setResponses] = useState<Response[]>([]);
  const [histories, setHistories] = useState<StatusHistory[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!complaint) return;
    setLoading(true);
    Promise.all([
      supabase
        .from('responses')
        .select('id, complaint_id, admin_id, message, created_at, users(full_name)')
        .eq('complaint_id', complaint.id)
        .order('created_at', { ascending: true }),
      supabase
        .from('complaint_status_histories')
        .select('id, complaint_id, changed_by, old_status, new_status, note, created_at, users(full_name)')
        .eq('complaint_id', complaint.id)
        .order('created_at', { ascending: true }),
    ]).then(([res, hist]) => {
      setResponses(((res.data ?? []) as unknown) as Response[]);
      setHistories(((hist.data ?? []) as unknown) as StatusHistory[]);
      setLoading(false);
    });
  }, [complaint]);

  return (
    <Modal open={!!complaint} onClose={onClose} title="Detail Pengaduan" wide>
      {complaint && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-2 justify-between">
            <div className="flex items-center gap-2 text-sm text-gray-500">
              <Hash size={14} className="text-sky-600" />
              <span className="font-mono font-medium text-navy-950">{complaint.ticket_number}</span>
            </div>
            <StatusBadge status={complaint.status} />
          </div>

          <h4 className="font-heading text-lg font-semibold text-navy-950 leading-snug">
            {complaint.title}
          </h4>

          <div className="grid sm:grid-cols-2 gap-3 text-sm">
            <div className="flex items-center gap-2 text-gray-500">
              <Tag size={14} className="text-sky-600 shrink-0" />
              {complaint.categories?.name ?? '-'}
            </div>
            <div className="flex items-center gap-2 text-gray-500">
              <MapPin size={14} className="text-sky-600 shrink-0" />
              {complaint.location}
            </div>
            <div className="flex items-center gap-2 text-gray-500">
              <CalendarDays size={14} className="text-sky-600 shrink-0" />
              {formatDateTime(complaint.created_at)}
            </div>
            {showReporter && complaint.users && (
              <div className="flex items-center gap-2 text-gray-500 sm:col-span-2 bg-gray-50 rounded-xl px-3 py-2.5">
                <div className="min-w-0">
                  <p className="font-medium text-navy-950">{complaint.users.full_name}</p>
                  <p className="text-xs text-gray-400 truncate">
                    {complaint.users.email}
                    {complaint.users.phone ? ` · ${complaint.users.phone}` : ''}
                    {complaint.users.address ? ` · ${complaint.users.address}` : ''}
                  </p>
                </div>
              </div>
            )}
          </div>

          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-gray-400 mb-1.5">Deskripsi</p>
            <p className="text-sm text-navy-950 leading-relaxed bg-gray-50 rounded-xl p-4 whitespace-pre-wrap">
              {complaint.description}
            </p>
          </div>

          {complaint.photo_url && (
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-gray-400 mb-1.5 flex items-center gap-1.5">
                <ImageIcon size={13} /> Foto Bukti
              </p>
              <a href={complaint.photo_url} target="_blank" rel="noreferrer" className="block rounded-xl overflow-hidden border border-gray-200 w-fit">
                <img src={complaint.photo_url} alt="Foto bukti pengaduan" className="max-h-64 hover:opacity-90 transition-opacity" />
              </a>
            </div>
          )}

          {/* Tanggapan admin */}
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-gray-400 mb-2 flex items-center gap-1.5">
              <MessageSquare size={13} /> Tanggapan Admin
            </p>
            {loading ? (
              <Spinner label="Memuat tanggapan..." />
            ) : responses.length === 0 ? (
              <p className="text-sm text-gray-400 bg-gray-50 rounded-xl p-4">
                Belum ada tanggapan dari admin.
              </p>
            ) : (
              <ul className="space-y-3">
                {responses.map((r) => (
                  <li key={r.id} className="bg-sky-50/60 border border-sky-100 rounded-xl p-4">
                    <p className="text-sm text-navy-950 leading-relaxed whitespace-pre-wrap">{r.message}</p>
                    <p className="text-xs text-gray-400 mt-2">
                      {r.users?.full_name ?? 'Admin'} · {formatDateTime(r.created_at)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Riwayat status */}
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-gray-400 mb-2 flex items-center gap-1.5">
              <History size={13} /> Riwayat Status
            </p>
            {loading ? (
              <Spinner label="Memuat riwayat..." />
            ) : histories.length === 0 ? (
              <p className="text-sm text-gray-400 bg-gray-50 rounded-xl p-4">Belum ada riwayat.</p>
            ) : (
              <ol className="relative border-l border-gray-200 ml-3 space-y-4">
                {histories.map((h) => (
                  <li key={h.id} className="pl-5">
                    <span className="absolute -left-[5px] w-2.5 h-2.5 rounded-full bg-sky-500 border-2 border-white" />
                    <p className="text-sm text-navy-950">
                      {h.old_status ? (
                        <>
                          <span className="text-gray-400">{h.old_status}</span> →{' '}
                          <span className="font-medium">{h.new_status}</span>
                        </>
                      ) : (
                        <span className="font-medium">Pengaduan dibuat ({h.new_status})</span>
                      )}
                    </p>
                    <p className="text-xs text-gray-400 mt-0.5">
                      {formatDateTime(h.created_at)}
                      {h.users?.full_name ? ` · oleh ${h.users.full_name}` : ''}
                    </p>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
}
