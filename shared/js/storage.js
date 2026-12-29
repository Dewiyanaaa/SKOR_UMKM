/* Penyimpanan lokal (localStorage), auth SHA-256, sessionStorage, RBAC, dan seed data */
(function (global) {
  "use strict";

  const KEY_USERS = "skorumkm_users_v1";
  const KEY_BUSINESSES = "skorumkm_businesses_v1";
  const KEY_APPLICATIONS = "skorumkm_applications_v1";
  const KEY_REVIEWS = "skorumkm_reviews_v1";
  const KEY_SESSION = "skorumkm_session_v1";

  function readJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (err) {
      return fallback;
    }
  }

  function writeJson(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  }

  async function sha256(text) {
    const encoder = new TextEncoder();
    const data = encoder.encode(text);
    const hashBuffer = await crypto.subtle.digest("SHA-256", data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
  }

  function badgeClass(klasifikasi) {
    if (klasifikasi === "Layak") return "badge-layak";
    if (klasifikasi === "Dipertimbangkan") return "badge-dipertimbangkan";
    return "badge-belum";
  }

  const DEFAULT_EXAMPLE_REVIEWS = [
    {
      id: "rev-contoh-sari",
      application_id: "contoh-1",
      user_id: "contoh-user-1",
      nama_usaha: "Keripik Singkong",
      jenis_jualan: "keripik singkong",
      display_name: "Bu Sari (tokoh rekaan)",
      initials: "BS",
      anonymous: false,
      rating: 5,
      komentar: "Saya jadi tahu kenapa skor saya segitu.",
      is_example: true,
      status: "approved",
      created_at: "2026-12-20T09:00:00.000Z",
    },
    {
      id: "rev-contoh-bimo",
      application_id: "contoh-2",
      user_id: "contoh-user-2",
      nama_usaha: "Bengkel Motor",
      jenis_jualan: "bengkel motor",
      display_name: "Pak Bimo (tokoh rekaan)",
      initials: "PB",
      anonymous: false,
      rating: 4,
      komentar: "Simulasi cicilannya membantu saya menghitung ulang.",
      is_example: true,
      status: "approved",
      created_at: "2026-12-21T10:30:00.000Z",
    },
    {
      id: "rev-contoh-rani",
      application_id: "contoh-3",
      user_id: "contoh-user-3",
      nama_usaha: "Hijab dan Busana",
      jenis_jualan: "hijab dan busana",
      display_name: "Kak Rani (tokoh rekaan)",
      initials: "KR",
      anonymous: false,
      rating: 5,
      komentar: "Formulirnya mudah diisi lewat HP.",
      is_example: true,
      status: "approved",
      created_at: "2026-12-22T14:15:00.000Z",
    },
  ];

  async function buildSeedData() {
    const demoPassHash = await sha256("password123");

    const users = [
      {
        id: "u-analis-1",
        nama: "Analis Kredit Demo",
        email: "analis@skorumkm.local",
        password_hash: demoPassHash,
        role: "analis",
        consent_synthetic: true,
        created_at: new Date().toISOString(),
      },
      {
        id: "u-fashiona-1",
        nama: "Pemilik UMKM Fashion A",
        email: "fashiona@skorumkm.local",
        password_hash: demoPassHash,
        role: "pemohon",
        consent_synthetic: true,
        created_at: new Date().toISOString(),
      },
    ];

    const businesses = [
      {
        user_id: "u-fashiona-1",
        nama_usaha: "UMKM Fashion A",
        jenis: "Fashion / Konveksi",
        produk_jasa: "Pakaian jadi dan busana harian",
        lama_usaha: 3,
        alamat_jalan: "Jl. Melati No. 12",
        kelurahan: "Sukamaju",
        kecamatan: "Cibeunying",
        kota: "Bandung",
        patokan: "Dekat pertigaan pasar pagi",
        tempat_jualan: "toko",
        jam_buka: "08.00 - 17.00",
        jumlah_karyawan: 2,
        no_hp: "081200000001",
        updated_at: new Date().toISOString(),
      },
    ];

    // Kasus acuan UMKM Fashion A -> Skor 89 (Layak)
    const inputFashionA = {
      omzet: 25000000,
      biaya: 20000000,
      cicilan_lama: 0,
      jumlah: 20000000,
      tenor: 24,
      perkiraan_cicilan_baru: 1000000,
      riwayat: "Restrukturisasi sudah lunas",
      lama_usaha: 3,
      nilai_agunan: 10000000,
    };
    const scoreFashionA = global.SkorScoring.calculateScore(inputFashionA);

    const applications = [
      {
        id: "app-fashiona-1",
        user_id: "u-fashiona-1",
        nama_pemohon: "Pemilik UMKM Fashion A",
        email: "fashiona@skorumkm.local",
        nama_usaha: "UMKM Fashion A",
        jenis: "Fashion / Konveksi",
        lama_usaha: 3,
        omzet: inputFashionA.omzet,
        biaya: inputFashionA.biaya,
        cicilan_lama: inputFashionA.cicilan_lama,
        jumlah: inputFashionA.jumlah,
        tenor: inputFashionA.tenor,
        perkiraan_cicilan_baru: inputFashionA.perkiraan_cicilan_baru,
        riwayat: inputFashionA.riwayat,
        nilai_agunan: inputFashionA.nilai_agunan,
        laba_bersih: scoreFashionA.laba_bersih,
        cicilan_baru: scoreFashionA.cicilan_baru,
        total_cicilan: scoreFashionA.total_cicilan,
        rasio_cicilan: scoreFashionA.rasio_cicilan,
        margin_pct: scoreFashionA.margin_pct,
        agunan_pct: scoreFashionA.agunan_pct,
        skor_total: scoreFashionA.skor_total,
        klasifikasi: scoreFashionA.klasifikasi,
        status: "Disetujui (simulasi)",
        override_laba_negatif: scoreFashionA.override_laba_negatif,
        breakdown: scoreFashionA.breakdown,
        saran: scoreFashionA.saran,
        created_at: new Date().toISOString(),
      },
    ];

    const reviews = DEFAULT_EXAMPLE_REVIEWS.map((r) => Object.assign({}, r));

    writeJson(KEY_USERS, users);
    writeJson(KEY_BUSINESSES, businesses);
    writeJson(KEY_APPLICATIONS, applications);
    writeJson(KEY_REVIEWS, reviews);
  }

  async function ensureSeeded() {
    const users = readJson(KEY_USERS, null);
    if (!users || !Array.isArray(users) || users.length === 0) {
      await buildSeedData();
      return;
    }
    const existingReviews = readJson(KEY_REVIEWS, null);
    if (!existingReviews || !Array.isArray(existingReviews)) {
      writeJson(KEY_REVIEWS, DEFAULT_EXAMPLE_REVIEWS.map((r) => Object.assign({}, r)));
      return;
    }
    // Pastikan 3 testimoni contoh terbaru tersedia tanpa menghapus ulasan pengguna asli
    const hasNewExamples = DEFAULT_EXAMPLE_REVIEWS.some((ex) =>
      existingReviews.some((r) => r.id === ex.id)
    );
    if (!hasNewExamples) {
      const cleaned = existingReviews.filter(
        (r) => !(r.id && r.id.indexOf("rev-seed-") === 0)
      );
      writeJson(
        KEY_REVIEWS,
        DEFAULT_EXAMPLE_REVIEWS.map((r) => Object.assign({}, r)).concat(cleaned)
      );
    }
  }

  async function resetSeedData() {
    localStorage.removeItem(KEY_USERS);
    localStorage.removeItem(KEY_BUSINESSES);
    localStorage.removeItem(KEY_APPLICATIONS);
    localStorage.removeItem(KEY_REVIEWS);
    sessionStorage.removeItem(KEY_SESSION);
    await buildSeedData();
  }

  function getUsers() {
    return readJson(KEY_USERS, []);
  }

  function getBusinesses() {
    return readJson(KEY_BUSINESSES, []);
  }

  function getBusinessByUser(userId) {
    return getBusinesses().find((b) => b.user_id === userId) || null;
  }

  function saveBusiness(userId, payload) {
    const list = getBusinesses();
    const idx = list.findIndex((b) => b.user_id === userId);
    const record = {
      user_id: userId,
      nama_usaha: String(payload.nama_usaha || "").trim(),
      jenis: String(payload.jenis || "").trim(),
      produk_jasa: String(payload.produk_jasa || "").trim(),
      lama_usaha: Number(payload.lama_usaha),
      alamat_jalan: String(payload.alamat_jalan || "").trim(),
      kelurahan: String(payload.kelurahan || "").trim(),
      kecamatan: String(payload.kecamatan || "").trim(),
      kota: String(payload.kota || "").trim(),
      patokan: String(payload.patokan || "").trim(),
      tempat_jualan: String(payload.tempat_jualan || "toko").trim(),
      jam_buka: String(payload.jam_buka || "").trim(),
      jumlah_karyawan: Number(payload.jumlah_karyawan) || 0,
      no_hp: String(payload.no_hp || "").trim(),
      updated_at: new Date().toISOString(),
    };
    if (idx >= 0) {
      list[idx] = record;
    } else {
      list.push(record);
    }
    writeJson(KEY_BUSINESSES, list);
    return record;
  }

  function getApplications() {
    return readJson(KEY_APPLICATIONS, []).map((a) => {
      if (!a.status) a.status = "Sedang diproses";
      return a;
    });
  }

  function updateApplicationStatus(appId, newStatus) {
    const list = readJson(KEY_APPLICATIONS, []);
    const idx = list.findIndex((a) => a.id === appId);
    if (idx >= 0) {
      list[idx].status = newStatus;
      writeJson(KEY_APPLICATIONS, list);
      return list[idx];
    }
    return null;
  }

  function statusBadgeClass(status) {
    if (status === "Disetujui (simulasi)") return "badge-layak";
    if (status === "Lunas") return "badge-contoh";
    if (status === "Ditolak (simulasi)") return "badge-belum";
    return "badge-dipertimbangkan";
  }

  function getApplicationsByUser(userId) {
    return getApplications()
      .filter((a) => a.user_id === userId)
      .sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
  }

  function getApplicationById(id) {
    return getApplications().find((a) => a.id === id) || null;
  }

  function addApplication(user, business, formInput) {
    const res = global.SkorScoring.calculateScore({
      omzet: formInput.omzet,
      biaya: formInput.biaya,
      cicilan_lama: formInput.cicilan_lama,
      jumlah: formInput.jumlah,
      tenor: formInput.tenor,
      perkiraan_cicilan_baru: formInput.perkiraan_cicilan_baru,
      riwayat: formInput.riwayat,
      lama_usaha: business.lama_usaha,
      nilai_agunan: formInput.nilai_agunan,
    });

    const record = {
      id: "app-" + Date.now(),
      user_id: user.id,
      nama_pemohon: user.nama,
      email: user.email,
      nama_usaha: business.nama_usaha,
      jenis: business.jenis,
      lama_usaha: business.lama_usaha,
      omzet: Number(formInput.omzet),
      biaya: Number(formInput.biaya),
      cicilan_lama: Number(formInput.cicilan_lama),
      jumlah: Number(formInput.jumlah),
      tenor: Number(formInput.tenor),
      perkiraan_cicilan_baru:
        formInput.perkiraan_cicilan_baru !== "" && formInput.perkiraan_cicilan_baru !== null
          ? Number(formInput.perkiraan_cicilan_baru)
          : null,
      riwayat: formInput.riwayat,
      nilai_agunan: Number(formInput.nilai_agunan),
      laba_bersih: res.laba_bersih,
      cicilan_baru: res.cicilan_baru,
      total_cicilan: res.total_cicilan,
      rasio_cicilan: res.rasio_cicilan,
      margin_pct: res.margin_pct,
      agunan_pct: res.agunan_pct,
      skor_total: res.skor_total,
      klasifikasi: res.klasifikasi,
      status: "Sedang diproses",
      override_laba_negatif: res.override_laba_negatif,
      breakdown: res.breakdown,
      saran: res.saran,
      created_at: new Date().toISOString(),
    };

    const list = getApplications();
    list.unshift(record);
    writeJson(KEY_APPLICATIONS, list);
    return record;
  }

  function getSession() {
    try {
      const raw = sessionStorage.getItem(KEY_SESSION);
      return raw ? JSON.parse(raw) : null;
    } catch (err) {
      return null;
    }
  }

  function setSession(user) {
    sessionStorage.setItem(
      KEY_SESSION,
      JSON.stringify({
        id: user.id,
        nama: user.nama,
        email: user.email,
        role: user.role,
      })
    );
  }

  function logout(redirectUrl) {
    sessionStorage.removeItem(KEY_SESSION);
    window.location.replace(redirectUrl || "../../index.html");
  }

  async function registerPemohon(nama, email, password, consentChecked) {
    await ensureSeeded();
    if (!consentChecked) {
      return {
        ok: false,
        message: "Anda wajib menyetujui penggunaan data sintetis (UU No. 27 Tahun 2022).",
      };
    }
    const cleanEmail = email.trim().toLowerCase();
    const users = getUsers();
    if (users.some((u) => u.email === cleanEmail)) {
      return { ok: false, message: "Email sudah terdaftar. Silakan masuk." };
    }
    const passwordHash = await sha256(password);
    const newUser = {
      id: "u-" + Date.now(),
      nama: nama.trim(),
      email: cleanEmail,
      password_hash: passwordHash,
      role: "pemohon",
      consent_synthetic: true,
      created_at: new Date().toISOString(),
    };
    users.push(newUser);
    writeJson(KEY_USERS, users);
    setSession(newUser);
    return { ok: true, user: newUser };
  }

  async function login(email, password) {
    await ensureSeeded();
    const cleanEmail = email.trim().toLowerCase();
    const passwordHash = await sha256(password);
    const user = getUsers().find(
      (u) => u.email === cleanEmail && u.password_hash === passwordHash
    );
    if (!user) {
      return { ok: false, message: "Email atau password tidak sesuai." };
    }
    setSession(user);
    return { ok: true, user: user };
  }

  function getPemohonHomeUrl(userId, prefix) {
    const base = prefix || "";
    const biz = getBusinessByUser(userId);
    if (!biz) {
      return base + "pemohon/html/usaha.html";
    }
    return base + "pemohon/html/pengajuan.html";
  }

  function requireRole(expectedRole, loginPath) {
    const sess = getSession();
    const targetLogin = loginPath || "../../index.html";
    if (!sess) {
      window.location.replace(targetLogin);
      return null;
    }
    if (sess.role !== expectedRole) {
      // RBAC non-blocking tanpa alert loop: redirect dengan parameter ?denied=1
      if (sess.role === "analis") {
        window.location.replace("../../analis/html/dashboard.html?denied=1");
      } else {
        window.location.replace(getPemohonHomeUrl(sess.id, "../../") + "?denied=1");
      }
      return null;
    }
    return sess;
  }

  function formatTanggal(iso) {
    if (!iso) return "-";
    try {
      return new Date(iso).toLocaleString("id-ID", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch (err) {
      return iso;
    }
  }

  function getReviews() {
    return readJson(KEY_REVIEWS, []).sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
  }

  function getApprovedReviews() {
    return getReviews().filter((r) => r.status === "approved");
  }

  function getReviewByApplication(appId, userId) {
    return getReviews().find((r) => r.application_id === appId && r.user_id === userId) || null;
  }

  function addReview(payload) {
    const list = readJson(KEY_REVIEWS, []);
    const cleanComment = String(payload.komentar || "").trim().slice(0, 240);
    const anonymous = Boolean(payload.anonymous);
    const record = {
      id: "rev-" + Date.now(),
      application_id: payload.application_id || "story",
      user_id: payload.user_id,
      nama_usaha: payload.nama_usaha,
      jenis_jualan: payload.jenis_jualan || "",
      display_name: anonymous ? "Pelaku UMKM (Disamarkan)" : payload.nama_usaha,
      anonymous: anonymous,
      rating: Math.max(1, Math.min(5, Number(payload.rating) || 5)),
      komentar: cleanComment,
      foto: payload.foto || "",
      is_example: false,
      status: "pending",
      created_at: new Date().toISOString(),
    };
    list.unshift(record);
    writeJson(KEY_REVIEWS, list);
    return record;
  }

  function updateReviewStatus(reviewId, status) {
    const list = readJson(KEY_REVIEWS, []);
    const idx = list.findIndex((r) => r.id === reviewId);
    if (idx >= 0) {
      list[idx].status = status;
      writeJson(KEY_REVIEWS, list);
      return list[idx];
    }
    return null;
  }

  function deleteReview(reviewId) {
    const list = readJson(KEY_REVIEWS, []).filter((r) => r.id !== reviewId);
    writeJson(KEY_REVIEWS, list);
  }

  global.SkorStorage = {
    ensureSeeded: ensureSeeded,
    resetSeedData: resetSeedData,
    registerPemohon: registerPemohon,
    login: login,
    logout: logout,
    getSession: getSession,
    getPemohonHomeUrl: getPemohonHomeUrl,
    requireRole: requireRole,
    getBusinessByUser: getBusinessByUser,
    saveBusiness: saveBusiness,
    getApplications: getApplications,
    getApplicationsByUser: getApplicationsByUser,
    getApplicationById: getApplicationById,
    addApplication: addApplication,
    updateApplicationStatus: updateApplicationStatus,
    statusBadgeClass: statusBadgeClass,
    getReviews: getReviews,
    getApprovedReviews: getApprovedReviews,
    getReviewByApplication: getReviewByApplication,
    addReview: addReview,
    updateReviewStatus: updateReviewStatus,
    deleteReview: deleteReview,
    badgeClass: badgeClass,
    formatTanggal: formatTanggal,
  };
})(window);
