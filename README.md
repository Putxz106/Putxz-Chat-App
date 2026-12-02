# Putxz Private v4.0 — Vercel + Supabase

Private messenger yang berjalan tanpa VPS/Pterodactyl. Frontend dan API serverless berjalan di Vercel; Auth, PostgreSQL, Storage, dan Realtime berada di Supabase.

## Isi fitur

- Login username/password tanpa registrasi publik.
- Owner panel membuat akun melalui Vercel Function yang memeriksa `profiles.is_owner`.
- Pencarian profil publik berdasarkan username/nama.
- Permintaan teman, Add Back, terima/tolak, dan hapus teman.
- Chat satu lawan satu hanya untuk teman yang sudah accepted.
- Realtime message updates, typing indicator, read receipt.
- Reply dengan swipe ke kanan, edit/hapus pesan milik sendiri, reaksi emoji dengan tekan lama/context menu.
- Upload foto/video dengan caption, dokumen, dan voice note.
- Stiker buatan sendiri dari foto dan impor paket Telegram statis (WebP/PNG).
- Status foto/video/teks yang tidak ditampilkan setelah 24 jam.
- Riwayat voice/video call dan WebRTC signaling melalui tabel Supabase Realtime.
- Pengaturan profil, avatar, bio, online, last seen, dan privasi status. Presence memakai heartbeat + online_until, sehingga status offline saat halaman disembunyikan dan otomatis kedaluwarsa jika browser ditutup mendadak.
- 12 desain UI yang mengubah material/bentuk komponen, plus light/dark mode.
- PWA: bisa ditambahkan ke Home Screen dari Chrome.

## Arsitektur

- Vercel: static frontend `public/` dan serverless API `api/`.
- Supabase Auth: autentikasi user.
- Supabase Database: profil, teman, chat, reaksi, status, panggilan, stiker.
- Supabase Storage: avatar, media chat, status, dan stiker.
- Supabase Realtime: perubahan pesan, permintaan teman, panggilan, dan typing.

Tidak ada `server.js`, Express, Socket.IO server, atau kebutuhan VPS pada versi ini.

---

# Setup dari HP

## A. Buat project Supabase

1. Buka https://supabase.com/dashboard.
2. Buat Organization jika belum ada.
3. Buat project baru, misalnya `Putxz-Chat-App`.
4. Pilih Free plan. Simpan password database secara pribadi.
5. Tunggu status project menjadi **Healthy**.

## B. Jalankan SQL schema

1. Buka project Supabase.
2. Cari **SQL Editor** di menu dashboard.
3. Buat **New query**.
4. Buka file `supabase/schema.sql` dari ZIP ini.
5. Salin seluruh isinya ke SQL Editor.
6. Tekan **Run** satu kali.
7. Pastikan hasil query selesai tanpa pesan error.

Schema ini membuat tabel, trigger profil, fungsi pertemanan, kebijakan RLS, bucket Storage, dan publikasi Realtime. Jangan jalankan berulang kali jika eksekusi pertama sudah berhasil; beberapa kebijakan sengaja dibuat untuk instalasi satu kali.

## C. Buat akun owner pertama

Aplikasi tidak menyediakan pendaftaran publik. Owner pertama dibuat sekali lewat dashboard Supabase:

1. Buka **Authentication → Users**.
2. Tekan **Add user**.
3. Email: `putxz@users.putxz.app`.
4. Masukkan password kuat yang akan dipakai untuk login.
5. Aktifkan **Auto Confirm User** jika pilihan ini tersedia.
6. Buat user.
7. Buka **SQL Editor**, jalankan query berikut:

```sql
update public.profiles
set is_owner = true
where id = (
  select id from auth.users
  where email = 'putxz@users.putxz.app'
);
```

8. Periksa bahwa query mengubah 1 baris.
9. Buka **Authentication → Settings / User Signups** dan matikan **Allow new users to sign up**. Menu wording dapat sedikit berbeda.

Login di aplikasi menggunakan:
- Username: `putxz`
- Password: password yang dibuat pada langkah C.

Akun baru berikutnya dibuat dari Settings → Owner panel di aplikasi. Endpoint owner memvalidasi token login dan `is_owner` di database sebelum membuat user.

## D. Ambil Supabase API values

1. Di project Supabase buka **Project Settings → API Keys**.
2. Salin **Project URL**.
3. Salin **Publishable key** (awalnya biasanya `sb_publishable_`).
4. Salin **Secret key** (awalnya biasanya `sb_secret_`). Secret key hanya untuk Vercel server-side API.

Jangan gunakan Secret key sebagai Publishable key. Jangan kirim Secret key ke browser, GitHub, screenshot, atau chat.

## E. Buat GitHub repository dan upload source

1. Buka https://github.com dan login.
2. Buat repository baru bernama `putxz-private`.
3. Pilih **Private**.
4. Ekstrak ZIP di HP menggunakan ZArchiver.
5. Upload isi folder project ke root repository. Struktur root harus seperti ini:

```text
api/
  config.js
  create-user.js
  import-telegram-stickers.js
public/
  index.html
  app.js
  styles.css
  manifest.webmanifest
  icon.svg
supabase/
  schema.sql
package.json
vercel.json
.gitignore
README.md
```

6. Jangan upload `.env`, `node_modules`, database lokal, token bot, password, atau file cadangan. `.env.example` hanya template placeholder dan tidak dibutuhkan untuk deploy.
7. Tekan **Commit changes**.

## F. Deploy dari Vercel

1. Buka https://vercel.com dan login dengan GitHub.
2. Tekan **Add New → Project**.
3. Import repository `putxz-private`.
4. Framework Preset: **Other**.
5. Root Directory: `./`.
6. Build Command: kosongkan.
7. Output Directory: `public`.
8. Jangan mengubah Root Directory ke folder `public`; API harus tetap berada di root `api/`.
9. Vercel akan menginstal dependency dari `package.json` dan mendeteksi folder `api/` sebagai serverless functions.
10. Sebelum/ setelah deploy, buka **Project → Settings → Environment Variables** dan tambahkan:

| Name | Value |
|---|---|
| `SUPABASE_URL` | Project URL dari Supabase |
| `SUPABASE_PUBLISHABLE_KEY` | Publishable key Supabase |
| `SUPABASE_SECRET_KEY` | Secret key Supabase |
| `TELEGRAM_BOT_TOKEN` | Opsional; hanya jika ingin impor paket Telegram |

Pilih environment **Production**. Tambahkan Preview/Development juga bila memang dipakai.

11. Tekan Save, lalu lakukan **Redeploy** agar environment variables diterapkan.
12. Buka URL `https://nama-project.vercel.app`.
13. Tes endpoint konfigurasi `https://nama-project.vercel.app/api/config`. Jika berhasil, akan muncul JSON berisi URL dan publishable key (bukan secret key).

## G. Telegram sticker import (opsional)

1. Buat bot lewat BotFather dan simpan tokennya secara pribadi.
2. Masukkan token sebagai `TELEGRAM_BOT_TOKEN` di Vercel Environment Variables.
3. Redeploy.
4. Login ke Putxz Private, buka Stiker → Impor Telegram.
5. Masukkan link `https://t.me/addstickers/NamaPaket`.

Hanya stiker statis PNG/WebP yang diimpor. Animated/video sticker tidak termasuk. Jika token pernah terlihat di screenshot/chat publik, revoke dari BotFather lalu pakai token baru.

---

# Cara menggunakan

- Login menggunakan username dan password yang dibuat owner.
- Cari pengguna dari kolom search; lihat profil publik.
- Tekan Tambah Teman. Penerima dapat menerima permintaan atau melakukan Add Back.
- Chat, status teman, voice call, dan video call hanya tersedia setelah status pertemanan accepted.
- Tekan lama pesan untuk emoji/reply/edit/hapus. Di perangkat sentuh, geser pesan ke kanan untuk reply.
- Pilih foto/video untuk mengirim dengan caption. Tombol dokumen untuk lampiran lain.
- Tekan ikon mic/VN untuk merekam; browser akan meminta izin mikrofon.
- Buat status dari tab Status. Status tidak ditampilkan lagi sesudah `expires_at` (24 jam).
- Pengaturan menyediakan avatar, nama, bio, tema, dark mode, dan privasi.

## Catatan teknis dan batasan yang perlu diketahui

1. **Call/VC:** halaman Vercel menggunakan HTTPS sehingga browser dapat meminta izin kamera/mikrofon. WebRTC memakai STUN publik. Beberapa jaringan seluler/NAT ketat tetap membutuhkan TURN relay; proyek ini tidak menyertakan server TURN berbayar atau menjamin panggilan berhasil di setiap jaringan.
2. **Panggilan masuk:** penerima harus sedang membuka aplikasi/browser agar menerima event Realtime. Push notification saat aplikasi benar-benar ditutup belum disertakan.
3. **Enkripsi:** transport HTTPS dan aturan RLS melindungi akses jaringan/data. Pesan tidak menggunakan end-to-end encryption; pemilik project/database tetap dapat mengakses data yang tersimpan.
4. **File:** bucket chat/status privat dan signed URL digunakan. Avatar dan sticker bucket bersifat publik agar foto profil/stiker dapat ditampilkan; jangan unggah foto sensitif sebagai avatar/stiker.
5. **Status 24 jam:** aplikasi menyaring status berdasarkan waktu kedaluwarsa; file lama di Storage dapat tetap tersimpan sampai dibersihkan secara terpisah. Penghapusan otomatis objek Storage tidak diatur oleh versi ini.
6. **Quota:** paket gratis Supabase/Vercel memiliki batas penggunaan, bandwidth, storage, dan eksekusi. Pantau Usage di dashboard.
7. **PWA:** aplikasi bisa ditambahkan ke Home Screen, tetapi ZIP ini tidak menyertakan APK Android native yang sudah dikompilasi.
8. Jalankan SQL setup sebelum deploy dan isi semua Environment Variables. Tanpa itu aplikasi tidak bisa login atau menyimpan data.

## Keamanan

- Jangan pernah commit `.env`.
- Jangan masukkan `SUPABASE_SECRET_KEY` atau token Telegram ke file frontend (`public/`).
- `SUPABASE_PUBLISHABLE_KEY` boleh dipakai browser; data tetap harus dilindungi RLS.
- Jangan menonaktifkan RLS pada tabel pribadi.
- Gunakan password berbeda dan kuat untuk akun owner.
- Aktifkan GitHub repository Private, tetapi tetap anggap semua file yang di-commit sebagai data yang mungkin dilihat collaborator.


## Putxz Music (baru)

Dashboard musik memakai tampilan mandiri tanpa bottom navigation chat. Pemutar HTML audio tetap hidup saat pengguna pindah kembali ke dashboard chat atau meminimalkan aplikasi; audio berhenti saat WebView/aplikasi benar-benar ditutup. File audio lokal disimpan di IndexedDB, bukan localStorage.

### Menghubungkan InnerTubeX dari Metrolist

InnerTubeX bukan REST API siap panggil dari JavaScript. Repositori resminya adalah library Kotlin Multiplatform dan dokumentasinya menunjukkan pemasangan melalui dependency Gradle/JitPack. Karena itu, pencarian/streaming online membutuhkan layanan Kotlin/JVM terpisah yang memakai InnerTubeX. Vercel Function `/api/music` di project ini menjadi proxy ke layanan tersebut.

Isi `METROLIST_API_URL` di Vercel dengan URL backend Kotlin/JVM milik sendiri. Bridge tersebut perlu menyediakan:

- `GET /search?q=kata-kunci` → JSON `{ "items": [{ "id": "...", "title": "...", "artist": "...", "thumbnail": "https://...", "duration": "..." }] }`
- `GET /stream?id=ID_LAGU` → JSON `{ "audioUrl": "https://..." }` dengan URL audio yang dapat diputar oleh browser. Bila stream memerlukan header/range khusus, bridge harus mem-proxy audio tersebut dan mengembalikan URL yang dapat diakses browser.

Contoh dependency InnerTubeX dan penggunaan dasar tersedia di https://github.com/MetrolistGroup/innertubex. Project web ini tidak mengklaim bahwa backend Kotlin sudah ikut ter-deploy di Vercel. Sampai bridge disediakan, dashboard tetap bisa memutar file audio yang diimpor dari perangkat.

### Batas notifikasi Android

File suara kustom kini disimpan dengan IndexedDB dan dapat dipratinjau/diputar saat aplikasi sedang aktif. PWA tidak dapat mengganti suara channel notifikasi Android yang telah dibuat oleh OS; agar suara kustom muncul ketika aplikasi tertutup atau berada di latar, APK harus menyediakan plugin Android native yang membuat notification channel dengan URI suara. Balasan teks langsung pada notifikasi juga memerlukan Android RemoteInput native. Web Push/PWA di project ini hanya menyediakan tombol untuk membuka chat dan menandai dibaca.
