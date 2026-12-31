/* Logika terpusat role analis: Daftar Pengajuan, Laporan Keuangan, Moderasi Ulasan, Detail */
(function (global) {
  "use strict";

  function escHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function csvSafeCell(val) {
    if (typeof val === "number") return String(val);
    let s = String(val ?? "");
    if (/^[=+\-@\t\r]/.test(s)) {
      s = "'" + s;
    }
    return '"' + s.replace(/"/g, '""') + '"';
  }

  function bindLogout() {
    const btn = document.getElementById("btnLogout");
    if (btn) {
      btn.addEventListener("click", function () {
        global.SkorStorage.logout("../../index.html");
      });
    }
  }

  function showDeniedNoticeIfNeeded() {
    const params = new URLSearchParams(window.location.search);
    if (params.get("denied") === "1") {
      const box = document.getElementById("deniedNotice");
      if (box) {
        box.textContent = "Akses ditolak: Anda dialihkan kembali ke halaman Analis.";
        box.classList.remove("hidden");
      }
    }
  }

  function downloadFile(filename, content, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  /* --- 2. Daftar Pengajuan (Cari, Filter, Nama, Skor, Klasifikasi, Tombol Detail) --- */
  async function initDaftar() {
    await global.SkorStorage.ensureSeeded();
    const user = global.SkorStorage.requireRole("analis", "../../index.html");
    if (!user) return;
    bindLogout();
    showDeniedNoticeIfNeeded();

    const allApps = global.SkorStorage.getApplications();

    const getInitials = (name) => {
      const words = String(name || "").trim().split(/\s+/).filter(Boolean);
      if (words.length === 0) return "UK";
      if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
      return (words[0][0] + words[1][0]).toUpperCase();
    };

    const getTone = (klasifikasi, status) => {
      if (status === "Tolak / Belum Pantas" || klasifikasi === "Belum Layak") return "belum";
      if (klasifikasi === "Layak" || status === "ACC / Layak Lanjut") return "layak";
      return "dipertimbangkan";
    };

    const getScoreTone = (klasifikasi) => {
      if (klasifikasi === "Layak") return "layak";
      if (klasifikasi === "Dipertimbangkan") return "dipertimbangkan";
      return "belum";
    };

    const render = function () {
      const q = document.getElementById("searchInput").value.trim().toLowerCase();
      const k = document.getElementById("filterKlasifikasi").value;
      const statusFilterEl = document.getElementById("filterStatus");
      const s = statusFilterEl ? statusFilterEl.value : "";

      const filtered = allApps.filter((a) => {
        const st = a.status_verifikasi || "Menunggu Konfirmasi";
        const matchQ = q === "" ||
          String(a.nama_usaha || "").toLowerCase().includes(q) ||
          String(a.nama_pemohon || "").toLowerCase().includes(q);
        const matchK = k === "" || a.klasifikasi === k;
        const matchS = s === "" || st === s;
        return matchQ && matchK && matchS;
      });

      document.getElementById("resultCount").textContent =
        "Menampilkan " + filtered.length + " dari " + allApps.length + " pengajuan";

      const listEl = document.getElementById("floatingList");
      if (!listEl) return;

      if (filtered.length === 0) {
        listEl.innerHTML = '<div class="daftar-empty-card">Tidak ada pengajuan yang cocok dengan filter.</div>';
        return;
      }

      listEl.innerHTML = filtered.map((a) => {
        const st = a.status_verifikasi || "Menunggu Konfirmasi";
        const tone = getTone(a.klasifikasi, st);
        const scoreTone = getScoreTone(a.klasifikasi);
        const skorNum = Math.max(0, Math.min(100, Number(a.skor_total) || 0));
        const metaParts = [a.nama_pemohon, a.jenis].filter(Boolean);
        return (
          '<article class="floating-row-card accent-' + tone + '">' +
            '<div class="biz-cell">' +
              '<div class="biz-avatar avatar-' + tone + '" aria-hidden="true">' + escHtml(getInitials(a.nama_usaha)) + '</div>' +
              '<div class="biz-info">' +
                '<span class="biz-name">' + escHtml(a.nama_usaha) + '</span>' +
                (metaParts.length ? '<span class="biz-meta">' + escHtml(metaParts.join(" • ")) + '</span>' : '') +
              '</div>' +
            '</div>' +
            '<div class="score-cell">' +
              '<span class="score-value score-' + scoreTone + '">' + skorNum + '<span class="score-max">/100</span></span>' +
              '<div class="score-track" aria-hidden="true"><div class="score-fill fill-' + scoreTone + '" style="width:' + skorNum + '%;"></div></div>' +
            '</div>' +
            '<div class="row-badges-mobile">' +
              '<div class="badge-cell"><span class="badge ' + global.SkorStorage.badgeClass(a.klasifikasi) + '">' + escHtml(a.klasifikasi) + '</span></div>' +
              '<div class="badge-cell"><span class="badge ' + global.SkorStorage.statusBadgeClass(st) + '">' + escHtml(st) + '</span></div>' +
            '</div>' +
            '<div class="action-cell"><a class="btn-detail" href="detail.html?id=' + encodeURIComponent(a.id) + '">Lihat Detail</a></div>' +
          '</article>'
        );
      }).join("");
    };

    document.getElementById("searchInput").addEventListener("input", render);
    document.getElementById("filterKlasifikasi").addEventListener("change", render);
    const statusFilterEl = document.getElementById("filterStatus");
    if (statusFilterEl) statusFilterEl.addEventListener("change", render);
    render();
  }

  /* --- 3. Laporan Keuangan (Rekap, Cetak PDF, Export CSV & JSON sesuai filter) --- */
  async function initLaporan() {
    await global.SkorStorage.ensureSeeded();
    const user = global.SkorStorage.requireRole("analis", "../../index.html");
    if (!user) return;
    bindLogout();
    showDeniedNoticeIfNeeded();

    const allApps = global.SkorStorage.getApplications();
    let filteredApps = allApps.slice();

    const COLS = [
      ["nama_usaha", "Usaha"], ["omzet", "Omzet"], ["biaya", "Biaya Operasional"], ["laba_bersih", "Laba Bersih"],
      ["margin_persen", "Margin %"], ["riwayat", "Riwayat Pembayaran"], ["cicilan_lama", "Cicilan Lama"],
      ["cicilan_baru", "Cicilan Baru"], ["total_cicilan", "Total Cicilan/bln"], ["rasio_cicilan_persen", "Rasio Cicilan %"],
      ["jumlah_pinjaman", "Pinjaman"], ["tenor_bulan", "Tenor (bln)"], ["nilai_agunan", "Agunan"],
      ["rasio_agunan_persen", "Cakupan Agunan %"], ["skor", "Skor"], ["klasifikasi", "Klasifikasi"], ["override", "Override"],
      ["status_konfirmasi", "Status Konfirmasi"], ["alasan_admin", "Alasan Admin"], ["pemeriksa", "Pemeriksa"],
      ["tanggal_verifikasi", "Tgl Verifikasi"],
    ];
    const MONEY = ["omzet", "biaya", "laba_bersih", "cicilan_lama", "cicilan_baru", "total_cicilan", "jumlah_pinjaman", "nilai_agunan"];
    const show = (key, v) => MONEY.includes(key) ? global.SkorScoring.formatRupiah(v)
      : key === "tanggal_verifikasi" && v ? global.SkorStorage.formatTanggal(v) : v === "" ? "-" : v;
    let sortKey = "";
    let sortDir = 1;

    const buildRow = (a) => {
      const omzet = Number(a.omzet) || 0;
      const biaya = Number(a.biaya) || 0;
      const labaBersih = Number(a.laba_bersih);
      const cicilanLama = Number(a.cicilan_lama) || 0;
      const jumlahPinjaman = Number(a.jumlah) || 0;
      const tenorBulan = Number(a.tenor) || 1;
      const cicilanBaru = Number(a.cicilan_baru) || 0;
      const totalCicilan = cicilanLama + cicilanBaru;
      const isOverride = labaBersih <= 0 || Boolean(a.override_laba_negatif);

      return {
        nama_usaha: a.nama_usaha || "",
        omzet: omzet,
        biaya: biaya,
        laba_bersih: labaBersih,
        margin_persen: isOverride ? "-" : a.margin_pct,
        cicilan_lama: cicilanLama,
        jumlah_pinjaman: jumlahPinjaman,
        tenor_bulan: tenorBulan,
        cicilan_baru: cicilanBaru,
        total_cicilan: totalCicilan,
        rasio_cicilan_persen: isOverride || a.rasio_cicilan === null ? "-" : a.rasio_cicilan,
        nilai_agunan: Number(a.nilai_agunan) || 0,
        rasio_agunan_persen: a.agunan_pct,
        riwayat: a.riwayat || "",
        skor: Number(a.skor_total) || 0,
        klasifikasi: a.klasifikasi || "",
        override: isOverride ? "Ya" : "Tidak",
        status_konfirmasi: a.status_verifikasi || "Menunggu Konfirmasi",
        alasan_admin: a.alasan_analis || "",
        pemeriksa: a.pemeriksa || "",
        tanggal_verifikasi: a.tanggal_verifikasi || "",
      };
    };

    const computeRekap = (list, q, k) => {
      const uangKeluarSaatIni = list.reduce((s, a) => s + (Number(a.biaya) || 0) + (Number(a.cicilan_lama) || 0), 0);
      const proyeksiUangKeluar = list.reduce((s, a) => {
        const tc = (Number(a.cicilan_lama) || 0) + (Number(a.cicilan_baru) || 0);
        return s + (Number(a.biaya) || 0) + tc;
      }, 0);
      const totalPinjaman = list.reduce((s, a) => s + (Number(a.jumlah) || 0), 0);
      const avgSkor = list.length > 0
        ? Number((list.reduce((s, a) => s + (Number(a.skor_total) || 0), 0) / list.length).toFixed(1))
        : "-";
      return {
        tanggal_ekspor: new Date().toISOString(),
        filter_aktif: {
          pencarian: q || "(semua)",
          klasifikasi: k || "(semua)",
        },
        jumlah_pengajuan: list.length,
        total_biaya_operasional: list.reduce((s, a) => s + (Number(a.biaya) || 0), 0),
        uang_keluar_saat_ini: uangKeluarSaatIni,
        proyeksi_uang_keluar: proyeksiUangKeluar,
        total_pinjaman_diajukan: totalPinjaman,
        rata_rata_skor: avgSkor,
        distribusi_klasifikasi: {
          Layak: list.filter((a) => a.klasifikasi === "Layak").length,
          Dipertimbangkan: list.filter((a) => a.klasifikasi === "Dipertimbangkan").length,
          Belum_Layak: list.filter((a) => a.klasifikasi === "Belum Layak").length,
        },
      };
    };

    const render = function () {
      const q = document.getElementById("searchInput").value.trim().toLowerCase();
      const k = document.getElementById("filterKlasifikasi").value;
      filteredApps = allApps.filter((a) => {
        const matchQ = q === "" || String(a.nama_usaha || "").toLowerCase().includes(q);
        const matchK = k === "" || a.klasifikasi === k;
        return matchQ && matchK;
      });

      document.getElementById("resultCount").textContent =
        "Menampilkan " + filteredApps.length + " dari " + allApps.length + " pengajuan";

      const rekap = computeRekap(filteredApps, q, k);
      const rekapEl = document.getElementById("printRekapHeader");
      if (rekapEl) {
        const iconOut = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="12" y1="5" x2="12" y2="19"></line><polyline points="19 12 12 19 5 12"></polyline></svg>';
        const iconTrend = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"></polyline><polyline points="17 6 23 6 23 12"></polyline></svg>';
        const iconMoney = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="6" width="20" height="12" rx="2"></rect><circle cx="12" cy="12" r="2"></circle><path d="M6 12h.01M18 12h.01"></path></svg>';
        const iconScore = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>';
        rekapEl.innerHTML =
          '<div class="laporan-rekap-meta">' +
            '<span>Filter aktif: <strong>' + escHtml(rekap.filter_aktif.pencarian) + '</strong> &bull; Klasifikasi: <strong>' + escHtml(rekap.filter_aktif.klasifikasi) + '</strong></span>' +
            '<span class="tabular-nums">Diperbarui: <strong>' + escHtml(global.SkorStorage.formatTanggal(rekap.tanggal_ekspor)) + '</strong></span>' +
          '</div>' +
          '<div class="laporan-kpi-grid">' +
            '<div class="laporan-kpi-card kpi-blue">' +
              '<div class="laporan-kpi-top"><span class="laporan-kpi-label">Uang Keluar Saat Ini</span><div class="laporan-kpi-icon">' + iconOut + '</div></div>' +
              '<div class="laporan-kpi-num">' + global.SkorScoring.formatRupiah(rekap.uang_keluar_saat_ini) + '</div>' +
              '<span class="laporan-kpi-sub">Biaya + cicilan lama aktif</span>' +
            '</div>' +
            '<div class="laporan-kpi-card kpi-amber">' +
              '<div class="laporan-kpi-top"><span class="laporan-kpi-label">Proyeksi Uang Keluar</span><div class="laporan-kpi-icon">' + iconTrend + '</div></div>' +
              '<div class="laporan-kpi-num">' + global.SkorScoring.formatRupiah(rekap.proyeksi_uang_keluar) + '</div>' +
              '<span class="laporan-kpi-sub">Termasuk estimasi cicilan baru</span>' +
            '</div>' +
            '<div class="laporan-kpi-card kpi-navy">' +
              '<div class="laporan-kpi-top"><span class="laporan-kpi-label">Total Pinjaman Diajukan</span><div class="laporan-kpi-icon">' + iconMoney + '</div></div>' +
              '<div class="laporan-kpi-num">' + global.SkorScoring.formatRupiah(rekap.total_pinjaman_diajukan) + '</div>' +
              '<span class="laporan-kpi-sub">' + rekap.jumlah_pengajuan + ' pengajuan terfilter</span>' +
            '</div>' +
            '<div class="laporan-kpi-card kpi-green">' +
              '<div class="laporan-kpi-top"><span class="laporan-kpi-label">Rata-rata Skor</span><div class="laporan-kpi-icon">' + iconScore + '</div></div>' +
              '<div class="laporan-kpi-num">' + (rekap.rata_rata_skor === "-" ? "-" : rekap.rata_rata_skor + "/100") + '</div>' +
              '<span class="laporan-kpi-sub">Layak ' + rekap.distribusi_klasifikasi.Layak + ' &bull; Tinjau ' + rekap.distribusi_klasifikasi.Dipertimbangkan + ' &bull; Belum ' + rekap.distribusi_klasifikasi.Belum_Layak + '</span>' +
            '</div>' +
          '</div>';
      }

      const rows = filteredApps.map(buildRow);
      if (sortKey) rows.sort((x, y) => sortDir * (typeof x[sortKey] === "number" && typeof y[sortKey] === "number"
        ? x[sortKey] - y[sortKey] : String(x[sortKey]).localeCompare(String(y[sortKey]))));
      const empty = "Tidak ada data yang cocok dengan filter.";
      const rp = global.SkorScoring.formatRupiah;
      const badge = (r) => '<span class="badge ' + global.SkorStorage.badgeClass(r.klasifikasi) + '">' + escHtml(r.klasifikasi) + "</span>";
      const accent = (k) => k === "Layak" ? "accent-layak" : k === "Dipertimbangkan" ? "accent-dipertimbangkan" : "accent-belum";
      const numCell = (label, val, isNeg) =>
        '<div class="laporan-num' + (isNeg ? " num-neg" : "") + '">' +
          '<span class="laporan-num-label">' + label + '</span>' +
          '<span>' + escHtml(val) + '</span>' +
        '</div>';

      const listEl = document.getElementById("laporanList");
      if (listEl) {
        listEl.innerHTML = rows.length ? rows.map((r) =>
          '<article class="laporan-row-card ' + accent(r.klasifikasi) + '">' +
            '<div class="laporan-biz">' +
              '<span class="biz-name">' + escHtml(r.nama_usaha) + '</span>' +
              '<span class="biz-meta">Skor: ' + r.skor + '/100 &bull; Pinjaman: ' + escHtml(rp(r.jumlah_pinjaman)) + '</span>' +
            '</div>' +
            numCell("Omzet", rp(r.omzet), false) +
            numCell("Uang Keluar", rp(r.biaya), false) +
            numCell("Laba", rp(r.laba_bersih), Number(r.laba_bersih) < 0) +
            numCell("Cicilan Baru", rp(r.cicilan_baru), false) +
            numCell("Rasio", r.rasio_cicilan_persen === "-" ? "-" : r.rasio_cicilan_persen + "%", false) +
            '<div class="laporan-status-cell">' + badge(r) + '</div>' +
          '</article>'
        ).join("") : '<div class="daftar-empty-card">' + empty + '</div>';
      }

      document.querySelectorAll("#laporanHead .sort-btn").forEach((b) => {
        const bKey = b.dataset.sort === "rasio_cicilan" ? "rasio_cicilan_persen" : b.dataset.sort;
        const base = b.dataset.label || b.textContent.replace(/\s*[↑↓]$/, "");
        b.dataset.label = base;
        b.classList.toggle("active", bKey === sortKey);
        b.textContent = bKey === sortKey ? base + (sortDir === 1 ? " ↑" : " ↓") : base;
      });

      const blocks = rows.map((r) =>
        '<div class="mobile-app-card">' + COLS.map(([key, label]) =>
          '<div class="detail-row"><span>' + label + "</span><strong>" + escHtml(show(key, r[key])) + "</strong></div>"
        ).join("") + "</div>"
      ).join("") || "<p>" + empty + "</p>";
      document.getElementById("printDetail").innerHTML = blocks;
    };

    document.querySelector("#laporanHead").addEventListener("click", (e) => {
      const th = e.target.dataset.sort;
      const key = th === "rasio_cicilan" ? "rasio_cicilan_persen" : th;
      if (!key) return;
      sortDir = sortKey === key ? -sortDir : 1;
      sortKey = key;
      render();
    });

    document.getElementById("searchInput").addEventListener("input", render);
    document.getElementById("filterKlasifikasi").addEventListener("change", render);
    document.getElementById("btnPrintReport").addEventListener("click", () => window.print());

    document.getElementById("btnExportCsv").addEventListener("click", () => {
      const headers = COLS.map((c) => c[0]);
      const rows = filteredApps.map((a) => {
        const r = buildRow(a);
        return headers.map((h) => csvSafeCell(r[h])).join(",");
      });
      downloadFile("skorumkm-laporan-keuangan.csv", "\ufeff" + [headers.join(","), ...rows].join("\n"), "text/csv;charset=utf-8;");
    });

    document.getElementById("btnExportJson").addEventListener("click", () => {
      const q = document.getElementById("searchInput").value.trim();
      const k = document.getElementById("filterKlasifikasi").value;
      const payload = {
        metadata: computeRekap(filteredApps, q, k),
        data: filteredApps.map(buildRow),
      };
      downloadFile("skorumkm-laporan-keuangan.json", JSON.stringify(payload, null, 2), "application/json");
    });

    render();
  }

  /* --- 4. Moderasi Ulasan (ulasan.html) --- */
  async function initUlasan() {
    await global.SkorStorage.ensureSeeded();
    const user = global.SkorStorage.requireRole("analis", "../../index.html");
    if (!user) return;
    bindLogout();
    showDeniedNoticeIfNeeded();

    const S = global.SkorStorage;
    const list = document.getElementById("reviewModList");
    const filterBox = document.getElementById("ulasanFilterBtns");
    const filterSelect = document.getElementById("ulasanFilterSelect");
    const searchInput = document.getElementById("ulasanSearchInput");
    const kpiGrid = document.getElementById("ulasanKpiGrid");
    const countPill = document.getElementById("ulasanCount");
    const FILTERS = [
      ["semua", "Semua", () => true],
      ["keluhan", "Keluhan", (r) => r.kategori === "keluhan"],
      ["belum", "Belum dibalas", (r) => !r.reply && !r.is_example],
      ["pending", "Menunggu moderasi", (r) => r.status === "pending" && r.kategori !== "keluhan"],
      ["approved", "Disetujui", (r) => r.status === "approved" && r.kategori !== "keluhan"],
    ];
    let filter = "semua";

    const getInitials = (name) => {
      const words = String(name || "").trim().split(/\s+/).filter(Boolean);
      if (!words.length) return "UM";
      if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
      return (words[0][0] + words[1][0]).toUpperCase();
    };

    const getCardTone = (r) => {
      if (r.kategori === "keluhan") return r.reply ? "layak" : "belum";
      if (Number(r.rating) > 0 && Number(r.rating) <= 2) return "belum";
      if (r.status === "approved") return "layak";
      return "dipertimbangkan";
    };

    const badge = (r) => {
      if (r.kategori === "keluhan") {
        return r.reply ? '<span class="badge badge-layak">Keluhan Dijawab</span>' : '<span class="badge badge-belum">Keluhan Baru</span>';
      }
      if (r.status === "approved") return '<span class="badge badge-layak">Disetujui</span>';
      if (r.status === "hidden") return '<span class="badge badge-dipertimbangkan">Disembunyikan</span>';
      return '<span class="badge badge-dipertimbangkan">Menunggu</span>';
    };

    const starsHtml = (rating) => {
      const n = Math.max(0, Math.min(5, Math.round(Number(rating) || 0)));
      return '<span class="ulasan-rating"><span class="stars" aria-hidden="true">' + "★".repeat(n) + "☆".repeat(5 - n) + '</span><span>' + n + '/5</span></span>';
    };

    const btn = (action, id, cls, label) =>
      '<button type="button" class="btn-mod ' + cls + '" data-mod-action="' + action + '" data-review-id="' + escHtml(id) + '">' + label + '</button>';

    const render = () => {
      const allReviews = S.getReviews();
      const ulasanOnly = allReviews.filter((r) => r.kategori !== "keluhan" && Number(r.rating) > 0);
      const avgRating = ulasanOnly.length
        ? (ulasanOnly.reduce((s, r) => s + (Number(r.rating) || 0), 0) / ulasanOnly.length).toFixed(1)
        : "-";
      const keluhanOpen = allReviews.filter((r) => r.kategori === "keluhan" && !r.reply).length;
      const pendingCount = allReviews.filter((r) => r.status === "pending" && r.kategori !== "keluhan").length;

      if (kpiGrid) {
        const iconChat = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>';
        const iconStar = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg>';
        const iconAlert = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>';
        const iconClock = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>';
        kpiGrid.innerHTML =
          '<div class="laporan-kpi-card kpi-blue">' +
            '<div class="laporan-kpi-top"><span class="laporan-kpi-label">Total Ulasan &amp; Keluhan</span><div class="laporan-kpi-icon">' + iconChat + '</div></div>' +
            '<div class="laporan-kpi-num">' + allReviews.length + '</div>' +
            '<span class="laporan-kpi-sub">Semua pesan masuk</span>' +
          '</div>' +
          '<div class="laporan-kpi-card kpi-green">' +
            '<div class="laporan-kpi-top"><span class="laporan-kpi-label">Rata-rata Rating</span><div class="laporan-kpi-icon">' + iconStar + '</div></div>' +
            '<div class="laporan-kpi-num">' + (avgRating === "-" ? "-" : avgRating + "/5") + '</div>' +
            '<span class="laporan-kpi-sub">Dari ' + ulasanOnly.length + ' ulasan</span>' +
          '</div>' +
          '<div class="laporan-kpi-card kpi-amber">' +
            '<div class="laporan-kpi-top"><span class="laporan-kpi-label">Menunggu Moderasi</span><div class="laporan-kpi-icon">' + iconClock + '</div></div>' +
            '<div class="laporan-kpi-num">' + pendingCount + '</div>' +
            '<span class="laporan-kpi-sub">Ulasan perlu ditinjau</span>' +
          '</div>' +
          '<div class="laporan-kpi-card" style="border-top-color:#EF4444;">' +
            '<div class="laporan-kpi-top"><span class="laporan-kpi-label">Keluhan Belum Dibalas</span><div class="laporan-kpi-icon" style="background:#FEF2F2;color:#B91C1C;">' + iconAlert + '</div></div>' +
            '<div class="laporan-kpi-num">' + keluhanOpen + '</div>' +
            '<span class="laporan-kpi-sub">Perlu tindak lanjut segera</span>' +
          '</div>';
      }

      if (filterSelect) filterSelect.value = filter;
      filterBox.innerHTML = FILTERS.map((f) =>
        '<button type="button" class="ulasan-tab-btn' + (f[0] === filter ? " active" : "") + '" data-filter="' + f[0] + '">' + f[1] + '</button>'
      ).join("");

      const q = searchInput ? searchInput.value.trim().toLowerCase() : "";
      const activePred = FILTERS.find((f) => f[0] === filter)[2];
      const rows = allReviews.filter((r) => {
        if (!activePred(r)) return false;
        if (!q) return true;
        return String(r.display_name || "").toLowerCase().includes(q) || String(r.komentar || "").toLowerCase().includes(q);
      });

      if (countPill) countPill.textContent = "Menampilkan " + rows.length + " dari " + allReviews.length + " pesan";

      list.innerHTML = rows.length ? rows.map((r) => {
        const tone = getCardTone(r);
        const catBadge = r.kategori === "keluhan"
          ? '<span class="badge badge-belum">Keluhan</span>'
          : '<span class="badge badge-contoh">Ulasan</span>';
        const dateStr = r.created_at ? S.formatTanggal(r.created_at) : (r.is_example ? "Contoh ulasan" : "Tanggal tidak tercatat");
        return (
          '<article class="ulasan-card accent-' + tone + '">' +
            '<div class="ulasan-card-head">' +
              '<div class="biz-cell">' +
                '<div class="biz-avatar avatar-' + tone + '" aria-hidden="true">' + escHtml(getInitials(r.display_name)) + '</div>' +
                '<div class="biz-info">' +
                  '<span class="biz-name">' + escHtml(r.display_name) + '</span>' +
                  '<span class="biz-meta">' + escHtml(dateStr) + '</span>' +
                '</div>' +
              '</div>' +
              '<div class="ulasan-badges">' +
                (r.kategori === "keluhan" ? "" : starsHtml(r.rating)) +
                catBadge +
                badge(r) +
              '</div>' +
            '</div>' +
            '<p class="ulasan-message">' + escHtml(r.komentar) + '</p>' +
            (/^data:image\/[a-z+.-]+;base64,[A-Za-z0-9+/=]+$/i.test(r.foto || "")
              ? '<figure class="review-proof"><img src="' + r.foto + '" alt="Foto kiriman peminjam"><figcaption class="subtitle">Foto kiriman peminjam</figcaption></figure>'
              : '') +
            (r.reply
              ? '<div class="ulasan-reply-box"><span class="ulasan-reply-label">Balasan Admin Tersimpan</span><p class="ulasan-reply-text">' + escHtml(r.reply) + '</p></div>'
              : '') +
            '<div class="ulasan-editor">' +
              '<label class="ulasan-editor-label" for="reply-' + escHtml(r.id) + '">' + (r.reply ? "Perbarui balasan admin" : "Tulis balasan admin") + '</label>' +
              '<textarea class="review-input reply-input" id="reply-' + escHtml(r.id) + '" maxlength="500" placeholder="Tulis tanggapan yang jelas dan sopan...">' + escHtml(r.reply || "") + '</textarea>' +
              '<div class="ulasan-actions">' +
                btn("reply", r.id, "primary", r.reply ? "Simpan Balasan" : "Kirim Balasan") +
                (r.reply ? btn("unreply", r.id, "hide", "Hapus Balasan") : "") +
                (r.kategori === "keluhan" ? "" : btn("approve", r.id, "approve", "Setujui") + btn("hide", r.id, "hide", "Sembunyikan")) +
                btn("delete", r.id, "delete", "Hapus") +
              '</div>' +
            '</div>' +
          '</article>'
        );
      }).join("") : '<div class="daftar-empty-card">Tidak ada ulasan atau keluhan di kategori ini.</div>';
    };

    filterBox.addEventListener("click", (e) => {
      const b = e.target.closest("[data-filter]");
      if (b) { filter = b.getAttribute("data-filter"); render(); }
    });
    if (filterSelect) {
      filterSelect.addEventListener("change", () => { filter = filterSelect.value; render(); });
    }
    if (searchInput) {
      searchInput.addEventListener("input", render);
    }
    list.addEventListener("click", (e) => {
      const b = e.target.closest("[data-mod-action]");
      if (!b) return;
      const id = b.getAttribute("data-review-id");
      const action = b.getAttribute("data-mod-action");
      if (action === "approve") S.updateReviewStatus(id, "approved");
      else if (action === "hide") S.updateReviewStatus(id, "hidden");
      else if (action === "delete") S.deleteReview(id);
      else if (action === "unreply") S.deleteReviewReply(id);
      else if (action === "reply") {
        const text = document.getElementById("reply-" + id).value.trim();
        if (!text) return;
        S.updateReviewReply(id, text);
      }
      render();
    });
    window.addEventListener("storage", () => {
      const typing = Array.from(list.querySelectorAll("textarea")).some((t) => t.value !== t.defaultValue);
      if (!typing) render();
    });

    render();
  }

  /* --- 5. Detail Pengajuan --- */
  async function initDetail() {
    await global.SkorStorage.ensureSeeded();
    const user = global.SkorStorage.requireRole("analis", "../../index.html");
    if (!user) return;
    bindLogout();

    const id = new URLSearchParams(window.location.search).get("id");
    const data = id ? global.SkorStorage.getApplicationById(id) : null;
    if (!data) {
      const errBox = document.getElementById("errorBox");
      errBox.textContent = "Data pengajuan tidak ditemukan.";
      errBox.classList.remove("hidden");
      return;
    }

    document.getElementById("detailWrap").classList.remove("hidden");
    document.getElementById("usahaTitle").textContent = data.nama_usaha;
    document.getElementById("usahaMeta").textContent =
      "Pemohon: " + data.nama_pemohon + " (" + data.email + ") • " + data.jenis + " • " + data.lama_usaha + " tahun";

    if (data.override_laba_negatif) {
      const banner = document.getElementById("overrideBanner");
      banner.textContent =
        "Override Klasifikasi Aktif: Belum Layak — Laba bersih (" +
        global.SkorScoring.formatRupiah(data.laba_bersih) + ") bernilai <= 0.";
      banner.classList.remove("hidden");
    }

    document.getElementById("kpiSkor").textContent = data.skor_total + "/100";
    const badge = document.getElementById("badgeStatus");
    badge.textContent = data.klasifikasi;
    badge.className = "badge " + global.SkorStorage.badgeClass(data.klasifikasi);

    const isOverride = Number(data.laba_bersih) <= 0 || Boolean(data.override_laba_negatif);
    document.getElementById("kpiRasio").textContent = isOverride || data.rasio_cicilan === null ? "-" : data.rasio_cicilan + "%";
    document.getElementById("kpiMargin").textContent = isOverride ? "-" : data.margin_pct + "%";
    document.getElementById("kpiAgunan").textContent = data.agunan_pct + "%";

    document.getElementById("finRows").innerHTML =
      '<div class="detail-row"><span>Omzet Bulanan</span><strong class="tabular-nums">' + global.SkorScoring.formatRupiah(data.omzet) + '</strong></div>' +
      '<div class="detail-row"><span>Biaya Operasional</span><strong class="tabular-nums">' + global.SkorScoring.formatRupiah(data.biaya) + '</strong></div>' +
      '<div class="detail-row"><span>Laba Bersih</span><strong class="tabular-nums">' + global.SkorScoring.formatRupiah(data.laba_bersih) + '</strong></div>' +
      '<div class="detail-row"><span>Cicilan Lama</span><strong class="tabular-nums">' + global.SkorScoring.formatRupiah(data.cicilan_lama) + '</strong></div>' +
      '<div class="detail-row"><span>Estimasi Cicilan Baru</span><strong class="tabular-nums">' + global.SkorScoring.formatRupiah(data.cicilan_baru) + '</strong></div>' +
      '<div class="detail-row"><span>Total Cicilan Bulanan</span><strong>' + global.SkorScoring.formatRupiah((Number(data.cicilan_lama) || 0) + (Number(data.cicilan_baru) || 0)) + '</strong></div>' +
      '<div class="detail-row"><span>Rasio Cicilan / Laba</span><strong>' + (isOverride || data.rasio_cicilan === null ? "-" : data.rasio_cicilan + "%") + '</strong></div>';

    document.getElementById("loanRows").innerHTML =
      '<div class="detail-row"><span>Jumlah Pinjaman</span><strong class="tabular-nums">' + global.SkorScoring.formatRupiah(data.jumlah) + '</strong></div>' +
      '<div class="detail-row"><span>Tenor</span><strong class="tabular-nums">' + data.tenor + ' bulan</strong></div>' +
      '<div class="detail-row"><span>Nilai Agunan</span><strong class="tabular-nums">' + global.SkorScoring.formatRupiah(data.nilai_agunan) + '</strong></div>' +
      '<div class="detail-row"><span>Riwayat Pembayaran</span><strong>' + escHtml(data.riwayat) + '</strong></div>';

    document.getElementById("breakdownRows").innerHTML = data.breakdown.map((item) =>
      '<div class="detail-row">' +
        '<div class="indicator-row-body">' +
          '<strong>' + escHtml(item.nama) + '</strong>' +
          '<div class="subtitle">' + escHtml(item.alasan) + '</div>' +
          '<progress class="indicator-progress" max="' + item.maks + '" value="' + item.skor + '"></progress>' +
        '</div>' +
        '<strong class="tabular-nums">' + item.skor + '/' + item.maks + '</strong>' +
      '</div>'
    ).join("");

    const verifStatusEl = document.getElementById("verifStatus");
    const verifAlasanEl = document.getElementById("verifAlasan");
    const verifAlertEl = document.getElementById("verifAlert");
    const verifMetaEl = document.getElementById("verifMeta");
    const verifForm = document.getElementById("verifForm");

    if (verifStatusEl) verifStatusEl.value = data.status_verifikasi || "Menunggu Konfirmasi";
    if (verifAlasanEl) verifAlasanEl.value = data.alasan_analis || "";
    if (verifMetaEl && data.tanggal_verifikasi) {
      verifMetaEl.textContent =
        "Terakhir diperiksa oleh " + (data.pemeriksa || user.nama) +
        " pada " + global.SkorStorage.formatTanggal(data.tanggal_verifikasi);
    }

    if (verifForm) {
      verifForm.addEventListener("submit", function (e) {
        e.preventDefault();
        const st = verifStatusEl.value;
        const alasan = verifAlasanEl.value.trim();

        if (alasan.length < 5) {
          verifAlertEl.textContent = "Alasan / Catatan Admin wajib diisi (minimal 5 karakter).";
          verifAlertEl.className = "alert alert-error";
          verifAlasanEl.focus();
          return;
        }

        const updated = global.SkorStorage.updateApplicationStatus(data.id, st, alasan, user.nama);
        if (!updated) {
          verifAlertEl.textContent = "Tidak disimpan: pinjaman sudah dicairkan, status tidak bisa diturunkan.";
          verifAlertEl.className = "alert alert-error";
        }
        if (updated) {
          verifAlertEl.textContent = "Keputusan konfirmasi berhasil disimpan: " + st + ".";
          verifAlertEl.className = "alert alert-success";
          if (verifMetaEl) {
            verifMetaEl.textContent =
              "Terakhir diperiksa oleh " + updated.pemeriksa +
              " pada " + global.SkorStorage.formatTanggal(updated.tanggal_verifikasi);
          }
        }
      });
    }
  }

  /* --- 6. Pencairan & Pembayaran: atur tanggal, pencairan, konfirmasi pembayaran --- */
  async function initPembayaran() {
    const S = global.SkorStorage;
    await S.ensureSeeded();
    const user = S.requireRole("analis", "../../index.html");
    if (!user) return;
    bindLogout();
    const $ = (id) => document.getElementById(id);
    const rp = (n) => global.SkorScoring.formatRupiah(Number(n) || 0);
    const row = (l, v) => '<div class="detail-row"><span>' + l + "</span><strong>" + escHtml(v) + "</strong></div>";
    const msg = (text, ok) => { $("payAlert").textContent = text; $("payAlert").className = "alert alert-" + (ok ? "success" : "error"); };

    const render = () => {
      const bills = S.getBills();
      const allApps = S.getApplications();
      const todayIso = S.getTodayIso();
      $("simDateLabel").textContent = "Tanggal aktif: " + todayIso;
      $("analisNotifs").innerHTML = S.getNotifications(user).map((n) => '<div class="alert alert-error">' + escHtml(n.text) + "</div>").join("");

      const searchEl = $("paySearchInput");
      const statusEl = $("payFilterStatus");
      const q = searchEl ? searchEl.value.trim().toLowerCase() : "";
      const f = statusEl ? statusEl.value : "";
      const matchQ = (name) => q === "" || String(name || "").toLowerCase().includes(q);

      const allReady = allApps.filter((a) => a.status_verifikasi === "ACC / Layak Lanjut" && !bills.some((b) => b.application_id === a.id));
      const allPending = [];
      bills.forEach((b) => b.installments.forEach((i) => { if (i.status === "Menunggu Konfirmasi") allPending.push([b, i]); }));

      const totalDicairkan = bills.reduce((s, b) => s + (Number(b.jumlah) || 0), 0);
      const totalLunas = bills.reduce((s, b) =>
        s + b.installments.filter((i) => i.status === "Lunas").reduce((x, i) => x + (Number(i.nominal) || 0), 0), 0);

      const kpiEl = $("payKpiGrid");
      if (kpiEl) {
        const iconClock = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>';
        const iconCheck = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>';
        const iconCash = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="6" width="20" height="12" rx="2"></rect><circle cx="12" cy="12" r="2"></circle><path d="M6 12h.01M18 12h.01"></path></svg>';
        const iconIn = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="12" y1="19" x2="12" y2="5"></line><polyline points="5 12 12 5 19 12"></polyline></svg>';
        kpiEl.innerHTML =
          '<div class="laporan-kpi-card kpi-amber">' +
            '<div class="laporan-kpi-top"><span class="laporan-kpi-label">Menunggu Pencairan</span><div class="laporan-kpi-icon">' + iconClock + '</div></div>' +
            '<div class="laporan-kpi-num">' + allReady.length + '</div>' +
            '<span class="laporan-kpi-sub">Pengajuan ACC siap cair</span>' +
          '</div>' +
          '<div class="laporan-kpi-card kpi-blue">' +
            '<div class="laporan-kpi-top"><span class="laporan-kpi-label">Menunggu Konfirmasi</span><div class="laporan-kpi-icon">' + iconCheck + '</div></div>' +
            '<div class="laporan-kpi-num">' + allPending.length + '</div>' +
            '<span class="laporan-kpi-sub">Bukti angsuran perlu dicek</span>' +
          '</div>' +
          '<div class="laporan-kpi-card kpi-navy">' +
            '<div class="laporan-kpi-top"><span class="laporan-kpi-label">Total Dana Dicairkan</span><div class="laporan-kpi-icon">' + iconCash + '</div></div>' +
            '<div class="laporan-kpi-num">' + rp(totalDicairkan) + '</div>' +
            '<span class="laporan-kpi-sub">' + bills.length + ' pinjaman aktif/lunas</span>' +
          '</div>' +
          '<div class="laporan-kpi-card kpi-green">' +
            '<div class="laporan-kpi-top"><span class="laporan-kpi-label">Angsuran Lunas</span><div class="laporan-kpi-icon">' + iconIn + '</div></div>' +
            '<div class="laporan-kpi-num">' + rp(totalLunas) + '</div>' +
            '<span class="laporan-kpi-sub">Total pembayaran terverifikasi</span>' +
          '</div>';
      }

      const readyRows = allReady.filter((a) => matchQ(a.nama_usaha));
      const pendingRows = allPending.filter(([b]) => matchQ(b.nama_usaha));
      const billRows = bills.filter((b) => matchQ(b.nama_usaha));

      if ($("sectionReady")) $("sectionReady").classList.toggle("hidden", f !== "" && f !== "siap");
      if ($("sectionPending")) $("sectionPending").classList.toggle("hidden", f !== "" && f !== "konfirmasi");
      if ($("sectionBills")) $("sectionBills").classList.toggle("hidden", f !== "" && f !== "dicairkan");

      if ($("readyCount")) $("readyCount").textContent = readyRows.length + " pengajuan";
      if ($("pendingCount")) $("pendingCount").textContent = pendingRows.length + " antrean";
      if ($("billsCount")) $("billsCount").textContent = billRows.length + " pinjaman";

      const moneyCell = (label, value) =>
        '<div class="pay-money"><span class="pay-money-label">' + label + '</span><span>' + escHtml(value) + '</span></div>';

      // Hanya pinjaman yang sudah di-ACC dan belum dicairkan yang muncul untuk diatur tanggalnya
      $("readyList").innerHTML = readyRows.map((a) =>
        '<article class="pay-row-card accent-dipertimbangkan">' +
          '<div class="pay-row-main pay-grid-ready">' +
            '<div class="biz-info">' +
              '<span class="biz-name">' + escHtml(a.nama_usaha) + '</span>' +
              '<span class="biz-meta">Tenor ' + a.tenor + ' bulan &bull; ' + escHtml(a.alasan_analis || "ACC oleh analis") + '</span>' +
            '</div>' +
            moneyCell("Pinjaman", rp(a.jumlah)) +
            moneyCell("Cicilan Baru", rp(a.cicilan_baru)) +
            '<div class="pay-center"><span class="badge badge-dipertimbangkan">Siap Dicairkan</span></div>' +
            '<div class="pay-center"><a class="btn-detail" href="detail.html?id=' + encodeURIComponent(a.id) + '">Lihat Detail</a></div>' +
          '</div>' +
          (a.klasifikasi === "Layak"
            ? '<div class="pay-cair-controls">' +
                '<label class="pay-field">Jatuh tempo pertama<input type="date" class="input-due"></label>' +
                '<label class="pay-field">Bukti transfer (screenshot)<input type="file" accept="image/*" class="input-proof"></label>' +
                '<button type="button" class="btn-pay btn-pay-primary" data-cair="' + escHtml(a.id) + '">Tetapkan Tanggal &amp; Cairkan</button>' +
              '</div>'
            : '<p class="subtitle" style="margin-top:10px;">Hanya klasifikasi Layak yang bisa dicairkan.</p>') +
        '</article>'
      ).join("") || '<div class="daftar-empty-card">Belum ada pinjaman yang di-ACC dan menunggu pencairan.</div>';

      $("pendingPayList").innerHTML = pendingRows.map(([b, i]) => {
        const d = ' data-bill="' + escHtml(b.id) + '" data-bulan="' + i.bulan_ke + '"';
        return (
          '<article class="pay-row-card accent-dipertimbangkan">' +
            '<div class="pay-row-main pay-grid-pending">' +
              '<div class="biz-info">' +
                '<span class="biz-name">' + escHtml(b.nama_usaha) + '</span>' +
                '<span class="biz-meta">Bulan ke-' + i.bulan_ke + ' &bull; ' + escHtml(i.bank) + ' &bull; ' + escHtml(i.paid_at) + '</span>' +
              '</div>' +
              moneyCell("Nominal", rp(i.nominal)) +
              '<div class="pay-center"><span class="badge badge-dipertimbangkan">Menunggu Konfirmasi</span></div>' +
              '<div class="pay-proof-links">' + (S.proofHtml(i.bukti, "Lihat Bukti") || '<span class="biz-meta">Tidak ada bukti</span>') + '</div>' +
              '<div class="pay-actions-inline">' +
                '<button type="button" class="btn-pay btn-pay-primary" data-ok="1"' + d + '>Konfirmasi</button>' +
                '<button type="button" class="btn-pay btn-pay-reject" data-ok="0"' + d + '>Tolak</button>' +
              '</div>' +
            '</div>' +
          '</article>'
        );
      }).join("") || '<div class="daftar-empty-card">Tidak ada antrean konfirmasi pembayaran.</div>';

      $("allBillsList").innerHTML = billRows.map((b) => {
        const lunasCount = b.installments.filter((i) => i.status === "Lunas").length;
        const next = b.installments.find((i) => i.status !== "Lunas");
        const isAllLunas = !next;
        const isLate = next && next.jatuh_tempo < todayIso;
        const accent = isLate ? "accent-belum" : isAllLunas ? "accent-layak" : "accent-layak";
        const badgeHtml = isAllLunas
          ? '<span class="badge badge-contoh">Lunas</span>'
          : isLate
            ? '<span class="badge badge-belum">Terlambat</span>'
            : '<span class="badge badge-layak">Berjalan</span>';
        const pct = b.tenor ? Math.round((lunasCount / b.tenor) * 100) : 0;
        const buktiLinks = [
          S.proofHtml(b.bukti_cair, "Bukti pencairan"),
          ...b.installments.filter((i) => i.status === "Lunas").map((i) => S.proofHtml(i.bukti, "Bukti bln " + i.bulan_ke)),
        ].filter(Boolean).join("");
        return (
          '<article class="pay-row-card ' + accent + '">' +
            '<div class="pay-row-main pay-grid-bills">' +
              '<div class="biz-info">' +
                '<span class="biz-name">' + escHtml(b.nama_usaha) + '</span>' +
                '<span class="biz-meta">' + (next ? 'Jatuh tempo: ' + escHtml(next.jatuh_tempo) : 'Seluruh cicilan selesai') + '</span>' +
              '</div>' +
              moneyCell("Nominal Berikutnya", next ? rp(next.nominal) : "Selesai") +
              '<div class="pay-center">' +
                '<span class="pay-progress-text">' + lunasCount + ' / ' + b.tenor + ' bln</span>' +
                '<div class="score-track" style="max-width:96px;" aria-hidden="true"><div class="score-fill fill-' + (isLate ? "belum" : "layak") + '" style="width:' + pct + '%;"></div></div>' +
              '</div>' +
              '<div class="pay-center">' + badgeHtml + '</div>' +
              '<div class="pay-proof-links">' + (buktiLinks || '<span class="biz-meta">-</span>') + '</div>' +
            '</div>' +
          '</article>'
        );
      }).join("") || '<div class="daftar-empty-card">Belum ada pinjaman dicairkan.</div>';
    };

    const paySearchEl = $("paySearchInput");
    const payStatusEl = $("payFilterStatus");
    if (paySearchEl) paySearchEl.addEventListener("input", render);
    if (payStatusEl) payStatusEl.addEventListener("change", render);

    document.querySelector("main").addEventListener("click", async (e) => {
      const t = e.target;
      if (t.dataset.cair) {
        const card = t.parentElement;
        const proof = await S.readProof(card.querySelector(".input-proof").files[0]);
        const r = S.disburseApplication(t.dataset.cair, user.nama, card.querySelector(".input-due").value, proof);
        msg(r.ok ? "Pinjaman dicairkan." : r.message, r.ok);
        if (!r.ok) return;
      } else if (t.dataset.bill) {
        S.confirmBillPayment(t.dataset.bill, Number(t.dataset.bulan), t.dataset.ok === "1", user.nama);
        msg("Keputusan pembayaran disimpan.", true);
      } else if (t.id === "btnApplySimDate") {
        S.setSimulatedDate($("simDateInput").value);
      } else if (t.id === "btnResetSimDate") {
        S.resetSimulatedDate();
      } else return;
      render();
    });
    render();
  }

  global.AnalisApp = {
    initPembayaran: initPembayaran,
    initDaftar: initDaftar,
    initLaporan: initLaporan,
    initUlasan: initUlasan,
    initDetail: initDetail,
  };
})(window);
