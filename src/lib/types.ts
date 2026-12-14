export type Role = 'user' | 'admin';

export type ComplaintStatus = 'Menunggu' | 'Diproses' | 'Selesai' | 'Ditolak';

export interface AppUser {
  id: string;
  email: string;
  full_name: string;
  phone: string;
  address: string;
  role: Role;
  created_at: string;
}

export interface Category {
  id: string;
  name: string;
  description: string;
  created_at: string;
}

export interface Complaint {
  id: string;
  ticket_number: string;
  user_id: string;
  category_id: string;
  title: string;
  location: string;
  description: string;
  photo_url: string | null;
  status: ComplaintStatus;
  created_at: string;
  updated_at: string;
  categories?: Pick<Category, 'id' | 'name'> | null;
  users?: Pick<AppUser, 'id' | 'full_name' | 'email' | 'phone' | 'address'> | null;
}

export interface Response {
  id: string;
  complaint_id: string;
  admin_id: string;
  message: string;
  created_at: string;
  users?: Pick<AppUser, 'id' | 'full_name'> | null;
}

export interface StatusHistory {
  id: string;
  complaint_id: string;
  changed_by: string | null;
  old_status: string | null;
  new_status: string;
  note: string;
  created_at: string;
  users?: Pick<AppUser, 'id' | 'full_name'> | null;
}

export const COMPLAINT_STATUSES: ComplaintStatus[] = ['Menunggu', 'Diproses', 'Selesai', 'Ditolak'];

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
