/* Logika terpusat role pemohon: semua 8 menu, konfirmasi keluar in-page, draft, what-if, kalkulator aman, cerita foto */
(function (global) {
  "use strict";

  const DRAFT_KEY = "skorumkm_draft_ajukan_v1";
  const TEXT_SIZE_KEY = "skorumkm_text_size_v1";

  function applyTextSize(mode) {
    const isLarge = mode === "large";
    document.body.classList.toggle("text-large", isLarge);
    const btn = document.getElementById("btnTextSize");
    if (btn) {
      btn.textContent = isLarge ? "Teks: Besar" : "Teks: Normal";
      btn.setAttribute("aria-pressed", isLarge ? "true" : "false");
    }
  }

  function initTextSizeToggle() {
    applyTextSize(localStorage.getItem(TEXT_SIZE_KEY) || "normal");
    const btn = document.getElementById("btnTextSize");
    if (btn) {
      btn.addEventListener("click", function () {
        const next = document.body.classList.contains("text-large") ? "normal" : "large";
        localStorage.setItem(TEXT_SIZE_KEY, next);
        applyTextSize(next);
      });
    }
  }

  /* --- Konfirmasi Keluar di dalam halaman (event delegation, aman di semua halaman) --- */
  function bindLogoutModal() {
    if (global.__skorLogoutBound) return;
    global.__skorLogoutBound = true;

    document.addEventListener("click", function (e) {
      const target = e.target;
      if (!target) return;

      const confirmBtn = target.closest ? target.closest("#btnConfirmLogout") : null;
      if (confirmBtn) {
        e.preventDefault();
        sessionStorage.clear();
        global.SkorStorage.logout("../../index.html");
        return;
      }

      const cancelBtn = target.closest ? target.closest("#btnCancelLogout") : null;
      if (cancelBtn) {
        e.preventDefault();
        const modal = document.getElementById("logoutModal");
        if (modal) modal.classList.add("hidden");
        return;
      }

      const modalBackdrop = document.getElementById("logoutModal");
      if (modalBackdrop && target === modalBackdrop) {
        modalBackdrop.classList.add("hidden");
      }
    });
  }

  function saveDraft() {
    const draft = {
      omzet: document.getElementById("omzet").value,
      biaya: document.getElementById("biaya").value,
      cicilan_lama: document.getElementById("cicilan_lama").value,
      jumlah: document.getElementById("jumlah").value,
      tenor: document.getElementById("tenor").value,
      perkiraan_cicilan_baru: document.getElementById("perkiraan_cicilan_baru").value,
      riwayat: document.getElementById("riwayat").value,
      nilai_agunan: document.getElementById("nilai_agunan").value,
    };
    localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    const st = document.getElementById("draftStatus");
    if (st) st.textContent = "Draft tersimpan otomatis di peramban.";
  }

  function loadDraft() {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (!raw) return;
      const draft = JSON.parse(raw);
      Object.keys(draft).forEach(function (k) {
        const el = document.getElementById(k);
        if (el && draft[k] !== undefined && draft[k] !== null) el.value = draft[k];
      });
      const st = document.getElementById("draftStatus");
      if (st) st.textContent = "Draft sebelumnya berhasil dipulihkan.";
    } catch (err) {
      // abaikan draft rusak
    }
  }

  function clearDraft() {
    localStorage.removeItem(DRAFT_KEY);
    const form = document.getElementById("ajukanForm");
    if (form) form.reset();
    document.getElementById("cicilan_lama").value = "0";
    document.getElementById("nilai_agunan").value = "0";
    const st = document.getElementById("draftStatus");
    if (st) st.textContent = "Draft berhasil dihapus.";
  }

  /* --- Register --- */
  function initRegister() {
    initTextSizeToggle();
    const form = document.getElementById("registerForm");
    if (!form) return;
    form.addEventListener("submit", async function (e) {
      e.preventDefault();
      const alertBox = document.getElementById("regAlert");
      const res = await global.SkorStorage.registerPemohon(
        document.getElementById("nama").value,
        document.getElementById("email").value,
        document.getElementById("password").value,
        document.getElementById("consent").checked
      );
      if (!res.ok) {
        alertBox.textContent = res.message;
        alertBox.className = "alert alert-error";
        return;
      }
      window.location.replace(global.SkorStorage.getPemohonHomeUrl(res.user.id, "../../"));
    });
  }

  /* --- 1. Beranda Pemohon (ringkas: sapaan, nilai terakhir, satu tombol) --- */
  async function initDashboard() {
    initTextSizeToggle();
    await global.SkorStorage.ensureSeeded();
    const user = global.SkorStorage.requireRole("pemohon", "../../index.html");
    if (!user) return;
    bindLogoutModal();

    document.getElementById("greeting").textContent = "Halo, " + user.nama;

    if (new URLSearchParams(window.location.search).get("denied") === "1") {
      const deniedBox = document.getElementById("deniedNotice");
      if (deniedBox) {
        deniedBox.textContent = "Anda dialihkan kembali ke Beranda.";
        deniedBox.classList.remove("hidden");
      }
    }

    const apps = global.SkorStorage.getApplicationsByUser(user.id);
    const latestCard = document.getElementById("latestCard");
    const cta = document.getElementById("ctaSimulasi");

    if (apps.length === 0) {
      latestCard.classList.add("hidden");
      cta.textContent = "Mulai isi data";
      cta.href = "pengajuan.html";
      return;
    }

    const latest = apps[0];
    latestCard.classList.remove("hidden");
    latestCard.innerHTML =
      '<div class="card-row">' +
        '<span class="eyebrow">Nilai terakhir</span>' +
        '<span class="badge ' + global.SkorStorage.badgeClass(latest.klasifikasi) + '">' + latest.klasifikasi + '</span>' +
      '</div>' +
      '<div class="score-summary tabular-nums">' + latest.skor_total + ' dari 100</div>';

    cta.textContent = "Lihat hasil";
    cta.href = "pengajuan.html?id=" + encodeURIComponent(latest.id);
  }

  /* --- 1b. Selamat Datang Pemohon (Typewriter) --- */
  async function initSelamatDatang() {
    await global.SkorStorage.ensureSeeded();
    const user = global.SkorStorage.requireRole("pemohon", "../../index.html");
    if (!user) return;
    bindLogoutModal();

    const targetEl = document.getElementById("typewriterText");
    if (!targetEl) return;
    const text = "Selamat datang di SkorUMKM";
    let idx = 0;
    const step = function () {
      if (idx <= text.length) {
        targetEl.textContent = text.slice(0, idx);
        idx++;
        setTimeout(step, 55);
      }
    };
    step();
  }

  /* --- 2. Profil Usaha --- */
  async function initUsaha() {
    initTextSizeToggle();
    await global.SkorStorage.ensureSeeded();
    const user = global.SkorStorage.requireRole("pemohon", "../../index.html");
    if (!user) return;
    bindLogoutModal();

    const existing = global.SkorStorage.getBusinessByUser(user.id);
    if (existing) {
      document.getElementById("nama_usaha").value = existing.nama_usaha;
      document.getElementById("jenis").value = existing.jenis;
      document.getElementById("lama_usaha").value = existing.lama_usaha;
      ["produk_jasa", "alamat_jalan", "kelurahan", "kecamatan", "kota", "patokan", "tempat_jualan", "jam_buka", "jumlah_karyawan", "no_hp"].forEach(function (k) {
        if (existing[k] !== undefined) document.getElementById(k).value = existing[k];
      });
    }

    document.getElementById("usahaForm").addEventListener("submit", function (e) {
      e.preventDefault();
      const nama = document.getElementById("nama_usaha").value.trim();
      const jenis = document.getElementById("jenis").value.trim();
      const lama = parseFloat(document.getElementById("lama_usaha").value);
      const alertBox = document.getElementById("usahaAlert");
      if (!nama || !jenis || isNaN(lama) || lama < 0) {
        alertBox.textContent = "Harap isi semua data usaha dengan benar (lama usaha minimal 0 tahun).";
        alertBox.className = "alert alert-error";
        return;
      }
      const data = { nama_usaha: nama, jenis: jenis, lama_usaha: lama };
      ["produk_jasa", "alamat_jalan", "kelurahan", "kecamatan", "kota", "patokan", "tempat_jualan", "jam_buka", "jumlah_karyawan", "no_hp"].forEach(function (k) { data[k] = document.getElementById(k).value; });
      global.SkorStorage.saveBusiness(user.id, data);
      alertBox.textContent = "Profil usaha berhasil disimpan. Mengalihkan ke formulir pengajuan...";
      alertBox.className = "alert alert-success";
      setTimeout(function () { window.location.href = "pengajuan.html"; }, 500);
    });
  }

  /* --- 2b. Pengajuan (Gabungan Form & Hasil + Status Verifikasi Analis) --- */
  async function initPengajuan() {
    initTextSizeToggle();
    await global.SkorStorage.ensureSeeded();
    const user = global.SkorStorage.requireRole("pemohon", "../../index.html");
    if (!user) return;
    bindLogoutModal();

    const business = global.SkorStorage.getBusinessByUser(user.id);
    if (!business) {
      document.getElementById("needBizBox").classList.remove("hidden");
      document.getElementById("pengajuanWorkspace").classList.add("hidden");
      return;
    }
    document.getElementById("bizInfo").innerHTML =
      "<strong>" + business.nama_usaha + "</strong> &bull; " + business.jenis + " &bull; " + business.lama_usaha + " tahun";

    const selectEl = document.getElementById("riwayat");
    if (selectEl && selectEl.options.length <= 1) {
      global.SkorScoring.RIWAYAT_OPTIONS.forEach(function (opt) {
        const option = document.createElement("option");
        option.value = opt;
        option.textContent = opt;
        selectEl.appendChild(option);
      });
    }

    const formPanel = document.getElementById("formPanel");
    const detailPanel = document.getElementById("detailPanel");
    const emptyDetailPanel = document.getElementById("emptyDetailPanel");
    const btnAdd = document.getElementById("btnAddPengajuan");
    const addReason = document.getElementById("addDisabledReason");
    const alertBox = document.getElementById("pengajuanAlert");

    const updatePreview = function () {
      const omzet = parseFloat(document.getElementById("omzet").value) || 0;
      const biaya = parseFloat(document.getElementById("biaya").value) || 0;
      const laba = omzet - biaya;
      const labaEl = document.getElementById("labaPreview");
      labaEl.textContent = global.SkorScoring.formatRupiah(laba);
      labaEl.className = "preview-value tabular-nums " + (laba <= 0 ? "negative" : "positive");

      const manualRaw = document.getElementById("perkiraan_cicilan_baru").value.trim();
      const jumlah = parseFloat(document.getElementById("jumlah").value) || 0;
      const tenor = parseInt(document.getElementById("tenor").value, 10) || 0;
      const est = manualRaw !== "" ? parseFloat(manualRaw) : (tenor > 0 ? jumlah / tenor : 0);
      document.getElementById("cicilanPreview").textContent = "Perkiraan: " + global.SkorScoring.formatRupiah(est) + " / bulan";
    };

    let editingId = null;

    /* mode "edit" menimpa pengajuan yang sama; selain itu membuat pengajuan baru */
    const showForm = function (prefillApp, isEdit) {
      editingId = isEdit && prefillApp ? prefillApp.id : null;
      document.getElementById("ajukanForm").reset();
      document.getElementById("formTitle").textContent = editingId ? "Edit pengajuan" : "Formulir pengajuan baru";
      document.getElementById("btnSubmitAjukan").textContent = editingId ? "Simpan perubahan" : "Kirim pengajuan";
      document.getElementById("btnClearDraft").classList.toggle("hidden", !!editingId);
      document.getElementById("btnCancelEdit").classList.toggle("hidden", !editingId);
      document.getElementById("draftStatus").textContent = editingId
        ? "Kesempatan edit hanya 1 kali. Periksa lagi sebelum menyimpan."
        : "Isian Anda disimpan otomatis supaya tidak hilang.";
      alertBox.classList.add("hidden");
      detailPanel.classList.add("hidden");
      emptyDetailPanel.classList.add("hidden");
      formPanel.classList.remove("hidden");
      if (prefillApp) {
        document.getElementById("omzet").value = prefillApp.omzet;
        document.getElementById("biaya").value = prefillApp.biaya;
        document.getElementById("cicilan_lama").value = prefillApp.cicilan_lama;
        document.getElementById("jumlah").value = prefillApp.jumlah;
        document.getElementById("tenor").value = prefillApp.tenor;
        document.getElementById("perkiraan_cicilan_baru").value = prefillApp.perkiraan_cicilan_baru ?? "";
        document.getElementById("riwayat").value = prefillApp.riwayat;
        document.getElementById("nilai_agunan").value = prefillApp.nilai_agunan;
      } else {
        loadDraft();
      }
      updatePreview();
    };

    const showDetail = function (app) {
      editingId = null;
      formPanel.classList.add("hidden");
      emptyDetailPanel.classList.add("hidden");
      detailPanel.classList.remove("hidden");

      const st = app.status_verifikasi || "Menunggu Konfirmasi";

      const alasanBox = document.getElementById("detAlasanAnalisBox");
      const alasanText = document.getElementById("detAlasanAnalisText");
      const resubmitWrap = document.getElementById("detResubmitWrap");
      if (st === "Perlu Perbaikan" || st === "Tolak / Belum Pantas" || st === "Belum Pantas / Ditolak") {
        alasanText.textContent = app.alasan_analis || "Tidak ada catatan tambahan dari Admin.";
        alasanBox.classList.remove("hidden");
        if (st === "Perlu Perbaikan") {
          resubmitWrap.classList.remove("hidden");
          document.getElementById("btnResubmitPengajuan").onclick = function () { showForm(app); };
        } else {
          resubmitWrap.classList.add("hidden");
        }
      } else {
        alasanBox.classList.add("hidden");
      }

      document.getElementById("detSentAt").textContent =
        "Dikirim " + global.SkorStorage.formatTanggal(app.created_at) +
        (app.edit_count ? " \u2022 Diedit " + global.SkorStorage.formatTanggal(app.edited_at) : "");

      const latestApp = global.SkorStorage.getApplicationsByUser(user.id)[0];
      const canEdit = latestApp && latestApp.id === app.id && !app.edit_count && !app.disbursed && st !== "Perlu Perbaikan";
      document.getElementById("detEditWrap").classList.toggle("hidden", !canEdit);
      document.getElementById("btnEditPengajuan").onclick = function () { showForm(app, true); };

      const answers = [
        { tanya: "Berapa uang hasil jualan sebulan?", jawab: global.SkorScoring.formatRupiah(app.omzet) },
        { tanya: "Berapa biaya usaha sebulan?", jawab: global.SkorScoring.formatRupiah(app.biaya) },
        { tanya: "Berapa cicilan lain sebulan?", jawab: global.SkorScoring.formatRupiah(app.cicilan_lama) },
        { tanya: "Berapa uang yang ingin dipinjam?", jawab: global.SkorScoring.formatRupiah(app.jumlah) },
        { tanya: "Mau dicicil berapa bulan?", jawab: app.tenor + " bulan" },
        { tanya: "Bagaimana pinjaman Anda dulu?", jawab: app.riwayat },
        { tanya: "Berapa harga barang jaminan?", jawab: global.SkorScoring.formatRupiah(app.nilai_agunan) },
      ];
      document.getElementById("detAnswers").innerHTML = answers.map(function (a) {
        return '<div class="answer-row"><div class="answer-question">' + a.tanya + '</div><div class="answer-value tabular-nums">' + a.jawab + '</div></div>';
      }).join("");
    };

    const refreshList = function (selectedId) {
      const apps = global.SkorStorage.getApplicationsByUser(user.id);
      const listEl = document.getElementById("pengajuanList");

      if (apps.length === 0) {
        btnAdd.disabled = false;
        addReason.classList.add("hidden");
        listEl.innerHTML = '<p class="subtitle">Belum ada pengajuan.</p>';
        showForm(null);
        return;
      }

      const latest = apps[0];
      const latestStatus = latest.status_verifikasi || "Menunggu Konfirmasi";
      if (latestStatus === "Menunggu Konfirmasi" || latestStatus === "Menunggu Verifikasi") {
        btnAdd.disabled = true;
        addReason.textContent = "Pengajuan terakhir masih Menunggu Konfirmasi Admin.";
        addReason.classList.remove("hidden");
      } else {
        btnAdd.disabled = false;
        addReason.classList.add("hidden");
      }

      listEl.innerHTML = apps.map(function (a) {
        const st = a.status_verifikasi || "Menunggu Verifikasi";
        const perluTindakan = st === "Perlu Perbaikan" || st === "Tolak / Belum Pantas" || st === "Belum Pantas / Ditolak";
        const label = perluTindakan ? st : "Terkirim";
        return (
          '<button type="button" class="btn btn-secondary" style="justify-content:space-between;margin-bottom:8px;" data-pick-app="' + a.id + '">' +
            '<span>' + global.SkorStorage.formatTanggal(a.created_at) + '</span>' +
            '<span class="badge ' + (perluTindakan ? global.SkorStorage.statusBadgeClass(st) : "badge-terkirim") + '">' + label + '</span>' +
          '</button>'
        );
      }).join("");

      listEl.querySelectorAll("[data-pick-app]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          const picked = apps.find(function (x) { return x.id === btn.getAttribute("data-pick-app"); });
          if (picked) showDetail(picked);
        });
      });

      const activeApp = (selectedId && apps.find(function (x) { return x.id === selectedId; })) || latest;
      showDetail(activeApp);
    };

    btnAdd.addEventListener("click", function () { showForm(null); });
    ["omzet", "biaya", "cicilan_lama", "jumlah", "tenor", "perkiraan_cicilan_baru", "riwayat", "nilai_agunan"].forEach(function (id) {
      const el = document.getElementById(id);
      if (el) {
        el.addEventListener("input", function () { updatePreview(); if (!editingId) saveDraft(); });
        el.addEventListener("change", function () { if (!editingId) saveDraft(); });
      }
    });
    const btnClear = document.getElementById("btnClearDraft");
    if (btnClear) btnClear.addEventListener("click", function () { clearDraft(); updatePreview(); });

    document.getElementById("btnCancelEdit").addEventListener("click", function () { refreshList(editingId); });

    document.getElementById("ajukanForm").addEventListener("submit", function (e) {
      e.preventDefault();
      const tenor = parseInt(document.getElementById("tenor").value, 10);
      if (isNaN(tenor) || tenor <= 0) {
        alertBox.textContent = "Tenor pinjaman harus lebih dari 0 bulan.";
        alertBox.className = "alert alert-error";
        return;
      }
      const input = {
        omzet: document.getElementById("omzet").value,
        biaya: document.getElementById("biaya").value,
        cicilan_lama: document.getElementById("cicilan_lama").value,
        jumlah: document.getElementById("jumlah").value,
        tenor: tenor,
        perkiraan_cicilan_baru: document.getElementById("perkiraan_cicilan_baru").value,
        riwayat: document.getElementById("riwayat").value,
        nilai_agunan: document.getElementById("nilai_agunan").value,
      };
      const isEdit = !!editingId;
      const record = isEdit
        ? global.SkorStorage.editApplication(editingId, user, business, input)
        : global.SkorStorage.addApplication(user, business, input);
      if (!record) {
        refreshList(editingId);
        alertBox.textContent = "Pengajuan ini sudah tidak bisa diedit.";
        alertBox.className = "alert alert-error";
        return;
      }
      if (!isEdit) localStorage.removeItem(DRAFT_KEY);
      alertBox.textContent = isEdit
        ? "Perubahan tersimpan. Menunggu verifikasi Analis."
        : "Pengajuan Anda sedang menunggu verifikasi Analis.";
      alertBox.className = "alert alert-success";
      refreshList(record.id);
    });

    refreshList(null);
  }

  /* --- 3. Ajukan Simulasi --- */
  async function initAjukan() {
    initTextSizeToggle();
    await global.SkorStorage.ensureSeeded();
    const user = global.SkorStorage.requireRole("pemohon", "../../index.html");
    if (!user) return;
    bindLogoutModal();

    const business = global.SkorStorage.getBusinessByUser(user.id);
    if (!business) {
      document.getElementById("needBizBox").classList.remove("hidden");
      document.getElementById("ajukanSplit").classList.add("hidden");
      return;
    }
    document.getElementById("bizInfo").innerHTML =
      "<strong>" + business.nama_usaha + "</strong> &bull; " + business.jenis + " &bull; " + business.lama_usaha + " tahun";

    const selectEl = document.getElementById("riwayat");
    global.SkorScoring.RIWAYAT_OPTIONS.forEach(function (opt) {
      const option = document.createElement("option");
      option.value = opt;
      option.textContent = opt;
      selectEl.appendChild(option);
    });

    const updatePreview = function () {
      const omzet = parseFloat(document.getElementById("omzet").value) || 0;
      const biaya = parseFloat(document.getElementById("biaya").value) || 0;
      const laba = omzet - biaya;
      const labaEl = document.getElementById("labaPreview");
      labaEl.textContent = global.SkorScoring.formatRupiah(laba);
      labaEl.className = "preview-value tabular-nums " + (laba <= 0 ? "negative" : "positive");

      const manualRaw = document.getElementById("perkiraan_cicilan_baru").value.trim();
      const jumlah = parseFloat(document.getElementById("jumlah").value) || 0;
      const tenor = parseInt(document.getElementById("tenor").value, 10) || 0;
      const est = manualRaw !== "" ? parseFloat(manualRaw) : (tenor > 0 ? jumlah / tenor : 0);
      document.getElementById("cicilanPreview").textContent = global.SkorScoring.formatRupiah(est) + " / bulan";
    };

    loadDraft();
    updatePreview();

    ["omzet", "biaya", "cicilan_lama", "jumlah", "tenor", "perkiraan_cicilan_baru", "riwayat", "nilai_agunan"].forEach(function (id) {
      const el = document.getElementById(id);
      if (el) {
        el.addEventListener("input", function () { updatePreview(); saveDraft(); });
        el.addEventListener("change", saveDraft);
      }
    });

    const btnClear = document.getElementById("btnClearDraft");
    if (btnClear) {
      btnClear.addEventListener("click", function () { clearDraft(); updatePreview(); });
    }

    document.getElementById("ajukanForm").addEventListener("submit", function (e) {
      e.preventDefault();
      const alertBox = document.getElementById("ajukanAlert");
      const tenor = parseInt(document.getElementById("tenor").value, 10);
      if (isNaN(tenor) || tenor <= 0) {
        alertBox.textContent = "Tenor pinjaman harus lebih dari 0 bulan.";
        alertBox.className = "alert alert-error";
        return;
      }
      const record = global.SkorStorage.addApplication(user, business, {
        omzet: document.getElementById("omzet").value,
        biaya: document.getElementById("biaya").value,
        cicilan_lama: document.getElementById("cicilan_lama").value,
        jumlah: document.getElementById("jumlah").value,
        tenor: tenor,
        perkiraan_cicilan_baru: document.getElementById("perkiraan_cicilan_baru").value,
        riwayat: document.getElementById("riwayat").value,
        nilai_agunan: document.getElementById("nilai_agunan").value,
      });
      localStorage.removeItem(DRAFT_KEY);
      window.location.href = "pengajuan.html?id=" + encodeURIComponent(record.id);
    });
  }

  /* --- 4. Hasil Penilaian (Bahasa Sederhana & Daftar Jawaban) --- */
  async function initHasil() {
    initTextSizeToggle();
    await global.SkorStorage.ensureSeeded();
    const user = global.SkorStorage.requireRole("pemohon", "../../index.html");
    if (!user) return;
    bindLogoutModal();

    const params = new URLSearchParams(window.location.search);
    const id = params.get("id");
    const myApps = global.SkorStorage.getApplicationsByUser(user.id);
    const appData = id ? global.SkorStorage.getApplicationById(id) : myApps[0] || null;
    const errBox = document.getElementById("errorBox");

    if (!appData) {
      document.getElementById("emptyHasilBox").classList.remove("hidden");
      return;
    }
    if (appData.user_id !== user.id) {
      errBox.textContent = "Anda hanya dapat melihat hasil milik sendiri.";
      errBox.classList.remove("hidden");
      return;
    }

    document.getElementById("resultContent").classList.remove("hidden");
    document.getElementById("usahaMeta").textContent =
      appData.nama_usaha + " - " + appData.jenis;

    if (appData.override_laba_negatif) {
      const banner = document.getElementById("overrideBanner");
      banner.innerHTML =
        "<strong>Belum Layak:</strong> Uang hasil jualan belum cukup menutup biaya usaha Anda.";
      banner.classList.remove("hidden");
    }

    document.getElementById("skorHeadline").textContent =
      "Nilai usaha Anda: " + appData.skor_total + " dari 100";

    const badge = document.getElementById("badgeStatus");
    badge.textContent = appData.klasifikasi;
    badge.className = "badge " + global.SkorStorage.badgeClass(appData.klasifikasi);

    let explainText = "";
    if (appData.klasifikasi === "Layak") {
      explainText = "Layak: usaha Anda dalam keadaan baik menurut hitungan ini. Ini bukan janji pinjaman pasti diterima.";
    } else if (appData.klasifikasi === "Dipertimbangkan") {
      explainText = "Dipertimbangkan: usaha Anda cukup baik, tetapi ada hal yang perlu diperiksa lagi. Ini bukan janji pinjaman pasti diterima.";
    } else {
      explainText = "Belum Layak: beban usaha masih terlalu berat menurut hitungan ini. Ini bukan keputusan resmi bank.";
    }
    document.getElementById("skorExplain").textContent = explainText;

    const clamped = Math.max(0, Math.min(100, Number(appData.skor_total) || 0));
    document.getElementById("zoneMarker").style.left = clamped + "%";

    const formatNumId = function (n) {
      return String(n).replace(".", ",");
    };

    const riwayatSederhana = function (val) {
      if (val === "Lancar") return "Selalu bayar tepat waktu";
      if (val === "Restrukturisasi sudah lunas") return "Pernah diringankan, tetapi sudah lunas";
      if (val === "Belum pernah kredit") return "Belum pernah meminjam";
      if (val === "Telat <= 30 hari" || val === "Telat <=30 hari") return "Pernah telat paling banyak 30 hari";
      return "Pernah telat lebih dari 30 hari";
    };

    const cicilanBaruLabel =
      appData.perkiraan_cicilan_baru !== null && appData.perkiraan_cicilan_baru !== undefined
        ? global.SkorScoring.formatRupiah(appData.perkiraan_cicilan_baru) + " sebulan"
        : global.SkorScoring.formatRupiah(appData.cicilan_baru) + " sebulan (dihitung otomatis)";

    const answers = [
      {
        tanya: "Berapa uang hasil jualan sebulan?",
        jawab: global.SkorScoring.formatRupiah(appData.omzet),
      },
      {
        tanya: "Berapa biaya usaha sebulan?",
        jawab: global.SkorScoring.formatRupiah(appData.biaya),
      },
      {
        tanya: "Berapa cicilan lain sebulan?",
        jawab: global.SkorScoring.formatRupiah(appData.cicilan_lama),
      },
      {
        tanya: "Berapa uang yang ingin dipinjam?",
        jawab: global.SkorScoring.formatRupiah(appData.jumlah),
      },
      {
        tanya: "Mau dicicil berapa bulan?",
        jawab: appData.tenor + " bulan",
      },
      {
        tanya: "Berapa perkiraan cicilan baru?",
        jawab: cicilanBaruLabel,
      },
      {
        tanya: "Bagaimana pinjaman Anda dulu?",
        jawab: riwayatSederhana(appData.riwayat),
      },
      {
        tanya: "Berapa harga barang jaminan?",
        jawab: global.SkorScoring.formatRupiah(appData.nilai_agunan),
      },
      {
        tanya: "Sudah berapa tahun berjualan?",
        jawab: formatNumId(appData.lama_usaha) + " tahun",
      },
    ];

    document.getElementById("answersList").innerHTML = answers.map(function (a) {
      return (
        '<div class="answer-row">' +
          '<div class="answer-question">' + a.tanya + '</div>' +
          '<div class="answer-value tabular-nums">' + a.jawab + '</div>' +
        '</div>'
      );
    }).join("");

    const btnPrint = document.getElementById("btnPrint");
    if (btnPrint) {
      btnPrint.addEventListener("click", function () { window.print(); });
    }
  }

  /* --- 5. Kalkulator Pinjaman Aman --- */
  async function initPinjamanAman() {
    initTextSizeToggle();
    await global.SkorStorage.ensureSeeded();
    const user = global.SkorStorage.requireRole("pemohon", "../../index.html");
    if (!user) return;
    bindLogoutModal();

    const hitung = function () {
      const omzet = parseFloat(document.getElementById("amOmzet").value) || 0;
      const biaya = parseFloat(document.getElementById("amBiaya").value) || 0;
      const cicLama = parseFloat(document.getElementById("amCicLama").value) || 0;
      const tenor = parseInt(document.getElementById("amTenor").value, 10) || 12;
      const alertBox = document.getElementById("amanAlert");

      if (omzet < 0 || biaya < 0 || cicLama < 0 || tenor <= 0) {
        alertBox.textContent = "Pastikan angka keuangan >= 0 dan tenor minimal 1 bulan.";
        alertBox.className = "alert alert-error";
        return;
      }

      const laba = omzet - biaya;
      const maksCicilan = laba > 0 ? Math.max(0, 0.3 * laba - cicLama) : 0;
      const plafon = maksCicilan * tenor;

      document.getElementById("amLaba").textContent = global.SkorScoring.formatRupiah(laba);
      document.getElementById("amCicMaks").textContent = global.SkorScoring.formatRupiah(maksCicilan);
      document.getElementById("amPlafon").textContent = global.SkorScoring.formatRupiah(plafon);

      if (laba <= 0) {
        alertBox.textContent = "Laba bersih masih <= 0. Fokus perbaiki arus kas sebelum menambah pinjaman.";
        alertBox.className = "alert alert-error";
      } else if (maksCicilan === 0) {
        alertBox.textContent = "Cicilan lama sudah mencapai atau melebihi batas aman 30% dari laba bersih.";
        alertBox.className = "alert alert-error";
      } else {
        alertBox.textContent = "Estimasi batas cicilan baru aman Anda adalah " +
          global.SkorScoring.formatRupiah(maksCicilan) + "/bulan (plafon estimasi " +
          global.SkorScoring.formatRupiah(plafon) + " tanpa bunga).";
        alertBox.className = "alert alert-success";
      }
      document.getElementById("amanResult").classList.remove("hidden");
    };

    document.getElementById("amanForm").addEventListener("submit", function (e) {
      e.preventDefault();
      hitung();
    });
  }

  /* --- 6. Panduan Skor --- */
  async function initPanduan() {
    initTextSizeToggle();
    await global.SkorStorage.ensureSeeded();
    const user = global.SkorStorage.requireRole("pemohon", "../../index.html");
    if (!user) return;
    bindLogoutModal();
  }

  /* --- 7. Cerita UMKM (bintang, komentar, foto pratinjau, persetujuan) --- */
  async function initCerita() {
    initTextSizeToggle();
    await global.SkorStorage.ensureSeeded();
    const user = global.SkorStorage.requireRole("pemohon", "../../index.html");
    if (!user) return;
    bindLogoutModal();

    const business = global.SkorStorage.getBusinessByUser(user.id);
    const starBtns = document.querySelectorAll(".star-btn-lg");
    const commentEl = document.getElementById("storyComment");
    const charEl = document.getElementById("storyCharCount");
    const photoInput = document.getElementById("storyPhoto");
    const photoPreview = document.getElementById("storyPhotoPreview");
    const alertBox = document.getElementById("storyAlert");
    let rating = 5;
    let photoData = "";
    const starLabel = document.getElementById("starLabel");
    const removePhoto = document.getElementById("btnRemovePhoto");
    const showRating = function () {
      const kata = ["Tidak puas", "Kurang puas", "Cukup puas", "Puas", "Sangat puas"];
      starBtns.forEach(function (b) {
        const on = Number(b.getAttribute("data-star")) <= rating;
        b.classList.toggle("active", on);
        b.setAttribute("aria-pressed", Number(b.getAttribute("data-star")) === rating ? "true" : "false");
      });
      starLabel.textContent = kata[rating - 1] + " \u00b7 " + rating + " dari 5";
    };
    const clearPhoto = function () {
      photoData = "";
      photoInput.value = "";
      photoPreview.innerHTML = "";
      removePhoto.classList.add("hidden");
    };
    removePhoto.addEventListener("click", clearPhoto);

    starBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        rating = Number(btn.getAttribute("data-star")) || 5;
        showRating();
      });
    });

    commentEl.addEventListener("input", function () {
      charEl.textContent = commentEl.value.length + " / 240 huruf";
    });

    photoInput.addEventListener("change", function (e) {
      const file = e.target.files[0];
      if (!file) { clearPhoto(); return; }
      if (file.size > 400 * 1024) {
        clearPhoto();
        alertBox.textContent = "Ukuran foto maksimal 400 KB agar dapat disimpan di peramban.";
        alertBox.className = "alert alert-error";
        return;
      }
      const reader = new FileReader();
      reader.onload = function () {
        photoData = reader.result;
        photoPreview.innerHTML = '<img src="' + photoData + '" alt="Pratinjau foto usaha" class="story-photo-preview">';
        removePhoto.classList.remove("hidden");
      };
      reader.readAsDataURL(file);
    });

    document.getElementById("storyForm").addEventListener("submit", function (e) {
      e.preventDefault();
      if (!document.getElementById("storyConsent").checked) {
        alertBox.textContent = "Centang persetujuan terlebih dahulu sebelum mengirim cerita.";
        alertBox.className = "alert alert-error";
        return;
      }
      const text = commentEl.value.trim();
      if (!text) {
        alertBox.textContent = "Komentar tidak boleh kosong.";
        alertBox.className = "alert alert-error";
        return;
      }
      global.SkorStorage.addReview({
        application_id: "story-" + user.id,
        user_id: user.id,
        nama_usaha: business ? business.nama_usaha : user.nama,
        jenis_jualan: business ? business.jenis : "",
        rating: rating,
        komentar: text,
        foto: photoData,
        kategori: document.getElementById("storyType").value,
        anonymous: document.getElementById("storyAnon").checked,
      });
      alertBox.textContent = "Terima kasih! Kiriman Anda sudah diterima admin.";
      alertBox.className = "alert alert-success";
      document.getElementById("storyForm").reset();
      clearPhoto();
      charEl.textContent = "0 / 240 huruf";
      rating = 5;
      showRating();
      renderMyStories();
    });

    function renderMyStories() {
      const myStories = global.SkorStorage.getReviews().filter(function (r) {
        return r.user_id === user.id;
      });
      const wrap = document.getElementById("myStoriesList");
      if (myStories.length === 0) {
        wrap.innerHTML = '<div class="card empty-state"><p class="subtitle">Anda belum pernah mengirim cerita usaha.</p></div>';
        return;
      }
      const esc = (v) => String(v ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
      const renderStarsSvg = function (count) {
        let out = "";
        for (let i = 1; i <= 5; i++) {
          const fill = i <= count ? "#D97706" : "#CBD5E1";
          out += '<svg width="16" height="16" viewBox="0 0 24 24" fill="' + fill + '" aria-hidden="true"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87L18.18 22 12 18.56 5.82 22 7 14.14l-5-4.87 6.91-1.01L12 2z"/></svg>';
        }
        return out;
      };
      wrap.innerHTML = myStories.map(function (r) {
        const badge = r.kategori === "keluhan"
          ? (r.reply ? '<span class="badge badge-layak">Sudah dijawab</span>' : '<span class="badge badge-belum">Menunggu jawaban</span>')
          : r.status === "approved"
          ? '<span class="badge badge-layak">Disetujui</span>'
          : r.status === "hidden"
          ? '<span class="badge badge-dipertimbangkan">Disembunyikan</span>'
          : '<span class="badge badge-belum">Menunggu Moderasi</span>';
        return (
          '<article class="card">' +
            '<div class="card-row"><strong>' + esc(r.display_name) + '</strong>' + badge + '</div>' +
            '<div class="star-svg-row" aria-label="' + r.rating + ' dari 5 bintang">' + renderStarsSvg(r.rating) + '</div>' +
            '<p class="subtitle" style="margin-top:6px;">&ldquo;' + esc(r.komentar) + '&rdquo;</p>' +
            (r.foto ? '<img src="' + r.foto + '" alt="Foto cerita" class="story-photo-preview">' : '') +
            (r.reply ? '<div class="alert alert-success"><strong>Balasan admin:</strong> ' + esc(r.reply) + '</div>' : '') +
          '</article>'
        );
      }).join("");
    }
    window.addEventListener("storage", renderMyStories);
    renderMyStories();
  }

  async function initTagihan() {
    const S = global.SkorStorage;
    await S.ensureSeeded();
    const user = S.requireRole("pemohon", "../../index.html");
    if (!user) return;
    bindLogoutModal();
    const esc = (v) => String(v ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
    const METODE = ["BRI", "Mandiri", "BNI", "BCA", "BSI", "QRIS"];
    const box = document.getElementById("bills");
    /* Ganti di sini jika rekening tiap bank berbeda */
    const REKENING = "0292736351910";
    const ATAS_NAMA = "Dewiyana Vincentia";
    const rp = (n) => global.SkorScoring.formatRupiah(n);
    const qr = () => {
      let cells = "";
      for (let y = 0; y < 25; y++) for (let x = 0; x < 25; x++) {
        const corner = (x < 7 && y < 7) || (x > 17 && y < 7) || (x < 7 && y > 17);
        const cx = x > 17 ? x - 18 : x, cy = y > 17 ? y - 18 : y;
        const ring = Math.max(Math.abs(cx - 3), Math.abs(cy - 3));
        if (corner ? ring !== 2 : (x * 7 + y * 13 + x * y) % 5 < 2) cells += '<rect x="' + x + '" y="' + y + '" width="1" height="1"/>';
      }
      return '<svg viewBox="-2 -2 29 29" width="220" role="img" aria-label="Gambar QRIS" style="background:#fff;fill:#000;display:block;margin:8px auto">' + cells + "</svg>";
    };
    const info = (m) => !m ? "" : m === "QRIS" ? qr()
      : "<p>Bank <strong>" + m + "</strong><br>Nomor rekening: <strong>" + REKENING + "</strong><br>Atas nama: <strong>" + ATAS_NAMA + "</strong></p>";

    const render = () => {
      document.getElementById("notifs").innerHTML = S.getNotifications(user).map((n) => '<div class="alert alert-' + (n.type === "success" ? "success" : "error") + '">' + esc(n.text) + "</div>").join("");
      const today = S.getTodayIso();
      box.innerHTML = S.getBillsByUser(user.id).map((b) => {
        const i = b.installments.find((x) => x.status !== "Lunas");
        const paid = b.installments.filter((x) => x.status === "Lunas").length;
        const days = i ? (Date.parse(i.jatuh_tempo) - Date.parse(today)) / 86400000 : 0;
        let now = "<p><strong>Semua cicilan sudah lunas.</strong></p>";
        if (i && i.status !== "Belum Bayar") now = "<p>Cicilan ke-" + i.bulan_ke + " sedang menunggu konfirmasi Admin.</p>";
        else if (i && days > 30) now = "<p>Belum ada tagihan bulan ini. Jatuh tempo berikutnya: <strong>" + i.jatuh_tempo + "</strong>.</p>";
        else if (i) {
          const data = ' data-bill="' + esc(b.id) + '" data-bulan="' + i.bulan_ke + '"';
          now = "<p><strong>Cicilan ke-" + i.bulan_ke + " • " + rp(i.nominal) + "</strong><br>Jatuh tempo: <strong>" + i.jatuh_tempo + "</strong>" + (days < 0 ? " • TERLAMBAT" : "") + "</p>" +
            '<select class="filter-select" aria-label="Metode pembayaran"><option value="">Pilih metode pembayaran</option>' + METODE.map((m) => "<option>" + m + "</option>").join("") + "</select>" +
            '<div class="pay-info"></div><div class="form-group"><label>Bukti pembayaran (screenshot) <input type="file" accept="image/*" class="input-proof" style="max-width:100%;"></label></div><button class="btn btn-primary" data-pay="1"' + data + ">Saya sudah bayar</button> " +
            '<button class="btn btn-secondary" data-ics="1"' + data + ">Tandai di kalender</button>";
        }
        const history = b.installments.filter((x) => x.paid_at).map((x) =>
          "<tr><td>" + [x.bulan_ke, x.jatuh_tempo, rp(x.nominal), esc(x.bank), esc(x.paid_at), x.status === "Lunas" ? "Lunas" : "Diproses"].join("</td><td>") + "</td></tr>"
        ).join("") || '<tr><td colspan="6">Belum ada pembayaran.</td></tr>';
        const proofs = S.proofHtml(b.bukti_cair, "Bukti transfer dari Admin") +
          b.installments.map((x) => S.proofHtml(x.bukti, "Bukti bayar cicilan ke-" + x.bulan_ke)).join("");
        return '<div class="card"><h2>' + esc(b.nama_usaha) + "</h2>" + now + proofs + "</div>" +
          '<div class="card"><h2>Riwayat Pembayaran</h2><p>Sudah dibayar <strong>' + paid + " dari " + b.tenor + " kali</strong> • sisa <strong>" + (b.tenor - paid) + ' kali</strong></p><div style="overflow-x:auto"><table class="history"><thead><tr><th>Ke</th><th>Jatuh tempo</th><th>Nominal</th><th>Metode</th><th>Tgl bayar</th><th>Status</th></tr></thead><tbody>' + history + "</tbody></table></div></div>";
      }).join("");

      const billed = S.getBillsByUser(user.id).map((b) => b.application_id);
      const apps = S.getApplicationsByUser(user.id).filter((a) => !billed.includes(a.id));
      box.insertAdjacentHTML("afterbegin", apps.map((a) => {
        const st = a.status_verifikasi || "Menunggu Konfirmasi";
        const text = st === "ACC / Layak Lanjut" ? "Pengajuan sudah di-ACC. Silakan menunggu Admin menetapkan tanggal jatuh tempo."
          : /tolak|belum pantas|perbaik/i.test(st) ? "Status: " + st + ". Catatan Admin: " + (a.alasan_analis || "-")
          : "Pengajuan Anda belum di-ACC. Silakan menunggu 2×24 jam.";
        return '<div class="card" role="status"><h2>' + esc(a.nama_usaha) + "</h2><p>" + esc(text) + "</p></div>";
      }).join(""));
      if (!box.innerHTML) box.innerHTML = '<div class="card">Belum ada pengajuan. <a href="pengajuan.html">Ajukan pinjaman</a> terlebih dahulu.</div>';
    };

    box.addEventListener("change", (e) => {
      if (e.target.tagName === "SELECT") e.target.parentElement.querySelector(".pay-info").innerHTML = info(e.target.value);
    });

    box.addEventListener("click", async (e) => {
      const t = e.target;
      if (!t.dataset.bill) return;
      const bulan = Number(t.dataset.bulan);
      if (t.dataset.pay) {
        const metode = t.parentElement.querySelector("select").value;
        if (!metode) {
          const w = document.getElementById("payAlert");
          w.textContent = "Pilih metode pembayaran terlebih dahulu.";
          w.className = "alert alert-error";
          return;
        }
        const proof = await S.readProof(t.parentElement.querySelector(".input-proof").files[0]);
        const a = document.getElementById("payAlert");
        if (!proof) {
          a.textContent = "Upload screenshot bukti pembayaran terlebih dahulu.";
          a.className = "alert alert-error";
          return;
        }
        if (!S.submitBillPayment(t.dataset.bill, bulan, metode, proof)) {
          a.textContent = "Gagal mengirim. Penyimpanan peramban mungkin penuh.";
          a.className = "alert alert-error";
          return;
        } else {
          a.textContent = "Terkirim via " + metode + ". Menunggu konfirmasi Admin.";
          a.className = "alert alert-success";
        }
        render();
      } else {
        const b = S.getBillsByUser(user.id).find((x) => x.id === t.dataset.bill);
        const i = b.installments.find((x) => x.bulan_ke === bulan);
        const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//SkorUMKM//ID", "BEGIN:VEVENT", "UID:" + b.id + "-" + bulan + "@skorumkm",
          "DTSTAMP:" + new Date().toISOString().replace(/[-:]|\.\d{3}/g, ""), "DTSTART;VALUE=DATE:" + i.jatuh_tempo.replace(/-/g, ""),
          "SUMMARY:Jatuh tempo cicilan bulan " + bulan, "BEGIN:VALARM", "TRIGGER:-P3D", "ACTION:DISPLAY", "DESCRIPTION:Pengingat cicilan",
          "END:VALARM", "END:VEVENT", "END:VCALENDAR"].join("\r\n");
        const link = document.createElement("a");
        link.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
        link.download = "cicilan-bulan-" + bulan + ".ics";
        link.click();
      }
    });
    render();
  }

  global.PemohonApp = {
    initTagihan: initTagihan,
    initRegister: initRegister,
    initSelamatDatang: initSelamatDatang,
    initDashboard: initDashboard,
    initUsaha: initUsaha,
    initPengajuan: initPengajuan,
    initAjukan: initAjukan,
    initHasil: initHasil,
    initPinjamanAman: initPinjamanAman,
    initPanduan: initPanduan,
    initCerita: initCerita,
  };
})(window);
