# Project memory

## Product intent & audience

- Sistem Informasi Pengaduan Warga Perumahan — web complaint management for housing residents to report facility/infrastructure issues to the developer.
- Two roles: Admin (developer staff) and User (resident/warga). Residents self-register; admin accounts cannot be created via public registration.
- Full ticket lifecycle: resident submits → admin processes/updates/responds → resident tracks. Reports with date filters and PDF/Excel export for admins.

## Brand personality & voice

- Professional, trustworthy SaaS feel suited to a property developer's official channel.
- Indonesian-language UI; formal yet approachable tone (greeting on resident dashboard).

## Visual design & UX direction

- Palette: navy blue primary, white, light gray, blue accents. Modern fonts (Inter/Poppins style).
- SaaS-style sidebar navigation per role; consistent layout between admin and resident dashboards.
- Dashboard stat cards, modern data tables, consistent Lucide iconography.
- Responsive across desktop, tablet, smartphone.
- UX patterns: empty states for no data, loading states, toast/notification on successful actions (complaint created, status updated), form validation on all inputs.
- Status color coding: Menunggu / Diproses / Selesai / Ditolak.

## Decisions, constraints & rationale

- Stack: Vite + React + Tailwind CSS; Supabase for Auth, PostgreSQL DB, and Storage (evidence photos).
- `@/` path alias for imports (per `.bolt/prompt`); Lucide React only for icons.
- Database schema: users, categories, complaints, responses, complaint_status_histories with FK relations; responses linked to complaint + admin.
- Auto-generated ticket number format `PGD-YYYYMMDD-XXXXXX`; initial status "Menunggu".
- RLS enforced on all tables — residents only see own complaints; status changes logged in history via DB triggers; internal trigger functions locked from direct calls (security hardening done).
- Export implemented via PDF library + CSV for Excel.
- Admin seed account exists: `admin@perumahan.id` / `admin123456`.
- Build verified clean; all real data from DB, no dummy data for core features.

## Open questions & assumptions

- Single housing complex assumed; no per-complex/cluster scoping yet.
- Supabase project config (URL/keys) assumed set up by user for deployment.
- Admin account creation flow beyond the seeded account is undefined.
- Notification only in-app; email/SMS notifications not yet considered.
- Language of export filenames/content and future i18n needs unconfirmed.