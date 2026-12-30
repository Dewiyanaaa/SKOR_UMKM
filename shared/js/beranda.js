/* Isi halaman awal (beranda) yang bisa diubah Admin lewat menu "Tampilan Beranda" */
(function (global) {
  "use strict";

  const KEY = "skorumkm_beranda_v1";
  const BAWAAN = {
    "hero": {
      "tampil": true,
      "judul": "Analisis Awal Kelayakan Kredit Usaha yang Jelas dan Terukur.",
      "deskripsi": "Pahami posisi kelayakan usaha Anda sebelum mengajukan pinjaman melalui perhitungan yang terbuka dan mudah dipahami.",
      "poin": [
        {
          "judul": "Rincian Terbuka",
          "teks": "Penjelasan jelas di balik setiap indikator penilaian"
        },
        {
          "judul": "Penilaian Lebih Adil",
          "teks": "Penghargaan proporsional untuk restrukturisasi lunas"
        },
        {
          "judul": "Hitung Skenario Mandiri",
          "teks": "Perkirakan perubahan biaya, tenor, dan agunan"
        }
      ],
      "tombol": "Daftar Sekarang",
      "keterangan": "Analisis awal berbasis rasio keuangan, riwayat pembayaran, lama usaha, dan jaminan.",
      "gambar": ""
    },
    "alur": {
      "tampil": true,
      "judul": "Alur Layanan",
      "sub": "Tiga langkah ringkas untuk mengetahui kesiapan kelayakan kredit usaha Anda.",
      "langkah": [
        {
          "judul": "Daftar Akun",
          "teks": "Buat akun pemohon dan setujui penggunaan data sesuai UU No. 27 Tahun 2022."
        },
        {
          "judul": "Lengkapi Profil & Data Usaha",
          "teks": "Isi identitas usaha, omzet, biaya operasional, cicilan, nilai pinjaman, tenor, dan jaminan."
        },
        {
          "judul": "Lihat Skor & Skenario",
          "teks": "Tinjau hasil klasifikasi, rincian indikator, serta perkirakan skenario pinjaman."
        }
      ]
    },
    "dinilai": {
      "tampil": true,
      "judul": "Apa saja yang dinilai?",
      "sub": "Ada lima hal yang kami lihat dari usaha Anda, dengan total 100 poin.",
      "item": [
        {
          "judul": "Cicilan",
          "teks": "Apakah uang untung Anda cukup untuk membayar cicilan?"
        },
        {
          "judul": "Riwayat pinjaman",
          "teks": "Dulu kalau meminjam, apakah dibayar tepat waktu?"
        },
        {
          "judul": "Untung usaha",
          "teks": "Setelah biaya dibayar, masih banyakkah sisa uangnya?"
        },
        {
          "judul": "Umur usaha",
          "teks": "Sudah berapa lama Anda berjualan?"
        },
        {
          "judul": "Jaminan",
          "teks": "Adakah barang berharga sebagai pegangan pinjaman?"
        }
      ]
    },
    "ulasan": {
      "tampil": true,
      "judul": "Ulasan UMKM",
      "sub": "Contoh manfaat yang bisa dirasakan pelaku usaha.",
      "contohTampil": true,
      "contoh": [
        {
          "bidang": "Pakaian & Busana Harian",
          "foto": "shared/img/pakaian.jpg",
          "alt": "Kain dan produk bermotif batik di meja pameran",
          "initials": "PB",
          "komentar": "Dulu saya cuma kira-kira soal cicilan. Setelah angkanya dimasukkan, ternyata sisa uang di bulan sepi pas-pasan, jadi rencana pinjaman saya kecilkan dulu."
        },
        {
          "bidang": "Makanan & Minuman Kemasan",
          "foto": "shared/img/makanan.jpg",
          "alt": "Minuman dalam gelas dan gorengan di lapak",
          "initials": "MM",
          "komentar": "Kami coba tenor 12 dan 18 bulan lalu dibandingkan. Bedanya langsung kelihatan, jadi obrolan dengan pasangan soal modal tidak pakai tebak-tebakan lagi."
        },
        {
          "bidang": "Kerajinan Tangan & Aksesori",
          "foto": "shared/img/kerajinan.jpg",
          "alt": "Tas anyaman buatan tangan",
          "initials": "KT",
          "komentar": "Gara-gara melihat rincian skor, saya mulai mencatat pengeluaran bahan setiap hari. Selama ini banyak belanja kecil yang tidak pernah saya hitung."
        }
      ]
    },
    "footer": {
      "kolom": [
        {
          "judul": "SkorUMKM",
          "teks": "Portal analisis awal kelayakan kredit UMKM dengan penilaian transparan berbasis indikator keuangan."
        },
        {
          "judul": "Keterangan Layanan",
          "teks": "Skor membantu Anda menyiapkan pengajuan. Keputusan pinjaman tetap ada pada lembaga keuangan."
        },
        {
          "judul": "Privasi & Data",
          "teks": "Data Anda tersimpan di peramban perangkat ini, dengan persetujuan sesuai UU No. 27 Tahun 2022."
        }
      ],
      "sosialJudul": "Ikuti kami",
      "sosialCatatan": "Kanal informasi SkorUMKM",
      "sosial": [
        "SkorUMKM",
        "@skorumkm.contoh",
        "info@skorumkm.example",
        "SkorUMKM Channel"
      ],
      "penutup": "© 2026 SkorUMKM — Proyek akademik. Skor merupakan perkiraan awal, bukan persetujuan pinjaman."
    }
  };

  /* Contoh ulasan versi lama: kalau masih tersimpan apa adanya, diganti yang baru */
  const ULASAN_LAMA = ["Melalui layanan ini, kami jadi lebih mudah membaca porsi cicilan terhadap laba bersih sebelum menyusun rencana modal. Penjelasan mengenai riwayat pelunasan juga terasa lebih masuk akal dibanding sekadar angka lulus atau gagal.", "Tampilan rincian indikatornya membantu tim kami mengecek ulang margin usaha dan kebutuhan tenor secara mandiri. Prosesnya terasa ringkas di layar ponsel sehingga enak dipakai berdiskusi saat menyiapkan pengajuan.", "Fitur hitung skenarionya membuat kami bisa memperkirakan dampak perubahan biaya operasional dan nilai agunan sejak awal. Setidaknya kami punya gambaran yang lebih terukur sebelum melangkah ke tahap berikutnya.", "Bagian yang paling terasa manfaatnya adalah keterbukaan alasan di balik tiap poin penilaian. Kami bisa langsung tahu bagian arus kas mana yang perlu dirapikan dulu sebelum mengajukan pinjaman baru.", "Layanan ini membantu kami membandingkan kesiapan kas bulanan saat merencanakan tambahan stok musiman. Rincian skornya tidak sekadar memberi label, tetapi menunjukkan bagian mana yang perlu diperkuat lebih dulu."];

  const salin = (v) => JSON.parse(JSON.stringify(v));

  /* Gabungkan data tersimpan dengan bawaan agar bagian yang belum ada tetap terisi */
  function gabung(dasar, simpan) {
    if (Array.isArray(dasar)) {
      return dasar.map((d, i) => gabung(d, Array.isArray(simpan) ? simpan[i] : undefined));
    }
    if (dasar && typeof dasar === "object") {
      const hasil = {};
      Object.keys(dasar).forEach((k) => { hasil[k] = gabung(dasar[k], simpan ? simpan[k] : undefined); });
      return hasil;
    }
    return typeof simpan === typeof dasar ? simpan : dasar;
  }

  global.SkorBeranda = {
    KEY: KEY,
    ambil: function () {
      try {
        const data = gabung(salin(BAWAAN), JSON.parse(localStorage.getItem(KEY)));
        data.ulasan.contoh.forEach((c, i) => {
          if (c.komentar === ULASAN_LAMA[i]) c.komentar = BAWAAN.ulasan.contoh[i].komentar;
        });
        /* Sekali saja: foto yang tersimpan di peramban dikembalikan ke foto bawaan */
        if (!localStorage.getItem(KEY + "_foto_awal")) {
          data.hero.gambar = BAWAAN.hero.gambar;
          data.ulasan.contoh.forEach((c, i) => {
            c.foto = BAWAAN.ulasan.contoh[i].foto;
            c.alt = BAWAAN.ulasan.contoh[i].alt;
          });
          if (localStorage.getItem(KEY)) localStorage.setItem(KEY, JSON.stringify(data));
          localStorage.setItem(KEY + "_foto_awal", "1");
        }
        return data;
      } catch (err) {
        return salin(BAWAAN);
      }
    },
    simpan: function (data) {
      try {
        localStorage.setItem(KEY, JSON.stringify(data));
        return true;
      } catch (err) {
        return false; // penyimpanan peramban penuh
      }
    },
    reset: function () { localStorage.removeItem(KEY); },
    bawaan: function () { return salin(BAWAAN); },
  };
})(window);
