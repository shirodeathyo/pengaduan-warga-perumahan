import { type ReactNode } from 'react';
import { Building2 } from 'lucide-react';

interface AuthLayoutProps {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer: ReactNode;
}

export default function AuthLayout({ title, subtitle, children, footer }: AuthLayoutProps) {
  return (
    <div className="min-h-screen flex">
      {/* Left panel */}
      <div className="hidden lg:flex lg:w-[45%] bg-navy-950 relative overflow-hidden flex-col justify-between p-12">
        <div
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              'radial-gradient(circle at 20% 20%, rgba(14,165,233,0.5) 0, transparent 40%), radial-gradient(circle at 80% 80%, rgba(14,165,233,0.3) 0, transparent 45%)',
          }}
        />
        <div className="relative flex items-center gap-3 text-white">
          <div className="w-11 h-11 rounded-xl bg-sky-500 flex items-center justify-center">
            <Building2 size={22} />
          </div>
          <div>
            <p className="font-heading font-semibold">Pengaduan Warga</p>
            <p className="text-xs text-white/60">Sistem Informasi Perumahan</p>
          </div>
        </div>
        <div className="relative text-white max-w-md">
          <h2 className="font-heading text-3xl font-semibold leading-snug">
            Salurkan pengaduan Anda langsung kepada developer perumahan.
          </h2>
          <p className="mt-4 text-white/70 leading-relaxed">
            Laporkan masalah infrastruktur, kebersihan, keamanan, dan fasilitas perumahan
            dengan mudah. Pantau setiap perkembangan pengaduan Anda secara real-time.
          </p>
          <div className="mt-8 grid grid-cols-3 gap-4 text-center">
            {[
              ['7', 'Kategori'],
              ['4', 'Status'],
              ['24/7', 'Akses'],
            ].map(([v, l]) => (
              <div key={l} className="bg-white/5 rounded-xl py-4 border border-white/10">
                <p className="font-heading text-xl font-semibold text-sky-400">{v}</p>
                <p className="text-xs text-white/60 mt-1">{l}</p>
              </div>
            ))}
          </div>
        </div>
        <p className="relative text-white/40 text-xs">
          © {new Date().getFullYear()} Developer Perumahan. Seluruh hak cipta dilindungi.
        </p>
      </div>

      {/* Right panel — form */}
      <div className="flex-1 flex flex-col items-center justify-center px-4 py-10 sm:px-8">
        <div className="w-full max-w-md">
          <div className="lg:hidden flex items-center justify-center gap-3 mb-8 text-navy-950">
            <div className="w-11 h-11 rounded-xl bg-navy-950 text-white flex items-center justify-center">
              <Building2 size={22} />
            </div>
            <div>
              <p className="font-heading font-semibold">Pengaduan Warga</p>
              <p className="text-xs text-gray-400">Sistem Informasi Perumahan</p>
            </div>
          </div>

          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 sm:p-8">
            <h1 className="font-heading text-2xl font-semibold text-navy-950">{title}</h1>
            <p className="mt-1.5 text-sm text-gray-400 leading-relaxed">{subtitle}</p>
            <div className="mt-6">{children}</div>
          </div>

          <p className="mt-6 text-center text-sm text-gray-400">{footer}</p>
        </div>
      </div>
    </div>
  );
}
