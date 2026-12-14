import type { ComplaintStatus } from '@/lib/types';

const styles: Record<ComplaintStatus, string> = {
  Menunggu: 'bg-amber-50 text-amber-700 border-amber-200',
  Diproses: 'bg-sky-50 text-sky-700 border-sky-200',
  Selesai: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Ditolak: 'bg-red-50 text-red-700 border-red-200',
};

const dots: Record<ComplaintStatus, string> = {
  Menunggu: 'bg-amber-500',
  Diproses: 'bg-sky-500',
  Selesai: 'bg-emerald-500',
  Ditolak: 'bg-red-500',
};

export default function StatusBadge({ status }: { status: ComplaintStatus }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${styles[status] ?? styles.Menunggu}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${dots[status] ?? dots.Menunggu}`} />
      {status}
    </span>
  );
}
