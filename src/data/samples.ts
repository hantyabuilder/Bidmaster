import type { TenderSample } from "../types/tender";

export const TENDER_SAMPLES: TenderSample[] = [
  {
    id: "erp-analytics-bumn",
    label: "Platform Analitik ERP BUMN",
    sector: "Enterprise Data & IT",
    targetMarginPercent: 22,
    budgetCeiling: "Rp 2.200.000.000",
    torText: `KERANGKA ACUAN KERJA (TOR) / RFP
Nama Pekerjaan: Pengembangan Platform Enterprise Data Analytics & Integrasi ERP Terpadu
Klien: PT Nusantara Energi Logistik (Persero) Tbk
Nomor Dokumen: RFP/NEL-TI/2027/014

1. LATAR BELAKANG & TUJUAN
Saat ini data keuangan, pengadaan, dan operasional armada tersebar di SAP ECC 6.0, Oracle Warehouse, dan 4 aplikasi internal berbasis PostgreSQL. Manajemen membutuhkan platform data lakehouse dan dashboard eksekutif real-time untuk mempercepat penutupan laporan bulanan dari 12 hari kerja menjadi maksimal 3 hari kerja.

2. RUANG LINGKUP PEKERJAAN (SCOPE OF WORK)
a. Assessment arsitektur sumber data dan perancangan Enterprise Data Model.
b. Pembangunan pipeline ETL/ELT otomatis (batch dan near real-time) dari SAP ECC, Oracle, dan PostgreSQL internal.
c. Implementasi Data Warehouse terpusat berbasis cloud region Indonesia (data residency wajib di Indonesia).
d. Pengembangan 18 dashboard eksekutif interaktif (Keuangan, Arus Kas, Kinerja Pengadaan, Efisiensi Distribusi, dan Manajemen Risiko).
e. Fitur Role-Based Access Control (RBAC), integrasi Single Sign-On (SSO) Azure AD/Entra ID, serta audit log lengkap.
f. Uji performa, User Acceptance Testing (UAT), Vulnerability Assessment & Penetration Testing (VAPT) oleh pihak independen.
g. Pelatihan teknis untuk 15 admin TI dan pelatihan pengguna akhir untuk 60 manajer bisnis.
h. Masa pemeliharaan dan dukungan teknis (SLA 99,5%, respon insiden kritikal maksimal 2 jam) selama 6 bulan pasca Go-Live.

3. TENGGAT WAKTU (TIMELINE)
- Aanwijzing / Penjelasan Teknis: 10 Januari 2027
- Batas Akhir Pemasukan Dokumen Penawaran: 24 Januari 2027 pukul 16.00 WIB
- Target Penunjukan Pemenang & Kick-off: 10 Februari 2027
- Durasi Implementasi Utama: 20 minggu (5 bulan) hingga Go-Live dan BAST.
- Masa Garansi & SLA: 6 bulan setelah BAST.

4. KUALIFIKASI TEKNIS PENYEDIA
- Memiliki pengalaman minimal 3 proyek sejenis (Data Warehouse / Integrasi ERP / BI) dalam 4 tahun terakhir di sektor BUMN, perbankan, energi, atau logistik dengan nilai minimal Rp 1 Miliar per kontrak.
- Memiliki sertifikasi ISO/IEC 27001 (Keamanan Informasi) yang masih berlaku.
- Tenaga ahli kunci: 1 Project Manager (PMP/PRINCE2), 1 Lead Data Architect (min. 8 tahun), 2 Senior Data Engineer, 1 BI/Analytics Lead, 1 Cloud Security Engineer (CISSP/CEH atau setara).
- Seluruh infrastruktur cloud wajib memenuhi regulasi PDP (UU No. 27 Tahun 2022) dan residensi data di wilayah Republik Indonesia.

5. DOKUMEN ADMINISTRATIF WAJIB
- Surat Penawaran Harga bermeterai Rp 10.000 bertanda tangan direktur utama.
- Legalitas perusahaan lengkap: Akta Pendirian & perubahan terakhir, SK Kemenkumham, NIB OSS terbaru, NPWP, dan Surat Pengukuhan PKP.
- Bukti lapor SPT Tahunan Badan 2 tahun terakhir dan laporan keuangan audited tahun buku terakhir.
- Pakta Integritas dan Surat Pernyataan Tidak Masuk Daftar Hitam (Blacklist).
- Jaminan Penawaran (Bid Bond) sebesar 2% dari nilai penawaran dari bank nasional.
- Referensi kontrak/BAST proyek sejenis.

6. KRITERIA EVALUASI
- Bobot Teknis: 70% (Metodologi & Arsitektur 30%, Pengalaman Perusahaan 20%, Kualifikasi Tenaga Ahli 20%).
- Bobot Harga: 30%.
- Ambang batas kelulusan teknis (passing grade): 75 dari 100. Metode evaluasi kualitas dan biaya.`,
    companyProfile: `PT Artha Digital Nusantara — Konsultan & System Integrator Data Enterprise (Berdiri sejak 2016, Jakarta Selatan).

Keunggulan & Kapabilitas Utama:
- Telah menyelesaikan 9 proyek integrasi SAP/Oracle dan modernisasi data platform untuk BUMN energi, pelabuhan, dan perbankan nasional (total nilai proyek Rp 28 Miliar dalam 4 tahun terakhir, termasuk 4 kontrak bernilai > Rp 1,5 Miliar).
- Tersertifikasi ISO/IEC 27001:2022 dan ISO 9001:2015 aktif hingga 2028.
- Tim inti tetap: 42 insinyur (memiliki PM tersertifikasi PMP, Data Architect berpengalaman 11 tahun di SAP BW/Snowflake/BigQuery, serta mitra cloud region Jakarta).
- Memiliki framework akselerator ETL "NusantaraConnect" yang memangkas waktu pengembangan konektor SAP/Oracle hingga 35% dan sudah lulus audit keamanan OWASP.
- Skema layanan managed service 24x7 dengan SLA respon 90 menit untuk insiden Severity-1.
- Status legal lengkap: NIB, PKP, laporan keuangan audited WTP 2024–2025, SPT lengkap.`,
  },
  {
    id: "cyber-campus-infra",
    label: "Revitalisasi Jaringan & Keamanan Siber",
    sector: "Infrastruktur & Cyber Security",
    targetMarginPercent: 18,
    budgetCeiling: "Rp 1.650.000.000",
    torText: `DOKUMEN PERMINTAAN PENAWARAN (RFP)
Pekerjaan: Revitalisasi Core Network Fiber Optic & Implementasi Next-Gen Firewall (SOC Lite)
Instansi: Universitas Teknologi Cakrawala (Kampus Pusat Bandung)

1. RUANG LINGKUP PEKERJAAN
a. Pengadaan dan pemasangan backbone fiber optic single-mode antar 6 gedung fakultas (estimasi panjang total 1.800 meter, termasuk splicing, OTDR test, dan pelabelan).
b. Pengadaan 2 unit Next-Generation Firewall (NGFW) dengan arsitektur High Availability (Active-Passive) berkapasitas throughput minimal 15 Gbps termasuk lisensi IPS, URL Filtering, dan Anti-Malware selama 3 tahun.
c. Implementasi segmentasi VLAN, Network Access Control (NAC) dasar untuk mahasiswa/dosen/tamu, dan integrasi SIEM ringan untuk monitoring log selama 24/7.
d. Dokumentasi topologi as-built, SOP penanganan insiden siber, dan transfer pengetahuan kepada 8 staf UPT TI.
e. Dukungan garansi perangkat dan layanan purna jual selama 12 bulan (penggantian unit NBD / Next Business Day).

2. TIMELINE PROYEK
- Pemasukan Proposal: 15 Februari 2027
- Durasi Pekerjaan: 14 minggu (pemasangan fisik dilakukan akhir pekan agar tidak mengganggu perkuliahan).
- Target Uji Terima (ATP): Minggu ke-14.

3. PERSYARATAN TEKNIS & KUALIFIKASI
- Surat Dukungan Pabrikan (Manufacturer Authorization Form / MAF) asli untuk perangkat NGFW dan switch distribusi.
- Tenaga ahli memiliki sertifikasi relevan (CCNP/Network Specialist, NSE4/Fortinet atau setara, dan teknisi FO tersertifikasi K3).
- Pengalaman minimal 2 proyek jaringan kampus atau rumah sakit dalam 3 tahun terakhir.

4. DOKUMEN ADMINISTRATIF
- Akta perusahaan, NIB KBLI 61999/62090, NPWP, PKP, SPT tahun terakhir.
- Surat Pernyataan Jaminan Keaslian Barang (original, bukan refurbish).
- Surat Penawaran Teknis dan Harga terpisah.`,
    companyProfile: `PT Sentra Konektivitas Prima — Spesialis Infrastruktur Jaringan & Keamanan Siber (Bandung & Jakarta).

Keunggulan Utama:
- Berbasis operasional di Bandung sehingga waktu tanggap on-site < 2 jam untuk area kampus.
- Partner resmi (Authorized Gold Partner) pabrikan NGFW enterprise dan berpengalaman menangani 7 proyek jaringan kampus serta rumah sakit swasta di Jawa Barat.
- Memiliki tim teknisi lapangan tersertifikasi K3 dan OTDR berstandar nasional, plus 3 engineer tersertifikasi CCNP & Security Specialist.
- Menyediakan unit firewall cadangan (loaner unit) di gudang Bandung selama masa garansi 12 bulan.`,
  },
  {
    id: "fleet-iot-logistics",
    label: "Sistem Manajemen Armada & IoT Logistik",
    sector: "Supply Chain & IoT",
    targetMarginPercent: 25,
    budgetCeiling: "Rp 1.400.000.000",
    torText: `TERMS OF REFERENCE (TOR)
Judul Proyek: Digitalisasi Manajemen Armada, Telemetri GPS & Kontrol BBM untuk 120 Truk Distribusi
Pemberi Kerja: PT Samudra Pangan Distribusi

1. DESKRIPSI KEBUTUHAN
Perusahaan mengoperasikan 120 truk pendingin dan kargo kering di jalur Pulau Jawa–Bali. Tingkat kebocoran biaya BBM dan keterlambatan jadwal kirim rata-rata mencapai 14% per kuartal. Dibutuhkan solusi perangkat IoT kendaraan dan aplikasi web/mobile Fleet Management System terintegrasi.

2. RUANG LINGKUP
- Penyediaan dan instalasi 120 unit GPS tracker industri + sensor suhu (khusus 45 truk reefer) + sensor level bahan bakar ultrasonik pada 120 unit kendaraan.
- Platform Web Dashboard (live tracking, geofencing gudang, alarm suhu & pengurasan BBM mendadak, analitik perilaku pengemudi).
- Aplikasi Mobile Android untuk pengemudi (checklist pra-jalan, bukti serah terima elektronik / e-POD, foto kerusakan).
- Integrasi API dua arah ke sistem WMS/ERP internal (REST API JSON).
- Konektivitas kartu SIM M2M/IoT selama 12 bulan pertama untuk seluruh unit.
- Pelatihan admin operasional dan koordinator pool di Surabaya, Semarang, dan Jakarta.

3. JADWAL & TARGET
- Pengiriman & instalasi pilot (10 truk): Minggu 1–4.
- Rollout bertahap 110 truk + go-live aplikasi: Minggu 5–16 (total 16 minggu).
- Masa operasional & dukungan 12 bulan langganan.

4. KUALIFIKASI & ADMINISTRASI
- Perangkat keras wajib memiliki sertifikasi Postel/SDPPI Kominfo RI.
- Garansi perangkat keras minimal 12 bulan.
- Legalitas badan hukum (PT), NIB, NPWP, PKP, dan minimal 2 referensi klien logistik/distribusi FMCG.`,
    companyProfile: `PT Laju Telematika Indonesia — Penyedia Solusi Smart Fleet & IoT Industri (Surabaya & Jakarta).

Keunggulan Utama:
- Mengelola lebih dari 3.400 armada aktif di sektor cold-chain FMCG, pertambangan, dan ekspedisi nasional dengan tingkat uptime platform 99,8%.
- Seluruh unit GPS dan sensor suhu bersertifikasi SDPPI/Postel resmi, tahan debu/air IP67, dan terkalibrasi akurasi suhu ±0,3°C.
- Memiliki teknisi instalasi mobile di 3 kota utama (Jakarta, Semarang, Surabaya) sehingga instalasi bisa dilakukan di akhir pekan tanpa menghentikan operasional pengiriman truk.
- Menyediakan skema KPI penurunan biaya BBM terukur dan API terbuka siap integrasi dengan WMS/ERP.`,
  },
];
