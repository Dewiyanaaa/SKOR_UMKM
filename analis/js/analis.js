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

    const render = function () {
      const q = document.getElementById("searchInput").value.trim().toLowerCase();
      const k = document.getElementById("filterKlasifikasi").value;
      const filtered = allApps.filter((a) => {
        const matchQ = q === "" || String(a.nama_usaha || "").toLowerCase().includes(q);
        const matchK = k === "" || a.klasifikasi === k;
        return matchQ && matchK;
      });

      document.getElementById("resultCount").textContent =
        "Menampilkan " + filtered.length + " dari " + allApps.length + " pengajuan";

      const body = document.getElementById("tableBody");
      const cardsEl = document.getElementById("mobileCards");

      if (filtered.length === 0) {
        if (body) body.innerHTML = '<tr><td colspan="5">Tidak ada pengajuan yang cocok dengan filter.</td></tr>';
        if (cardsEl) cardsEl.innerHTML = '<p class="subtitle">Tidak ada pengajuan yang cocok dengan filter.</p>';
        return;
      }

      if (body) {
        body.innerHTML = filtered.map((a) => {
          const st = a.status_verifikasi || "Menunggu Konfirmasi";
          return (
            '<tr>' +
              '<td><strong>' + escHtml(a.nama_usaha) + '</strong></td>' +
              '<td class="tabular-nums"><strong>' + a.skor_total + '</strong></td>' +
              '<td><span class="badge ' + global.SkorStorage.badgeClass(a.klasifikasi) + '">' + escHtml(a.klasifikasi) + '</span></td>' +
              '<td><span class="badge ' + global.SkorStorage.statusBadgeClass(st) + '">' + escHtml(st) + '</span></td>' +
              '<td><a class="link-detail" href="detail.html?id=' + encodeURIComponent(a.id) + '">Detail</a></td>' +
            '</tr>'
          );
        }).join("");
      }

      if (cardsEl) {
        cardsEl.innerHTML = filtered.map((a) => {
          const st = a.status_verifikasi || "Menunggu Konfirmasi";
          return (
            '<div class="mobile-app-card">' +
              '<div class="card-row">' +
                '<strong>' + escHtml(a.nama_usaha) + '</strong>' +
                '<span class="badge ' + global.SkorStorage.badgeClass(a.klasifikasi) + '">' + escHtml(a.klasifikasi) + '</span>' +
              '</div>' +
              '<div class="card-row tabular-nums">' +
                '<span>Skor: <strong>' + a.skor_total + '</strong></span>' +
                '<span class="badge ' + global.SkorStorage.statusBadgeClass(st) + '">' + escHtml(st) + '</span>' +
              '</div>' +
              '<a class="link-detail" href="detail.html?id=' + encodeURIComponent(a.id) + '">Detail &rarr;</a>' +
            '</div>'
          );
        }).join("");
      }
    };

    document.getElementById("searchInput").addEventListener("input", render);
    document.getElementById("filterKlasifikasi").addEventListener("change", render);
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
        rekapEl.innerHTML =
          '<div class="card-row" style="margin-bottom:8px;">' +
            '<strong>Rekap Laporan Keuangan SkorUMKM</strong>' +
            '<span class="subtitle tabular-nums">Tanggal: ' + escHtml(global.SkorStorage.formatTanggal(rekap.tanggal_ekspor)) + '</span>' +
          '</div>' +
          '<div class="subtitle" style="margin-bottom:10px;">Filter aktif: Pencarian <strong>' + escHtml(rekap.filter_aktif.pencarian) + '</strong> | Klasifikasi <strong>' + escHtml(rekap.filter_aktif.klasifikasi) + '</strong></div>' +
          '<div class="kpi-grid">' +
            '<div><div class="eyebrow">Uang Keluar Saat Ini</div><strong class="tabular-nums">' + global.SkorScoring.formatRupiah(rekap.uang_keluar_saat_ini) + '</strong></div>' +
            '<div><div class="eyebrow">Proyeksi Uang Keluar</div><strong class="tabular-nums">' + global.SkorScoring.formatRupiah(rekap.proyeksi_uang_keluar) + '</strong></div>' +
            '<div><div class="eyebrow">Total Pinjaman Diajukan</div><strong class="tabular-nums">' + global.SkorScoring.formatRupiah(rekap.total_pinjaman_diajukan) + '</strong></div>' +
            '<div><div class="eyebrow">Rata-rata Skor</div><strong class="tabular-nums">' + (rekap.rata_rata_skor === "-" ? "-" : rekap.rata_rata_skor + "/100") + '</strong></div>' +
            '<div><div class="eyebrow">Distribusi</div><strong class="tabular-nums">Layak ' + rekap.distribusi_klasifikasi.Layak + ' | Dipertimbangkan ' + rekap.distribusi_klasifikasi.Dipertimbangkan + ' | Belum ' + rekap.distribusi_klasifikasi.Belum_Layak + '</strong></div>' +
          '</div>';
      }

      const rows = filteredApps.map(buildRow);
      if (sortKey) rows.sort((x, y) => sortDir * (typeof x[sortKey] === "number" && typeof y[sortKey] === "number"
        ? x[sortKey] - y[sortKey] : String(x[sortKey]).localeCompare(String(y[sortKey]))));
      const empty = "Tidak ada data yang cocok dengan filter.";
      const rp = global.SkorScoring.formatRupiah;
      const badge = (r) => '<span class="badge ' + global.SkorStorage.badgeClass(r.klasifikasi) + '">' + escHtml(r.klasifikasi) + "</span>";
      const num = (v) => '<td class="tabular-nums" style="text-align:right">' + escHtml(v) + "</td>";
      document.getElementById("laporanBody").innerHTML = rows.map((r) =>
        "<tr><td><strong>" + escHtml(r.nama_usaha) + "</strong></td>" + num(rp(r.omzet)) + num(rp(r.biaya)) + num(rp(r.laba_bersih)) +
        num(rp(r.cicilan_baru)) + num(r.rasio_cicilan_persen === "-" ? "-" : r.rasio_cicilan_persen + "%") + "<td>" + badge(r) + "</td></tr>"
      ).join("") || '<tr><td colspan="7">' + empty + "</td></tr>";
      const blocks = rows.map((r) =>
        '<div class="mobile-app-card">' + COLS.map(([key, label]) =>
          '<div class="detail-row"><span>' + label + "</span><strong>" + escHtml(show(key, r[key])) + "</strong></div>"
        ).join("") + "</div>"
      ).join("") || "<p>" + empty + "</p>";
      document.getElementById("laporanMobileCards").innerHTML = rows.map((r) =>
        '<div class="mobile-app-card"><div class="card-row"><strong>' + escHtml(r.nama_usaha) + "</strong>" + badge(r) + "</div>" +
        '<div class="subtitle tabular-nums">Omzet: ' + rp(r.omzet) + " | Biaya: " + rp(r.biaya) + "</div>" +
        '<div class="subtitle tabular-nums">Pinjaman: ' + rp(r.jumlah_pinjaman) + " | Skor: <strong>" + r.skor + "</strong></div></div>"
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
    const FILTERS = [
      ["semua", "Semua", () => true],
      ["keluhan", "Keluhan", (r) => r.kategori === "keluhan"],
      ["belum", "Belum dibalas", (r) => !r.reply && !r.is_example],
      ["pending", "Menunggu moderasi", (r) => r.status === "pending" && r.kategori !== "keluhan"],
    ];
    let filter = "semua";

    const badge = (r) => {
      if (r.kategori === "keluhan") {
        return r.reply ? '<span class="badge badge-layak">Keluhan dijawab</span>' : '<span class="badge badge-belum">Keluhan baru</span>';
      }
      if (r.status === "approved") return '<span class="badge badge-layak">Disetujui</span>';
      if (r.status === "hidden") return '<span class="badge badge-dipertimbangkan">Disembunyikan</span>';
      return '<span class="badge badge-belum">Menunggu</span>';
    };

    const btn = (action, id, cls, label) =>
      '<button type="button" class="btn-mod ' + cls + '" data-mod-action="' + action + '" data-review-id="' + escHtml(id) + '">' + label + '</button>';

    const render = () => {
      filterBox.innerHTML = FILTERS.map((f) =>
        '<button type="button" class="btn ' + (f[0] === filter ? "btn-primary" : "btn-secondary") + '" data-filter="' + f[0] + '">' + f[1] + '</button>'
      ).join("");
      const rows = S.getReviews().filter(FILTERS.find((f) => f[0] === filter)[2]);
      list.innerHTML = rows.length ? rows.map((r) =>
        '<article class="card">' +
          '<div class="card-row"><strong>' + escHtml(r.display_name) + '</strong>' + badge(r) + '</div>' +
          (r.kategori === "keluhan" ? "" : '<div class="subtitle">' + Number(r.rating) + ' dari 5 bintang</div>') +
          '<p>' + escHtml(r.komentar) + '</p>' +
          (/^data:image\/[a-z+.-]+;base64,[A-Za-z0-9+/=]+$/i.test(r.foto || "")
            ? '<figure class="review-proof"><img src="' + r.foto + '" alt="Foto kiriman peminjam"><figcaption class="subtitle">Foto kiriman peminjam</figcaption></figure>'
            : '') +
          '<label class="subtitle" for="reply-' + escHtml(r.id) + '">Balasan admin</label>' +
          '<textarea class="review-input reply-input" id="reply-' + escHtml(r.id) + '" maxlength="500">' + escHtml(r.reply || "") + '</textarea>' +
          '<div class="mod-actions">' +
            btn("reply", r.id, "approve", r.reply ? "Simpan balasan" : "Kirim balasan") +
            (r.reply ? btn("unreply", r.id, "hide", "Hapus balasan") : "") +
            (r.kategori === "keluhan" ? "" : btn("approve", r.id, "approve", "Setujui") + btn("hide", r.id, "hide", "Sembunyikan")) +
            btn("delete", r.id, "delete", "Hapus") +
          '</div>' +
        '</article>'
      ).join("") : '<div class="card"><p class="subtitle">Tidak ada ulasan atau keluhan di kategori ini.</p></div>';
    };

    filterBox.addEventListener("click", (e) => {
      const b = e.target.closest("[data-filter]");
      if (b) { filter = b.getAttribute("data-filter"); render(); }
    });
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
      $("simDateLabel").textContent = "Tanggal aktif: " + S.getTodayIso();
      $("analisNotifs").innerHTML = S.getNotifications(user).map((n) => '<div class="alert alert-error">' + escHtml(n.text) + "</div>").join("");

      // Hanya pinjaman yang sudah di-ACC dan belum dicairkan yang muncul untuk diatur tanggalnya
      $("readyList").innerHTML = S.getApplications()
        .filter((a) => a.status_verifikasi === "ACC / Layak Lanjut" && !bills.some((b) => b.application_id === a.id))
        .map((a) =>
          '<div class="mobile-app-card"><strong>' + escHtml(a.nama_usaha) + "</strong>" +
          row("Jumlah pinjaman", rp(a.jumlah)) + row("Tenor", a.tenor + " bulan") +
          row("Perkiraan cicilan baru", rp(a.cicilan_baru)) + row("Alasan Admin", a.alasan_analis || "-") +
          '<a class="link-detail" href="detail.html?id=' + encodeURIComponent(a.id) + '">Lihat detail &rarr;</a>' +
          (a.klasifikasi === "Layak"
            ? '<div class="form-group"><label>Jatuh tempo pertama <input type="date" class="input-due"></label></div>' +
              '<div class="form-group"><label>Bukti transfer (screenshot) <input type="file" accept="image/*" class="input-proof" style="max-width:100%;"></label></div>' +
              '<button class="btn btn-primary" data-cair="' + escHtml(a.id) + '">Tetapkan tanggal &amp; cairkan</button>'
            : '<p class="subtitle">Hanya klasifikasi Layak yang bisa dicairkan.</p>') +
          "</div>"
        ).join("") || '<p class="subtitle">Belum ada pinjaman yang di-ACC dan menunggu tanggal.</p>';

      const pending = [];
      bills.forEach((b) => b.installments.forEach((i) => { if (i.status === "Menunggu Konfirmasi") pending.push([b, i]); }));
      $("pendingPayList").innerHTML = pending.map(([b, i]) => {
        const d = ' data-bill="' + escHtml(b.id) + '" data-bulan="' + i.bulan_ke + '"';
        return '<div class="mobile-app-card">' + row(escHtml(b.nama_usaha) + " • bulan " + i.bulan_ke, rp(i.nominal)) +
          row("Metode / tanggal", i.bank + " • " + i.paid_at) +
          (S.proofHtml(i.bukti, "Lihat bukti bayar") || '<p class="subtitle">Tidak ada bukti.</p>') +
          '<button class="btn btn-primary" data-ok="1"' + d + '>Konfirmasi</button><button class="btn btn-secondary" data-ok="0"' + d + ">Tolak</button></div>";
      }).join("") || '<p class="subtitle">Tidak ada antrean.</p>';

      $("allBillsList").innerHTML = bills.map((b) => {
        const next = b.installments.find((i) => i.status !== "Lunas");
        return '<div class="mobile-app-card"><strong>' + escHtml(b.nama_usaha) + "</strong>" +
          row("Lunas", b.installments.filter((i) => i.status === "Lunas").length + " dari " + b.tenor) +
          row("Jatuh tempo berikutnya", next ? next.jatuh_tempo + " • " + rp(next.nominal) : "Selesai") +
          S.proofHtml(b.bukti_cair, "Bukti transfer pencairan") +
          b.installments.filter((i) => i.status === "Lunas").map((i) => S.proofHtml(i.bukti, "Bukti bayar bulan " + i.bulan_ke)).join("") + "</div>";
      }).join("") || '<p class="subtitle">Belum ada pinjaman dicairkan.</p>';
    };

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
