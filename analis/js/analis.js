/* Logika terpusat role analis: KPI, pencarian, filter, card-view < 768px, export CSV/JSON */
(function (global) {
  "use strict";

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
        box.textContent = "Akses ditolak: Anda dialihkan kembali ke halaman sesuai role Anda.";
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

  /* --- 1. Dashboard Analis --- */
  async function initDashboard() {
    await global.SkorStorage.ensureSeeded();
    const user = global.SkorStorage.requireRole("analis", "../../index.html");
    if (!user) return;
    bindLogout();
    showDeniedNoticeIfNeeded();

    const apps = global.SkorStorage.getApplications();
    const total = apps.length;
    const layak = apps.filter((a) => a.klasifikasi === "Layak").length;
    const dipertimbangkan = apps.filter((a) => a.klasifikasi === "Dipertimbangkan").length;
    const belum = apps.filter((a) => a.klasifikasi === "Belum Layak").length;
    const avg = total > 0 ? (apps.reduce((s, a) => s + a.skor_total, 0) / total).toFixed(1) : "0";

    document.getElementById("kpiTotal").textContent = total;
    document.getElementById("kpiAvg").textContent = avg;
    document.getElementById("kpiLayak").textContent = layak;
    document.getElementById("kpiDipertimbangkan").textContent = dipertimbangkan;
    document.getElementById("kpiBelum").textContent = belum;

    // Render grafik distribusi klasifikasi di atas Pengajuan Terbaru
    const distEl = document.getElementById("distChart");
    if (distEl) {
      const denom = total > 0 ? total : 1;
      const items = [
        { label: "Layak (≥75)", count: layak, cls: "green" },
        { label: "Dipertimbangkan (55–<75)", count: dipertimbangkan, cls: "amber" },
        { label: "Belum Layak (<55 / Laba ≤0)", count: belum, cls: "red" },
      ];
      distEl.innerHTML = items.map((it) => {
        const pct = total > 0 ? Math.round((it.count / denom) * 100) : 0;
        return (
          '<div>' +
            '<div class="card-row">' +
              '<strong>' + it.label + '</strong>' +
              '<span class="tabular-nums">' + it.count + ' pengajuan (' + pct + '%)</span>' +
            '</div>' +
            '<div class="dist-bar-track">' +
              '<div class="dist-bar-fill ' + it.cls + '" style="width:' + pct + '%;"></div>' +
            '</div>' +
          '</div>'
        );
      }).join("");
    }

    const body = document.getElementById("recentBody");
    const cardsEl = document.getElementById("recentCards");
    const recent = apps.slice(0, 5);

    if (recent.length === 0) {
      if (body) body.innerHTML = '<tr><td colspan="6">Belum ada data pengajuan.</td></tr>';
      if (cardsEl) cardsEl.innerHTML = '<p class="subtitle">Belum ada data pengajuan.</p>';
      return;
    }

    if (body) {
      body.innerHTML = recent.map((a) =>
        '<tr>' +
          '<td><strong>' + a.nama_usaha + '</strong></td>' +
          '<td>' + a.jenis + '</td>' +
          '<td class="tabular-nums">' + global.SkorScoring.formatRupiah(a.jumlah) + '</td>' +
          '<td class="tabular-nums"><strong>' + a.skor_total + '</strong></td>' +
          '<td><span class="badge ' + global.SkorStorage.badgeClass(a.klasifikasi) + '">' + a.klasifikasi + '</span></td>' +
          '<td><a class="link-detail" href="detail.html?id=' + encodeURIComponent(a.id) + '">Detail</a></td>' +
        '</tr>'
      ).join("");
    }

    if (cardsEl) {
      cardsEl.innerHTML = recent.map((a) =>
        '<div class="mobile-app-card">' +
          '<div class="card-row">' +
            '<strong>' + a.nama_usaha + '</strong>' +
            '<span class="badge ' + global.SkorStorage.badgeClass(a.klasifikasi) + '">' + a.klasifikasi + '</span>' +
          '</div>' +
          '<div class="subtitle tabular-nums">' + a.jenis + ' &bull; ' + global.SkorScoring.formatRupiah(a.jumlah) + '</div>' +
          '<div class="card-row">' +
            '<strong class="tabular-nums">Skor: ' + a.skor_total + '/100</strong>' +
            '<a class="link-detail" href="detail.html?id=' + encodeURIComponent(a.id) + '">Detail &rarr;</a>' +
          '</div>' +
        '</div>'
      ).join("");
    }

    /* --- Moderasi Rating & Testimoni --- */
    const modBody = document.getElementById("reviewModBody");
    const modCards = document.getElementById("reviewModCards");

    const statusBadge = (status) => {
      if (status === "approved") return '<span class="badge badge-layak">Disetujui</span>';
      if (status === "hidden") return '<span class="badge badge-dipertimbangkan">Disembunyikan</span>';
      return '<span class="badge badge-belum">Menunggu</span>';
    };

    const bindModActions = () => {
      document.querySelectorAll("[data-mod-action]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const action = btn.getAttribute("data-mod-action");
          const id = btn.getAttribute("data-review-id");
          if (action === "approve") global.SkorStorage.updateReviewStatus(id, "approved");
          else if (action === "hide") global.SkorStorage.updateReviewStatus(id, "hidden");
          else if (action === "delete") global.SkorStorage.deleteReview(id);
          renderReviews();
        });
      });
    };

    const renderReviews = () => {
      const reviews = global.SkorStorage.getReviews();
      if (reviews.length === 0) {
        if (modBody) modBody.innerHTML = '<tr><td colspan="5">Belum ada ulasan pengguna.</td></tr>';
        if (modCards) modCards.innerHTML = '<p class="subtitle">Belum ada ulasan pengguna.</p>';
        return;
      }

      const actionsHtml = (id) =>
        '<div class="mod-actions">' +
          '<button type="button" class="btn-mod approve" data-mod-action="approve" data-review-id="' + id + '">Setujui</button>' +
          '<button type="button" class="btn-mod hide" data-mod-action="hide" data-review-id="' + id + '">Sembunyikan</button>' +
          '<button type="button" class="btn-mod delete" data-mod-action="delete" data-review-id="' + id + '">Hapus</button>' +
        '</div>';

      const isExampleReview = (r) =>
        Boolean(r.is_example || (r.id && (r.id.indexOf("rev-contoh-") === 0 || r.id.indexOf("rev-seed-") === 0)));

      const getInitials = (r) =>
        r.initials || String(r.display_name || "UM").split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase();

      const renderStarsSvg = (count) => {
        let out = "";
        for (let i = 1; i <= 5; i++) {
          const fill = i <= count ? "#D97706" : "#CBD5E1";
          out += '<svg width="16" height="16" viewBox="0 0 24 24" fill="' + fill + '" aria-hidden="true"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87L18.18 22 12 18.56 5.82 22 7 14.14l-5-4.87 6.91-1.01L12 2z"/></svg>';
        }
        return out;
      };

      if (modBody) {
        modBody.innerHTML = reviews.map((r) => {
          const stars = renderStarsSvg(r.rating);
          const isContoh = isExampleReview(r);
          return (
            '<tr>' +
              '<td>' +
                '<div class="mod-user-cell">' +
                  '<div class="initials-avatar-sm" aria-hidden="true">' + getInitials(r) + '</div>' +
                  '<div>' +
                    '<strong>' + r.display_name + '</strong>' +
                    (r.jenis_jualan ? '<div class="subtitle">' + r.jenis_jualan + '</div>' : '') +
                    (isContoh ? '<div><span class="badge badge-contoh">Contoh, bukan pengguna asli</span></div>' : '') +
                  '</div>' +
                '</div>' +
              '</td>' +
              '<td><div class="star-svg-row" aria-label="' + r.rating + ' dari 5 bintang">' + stars + '</div></td>' +
              '<td>' + r.komentar + '</td>' +
              '<td>' + statusBadge(r.status) + '</td>' +
              '<td>' + actionsHtml(r.id) + '</td>' +
            '</tr>'
          );
        }).join("");
      }

      if (modCards) {
        modCards.innerHTML = reviews.map((r) => {
          const stars = renderStarsSvg(r.rating);
          const isContoh = isExampleReview(r);
          return (
            '<div class="mobile-app-card">' +
              '<div class="card-row">' +
                '<div class="mod-user-cell">' +
                  '<div class="initials-avatar-sm" aria-hidden="true">' + getInitials(r) + '</div>' +
                  '<div>' +
                    '<strong>' + r.display_name + '</strong>' +
                    (r.jenis_jualan ? '<div class="subtitle">' + r.jenis_jualan + '</div>' : '') +
                  '</div>' +
                '</div>' +
                statusBadge(r.status) +
              '</div>' +
              (isContoh ? '<div><span class="badge badge-contoh">Contoh, bukan pengguna asli</span></div>' : '') +
              '<div class="star-svg-row" aria-label="' + r.rating + ' dari 5 bintang">' + stars + '</div>' +
              '<p class="subtitle">' + r.komentar + '</p>' +
              actionsHtml(r.id) +
            '</div>'
          );
        }).join("");
      }

      bindModActions();
    };

    renderReviews();
  }

  /* --- 2. Daftar Pengajuan (Filter, Pencarian, Card-View, Export) --- */
  async function initDaftar() {
    await global.SkorStorage.ensureSeeded();
    const user = global.SkorStorage.requireRole("analis", "../../index.html");
    if (!user) return;
    bindLogout();
    showDeniedNoticeIfNeeded();

    const allApps = global.SkorStorage.getApplications();
    let filteredApps = allApps.slice();

    const render = function () {
      const q = document.getElementById("searchInput").value.trim().toLowerCase();
      const k = document.getElementById("filterKlasifikasi").value;
      filteredApps = allApps.filter((a) => {
        const matchQ = q === "" || a.nama_usaha.toLowerCase().includes(q);
        const matchK = k === "" || a.klasifikasi === k;
        return matchQ && matchK;
      });

      document.getElementById("resultCount").textContent =
        "Menampilkan " + filteredApps.length + " dari " + allApps.length + " pengajuan";

      const body = document.getElementById("tableBody");
      const cardsEl = document.getElementById("mobileCards");

      if (filteredApps.length === 0) {
        if (body) body.innerHTML = '<tr><td colspan="7">Tidak ada pengajuan yang cocok dengan filter.</td></tr>';
        if (cardsEl) cardsEl.innerHTML = '<p class="subtitle">Tidak ada pengajuan yang cocok dengan filter.</p>';
        return;
      }

      if (body) {
        body.innerHTML = filteredApps.map((a) =>
          '<tr>' +
            '<td><strong>' + a.nama_usaha + '</strong></td>' +
            '<td>' + a.nama_pemohon + '</td>' +
            '<td class="tabular-nums">' + global.SkorScoring.formatRupiah(a.jumlah) + '</td>' +
            '<td>' + a.riwayat + '</td>' +
            '<td class="tabular-nums"><strong>' + a.skor_total + '</strong></td>' +
            '<td><span class="badge ' + global.SkorStorage.badgeClass(a.klasifikasi) + '">' + a.klasifikasi + '</span></td>' +
            '<td><a class="link-detail" href="detail.html?id=' + encodeURIComponent(a.id) + '">Lihat Detail</a></td>' +
          '</tr>'
        ).join("");
      }

      if (cardsEl) {
        cardsEl.innerHTML = filteredApps.map((a) =>
          '<div class="mobile-app-card">' +
            '<div class="card-row">' +
              '<strong>' + a.nama_usaha + '</strong>' +
              '<span class="badge ' + global.SkorStorage.badgeClass(a.klasifikasi) + '">' + a.klasifikasi + '</span>' +
            '</div>' +
            '<div class="subtitle">' + a.nama_pemohon + ' &bull; ' + a.riwayat + '</div>' +
            '<div class="card-row tabular-nums">' +
              '<span>' + global.SkorScoring.formatRupiah(a.jumlah) + ' &bull; <strong>Skor ' + a.skor_total + '</strong></span>' +
              '<a class="link-detail" href="detail.html?id=' + encodeURIComponent(a.id) + '">Detail &rarr;</a>' +
            '</div>' +
          '</div>'
        ).join("");
      }
    };

    const exportCsv = function () {
      const headers = [
        "id", "nama_usaha", "nama_pemohon", "jenis", "lama_usaha",
        "omzet", "biaya", "laba_bersih", "jumlah_pinjaman", "tenor",
        "cicilan_baru", "riwayat", "nilai_agunan", "skor_total", "klasifikasi"
      ];
      const esc = (v) => '"' + String(v ?? "").replace(/"/g, '""') + '"';
      const rows = filteredApps.map((a) =>
        [
          a.id, a.nama_usaha, a.nama_pemohon, a.jenis, a.lama_usaha,
          a.omzet, a.biaya, a.laba_bersih, a.jumlah, a.tenor,
          a.cicilan_baru, a.riwayat, a.nilai_agunan, a.skor_total, a.klasifikasi
        ].map(esc).join(",")
      );
      downloadFile("skorumkm-pengajuan.csv", [headers.join(","), ...rows].join("\n"), "text/csv;charset=utf-8;");
    };

    const exportJson = function () {
      downloadFile("skorumkm-pengajuan.json", JSON.stringify(filteredApps, null, 2), "application/json");
    };

    document.getElementById("searchInput").addEventListener("input", render);
    document.getElementById("filterKlasifikasi").addEventListener("change", render);

    ["btnExportCsv", "btnExportCsvMobile"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener("click", exportCsv);
    });
    ["btnExportJson", "btnExportJsonMobile"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener("click", exportJson);
    });

    render();
  }

  /* --- 3. Detail Pengajuan --- */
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
      banner.innerHTML =
        "<strong>Override Klasifikasi Aktif: Belum Layak</strong> &mdash; Laba bersih (" +
        global.SkorScoring.formatRupiah(data.laba_bersih) + ") bernilai &le; 0.";
      banner.classList.remove("hidden");
    }

    document.getElementById("kpiSkor").textContent = data.skor_total + "/100";
    const badge = document.getElementById("badgeStatus");
    badge.textContent = data.klasifikasi;
    badge.className = "badge " + global.SkorStorage.badgeClass(data.klasifikasi);

    document.getElementById("kpiRasio").textContent = data.rasio_cicilan !== null ? data.rasio_cicilan + "%" : "N/A";
    document.getElementById("kpiMargin").textContent = data.margin_pct + "%";
    document.getElementById("kpiAgunan").textContent = data.agunan_pct + "%";

    document.getElementById("finRows").innerHTML =
      '<div class="detail-row"><span>Omzet Bulanan</span><strong class="tabular-nums">' + global.SkorScoring.formatRupiah(data.omzet) + '</strong></div>' +
      '<div class="detail-row"><span>Biaya Operasional</span><strong class="tabular-nums">' + global.SkorScoring.formatRupiah(data.biaya) + '</strong></div>' +
      '<div class="detail-row"><span>Laba Bersih</span><strong class="tabular-nums">' + global.SkorScoring.formatRupiah(data.laba_bersih) + '</strong></div>' +
      '<div class="detail-row"><span>Cicilan Lama</span><strong class="tabular-nums">' + global.SkorScoring.formatRupiah(data.cicilan_lama) + '</strong></div>' +
      '<div class="detail-row"><span>Estimasi Cicilan Baru</span><strong class="tabular-nums">' + global.SkorScoring.formatRupiah(data.cicilan_baru) + '</strong></div>';

    document.getElementById("loanRows").innerHTML =
      '<div class="detail-row"><span>Jumlah Pinjaman</span><strong class="tabular-nums">' + global.SkorScoring.formatRupiah(data.jumlah) + '</strong></div>' +
      '<div class="detail-row"><span>Tenor</span><strong class="tabular-nums">' + data.tenor + ' bulan</strong></div>' +
      '<div class="detail-row"><span>Nilai Agunan</span><strong class="tabular-nums">' + global.SkorScoring.formatRupiah(data.nilai_agunan) + '</strong></div>' +
      '<div class="detail-row"><span>Riwayat Pembayaran</span><strong>' + data.riwayat + '</strong></div>';

    document.getElementById("breakdownRows").innerHTML = data.breakdown.map((item) =>
      '<div class="detail-row">' +
        '<div class="indicator-row-body">' +
          '<strong>' + item.nama + '</strong>' +
          '<div class="subtitle">' + item.alasan + '</div>' +
          '<progress class="indicator-progress" max="' + item.maks + '" value="' + item.skor + '"></progress>' +
        '</div>' +
        '<strong class="tabular-nums">' + item.skor + '/' + item.maks + '</strong>' +
      '</div>'
    ).join("");
  }

  global.AnalisApp = {
    initDashboard: initDashboard,
    initDaftar: initDaftar,
    initDetail: initDetail,
  };
})(window);
