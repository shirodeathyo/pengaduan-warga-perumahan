import { useEffect, useState, type ReactNode } from 'react';
import { Menu, Building2, LogOut } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { ToastContainer, type ToastState, type ToastType } from '@/components/Toast';

export interface NavItem {
  id: string;
  label: string;
  icon: ReactNode;
}

interface DashboardLayoutProps {
  navItems: NavItem[];
  activePage: string;
  onNavigate: (id: string) => void;
  children: ReactNode;
  toast: ToastState | null;
  onDismissToast: () => void;
}

export default function DashboardLayout({
  navItems,
  activePage,
  onNavigate,
  children,
  toast,
  onDismissToast,
}: DashboardLayoutProps) {
  const { profile, signOut } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    setSidebarOpen(false);
  }, [activePage]);

  async function handleSignOut() {
    await signOut();
  }

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Overlay mobile */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-navy-950/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-72 bg-navy-950 text-white flex flex-col transition-transform duration-300 lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center gap-3 px-6 h-16 border-b border-white/10 shrink-0">
          <div className="w-9 h-9 rounded-xl bg-sky-500 flex items-center justify-center shrink-0">
            <Building2 size={18} />
          </div>
          <div className="min-w-0">
            <p className="font-heading font-semibold text-sm leading-tight">Pengaduan Warga</p>
            <p className="text-[11px] text-white/50 leading-tight">Sistem Informasi Perumahan</p>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                activePage === item.id
                  ? 'bg-sky-600 text-white shadow-sm'
                  : 'text-white/60 hover:text-white hover:bg-white/5'
              }`}
            >
              <span className="shrink-0">{item.icon}</span>
              {item.label}
            </button>
          ))}
        </nav>

        <div className="p-3 border-t border-white/10 shrink-0">
          <div className="px-4 py-2 mb-1">
            <p className="text-sm font-medium truncate">{profile?.full_name || 'Pengguna'}</p>
            <p className="text-xs text-white/50 truncate">
              {profile?.role === 'admin' ? 'Admin (Developer)' : 'Warga Perumahan'}
            </p>
          </div>
          <button
            onClick={handleSignOut}
            className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium text-red-300 hover:text-red-200 hover:bg-red-500/10 transition-colors"
          >
            <LogOut size={18} className="shrink-0" />
            Logout
          </button>
        </div>
      </aside>

      {/* Main */}
      <div className="lg:pl-72 flex flex-col min-h-screen">
        <header className="h-16 bg-white border-b border-gray-100 flex items-center gap-4 px-4 sm:px-8 sticky top-0 z-20">
          <button
            onClick={() => setSidebarOpen(true)}
            className="lg:hidden p-2 rounded-lg text-navy-900 hover:bg-gray-100"
            aria-label="Buka menu"
          >
            <Menu size={20} />
          </button>
          <div className="flex-1" />
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-navy-900 text-white flex items-center justify-center text-sm font-heading font-semibold shrink-0">
              {(profile?.full_name || 'P').charAt(0).toUpperCase()}
            </div>
            <div className="hidden sm:block min-w-0">
              <p className="text-sm font-medium text-navy-900 leading-tight truncate max-w-[160px]">
                {profile?.full_name || 'Pengguna'}
              </p>
              <p className="text-xs text-gray-400 leading-tight">
                {profile?.role === 'admin' ? 'Admin' : 'Warga'}
              </p>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8">{children}</main>
      </div>

      <ToastContainer toast={toast} onDismiss={onDismissToast} />
    </div>
  );
}

export type { ToastState, ToastType };
