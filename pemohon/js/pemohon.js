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

  /* --- Konfirmasi Keluar di dalam halaman (tanpa window.confirm) --- */
  function bindLogoutModal() {
    const trigger = document.getElementById("btnLogout");
    const modal = document.getElementById("logoutModal");
    if (!trigger) return;

    if (!modal) {
      trigger.addEventListener("click", function () {
        global.SkorStorage.logout("../../index.html");
      });
      return;
    }

    const open = function () { modal.classList.remove("hidden"); };
    const close = function () { modal.classList.add("hidden"); };

    trigger.addEventListener("click", open);
    const btnCancel = document.getElementById("btnCancelLogout");
    const btnConfirm = document.getElementById("btnConfirmLogout");
    if (btnCancel) btnCancel.addEventListener("click", close);
    if (btnConfirm) {
      btnConfirm.addEventListener("click", function () {
        global.SkorStorage.logout("../../index.html");
      });
    }
    modal.addEventListener("click", function (e) {
      if (e.target === modal) close();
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
      cta.href = "ajukan.html";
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
    cta.href = "hasil.html?id=" + encodeURIComponent(latest.id);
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
      global.SkorStorage.saveBusiness(user.id, { nama_usaha: nama, jenis: jenis, lama_usaha: lama });
      alertBox.textContent = "Profil usaha berhasil disimpan. Mengalihkan ke formulir pengajuan...";
      alertBox.className = "alert alert-success";
      setTimeout(function () { window.location.href = "ajukan.html"; }, 500);
    });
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
      window.location.href = "hasil.html?id=" + encodeURIComponent(record.id);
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
    const starBtns = document.querySelectorAll(".star-btn");
    const commentEl = document.getElementById("storyComment");
    const charEl = document.getElementById("storyCharCount");
    const photoInput = document.getElementById("storyPhoto");
    const photoPreview = document.getElementById("storyPhotoPreview");
    const alertBox = document.getElementById("storyAlert");
    let rating = 5;
    let photoData = "";

    starBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        rating = Number(btn.getAttribute("data-star")) || 5;
        starBtns.forEach(function (b) {
          b.classList.toggle("active", Number(b.getAttribute("data-star")) <= rating);
        });
      });
    });

    commentEl.addEventListener("input", function () {
      charEl.textContent = commentEl.value.length + " / 240 karakter";
    });

    photoInput.addEventListener("change", function (e) {
      const file = e.target.files[0];
      if (!file) { photoData = ""; photoPreview.innerHTML = ""; return; }
      if (file.size > 400 * 1024) {
        photoData = "";
        e.target.value = "";
        alertBox.textContent = "Ukuran foto maksimal 400 KB agar dapat disimpan di peramban.";
        alertBox.className = "alert alert-error";
        return;
      }
      const reader = new FileReader();
      reader.onload = function () {
        photoData = reader.result;
        photoPreview.innerHTML = '<img src="' + photoData + '" alt="Pratinjau foto usaha" class="story-photo-preview">';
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
        anonymous: document.getElementById("storyAnon").checked,
      });
      alertBox.textContent = "Terima kasih! Cerita Anda berhasil dikirim dan akan tampil di Beranda setelah disetujui analis.";
      alertBox.className = "alert alert-success";
      document.getElementById("storyForm").reset();
      photoData = "";
      photoPreview.innerHTML = "";
      charEl.textContent = "0 / 240 karakter";
      rating = 5;
      starBtns.forEach(function (b) { b.classList.add("active"); });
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
      const renderStarsSvg = function (count) {
        let out = "";
        for (let i = 1; i <= 5; i++) {
          const fill = i <= count ? "#D97706" : "#CBD5E1";
          out += '<svg width="16" height="16" viewBox="0 0 24 24" fill="' + fill + '" aria-hidden="true"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87L18.18 22 12 18.56 5.82 22 7 14.14l-5-4.87 6.91-1.01L12 2z"/></svg>';
        }
        return out;
      };
      wrap.innerHTML = myStories.map(function (r) {
        const badge = r.status === "approved"
          ? '<span class="badge badge-layak">Disetujui</span>'
          : r.status === "hidden"
          ? '<span class="badge badge-dipertimbangkan">Disembunyikan</span>'
          : '<span class="badge badge-belum">Menunggu Moderasi</span>';
        return (
          '<article class="card">' +
            '<div class="card-row"><strong>' + r.display_name + '</strong>' + badge + '</div>' +
            '<div class="star-svg-row" aria-label="' + r.rating + ' dari 5 bintang">' + renderStarsSvg(r.rating) + '</div>' +
            '<p class="subtitle" style="margin-top:6px;">&ldquo;' + r.komentar + '&rdquo;</p>' +
            (r.foto ? '<img src="' + r.foto + '" alt="Foto cerita" class="story-photo-preview">' : '') +
          '</article>'
        );
      }).join("");
    }
    renderMyStories();
  }

  global.PemohonApp = {
    initRegister: initRegister,
    initDashboard: initDashboard,
    initUsaha: initUsaha,
    initAjukan: initAjukan,
    initHasil: initHasil,
    initPinjamanAman: initPinjamanAman,
    initPanduan: initPanduan,
    initCerita: initCerita,
  };
})(window);
