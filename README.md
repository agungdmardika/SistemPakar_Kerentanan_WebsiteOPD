# Triage Kerentanan Portal Web OPD — Pemko Banjarbaru

Aplikasi web sistem pakar berbasis aturan (*Rule-Based Expert System*) untuk skrining mandiri (*self-assessment*) keamanan portal layanan publik OPD **Pemerintah Kota Banjarbaru** berdasarkan standar **OWASP Top 10:2021** dan **OWASP ASVS v4.0.3**.

> **Disclaimer:** Prototipe skrining awal (*self-assessment*) untuk Project Kecerdasan Buatan. Bukan sistem resmi instansi dan bukan pengganti audit keamanan profesional (*penetration testing*) atau penanganan tim CSIRT/Diskominfo.

---

## Fitur Utama

- **Basis Pengetahuan Terpisah (JSON Dinamis):** Seluruh 16 fakta (`F01`–`F16`), 4 kesimpulan antara (`A01`–`A04`), 5 kesimpulan akhir (`K01`–`K05`), dan 20 aturan `IF–THEN` (`R01`–`R20`) dimuat secara dinamis dari [`data/knowledge_base.json`](data/knowledge_base.json) tanpa aturan *hardcoded* `if-else`.
- **Layered Forward Chaining (Multi-Step):** Menjalankan aturan lapisan `antara` (`A01`–`A04`) hingga tuntas terlebih dahulu, lalu lapisan `akhir` (`K01`–`K05`).
- **Strategi Resolusi Konflik:** Prioritas berjenjang: *Layer* (`antara` → `akhir`) → *Specificity* (jumlah premis terbanyak) → *Highest `cf_pakar`* → urutan `id_rule`.
- **Certainty Factor (CF):** Menggunakan skala tingkat keyakinan 4 tingkat (`Tidak`, `Kurang Yakin`, `Yakin`, `Sangat Yakin` — `0.0`, `0.4`, `0.7`, `1.0`) untuk menangkap ketidakpastian pengamatan.
- **Antarmuka Adaptif 2-Role:** Mode **Developer** (terminologi teknis OWASP & mitigasi kode/server) dan Mode **Non-Developer** (bahasa operasional sehari-hari tanpa opsi *"Tidak Tahu"*).
- **Fasilitas Penjelasan `WHY` & `HOW`:**
  - `WHY`: Menampilkan alasan setiap pertanyaan beserta daftar aturan yang bergantung pada fakta tersebut.
  - `HOW`: Menampilkan urutan aturan terpanggil, perhitungan CF premis/aturan/kombinasi, penjelasan aturan, dan sumber OWASP.
- **Referensi Basis Pengetahuan Terkunci (Hanya-Baca):** Menu penjelajah untuk mencari dan memfilter 20 aturan paten OWASP, 16 fakta, dan 9 kesimpulan beserta fitur unduh JSON tanpa risiko perubahan aturan secara tidak sengaja.

---

## Struktur Folder

```text
code/
├── index.html
├── css/
│   └── styles.css
├── data/
│   └── knowledge_base.json
├── js/
│   ├── engine.js
│   ├── kb-store.js
│   └── app.js
└── README.md
```

---

## Cara Menjalankan

Karena aplikasi memuat `data/knowledge_base.json` secara dinamis menggunakan `fetch()`, jalankan melalui server HTTP lokal:

### Opsi 1 — Python (Disarankan)
```bash
cd code
python -m http.server 8080
```
Lalu buka browser ke `http://localhost:8080`.

### Opsi 2 — VS Code Live Server
Buka folder `code/` di VS Code, klik kanan `index.html`, lalu pilih **Open with Live Server**.

### Opsi 3 — Node.js
```bash
cd code
npx serve .
```

*(Catatan: Jika dibuka langsung via protokol `file://`, browser akan memblokir `fetch()` karena kebijakan CORS. Aplikasi menyediakan tombol pilih file manual untuk memuat `data/knowledge_base.json` sebagai cadangan.)*

---

## Hasil Uji Silang (6 Skenario Kasus Uji)

Seluruh 6 skenario uji (`TC-01` s.d. `TC-06`) telah diverifikasi 100% cocok dengan skrip referensi Track A (`validate_kb.py`):

| Kode | Kesimpulan Antara | Kesimpulan Akhir (Urut Prioritas) | Urutan Jejak `HOW` | Status |
|---|---|---|---|---|
| **TC-01** | `A01` (`0.9288`) | `K01` [KRITIS] — **87.61%** | `R01 → R02 → R09 → R10` | Sesuai |
| **TC-02** | `A02` (`0.9700`) | `K02` [KRITIS] — **97.16%** | `R04 → R03 → R11 → R12` | Sesuai |
| **TC-03** | `A03` (`0.8785`), `A04` (`0.8064`) | `K03` [KRITIS] — **89.00%**, `K04` [TINGGI] — **87.26%** | `R05 → R07 → R08 → R06 → R13 → R14 → R16 → R20` | Sesuai |
| **TC-04** | `A02` (`0.3200`) | `K05` [TINGGI] — **92.72%**, `K02` [KRITIS] — **25.60%** | `R03 → R18 → R17 → R12` | Sesuai |
| **TC-05** | `A01` (`0.8076`), `A02` (`0.9190`), `A04` (`0.5600`) | `K01` [KRITIS] — **89.89%**, `K02` [KRITIS] — **63.00%**, `K04` [TINGGI] — **47.60%** | `R01 → R04 → R03 → R07 → R02 → R09 → R11 → R15 → R19` | Sesuai |
| **TC-06** | *(tidak ada)* | Tidak ada kerentanan terpicu | *(tidak ada)* | Sesuai |

---

## Pembagian Tugas Kelompok

- **Elfandy (Track A):** Riset domain OWASP, penyusunan basis pengetahuan (`data/knowledge_base.json`), skenario kasus uji, dan validasi logika pakar.
- **Agung (Track B):** Implementasi mesin inferensi (*Layered Forward Chaining*, Resolusi Konflik, *Certainty Factor*), fasilitas `HOW` & `WHY`, manajemen aturan, dan antarmuka adaptif 2-role berbasis HTML, Tailwind CSS, dan JavaScript.
