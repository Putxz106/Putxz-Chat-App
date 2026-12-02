# Setup singkat Putxz Private v4.0

1. Supabase: buat project.
2. Supabase SQL Editor: jalankan seluruh `supabase/schema.sql` sekali.
3. Supabase Authentication > Users: Add user `putxz@users.putxz.app`, auto-confirm, set password.
4. SQL Editor: `update public.profiles set is_owner=true where id=(select id from auth.users where email='putxz@users.putxz.app');`
5. Matikan public signups di Auth settings.
6. Supabase Settings > API Keys: salin Project URL, Publishable key, Secret key.
7. GitHub: buat private repository `putxz-private`, upload folder `api`, `public`, `supabase`, `package.json`, `vercel.json`, `.gitignore`, README. Jangan upload `.env`, `node_modules`, database, atau file backup. `.env.example` berisi placeholder saja dan opsional.
8. Vercel: import repository, Framework Other, Root `./`, Build Command kosong, Output Directory `public`.
9. Vercel Settings > Environment Variables: isi `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`; `TELEGRAM_BOT_TOKEN` opsional.
10. Redeploy. Pilih tipe **Secret** untuk `SUPABASE_SECRET_KEY` dan `TELEGRAM_BOT_TOKEN`; pilih **Config** untuk URL dan Publishable Key. Buka URL `.vercel.app`, login sebagai `putxz`.

Lihat README.md untuk penjelasan lengkap dan batasan fitur.


## Musik online
Dashboard dan pemutar file lokal sudah tersedia. Pencarian/streaming online memerlukan backend Kotlin/JVM terpisah berbasis InnerTubeX; atur `METROLIST_API_URL` di Vercel setelah backend tersebut dibuat dan dijalankan. Lihat bagian Putxz Music di README.
