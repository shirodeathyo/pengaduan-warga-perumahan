/*
# Sistem Informasi Pengaduan Warga — Schema v1

1. New Tables
- `users`: profil warga/admin, terhubung 1-1 dengan auth.users.
  - `id` (uuid, primary key, = auth.users.id)
  - `email`, `full_name`, `phone`, `address` (text)
  - `role` (text: 'user' | 'admin', default 'user')
  - `created_at` (timestamptz)
- `categories`: kategori pengaduan.
  - `id`, `name` (unique), `description`, `created_at`
- `complaints`: pengaduan warga.
  - `id`, `ticket_number` (nomor tiket otomatis, unique)
  - `user_id` (FK users, default auth.uid())
  - `category_id` (FK categories)
  - `title`, `location`, `description`, `photo_url`
  - `status` (Menunggu | Diproses | Selesai | Ditolak, default 'Menunggu')
  - `created_at`, `updated_at`
- `responses`: tanggapan admin terhadap pengaduan.
  - `id`, `complaint_id` (FK complaints), `admin_id` (FK users), `message`, `created_at`
- `complaint_status_histories`: riwayat perubahan status pengaduan.
  - `id`, `complaint_id` (FK complaints), `changed_by` (FK users),
    `old_status`, `new_status`, `note`, `created_at`

2. Functions & Triggers
- `handle_new_user()`: trigger on auth.users — otomatis membuat baris profil di
  public.users setiap user baru mendaftar. Role selalu 'user' (tidak bisa
  dipilih client).
- `is_admin()`: SECURITY DEFINER, cek role admin untuk kebutuhan RLS
  (menghindari rekursi policy pada tabel users).
- `set_ticket_number()`: trigger BEFORE INSERT on complaints — membuat nomor
  tiket otomatis format PGD-YYYYMMDD-XXXXXX.
- `touch_updated_at()`: trigger BEFORE UPDATE on complaints — set updated_at.
- `log_status_change()`: trigger AFTER INSERT/UPDATE on complaints — mencatat
  setiap perubahan status ke complaint_status_histories secara otomatis
  (SECURITY DEFINER agar tidak terhalang RLS).

3. Security (RLS)
- RLS aktif pada semua tabel.
- users: tiap user melihat/mengubah profilnya sendiri; admin melihat semua.
  UPDATE diberikan hanya pada kolom full_name, phone, address (role/email tidak
  bisa diubah user).
- categories: semua authenticated bisa baca; hanya admin bisa tulis.
- complaints: user hanya melihat/membuat pengaduan miliknya; hanya admin
  mengubah status. Tidak ada delete untuk client.
- responses: admin membuat tanggapan; user membaca tanggapan miliknya.
- complaint_status_histories: hanya baca (admin atau pemilik pengaduan).
- Semua tabel diberi GRANT minimal sesuai policy.
- Storage: bucket publik `complaint-photos` + policy upload berbasis folder
  user (authenticated hanya boleh upload ke folder auth.uid()-nya).
*/

-- Extensions
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ============ TABLES ============

CREATE TABLE IF NOT EXISTS public.users (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL,
  full_name text NOT NULL DEFAULT '',
  phone text NOT NULL DEFAULT '',
  address text NOT NULL DEFAULT '',
  role text NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  description text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.complaints (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_number text NOT NULL UNIQUE,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES public.users(id) ON DELETE CASCADE,
  category_id uuid NOT NULL REFERENCES public.categories(id),
  title text NOT NULL,
  location text NOT NULL,
  description text NOT NULL,
  photo_url text,
  status text NOT NULL DEFAULT 'Menunggu' CHECK (status IN ('Menunggu', 'Diproses', 'Selesai', 'Ditolak')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.responses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  complaint_id uuid NOT NULL REFERENCES public.complaints(id) ON DELETE CASCADE,
  admin_id uuid NOT NULL DEFAULT auth.uid() REFERENCES public.users(id),
  message text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.complaint_status_histories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  complaint_id uuid NOT NULL REFERENCES public.complaints(id) ON DELETE CASCADE,
  changed_by uuid REFERENCES public.users(id),
  old_status text,
  new_status text NOT NULL,
  note text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_complaints_user_id ON public.complaints(user_id);
CREATE INDEX IF NOT EXISTS idx_complaints_status ON public.complaints(status);
CREATE INDEX IF NOT EXISTS idx_complaints_category ON public.complaints(category_id);
CREATE INDEX IF NOT EXISTS idx_responses_complaint ON public.responses(complaint_id);
CREATE INDEX IF NOT EXISTS idx_histories_complaint ON public.complaint_status_histories(complaint_id);

-- ============ FUNCTIONS & TRIGGERS ============

CREATE OR REPLACE FUNCTION public.is_admin() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'admin');
$$;

CREATE OR REPLACE FUNCTION public.handle_new_user() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.users (id, email, full_name, phone, address, role)
  VALUES (
    new.id,
    new.email,
    COALESCE(new.raw_user_meta_data->>'full_name', ''),
    COALESCE(new.raw_user_meta_data->>'phone', ''),
    COALESCE(new.raw_user_meta_data->>'address', ''),
    'user'
  );
  RETURN new;
END $$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE OR REPLACE FUNCTION public.set_ticket_number() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF new.ticket_number IS NULL OR new.ticket_number = '' THEN
    new.ticket_number := 'PGD-' || to_char(now(), 'YYYYMMDD') || '-' ||
      upper(substr(replace(new.id::text, '-', ''), 1, 6));
  END IF;
  RETURN new;
END $$;

DROP TRIGGER IF EXISTS set_ticket_number_trigger ON public.complaints;
CREATE TRIGGER set_ticket_number_trigger
BEFORE INSERT ON public.complaints
FOR EACH ROW EXECUTE FUNCTION public.set_ticket_number();

CREATE OR REPLACE FUNCTION public.touch_updated_at() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  new.updated_at := now();
  RETURN new;
END $$;

DROP TRIGGER IF EXISTS touch_updated_at_trigger ON public.complaints;
CREATE TRIGGER touch_updated_at_trigger
BEFORE UPDATE ON public.complaints
FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE OR REPLACE FUNCTION public.log_status_change() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_old text;
  v_new text;
BEGIN
  IF TG_OP = 'INSERT' THEN
    v_old := NULL;
    v_new := new.status;
  ELSE
    v_old := old.status;
    v_new := new.status;
  END IF;

  IF TG_OP = 'INSERT' OR old.status IS DISTINCT FROM new.status THEN
    INSERT INTO public.complaint_status_histories (complaint_id, changed_by, old_status, new_status, note)
    VALUES (new.id, auth.uid(), v_old, v_new, '');
  END IF;
  RETURN new;
END $$;

DROP TRIGGER IF EXISTS log_status_change_trigger ON public.complaints;
CREATE TRIGGER log_status_change_trigger
AFTER INSERT ON public.complaints
FOR EACH ROW EXECUTE FUNCTION public.log_status_change();

DROP TRIGGER IF EXISTS log_status_change_update_trigger ON public.complaints;
CREATE TRIGGER log_status_change_update_trigger
AFTER UPDATE ON public.complaints
FOR EACH ROW EXECUTE FUNCTION public.log_status_change();

-- ============ RLS ============

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.complaints ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.responses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.complaint_status_histories ENABLE ROW LEVEL SECURITY;

-- users
DROP POLICY IF EXISTS "users_select_own_or_admin" ON public.users;
CREATE POLICY "users_select_own_or_admin" ON public.users
FOR SELECT TO authenticated
USING (auth.uid() = id OR public.is_admin());

DROP POLICY IF EXISTS "users_update_own" ON public.users;
CREATE POLICY "users_update_own" ON public.users
FOR UPDATE TO authenticated
USING (auth.uid() = id)
WITH CHECK (auth.uid() = id);

-- categories
DROP POLICY IF EXISTS "categories_select_all" ON public.categories;
CREATE POLICY "categories_select_all" ON public.categories
FOR SELECT TO authenticated
USING (true);

DROP POLICY IF EXISTS "categories_admin_insert" ON public.categories;
CREATE POLICY "categories_admin_insert" ON public.categories
FOR INSERT TO authenticated
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "categories_admin_update" ON public.categories;
CREATE POLICY "categories_admin_update" ON public.categories
FOR UPDATE TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "categories_admin_delete" ON public.categories;
CREATE POLICY "categories_admin_delete" ON public.categories
FOR DELETE TO authenticated
USING (public.is_admin());

-- complaints
DROP POLICY IF EXISTS "complaints_select_own_or_admin" ON public.complaints;
CREATE POLICY "complaints_select_own_or_admin" ON public.complaints
FOR SELECT TO authenticated
USING (user_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "complaints_insert_own" ON public.complaints;
CREATE POLICY "complaints_insert_own" ON public.complaints
FOR INSERT TO authenticated
WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "complaints_admin_update" ON public.complaints;
CREATE POLICY "complaints_admin_update" ON public.complaints
FOR UPDATE TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

-- responses
DROP POLICY IF EXISTS "responses_select_own_or_admin" ON public.responses;
CREATE POLICY "responses_select_own_or_admin" ON public.responses
FOR SELECT TO authenticated
USING (
  public.is_admin()
  OR EXISTS (SELECT 1 FROM public.complaints c WHERE c.id = responses.complaint_id AND c.user_id = auth.uid())
);

DROP POLICY IF EXISTS "responses_admin_insert" ON public.responses;
CREATE POLICY "responses_admin_insert" ON public.responses
FOR INSERT TO authenticated
WITH CHECK (public.is_admin());

-- complaint_status_histories
DROP POLICY IF EXISTS "histories_select_own_or_admin" ON public.complaint_status_histories;
CREATE POLICY "histories_select_own_or_admin" ON public.complaint_status_histories
FOR SELECT TO authenticated
USING (
  public.is_admin()
  OR EXISTS (SELECT 1 FROM public.complaints c WHERE c.id = complaint_status_histories.complaint_id AND c.user_id = auth.uid())
);

-- ============ GRANTS ============

GRANT SELECT ON public.users TO authenticated;
GRANT UPDATE (full_name, phone, address) ON public.users TO authenticated;

GRANT SELECT ON public.categories TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.categories TO authenticated;

GRANT SELECT, INSERT ON public.complaints TO authenticated;
GRANT UPDATE ON public.complaints TO authenticated;

GRANT SELECT, INSERT ON public.responses TO authenticated;

GRANT SELECT ON public.complaint_status_histories TO authenticated;

REVOKE EXECUTE ON FUNCTION public.is_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;

-- ============ STORAGE ============

INSERT INTO storage.buckets (id, name, public)
VALUES ('complaint-photos', 'complaint-photos', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "complaint_photos_upload_own_folder" ON storage.objects;
CREATE POLICY "complaint_photos_upload_own_folder" ON storage.objects
FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'complaint-photos' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "complaint_photos_public_read" ON storage.objects;
CREATE POLICY "complaint_photos_public_read" ON storage.objects
FOR SELECT TO anon, authenticated
USING (bucket_id = 'complaint-photos');
