window.__KB_FALLBACK__ = {
  "metadata": {
    "nama_sistem": "Sistem Pakar Triage Kerentanan dan Mitigasi Keamanan Portal Web Pemerintah Daerah Berbasis OWASP",
    "versi": "1.0.0",
    "konteks": "Alat skrining mandiri (self-assessment / pre-audit) untuk pencegahan defacement dan penyisipan konten ilegal pada portal layanan publik dan pendidikan lingkup pemerintah daerah.",
    "penyusun_kb": "Elfandy (Track A - Knowledge Engineer & Analisis Domain)",
    "disclaimer": "Sistem ini merupakan prototipe skrining awal (self-assessment) berbasis standar OWASP dan bukan pengganti audit keamanan profesional (penetration testing) atau penanganan resmi tim CSIRT/Diskominfo.",
    "mode_role": [
      "developer",
      "non_developer"
    ],
    "catatan_ui": "Opsi 'Tidak Tahu' pada Mode Non-Developer ditiadakan sesuai kesepakatan tim; seluruh fakta dirancang teramati pada level operasional dan kompatibel dengan skala keyakinan CF 4-level maupun input biner Ya/Tidak."
  },
  "skala_keyakinan": [
    {
      "kode": "S0",
      "label_dev": "Tidak (0.0)",
      "label_non_dev": "Tidak",
      "nilai": 0.0
    },
    {
      "kode": "S1",
      "label_dev": "Kurang Yakin (0.4)",
      "label_non_dev": "Kurang Yakin",
      "nilai": 0.4
    },
    {
      "kode": "S2",
      "label_dev": "Yakin (0.7)",
      "label_non_dev": "Yakin",
      "nilai": 0.7
    },
    {
      "kode": "S3",
      "label_dev": "Sangat Yakin (1.0)",
      "label_non_dev": "Sangat Yakin",
      "nilai": 1.0
    }
  ],
  "fakta": [
    {
      "id_fakta": "F01",
      "nama": "Fitur unggah berkas tersedia",
      "kategori": "Unggah Berkas",
      "pertanyaan_dev": "Apakah portal menyediakan endpoint/formulir unggah berkas (file upload) bagi pengguna publik, pendaftar layanan, atau editor konten?",
      "pertanyaan_non_dev": "Apakah portal web memiliki fitur untuk mengunggah berkas, foto, atau dokumen (baik dari pengunjung umum maupun dari staf/editor berita)?",
      "why": "Fitur unggah berkas merupakan salah satu pintu masuk paling umum untuk penyisipan skrip berbahaya (web shell) yang berujung pada peretasan tampilan (defacement) atau halaman judi online."
    },
    {
      "id_fakta": "F02",
      "nama": "Validasi ekstensi/tipe berkas belum ketat",
      "kategori": "Unggah Berkas",
      "pertanyaan_dev": "Apakah mekanisme unggah belum menerapkan allowlist ekstensi dan validasi tipe berkas (MIME/magic bytes) secara ketat sehingga format skrip atau arsip (.php, .phtml, .html, .zip) berpotensi lolos?",
      "pertanyaan_non_dev": "Apakah formulir unggah masih memungkinkan pengguna mengunggah berkas selain format dokumen/gambar standar (misalnya file .php, .html, .zip, atau format bebas tanpa penolakan otomatis)?",
      "why": "Tanpa pembatasan ketat terhadap jenis berkas yang boleh diunggah (allowlist), penyerang dapat menyelipkan file skrip server untuk mengambil alih kendali portal."
    },
    {
      "id_fakta": "F03",
      "nama": "Berkas unggahan dapat diakses langsung melalui URL publik",
      "kategori": "Unggah Berkas",
      "pertanyaan_dev": "Apakah berkas hasil unggahan disimpan di dalam web root publik (mis. /uploads/ atau /wp-content/uploads/) dan dapat diakses langsung melalui URL tanpa pembatasan eksekusi skrip?",
      "pertanyaan_non_dev": "Apakah berkas/dokumen yang diunggah ke portal bisa langsung dibuka di browser lewat alamat tautan langsung (misalnya namasitus.go.id/uploads/namafile)?",
      "why": "Jika berkas unggahan tersimpan di folder yang dapat diakses langsung melalui browser dan server mengizinkan eksekusi, skrip berbahaya yang terunggah dapat langsung dijalankan oleh penyerang."
    },
    {
      "id_fakta": "F04",
      "nama": "Indikasi berkas asing atau perubahan halaman tak resmi",
      "kategori": "Unggah Berkas",
      "pertanyaan_dev": "Apakah ditemukan berkas skrip tidak dikenal (mis. file .php acak di direktori unggahan/root) atau perubahan halaman/redirect ke situs ilegal yang bukan berasal dari deployment resmi?",
      "pertanyaan_non_dev": "Apakah pernah ditemukan berkas aneh di folder situs, halaman portal tiba-tiba berubah tampilan, atau muncul tautan/halaman promosi ilegal (seperti judi online) tanpa pernah diunggah admin?",
      "why": "Keberadaan berkas tidak dikenal atau perubahan halaman tanpa izin adalah indikator kuat bahwa celah unggah atau akses server sudah dimanfaatkan untuk menanam web shell."
    },
    {
      "id_fakta": "F05",
      "nama": "Panel admin terbuka ke internet publik dengan URL standar",
      "kategori": "Autentikasi Admin",
      "pertanyaan_dev": "Apakah halaman autentikasi admin/CMS (mis. /wp-admin, /administrator, /admin, /login) terekspos langsung ke internet publik tanpa pembatasan jaringan (VPN/IP allowlist)?",
      "pertanyaan_non_dev": "Apakah halaman masuk (login) admin portal bisa dibuka langsung dari internet umum oleh siapa saja lewat alamat standar (seperti /admin atau /wp-admin) tanpa harus terhubung ke jaringan kantor/VPN?",
      "why": "Panel admin yang terbuka luas ke publik dengan alamat standar memudahkan bot otomatis melakukan serangan tebak sandi (brute-force) dan eksploitasi login."
    },
    {
      "id_fakta": "F06",
      "nama": "Login admin belum menerapkan MFA/OTP",
      "kategori": "Autentikasi Admin",
      "pertanyaan_dev": "Apakah login akun administrator/editor portal hanya mengandalkan single-factor authentication (username & password) tanpa Multi-Factor Authentication (MFA/TOTP)?",
      "pertanyaan_non_dev": "Apakah untuk masuk ke halaman admin cukup memakai username dan password biasa saja, tanpa kode verifikasi tambahan (seperti kode OTP dari aplikasi autentikator atau email/SMS)?",
      "why": "Tanpa verifikasi dua langkah (MFA), kebocoran satu kata sandi saja sudah cukup bagi penyerang untuk langsung masuk penuh ke dashboard admin portal."
    },
    {
      "id_fakta": "F07",
      "nama": "Kredensial admin lemah, dipakai bersama, atau tanpa pembatasan gagal login",
      "kategori": "Autentikasi Admin",
      "pertanyaan_dev": "Apakah akun admin masih menggunakan kredensial lemah/bawaan, dibagikan lintas operator (shared credentials), atau endpoint login belum menerapkan rate limiting/account lockout?",
      "pertanyaan_non_dev": "Apakah akun admin masih memakai kata sandi yang mudah ditebak/bawaan, dipakai bersama-sama oleh beberapa staf, atau halaman login tetap bisa dicoba salah berkali-kali tanpa terkunci otomatis?",
      "why": "Kata sandi lemah, akun bersama tanpa jejak individu, serta tidak adanya pembatasan percobaan gagal login membuka peluang besar pengambilalihan akun melalui brute-force maupun kebocoran kredensial."
    },
    {
      "id_fakta": "F08",
      "nama": "Terdapat formulir input, pencarian, atau parameter URL dinamis",
      "kategori": "Validasi Input",
      "pertanyaan_dev": "Apakah portal memiliki fitur pencarian, formulir interaksi publik (pengaduan/komentar/pendaftaran), atau endpoint berbasis parameter URL (mis. ?id=12) yang memproses data ke basis data?",
      "pertanyaan_non_dev": "Apakah portal memiliki kotak pencarian, formulir pengaduan/komentar/layanan publik, atau alamat halaman yang memakai angka/parameter di ujung tautannya (misalnya ?id=12)?",
      "why": "Setiap titik masukan (input) dari pengguna yang diproses server merupakan permukaan serangan potensial untuk injeksi SQL maupun penyisipan skrip berbahaya (XSS)."
    },
    {
      "id_fakta": "F09",
      "nama": "Input karakter khusus memicu galat database atau merender skrip",
      "kategori": "Validasi Input",
      "pertanyaan_dev": "Apakah pengujian masukan karakter khusus (seperti tanda kutip tunggal ' atau tag HTML <script>) pada pencarian/formulir/parameter URL memicu pesan galat SQL/database atau dirender mentah di halaman?",
      "pertanyaan_non_dev": "Apakah saat mencoba mengetik karakter khusus (seperti tanda petik ' atau kode <script>) di kotak pencarian/formulir/tautan portal muncul pesan error database atau teks aneh/pop-up di layar?",
      "why": "Munculnya pesan galat database atau tereksekusinya tag HTML saat diberi karakter khusus menunjukkan bahwa masukan pengguna belum divalidasi, diparameterisasi, atau di-encode dengan aman."
    },
    {
      "id_fakta": "F10",
      "nama": "Konten atau tautan kiriman publik tayang tanpa moderasi dan penyaringan",
      "kategori": "Validasi Input",
      "pertanyaan_dev": "Apakah input teks/HTML dari pengguna (komentar, pengaduan publik, forum, atau kiriman artikel) langsung disimpan dan ditampilkan ke pengunjung lain tanpa sanitasi HTML dan alur moderasi?",
      "pertanyaan_non_dev": "Apakah komentar, pengaduan, atau tulisan yang dikirim lewat formulir portal bisa langsung muncul di halaman situs tanpa diperiksa dulu oleh admin dan masih bisa memuat tautan/kode bebas?",
      "why": "Konten pengguna yang langsung tayang tanpa penyaringan dan moderasi sering dimanfaatkan untuk penyisipan tautan spam/judi online (SEO poisoning) maupun serangan Stored XSS."
    },
    {
      "id_fakta": "F11",
      "nama": "CMS, framework, atau plugin pihak ketiga tidak diperbarui lebih dari 6 bulan",
      "kategori": "Pemeliharaan & Konfigurasi",
      "pertanyaan_dev": "Apakah portal menggunakan CMS/framework (mis. WordPress, Joomla, OJS, Laravel lawas) atau plugin/tema pihak ketiga (termasuk versi nulled/tidak resmi) yang tidak menerima pembaruan keamanan lebih dari 6 bulan?",
      "pertanyaan_non_dev": "Apakah mesin situs (CMS seperti WordPress/Joomla/OJS) atau tambahan fitur/tema di dalam portal sudah lebih dari 6 bulan tidak pernah diperbarui (update), atau pernah memakai tema/plugin gratisan dari sumber tidak resmi?",
      "why": "Mayoritas peretasan massal pada portal instansi memanfaatkan celah keamanan publik (CVE) pada versi CMS, tema, atau plugin usang yang tidak segera ditambal."
    },
    {
      "id_fakta": "F12",
      "nama": "Directory listing, berkas konfigurasi, atau pesan galat teknis terbuka",
      "kategori": "Pemeliharaan & Konfigurasi",
      "pertanyaan_dev": "Apakah server mengekspos directory listing, berkas sensitif/backup (.env, .git, .sql, phpinfo.php), atau mode debug/stack trace rinci di lingkungan produksi?",
      "pertanyaan_non_dev": "Apakah daftar isi folder situs, berkas cadangan/konfigurasi (misalnya .env atau .sql), atau pesan error teknis panjang (menampilkan nama folder/baris kode server) pernah terlihat terbuka saat diakses lewat browser?",
      "why": "Kesalahan konfigurasi server yang menampilkan isi folder, berkas konfigurasi, atau rincian error memberi informasi sensitif (seperti kredensial database dan struktur server) kepada penyerang."
    },
    {
      "id_fakta": "F13",
      "nama": "HTTPS penuh, pencadangan rutin, atau pemantauan integritas belum berjalan",
      "kategori": "Pemeliharaan & Konfigurasi",
      "pertanyaan_dev": "Apakah portal belum memaksa HTTPS secara menyeluruh (HSTS/valid TLS), atau tidak memiliki prosedur backup berkala teruji serta pemantauan integritas berkas/konten (file integrity monitoring)?",
      "pertanyaan_non_dev": "Apakah portal belum selalu memakai gembok aman (HTTPS) di semua halaman, atau belum ada jadwal pencadangan (backup) rutin serta pengecekan berkala untuk mendeteksi perubahan halaman tidak resmi?",
      "why": "Tanpa enkripsi HTTPS penuh, pencadangan rutin, dan pemantauan perubahan halaman, penyisipan konten ilegal sulit terdeteksi dini dan pemulihan situs saat insiden menjadi lambat."
    },
    {
      "id_fakta": "F14",
      "nama": "Tautan data/dokumen memakai nomor urut/ID langsung di URL",
      "kategori": "Kontrol Akses",
      "pertanyaan_dev": "Apakah endpoint tampilan atau pengubahan data/dokumen menggunakan referensi objek langsung yang mudah ditebak di URL atau parameter (mis. /dokumen?id=101 atau /api/user/45)?",
      "pertanyaan_non_dev": "Apakah alamat tautan untuk membuka data/dokumen layanan atau profil pengguna menampilkan nomor urut langsung di alamat webnya (misalnya /layanan?id=101)?",
      "why": "Penggunaan nomor urut langsung di alamat web memudahkan pengujian manipulasi tautan (IDOR) apabila server tidak memeriksa hak kepemilikan data pada setiap permintaan."
    },
    {
      "id_fakta": "F15",
      "nama": "Manipulasi URL/ID membuka akses ke data atau menu pihak lain",
      "kategori": "Kontrol Akses",
      "pertanyaan_dev": "Apakah mengubah nilai ID pada URL/parameter atau mengakses langsung URL fungsi admin tanpa sesi yang berwenang tetap mengembalikan data atau memungkinkan modifikasi konten milik pengguna/unit lain?",
      "pertanyaan_non_dev": "Apakah ketika angka nomor di ujung alamat web diubah (misalnya dari id=101 menjadi id=102) atau tautan menu admin dibuka langsung tanpa hak akses, data atau halaman milik orang/bagian lain tetap bisa terbuka atau diubah?",
      "why": "Kegagalan server memverifikasi hak akses pada tingkat objek dan fungsi (Broken Access Control) memungkinkan kebocoran data warga maupun pengubahan konten portal tanpa izin sah."
    },
    {
      "id_fakta": "F16",
      "nama": "Tidak ada pemisahan peran akun (least privilege)",
      "kategori": "Kontrol Akses",
      "pertanyaan_dev": "Apakah seluruh pengelola portal menggunakan peran super-administrator yang sama tanpa penerapan Role-Based Access Control (RBAC) dan prinsip least privilege antara penulis konten, operator, dan admin sistem?",
      "pertanyaan_non_dev": "Apakah semua staf pengelola portal diberi hak akses penuh sebagai admin utama (bisa ubah tampilan, pasang plugin, dan hapus semua data), tanpa dibedakan antara staf penulis berita biasa dan admin teknis?",
      "why": "Jika semua staf memegang hak akses tertinggi, satu akun operator yang diretas langsung memberikan kendali penuh atas seluruh sistem portal."
    }
  ],
  "kesimpulan_antara": [
    {
      "id": "A01",
      "nama": "Permukaan Unggah Berkas Berisiko Tinggi",
      "deskripsi": "Mekanisme unggah berkas pada portal memiliki celah rancangan atau penyimpanan yang berpotensi disalahgunakan untuk menanam berkas berbahaya."
    },
    {
      "id": "A02",
      "nama": "Pertahanan Autentikasi Panel Admin Lemah",
      "deskripsi": "Mekanisme akses dan perlindungan akun administrator portal belum memenuhi praktik keamanan dasar sehingga rentan terhadap pengambilalihan akun."
    },
    {
      "id": "A03",
      "nama": "Kontrol Validasi Input dan Sanitasi Konten Lemah",
      "deskripsi": "Masukan pengguna melalui formulir, pencarian, atau parameter URL belum disaring dan di-encode dengan memadai sehingga rentan terhadap injeksi."
    },
    {
      "id": "A04",
      "nama": "Kebersihan Pemeliharaan dan Konfigurasi Server Buruk",
      "deskripsi": "Tata kelola pembaruan komponen, pengerasan konfigurasi server, dan kesiapan pemantauan portal berada pada kondisi rentan."
    }
  ],
  "kesimpulan_akhir": [
    {
      "id": "K01",
      "nama": "Risiko Penyisipan Web Shell dan Defacement via Unggah Berkas Tidak Terkontrol",
      "tingkat_risiko": "KRITIS",
      "referensi_owasp": "OWASP Top 10:2021 (A04: Insecure Design); OWASP ASVS v4.0.3 (V12.1–V12.2); OWASP File Upload Cheat Sheet",
      "deskripsi": "Portal memiliki kerentanan kritis pada fitur unggah berkas yang berpotensi dimanfaatkan penyerang untuk mengunggah web shell, mengubah tampilan situs (defacement), atau menanam halaman judi online.",
      "saran_dev": [
        "Terapkan validasi allowlist ekstensi dan pemeriksaan tipe berkas asli menggunakan magic bytes/MIME di sisi server (bukan hanya validasi client-side).",
        "Simpan berkas unggahan di luar web root atau pada object storage terpisah, ubah nama berkas secara acak (UUID), dan nonaktifkan hak eksekusi skrip (mis. php_flag engine off / disable CGI) pada direktori unggahan.",
        "Lakukan pemindaian integritas direktori web root dan hapus segera berkas skrip tidak dikenal bila ditemukan indikasi kompromi, lalu rotasi seluruh kredensial server/database."
      ],
      "saran_non_dev": [
        "Segera laporkan ke tim IT/Diskominfo atau pengelola web agar fitur unggah berkas dibatasi sementara hanya untuk format aman (PDF/JPG/PNG).",
        "Jika sudah terlihat halaman berubah atau muncul tautan/file asing (seperti judi online), segera informasikan ke Diskominfo/CSIRT daerah untuk menurunkan sementara halaman terdampak dan memeriksa folder unggahan.",
        "Jangan sekadar menghapus tampilan aneh di depan saja tanpa pemeriksaan tim teknis, karena skrip penyerang sering tertinggal di folder unggahan."
      ]
    },
    {
      "id": "K02",
      "nama": "Risiko Pengambilalihan Panel Admin via Autentikasi Lemah",
      "tingkat_risiko": "KRITIS",
      "referensi_owasp": "OWASP Top 10:2021 (A07: Identification and Authentication Failures); OWASP ASVS v4.0.3 (V2.1–V2.2, V2.8); OWASP Authentication Cheat Sheet",
      "deskripsi": "Panel administrator portal rentan diambil alih melalui serangan brute-force, credential stuffing, atau kebocoran akun bersama, yang berisiko langsung terhadap pengubahan konten resmi instansi.",
      "saran_dev": [
        "Aktifkan Multi-Factor Authentication (MFA/TOTP) wajib untuk seluruh akun admin dan editor, serta terapkan rate limiting dan account lockout pada endpoint login.",
        "Batasi akses halaman panel admin menggunakan VPN/IP allowlist internal instansi atau ubah eksposur jaringan agar tidak terbuka langsung ke publik.",
        "Hapus akun bersama (shared account), terapkan kebijakan kata sandi kuat (minimal 12 karakter, cek terhadap daftar sandi bocor), dan pisahkan hak akses berdasarkan peran (RBAC)."
      ],
      "saran_non_dev": [
        "Ganti segera kata sandi akun admin dengan kombinasi panjang yang unik dan hentikan kebiasaan memakai satu akun admin secara bersama-sama oleh banyak staf.",
        "Minta tim IT/Diskominfo mengaktifkan verifikasi dua langkah (kode OTP) saat login admin dan membatasi login admin hanya dari jaringan kantor atau VPN resmi.",
        "Buat akun terpisah per pegawai dengan hak akses secukupnya (staf berita cukup akses penulis/editor, bukan admin penuh)."
      ]
    },
    {
      "id": "K03",
      "nama": "Risiko Manipulasi Basis Data dan Sisipan Konten Ilegal via Injeksi (SQLi/XSS)",
      "tingkat_risiko": "KRITIS",
      "referensi_owasp": "OWASP Top 10:2021 (A03: Injection); OWASP ASVS v4.0.3 (V5.1–V5.3); OWASP SQL Injection & Cross Site Scripting Prevention Cheat Sheets",
      "deskripsi": "Masukan pengguna pada pencarian, formulir, atau parameter URL berisiko dimanipulasi untuk mengeksekusi perintah basis data (SQL Injection) maupun menyisipkan skrip/tautan berbahaya ke pengunjung portal (XSS).",
      "saran_dev": [
        "Gunakan parameterized queries (prepared statements) atau ORM aman secara konsisten pada seluruh kueri basis data; hindari penggabungan string langsung dengan input pengguna.",
        "Terapkan context-aware output encoding dan sanitasi HTML (mis. DOMPurify / HTML Purifier) pada seluruh konten dinamis, serta pasang header Content-Security-Policy (CSP).",
        "Nonaktifkan tampilan pesan galat database mentah (verbose error) di produksi dan aktifkan moderasi pada seluruh konten kiriman publik."
      ],
      "saran_non_dev": [
        "Aktifkan fitur persetujuan/moderasi admin untuk semua kolom komentar, pengaduan, atau kiriman publik agar tautan ilegal tidak langsung tampil di situs.",
        "Laporkan kepada pengembang/Diskominfo apabila muncul pesan error teknis/database saat menggunakan kolom pencarian atau formulir portal.",
        "Tutup sementara formulir komentar/interaksi publik yang tidak esensial sampai pengembang selesai memperbaiki penyaringan inputnya."
      ]
    },
    {
      "id": "K04",
      "nama": "Risiko Eksploitasi Komponen Usang dan Salah Konfigurasi Portal",
      "tingkat_risiko": "TINGGI",
      "referensi_owasp": "OWASP Top 10:2021 (A05: Security Misconfiguration & A06: Vulnerable and Outdated Components); OWASP ASVS v4.0.3 (V14.2–V14.3); OWASP Vulnerable Dependency Management Cheat Sheet",
      "deskripsi": "Penggunaan CMS, plugin, atau pustaka yang tidak diperbarui disertai kelemahan konfigurasi server membuka celah eksploitasi otomatis untuk defacement dan sisipan halaman spam/judi online.",
      "saran_dev": [
        "Lakukan pembaruan rutin (patching) terhadap inti CMS, framework, tema, dan plugin; hapus plugin tidak terpakai serta ganti segera komponen tidak resmi/nulled.",
        "Matikan directory listing, hapus berkas sensitif/backup (.env, .git, .sql, phpinfo) dari web root publik, dan nonaktifkan mode debug di server produksi.",
        "Paksakan HTTPS penuh dengan sertifikat valid, jadwalkan backup otomatis terpisah (off-site), dan aktifkan pemantauan integritas berkas serta log keamanan."
      ],
      "saran_non_dev": [
        "Jadwalkan koordinasi rutin (misalnya setiap bulan) dengan tim IT/Diskominfo untuk memperbarui versi CMS, tema, dan plugin portal serta menghapus fitur tambahan yang tidak dipakai.",
        "Pastikan tidak ada tema atau plugin bajakan/tidak resmi yang terpasang di portal dan pastikan situs selalu tampil dengan gembok aman (HTTPS).",
        "Minta tim teknis memastikan pencadangan (backup) data situs berjalan rutin agar portal cepat dipulihkan bila sewaktu-waktu terjadi gangguan."
      ]
    },
    {
      "id": "K05",
      "nama": "Risiko Akses dan Pengubahan Konten Tidak Sah (Broken Access Control / IDOR)",
      "tingkat_risiko": "TINGGI",
      "referensi_owasp": "OWASP Top 10:2021 (A01: Broken Access Control); OWASP ASVS v4.0.3 (V4.1–V4.2); OWASP Authorization & IDOR Prevention Cheat Sheets",
      "deskripsi": "Lemahnya pengecekan otorisasi di sisi server memungkinkan pengguna yang tidak berwenang melihat dokumen milik pihak lain atau mengakses fungsi pengelolaan konten melalui manipulasi URL/ID.",
      "saran_dev": [
        "Terapkan verifikasi otorisasi di sisi server pada setiap permintaan (object-level dan function-level access control) untuk memastikan pengguna yang login benar-benar berhak atas sumber daya yang diminta.",
        "Gunakan prinsip deny-by-default (fail closed) dan kembalikan respons galat generik (403/404 seragam) agar penyerang tidak dapat memetakan ID yang valid.",
        "Pisahkan peran pengguna secara tegas menggunakan RBAC (prinsip least privilege) dan pertimbangkan penggunaan pengenal acak (UUID) untuk melengkapi kontrol otorisasi server."
      ],
      "saran_non_dev": [
        "Segera laporkan ke pengembang/Diskominfo jika menemukan dokumen atau data layanan milik orang lain bisa dibuka hanya dengan mengganti angka di alamat web.",
        "Pastikan pembagian akun staf dibedakan per bagian/peran sehingga pegawai hanya dapat melihat dan mengubah halaman atau data yang menjadi tanggung jawabnya.",
        "Lakukan pemeriksaan berkala terhadap daftar akun aktif dan nonaktifkan akun pegawai yang sudah mutasi atau tidak lagi bertugas mengelola portal."
      ]
    }
  ],
  "aturan": [
    {
      "id_rule": "R01",
      "premis_if": [
        "F01",
        "F02"
      ],
      "hasil_then": "A01",
      "tipe_hasil": "antara",
      "cf_pakar": 0.85,
      "sumber": "OWASP ASVS v4.0.3 (V12.1: File Upload); OWASP File Upload Cheat Sheet",
      "penjelasan": "Apabila portal memiliki fitur unggah berkas dan tidak membatasi ekstensi maupun tipe berkas secara ketat dengan allowlist, maka permukaan unggah berkas portal tergolong berisiko tinggi karena berkas skrip berbahaya berpotensi lolos."
    },
    {
      "id_rule": "R02",
      "premis_if": [
        "F01",
        "F03"
      ],
      "hasil_then": "A01",
      "tipe_hasil": "antara",
      "cf_pakar": 0.75,
      "sumber": "OWASP ASVS v4.0.3 (V12.2: File Storage); OWASP File Upload Cheat Sheet",
      "penjelasan": "Apabila fitur unggah menyimpan berkas di folder web root yang langsung dapat dibuka lewat URL publik, maka permukaan unggah menjadi berisiko tinggi karena berkas terunggah mudah dipanggil langsung oleh penyerang."
    },
    {
      "id_rule": "R03",
      "premis_if": [
        "F05",
        "F06"
      ],
      "hasil_then": "A02",
      "tipe_hasil": "antara",
      "cf_pakar": 0.8,
      "sumber": "OWASP Top 10:2021 (A07: Identification and Authentication Failures); OWASP ASVS v4.0.3 (V2.8)",
      "penjelasan": "Panel admin yang terekspos ke internet publik dengan URL standar tanpa perlindungan verifikasi dua langkah (MFA/OTP) menyebabkan pertahanan autentikasi panel admin berada pada kondisi lemah."
    },
    {
      "id_rule": "R04",
      "premis_if": [
        "F06",
        "F07"
      ],
      "hasil_then": "A02",
      "tipe_hasil": "antara",
      "cf_pakar": 0.85,
      "sumber": "OWASP Top 10:2021 (A07: Identification and Authentication Failures); OWASP ASVS v4.0.3 (V2.1–V2.2)",
      "penjelasan": "Kombinasi ketiadaan MFA dengan penggunaan sandi lemah/akun bersama atau tanpa pembatasan gagal login membuat akun administrator sangat rentan ditebak maupun disalahgunakan."
    },
    {
      "id_rule": "R05",
      "premis_if": [
        "F08",
        "F09"
      ],
      "hasil_then": "A03",
      "tipe_hasil": "antara",
      "cf_pakar": 0.85,
      "sumber": "OWASP Top 10:2021 (A03: Injection); OWASP ASVS v4.0.3 (V5.1 & V5.3)",
      "penjelasan": "Jika formulir, pencarian, atau parameter URL memunculkan pesan galat database atau merender kode skrip saat diberi karakter khusus, hal ini menandakan validasi input dan output encoding portal masih lemah."
    },
    {
      "id_rule": "R06",
      "premis_if": [
        "F08",
        "F10"
      ],
      "hasil_then": "A03",
      "tipe_hasil": "antara",
      "cf_pakar": 0.7,
      "sumber": "OWASP Top 10:2021 (A03: Injection); OWASP ASVS v4.0.3 (V5.2–V5.3)",
      "penjelasan": "Masukan teks atau tautan publik yang langsung tayang di halaman portal tanpa sanitasi maupun moderasi menunjukkan lemahnya kendali sanitasi konten pada titik input pengguna."
    },
    {
      "id_rule": "R07",
      "premis_if": [
        "F11",
        "F13"
      ],
      "hasil_then": "A04",
      "tipe_hasil": "antara",
      "cf_pakar": 0.8,
      "sumber": "OWASP Top 10:2021 (A06: Vulnerable and Outdated Components); OWASP ASVS v4.0.3 (V14.2)",
      "penjelasan": "Penggunaan CMS atau plugin yang lebih dari 6 bulan tidak diperbarui, diperparah ketiadaan HTTPS penuh/backup rutin/pemantauan integritas, menandakan tata kelola pemeliharaan portal buruk."
    },
    {
      "id_rule": "R08",
      "premis_if": [
        "F12",
        "F13"
      ],
      "hasil_then": "A04",
      "tipe_hasil": "antara",
      "cf_pakar": 0.8,
      "sumber": "OWASP Top 10:2021 (A05: Security Misconfiguration); OWASP ASVS v4.0.3 (V14.3)",
      "penjelasan": "Terbukanya daftar direktori, berkas konfigurasi, atau pesan galat teknis yang disertai lemahnya kontrol HTTPS/backup/monitoring menunjukkan pengerasan konfigurasi server masih buruk."
    },
    {
      "id_rule": "R09",
      "premis_if": [
        "A01",
        "F02",
        "F03"
      ],
      "hasil_then": "K01",
      "tipe_hasil": "akhir",
      "cf_pakar": 0.9,
      "sumber": "OWASP Top 10:2021 (A04: Insecure Design); OWASP ASVS v4.0.3 (V12.1–V12.2); OWASP File Upload Cheat Sheet",
      "penjelasan": "Ketika permukaan unggah berisiko tinggi memenuhi dua syarat kritis sekaligus—ekstensi tidak dibatasi ketat dan hasil unggahan bisa diakses langsung lewat URL publik—penyerang dapat mengunggah sekaligus mengeksekusi web shell untuk melakukan defacement."
    },
    {
      "id_rule": "R10",
      "premis_if": [
        "A01",
        "F04"
      ],
      "hasil_then": "K01",
      "tipe_hasil": "akhir",
      "cf_pakar": 0.95,
      "sumber": "OWASP File Upload Cheat Sheet; OWASP ASVS v4.0.3 (V12.2: File Storage)",
      "penjelasan": "Jika permukaan unggah memang berisiko tinggi dan sudah ditemukan berkas asing atau perubahan tampilan/halaman ilegal tanpa izin admin, maka hampir dipastikan terjadi risiko kritis penyisipan web shell dan defacement."
    },
    {
      "id_rule": "R11",
      "premis_if": [
        "A02",
        "F05",
        "F07"
      ],
      "hasil_then": "K02",
      "tipe_hasil": "akhir",
      "cf_pakar": 0.9,
      "sumber": "OWASP Top 10:2021 (A07: Identification and Authentication Failures); OWASP Authentication Cheat Sheet",
      "penjelasan": "Pertahanan autentikasi yang lemah, ditambah halaman admin yang terbuka bebas ke publik serta sandi lemah/tanpa lockout, menjadikan portal berisiko kritis diambil alih melalui serangan tebak sandi otomatis."
    },
    {
      "id_rule": "R12",
      "premis_if": [
        "A02",
        "F16"
      ],
      "hasil_then": "K02",
      "tipe_hasil": "akhir",
      "cf_pakar": 0.8,
      "sumber": "OWASP Top 10:2021 (A07 & A01); OWASP ASVS v4.0.3 (V2.2 & V4.1)",
      "penjelasan": "Apabila autentikasi admin sudah lemah dan tidak ada pemisahan peran akun, maka kebocoran satu akun staf saja langsung membuka pengambilalihan penuh terhadap seluruh kendali panel admin."
    },
    {
      "id_rule": "R13",
      "premis_if": [
        "A03",
        "F09",
        "F12"
      ],
      "hasil_then": "K03",
      "tipe_hasil": "akhir",
      "cf_pakar": 0.9,
      "sumber": "OWASP Top 10:2021 (A03: Injection); OWASP SQL Injection Prevention Cheat Sheet; OWASP Error Handling Cheat Sheet",
      "penjelasan": "Validasi input yang lemah, munculnya galat database atau perilaku skrip akibat karakter khusus, serta tereksposnya informasi galat teknis rinci memudahkan penyerang mengeksploitasi SQL Injection untuk memanipulasi basis data portal."
    },
    {
      "id_rule": "R14",
      "premis_if": [
        "A03",
        "F10",
        "F13"
      ],
      "hasil_then": "K03",
      "tipe_hasil": "akhir",
      "cf_pakar": 0.8,
      "sumber": "OWASP Top 10:2021 (A03: Injection); OWASP Cross Site Scripting Prevention Cheat Sheet",
      "penjelasan": "Validasi input yang lemah disertai penayangan langsung konten kiriman publik tanpa moderasi dan tanpa pemantauan integritas meningkatkan risiko penyisipan skrip (Stored XSS) serta konten ilegal."
    },
    {
      "id_rule": "R15",
      "premis_if": [
        "A04",
        "F11",
        "F05"
      ],
      "hasil_then": "K04",
      "tipe_hasil": "akhir",
      "cf_pakar": 0.85,
      "sumber": "OWASP Top 10:2021 (A06: Vulnerable and Outdated Components); OWASP Vulnerable Dependency Management Cheat Sheet",
      "penjelasan": "Tata kelola pemeliharaan yang buruk, CMS/plugin usang lebih dari 6 bulan, dan eksposur panel CMS ke internet publik membuka peluang tinggi bagi bot pemindai mengeksploitasi kerentanan CVE yang sudah dipublikasikan."
    },
    {
      "id_rule": "R16",
      "premis_if": [
        "A04",
        "F12"
      ],
      "hasil_then": "K04",
      "tipe_hasil": "akhir",
      "cf_pakar": 0.85,
      "sumber": "OWASP Top 10:2021 (A05: Security Misconfiguration); OWASP ASVS v4.0.3 (V14.3: Hardening)",
      "penjelasan": "Pemeliharaan server yang buruk disertai terbukanya daftar direktori, berkas konfigurasi (.env/.sql), atau mode debug menimbulkan risiko tinggi eksploitasi kesalahan konfigurasi portal."
    },
    {
      "id_rule": "R17",
      "premis_if": [
        "F14",
        "F15"
      ],
      "hasil_then": "K05",
      "tipe_hasil": "akhir",
      "cf_pakar": 0.9,
      "sumber": "OWASP Top 10:2021 (A01: Broken Access Control); OWASP ASVS v4.0.3 (V4.1); OWASP Insecure Direct Object Reference Prevention Cheat Sheet",
      "penjelasan": "Penggunaan nomor ID langsung di URL yang dapat dimanipulasi untuk membuka atau mengubah data pihak lain merupakan bukti langsung kerentanan Broken Access Control / IDOR karena server tidak memverifikasi kepemilikan objek."
    },
    {
      "id_rule": "R18",
      "premis_if": [
        "A02",
        "F15",
        "F16"
      ],
      "hasil_then": "K05",
      "tipe_hasil": "akhir",
      "cf_pakar": 0.85,
      "sumber": "OWASP Top 10:2021 (A01: Broken Access Control); OWASP ASVS v4.0.3 (V4.1–V4.2); OWASP Authorization Cheat Sheet",
      "penjelasan": "Pertahanan autentikasi yang lemah digabungkan dengan kegagalan pembatasan akses URL/menu dan tidak adanya pemisahan peran akun menciptakan risiko tinggi pengubahan konten serta akses lintas hak tanpa otorisasi sah."
    },
    {
      "id_rule": "R19",
      "premis_if": [
        "A01",
        "A02"
      ],
      "hasil_then": "K01",
      "tipe_hasil": "akhir",
      "cf_pakar": 0.9,
      "sumber": "OWASP Top 10:2021 (A04 & A07); OWASP ASVS v4.0.3 (V12.1 & V2.2)",
      "penjelasan": "Eskalasi lintas-vektor: apabila permukaan unggah berkas berisiko tinggi bertemu dengan pertahanan panel admin yang lemah, penyerang yang berhasil menembus login admin dapat langsung memanfaatkan fitur unggah untuk menanam web shell dan meretas tampilan portal."
    },
    {
      "id_rule": "R20",
      "premis_if": [
        "A03",
        "A04"
      ],
      "hasil_then": "K04",
      "tipe_hasil": "akhir",
      "cf_pakar": 0.85,
      "sumber": "OWASP Top 10:2021 (A03 & A06); OWASP ASVS v4.0.3 (V5.1 & V14.2)",
      "penjelasan": "Eskalasi lintas-vektor: lemahnya validasi input pada CMS/komponen yang usang dan tidak terpantau merupakan pola serangan paling umum untuk menyisipkan tautan/halaman judi online secara tersembunyi (SEO poisoning)."
    }
  ]
};
