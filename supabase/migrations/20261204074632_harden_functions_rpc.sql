/*
# Hardening: kunci fungsi internal dari akses RPC publik

1. Security changes
- Set search_path tetap pada `touch_updated_at` (pintu linter 0011).
- Cabut (REVOKE) EXECUTE dari PUBLIC, anon, dan authenticated pada fungsi
  internal yang hanya dipakai trigger: handle_new_user, log_status_change,
  set_ticket_number, touch_updated_at — sehingga tidak bisa dipanggil lewat
  REST RPC. is_admin dicabut dari authenticated juga (hanya dipakai policy).
2. Notes
- Trigger tetap berfungsi normal karena trigger dijalankan sebagai pemilik
  fungsi, tidak lewat grant EXECUTE.
*/

ALTER FUNCTION public.touch_updated_at() SET search_path = public;

REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.log_status_change() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.set_ticket_number() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.touch_updated_at() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.is_admin() FROM PUBLIC, anon, authenticated;
