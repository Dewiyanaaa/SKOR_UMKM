/* Modul perhitungan skor kredit simulasi UMKM (SkorUMKM) - Murni client-side */
(function (global) {
  "use strict";

  const RIWAYAT_OPTIONS = [
    "Lancar",
    "Restrukturisasi sudah lunas",
    "Belum pernah kredit",
    "Telat <= 30 hari",
    "Telat > 30 hari",
  ];

  const RIWAYAT_SCORES = {
    "Lancar": 20,
    "Restrukturisasi sudah lunas": 14,
    "Belum pernah kredit": 12,
    "Telat <= 30 hari": 8,
    "Telat > 30 hari": 0,
  };

  function formatRupiah(value) {
    const num = Number(value) || 0;
    const rounded = Math.round(num);
    const sign = rounded < 0 ? "-" : "";
    return sign + "Rp " + Math.abs(rounded).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  }

  function scoreRasioCicilan(rasioPct) {
    if (rasioPct <= 30) {
      return { skor: 35, alasan: "Rasio cicilan <= 30% dari laba bersih (sangat sehat)." };
    }
    if (rasioPct <= 40) {
      return { skor: 25, alasan: "Rasio cicilan > 30% hingga 40% dari laba bersih (cukup sehat)." };
    }
    if (rasioPct <= 50) {
      return { skor: 15, alasan: "Rasio cicilan > 40% hingga 50% dari laba bersih (perlu kehati-hatian)." };
    }
    return { skor: 0, alasan: "Rasio cicilan > 50% dari laba bersih (beban cicilan terlalu tinggi)." };
  }

  function scoreMarginLaba(marginPct) {
    if (marginPct >= 20) {
      return { skor: 15, alasan: "Margin laba bersih >= 20% (profitabilitas kuat)." };
    }
    if (marginPct >= 10) {
      return { skor: 10, alasan: "Margin laba bersih 10% - <20% (profitabilitas cukup baik)." };
    }
    if (marginPct > 0) {
      return { skor: 5, alasan: "Margin laba bersih >0% - <10% (profitabilitas tipis)." };
    }
    return { skor: 0, alasan: "Margin laba bersih <= 0% (usaha belum menghasilkan laba)." };
  }

  function scoreLamaUsaha(lamaUsaha) {
    if (lamaUsaha >= 3) {
      return { skor: 15, alasan: "Lama usaha >= 3 tahun (usaha sudah mapan)." };
    }
    if (lamaUsaha >= 1) {
      return { skor: 10, alasan: "Lama usaha 1 - <3 tahun (usaha dalam tahap berkembang)." };
    }
    return { skor: 5, alasan: "Lama usaha < 1 tahun (usaha masih baru)." };
  }

  function scoreAgunan(agunanPct) {
    if (agunanPct >= 100) {
      return { skor: 15, alasan: "Nilai agunan >= 100% dari pinjaman (cakupan penuh)." };
    }
    if (agunanPct >= 50) {
      return { skor: 10, alasan: "Nilai agunan 50% - <100% dari pinjaman (cakupan memadai)." };
    }
    if (agunanPct > 0) {
      return { skor: 5, alasan: "Nilai agunan >0% - <50% dari pinjaman (cakupan sebagian)." };
    }
    return { skor: 0, alasan: "Tidak ada agunan (0% dari pinjaman)." };
  }

  function generateSuggestions(labaBersih, rasioCicilan, marginPct, agunanPct, riwayat) {
    const saran = [];
    if (labaBersih <= 0) {
      saran.push(
        "Fokus pada efisiensi biaya operasional atau peningkatan omzet agar laba bersih bulanan menjadi positif."
      );
      return saran;
    }

    if (rasioCicilan !== null && rasioCicilan > 30) {
      saran.push(
        "Pertimbangkan tenor lebih panjang atau jumlah pinjaman lebih kecil agar rasio cicilan terhadap laba bersih <= 30%."
      );
    }
    if (marginPct < 20) {
      saran.push(
        "Evaluasi efisiensi biaya bahan baku atau operasional untuk meningkatkan margin laba bersih."
      );
    }
    if (agunanPct < 100 && saran.length < 2) {
      saran.push(
        "Menambah porsi nilai agunan dapat memperkuat profil cakupan pinjaman bila diperlukan."
      );
    }
    if ((riwayat === "Telat <= 30 hari" || riwayat === "Telat > 30 hari") && saran.length < 2) {
      saran.push(
        "Jaga ketepatan waktu pembayaran kewajiban berjalan untuk memperbaiki rekam jejak kredit."
      );
    }
    if (saran.length === 0) {
      saran.push("Pertahankan arus kas positif dan pencatatan keuangan usaha yang konsisten.");
    }
    return saran.slice(0, 2);
  }

  function calculateScore(input) {
    const omzet = Number(input.omzet) || 0;
    const biaya = Number(input.biaya) || 0;
    const cicilanLama = Number(input.cicilan_lama) || 0;
    const jumlah = Number(input.jumlah) || 0;
    const tenor = Number(input.tenor) || 1;
    const hasManualCicilan =
      input.perkiraan_cicilan_baru !== null &&
      input.perkiraan_cicilan_baru !== undefined &&
      String(input.perkiraan_cicilan_baru).trim() !== "";
    const cicilanBaru = hasManualCicilan
      ? Number(input.perkiraan_cicilan_baru)
      : jumlah / tenor;
    const riwayat = String(input.riwayat || "");
    const nilaiAgunan = Number(input.nilai_agunan) || 0;
    const lamaUsaha = Number(input.lama_usaha) || 0;

    const labaBersih = omzet - biaya;
    const totalCicilan = cicilanLama + cicilanBaru;
    const marginPct = omzet > 0 ? (labaBersih / omzet) * 100 : 0;
    const agunanPct = jumlah > 0 ? (nilaiAgunan / jumlah) * 100 : 0;

    let overrideLabaNegatif = false;
    let rasioCicilan = null;
    let cicilanRes;

    if (labaBersih <= 0) {
      overrideLabaNegatif = true;
      cicilanRes = {
        skor: 0,
        alasan: "Laba bersih <= 0, kapasitas arus kas belum mampu menutup cicilan.",
      };
    } else {
      rasioCicilan = (totalCicilan / labaBersih) * 100;
      cicilanRes = scoreRasioCicilan(rasioCicilan);
    }

    const skorRiwayat = Object.prototype.hasOwnProperty.call(RIWAYAT_SCORES, riwayat)
      ? RIWAYAT_SCORES[riwayat]
      : 0;
    let alasanRiwayat = "Pernah mengalami keterlambatan > 30 hari (0/20).";
    if (riwayat === "Lancar") {
      alasanRiwayat = "Riwayat pembayaran lancar tanpa tunggakan (20/20).";
    } else if (riwayat === "Restrukturisasi sudah lunas") {
      alasanRiwayat =
        "Restrukturisasi sudah lunas dinilai proporsional (14/20): di atas belum pernah kredit (12/20) dan di bawah lancar (20/20).";
    } else if (riwayat === "Belum pernah kredit") {
      alasanRiwayat = "Belum memiliki riwayat kredit sebelumnya (12/20).";
    } else if (riwayat === "Telat <= 30 hari") {
      alasanRiwayat = "Pernah mengalami keterlambatan <= 30 hari (8/20).";
    }

    const marginRes = scoreMarginLaba(marginPct);
    const lamaRes = scoreLamaUsaha(lamaUsaha);
    const agunanRes = scoreAgunan(agunanPct);

    const skorTotal =
      cicilanRes.skor + skorRiwayat + marginRes.skor + lamaRes.skor + agunanRes.skor;

    let klasifikasi = "Belum Layak";
    if (!overrideLabaNegatif) {
      if (skorTotal >= 75) klasifikasi = "Layak";
      else if (skorTotal >= 55) klasifikasi = "Dipertimbangkan";
    }

    const breakdown = [
      {
        nama: "Kapasitas Cicilan",
        skor: cicilanRes.skor,
        maks: 35,
        persentase: rasioCicilan !== null ? Number(rasioCicilan.toFixed(1)) : null,
        labelPersen: "Rasio Cicilan",
        alasan: cicilanRes.alasan,
      },
      {
        nama: "Riwayat Pembayaran",
        skor: skorRiwayat,
        maks: 20,
        persentase: null,
        labelPersen: riwayat,
        alasan: alasanRiwayat,
      },
      {
        nama: "Margin Laba Bersih",
        skor: marginRes.skor,
        maks: 15,
        persentase: Number(marginPct.toFixed(1)),
        labelPersen: "Margin Laba",
        alasan: marginRes.alasan,
      },
      {
        nama: "Lama Usaha",
        skor: lamaRes.skor,
        maks: 15,
        persentase: null,
        labelPersen: lamaUsaha + " tahun",
        alasan: lamaRes.alasan,
      },
      {
        nama: "Cakupan Agunan",
        skor: agunanRes.skor,
        maks: 15,
        persentase: Number(agunanPct.toFixed(1)),
        labelPersen: "Rasio Agunan",
        alasan: agunanRes.alasan,
      },
    ];

    const saran = generateSuggestions(
      labaBersih,
      rasioCicilan,
      marginPct,
      agunanPct,
      riwayat
    );

    return {
      laba_bersih: labaBersih,
      cicilan_baru: cicilanBaru,
      total_cicilan: totalCicilan,
      rasio_cicilan: rasioCicilan !== null ? Number(rasioCicilan.toFixed(1)) : null,
      margin_pct: Number(marginPct.toFixed(1)),
      agunan_pct: Number(agunanPct.toFixed(1)),
      skor_total: skorTotal,
      klasifikasi: klasifikasi,
      override_laba_negatif: overrideLabaNegatif,
      breakdown: breakdown,
      saran: saran,
    };
  }

  global.SkorScoring = {
    RIWAYAT_OPTIONS: RIWAYAT_OPTIONS,
    calculateScore: calculateScore,
    formatRupiah: formatRupiah,
  };
})(window);
