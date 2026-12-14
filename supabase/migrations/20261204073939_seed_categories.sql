/*
# Seed kategori pengaduan + riwayat status awal

1. Data
- Insert 7 kategori pengaduan (dengan ON CONFLICT agar idempotent):
  Infrastruktur dan Jalan, Saluran Air dan Drainase, Kebersihan Lingkungan,
  Keamanan Perumahan, Fasilitas Umum, Kerusakan Bangunan, Lainnya.
2. Security
- Tidak ada perubahan RLS.
*/

INSERT INTO public.categories (name, description) VALUES
  ('Infrastruktur dan Jalan', 'Jalan retak, berlubang, atau rusak'),
  ('Saluran Air dan Drainase', 'Saluran air tersumbat, banjir, atau drainase bermasalah'),
  ('Kebersihan Lingkungan', 'Sampah menumpuk atau lingkungan kotor'),
  ('Keamanan Perumahan', 'Mencurigakan, pencurian, atau masalah keamanan'),
  ('Fasilitas Umum', 'Taman, playground, atau fasilitas umum rusak'),
  ('Kerusakan Bangunan', 'Kerusakan pada bagian bangunan rumah'),
  ('Lainnya', 'Pengaduan di luar kategori lainnya')
ON CONFLICT (name) DO NOTHING;
