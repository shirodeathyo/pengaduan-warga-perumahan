import { useEffect, useState } from 'react';
import {
  LayoutDashboard, Megaphone, Users, Tags, FileText,
  History, UserCircle,
} from 'lucide-react';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { useToast } from '@/components/Toast';
import DashboardLayout, { type NavItem } from '@/components/DashboardLayout';
import { Spinner } from '@/components/States';
import ComplaintDetailModal from '@/components/ComplaintDetailModal';
import LoginPage from '@/pages/LoginPage';
import RegisterPage from '@/pages/RegisterPage';
import UserDashboard from '@/pages/user/UserDashboard';
import CreateComplaintPage from '@/pages/user/CreateComplaintPage';
import MyComplaintsPage from '@/pages/user/MyComplaintsPage';
import ProfilePage from '@/pages/user/ProfilePage';
import AdminDashboard from '@/pages/admin/AdminDashboard';
import AdminComplaintsPage from '@/pages/admin/AdminComplaintsPage';
import AdminUsersPage from '@/pages/admin/AdminUsersPage';
import AdminCategoriesPage from '@/pages/admin/AdminCategoriesPage';
import AdminReportPage from '@/pages/admin/AdminReportPage';
import type { Complaint } from '@/lib/types';

const userNav: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard size={18} /> },
  { id: 'create', label: 'Buat Pengaduan', icon: <Megaphone size={18} /> },
  { id: 'my', label: 'Pengaduan Saya', icon: <History size={18} /> },
  { id: 'profile', label: 'Profil Saya', icon: <UserCircle size={18} /> },
];

const adminNav: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard size={18} /> },
  { id: 'complaints', label: 'Data Pengaduan', icon: <Megaphone size={18} /> },
  { id: 'users', label: 'Data User', icon: <Users size={18} /> },
  { id: 'categories', label: 'Kategori Pengaduan', icon: <Tags size={18} /> },
  { id: 'reports', label: 'Laporan Pengaduan', icon: <FileText size={18} /> },
];

function UserShell() {
  const { toast, showToast, dismiss } = useToast();
  const [page, setPage] = useState('dashboard');
  const [detail, setDetail] = useState<Complaint | null>(null);
  const [myKey, setMyKey] = useState(0);

  function handleCreated() {
    showToast('success', 'Pengaduan berhasil dibuat! Nomor tiket telah diterbitkan otomatis.');
    setMyKey((k) => k + 1);
    setPage('my');
  }

  return (
    <DashboardLayout navItems={userNav} activePage={page} onNavigate={setPage} toast={toast} onDismissToast={dismiss}>
      {page === 'dashboard' && (
        <UserDashboard onCreate={() => setPage('create')} onOpen={setDetail} />
      )}
      {page === 'create' && <CreateComplaintPage onDone={handleCreated} />}
      {page === 'my' && <MyComplaintsPage key={myKey} onCreate={() => setPage('create')} />}
      {page === 'profile' && <ProfilePage />}
      <ComplaintDetailModal complaint={detail} onClose={() => setDetail(null)} />
    </DashboardLayout>
  );
}

function AdminShell() {
  const { toast, dismiss } = useToast();
  const [page, setPage] = useState('dashboard');

  return (
    <DashboardLayout navItems={adminNav} activePage={page} onNavigate={setPage} toast={toast} onDismissToast={dismiss}>
      {page === 'dashboard' && <AdminDashboard onOpenComplaints={() => setPage('complaints')} />}
      {page === 'complaints' && <AdminComplaintsPage />}
      {page === 'users' && <AdminUsersPage />}
      {page === 'categories' && <AdminCategoriesPage />}
      {page === 'reports' && <AdminReportPage />}
    </DashboardLayout>
  );
}

function Gate() {
  const { session, profile, loading } = useAuth();
  const [authPage, setAuthPage] = useState<'login' | 'register'>('login');

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100">
        <Spinner label="Memuat aplikasi..." />
      </div>
    );
  }

  if (!session || !profile) {
    return authPage === 'login' ? (
      <LoginPage onSwitch={() => setAuthPage('register')} />
    ) : (
      <RegisterPage onSwitch={() => setAuthPage('login')} />
    );
  }

  return profile.role === 'admin' ? <AdminShell /> : <UserShell />;
}

export default function App() {
  return (
    <AuthProvider>
      <Gate />
    </AuthProvider>
  );
}
