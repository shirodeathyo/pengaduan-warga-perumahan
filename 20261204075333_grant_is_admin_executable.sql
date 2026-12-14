/*
# Perbaikan login: kembalikan EXECUTE is_admin() untuk authenticated

1. Problem
- Fungsi public.is_admin() dipakai di ekspresi policy RLS. Saat policy dievaluasi,
  Postgres tetap memeriksa hak EXECUTE atas fungsi tersebut sebagai role yang
  menjalankan query. Karena migrasi hardening mencabut EXECUTE dari authenticated,
  setiap SELECT pada users/complaints oleh pengguna yang sudah login gagal dengan
  "permission denied for function is_admin" — sehingga profil tidak termuat dan
  aplikasi tampak tidak bisa masuk.

2. Security changes
- GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated.
  Aman: fungsi hanya mengembalikan boolean apakah pemanggil adalah admin,
  tidak membocorkan data apa pun. Tetap dicabut dari PUBLIC dan anon.
*/

GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;
