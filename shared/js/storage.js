/* Penyimpanan lokal (localStorage), auth SHA-256, sessionStorage, RBAC, dan seed data */
(function (global) {
  "use strict";

  const KEY_USERS = "skorumkm_users_v1";
  const KEY_BUSINESSES = "skorumkm_businesses_v1";
  const KEY_APPLICATIONS = "skorumkm_applications_v1";
  const KEY_REVIEWS = "skorumkm_reviews_v1";
  const KEY_BILLS = "skorumkm_bills_v1";
  const KEY_SIM_DATE = "skorumkm_sim_date_v1";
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
      komentar: "Ternyata yang menahan skor saya itu cicilan lama, bukan omzetnya.",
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
      komentar: "Saya coba perpanjang tenor, cicilan bulanannya jadi lebih masuk akal.",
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
      komentar: "Saya isi sambil jaga lapak, tidak sampai bikin bingung.",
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
        nama: "Analis Kredit",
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
        status: "Menunggu Konfirmasi",
        status_verifikasi: "Menunggu Konfirmasi",
        alasan_analis: "",
        tanggal_verifikasi: "",
        pemeriksa: "",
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
    writeJson(KEY_BILLS, []);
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
    // Perbarui teks contoh lama yang sudah tersimpan (ulasan pengguna asli tidak disentuh)
    const LAMA = ["Saya jadi tahu kenapa skor saya segitu.", "Hitungan cicilannya membantu saya menghitung ulang.", "Formulirnya mudah diisi lewat HP."];
    let diganti = false;
    existingReviews.forEach((r) => {
      const i = DEFAULT_EXAMPLE_REVIEWS.findIndex((ex) => ex.id === r.id);
      if (i >= 0 && r.komentar === LAMA[i]) {
        r.komentar = DEFAULT_EXAMPLE_REVIEWS[i].komentar;
        diganti = true;
      }
    });
    if (diganti) writeJson(KEY_REVIEWS, existingReviews);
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

  function resetSeedData() {
    localStorage.removeItem(KEY_USERS);
    localStorage.removeItem(KEY_BUSINESSES);
    localStorage.removeItem(KEY_APPLICATIONS);
    localStorage.removeItem(KEY_REVIEWS);
    localStorage.removeItem(KEY_BILLS);
    localStorage.removeItem(KEY_SIM_DATE);
    localStorage.removeItem("skorumkm_beranda_v1");
    sessionStorage.removeItem(KEY_SESSION);
    return buildSeedData();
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
      if (!a.status_verifikasi) {
        a.status_verifikasi = a.status || "Menunggu Konfirmasi";
      }
      a.status = a.status_verifikasi;
      if (a.alasan_analis === undefined) a.alasan_analis = "";
      if (a.tanggal_verifikasi === undefined) a.tanggal_verifikasi = "";
      if (a.pemeriksa === undefined) a.pemeriksa = "";
      return a;
    });
  }

  function updateApplicationStatus(appId, newStatus, alasanAnalis, pemeriksa) {
    const list = readJson(KEY_APPLICATIONS, []);
    const idx = list.findIndex((a) => a.id === appId);
    if (idx >= 0 && !(list[idx].disbursed && newStatus !== "ACC / Layak Lanjut")) {
      list[idx].status = newStatus;
      list[idx].status_verifikasi = newStatus;
      if (alasanAnalis !== undefined) list[idx].alasan_analis = String(alasanAnalis).trim();
      list[idx].tanggal_verifikasi = new Date().toISOString();
      if (pemeriksa !== undefined) list[idx].pemeriksa = String(pemeriksa).trim();
      writeJson(KEY_APPLICATIONS, list);
      return list[idx];
    }
    return null;
  }

  function statusBadgeClass(status) {
    if (status === "ACC / Layak Lanjut" || status === "Layak Lanjut" || status === "Disetujui") return "badge-layak";
    if (status === "Lunas") return "badge-contoh";
    if (status === "Tolak / Belum Pantas" || status === "Belum Pantas / Ditolak" || status === "Ditolak") return "badge-belum";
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
      status: "Menunggu Konfirmasi",
      status_verifikasi: "Menunggu Konfirmasi",
      alasan_analis: "",
      tanggal_verifikasi: "",
      pemeriksa: "",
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

  /* Pemohon boleh mengedit pengajuannya 1 kali; hasil dihitung ulang dan diperiksa lagi */
  function editApplication(appId, user, business, formInput) {
    const list = getApplications();
    const idx = list.findIndex((a) => a.id === appId && a.user_id === user.id);
    if (idx < 0 || list[idx].edit_count || list[idx].disbursed) return null;

    const res = global.SkorScoring.calculateScore(
      Object.assign({}, formInput, { lama_usaha: business.lama_usaha })
    );
    const manual = formInput.perkiraan_cicilan_baru;
    const record = Object.assign({}, list[idx], res, {
      nama_usaha: business.nama_usaha,
      jenis: business.jenis,
      lama_usaha: business.lama_usaha,
      omzet: Number(formInput.omzet),
      biaya: Number(formInput.biaya),
      cicilan_lama: Number(formInput.cicilan_lama),
      jumlah: Number(formInput.jumlah),
      tenor: Number(formInput.tenor),
      perkiraan_cicilan_baru: manual !== "" && manual !== null ? Number(manual) : null,
      riwayat: formInput.riwayat,
      nilai_agunan: Number(formInput.nilai_agunan),
      status: "Menunggu Konfirmasi",
      status_verifikasi: "Menunggu Konfirmasi",
      alasan_analis: "",
      tanggal_verifikasi: "",
      pemeriksa: "",
      edit_count: 1,
      edited_at: new Date().toISOString(),
    });
    list[idx] = record;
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

  async function registerPemohon(nama, emailOrPhone, password, consentChecked, extra) {
    await ensureSeeded();
    if (!consentChecked) {
      return {
        ok: false,
        message: "Anda wajib menyetujui penggunaan data (UU No. 27 Tahun 2022).",
      };
    }
    const cleanId = String(emailOrPhone || "").trim().toLowerCase();
    const cleanUsername = (extra && extra.username ? extra.username : nama || cleanId).trim();
    const users = getUsers();
    if (
      users.some(
        (u) =>
          u.email === cleanId ||
          (u.username && u.username.toLowerCase() === cleanUsername.toLowerCase())
      )
    ) {
      return { ok: false, message: "Username atau akun sudah terdaftar. Silakan masuk." };
    }
    const passwordHash = await sha256(password);
    const newUser = {
      id: "u-" + Date.now(),
      nama: cleanUsername,
      username: cleanUsername,
      phone: (extra && extra.phone) ? String(extra.phone).trim() : "",
      email: cleanId,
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

  async function login(identifier, password) {
    await ensureSeeded();
    const cleanId = String(identifier || "").trim().toLowerCase();
    const passwordHash = await sha256(password);
    const user = getUsers().find(
      (u) =>
        (u.email === cleanId || (u.username && u.username.toLowerCase() === cleanId)) &&
        u.password_hash === passwordHash
    );
    if (!user) {
      return { ok: false, message: "Username atau password tidak sesuai." };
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
        window.location.replace("../../analis/html/daftar.html?denied=1");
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

  /* Ulasan singkat yang diminta untuk dihapus */
  const ULASAN_DIHAPUS = ["bgus kak", "bgus"];

  function getReviews() {
    const semua = readJson(KEY_REVIEWS, []);
    const sisa = semua.filter(
      (r) => !(r.anonymous && ULASAN_DIHAPUS.includes(String(r.komentar).trim().toLowerCase()))
    );
    if (sisa.length !== semua.length) writeJson(KEY_REVIEWS, sisa);
    return sisa.sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
  }

  function getApprovedReviews() {
    return getReviews().filter((r) => r.status === "approved" && r.kategori !== "keluhan");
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
      kategori: payload.kategori === "keluhan" ? "keluhan" : "ulasan",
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

  function updateReviewReply(reviewId, replyText) {
    const list = readJson(KEY_REVIEWS, []);
    const idx = list.findIndex((r) => r.id === reviewId);
    if (idx >= 0) {
      list[idx].reply = String(replyText || "").trim();
      list[idx].reply_at = new Date().toISOString();
      writeJson(KEY_REVIEWS, list);
      return list[idx];
    }
    return null;
  }

  function deleteReviewReply(reviewId) {
    const list = readJson(KEY_REVIEWS, []);
    const idx = list.findIndex((r) => r.id === reviewId);
    if (idx >= 0) {
      list[idx].reply = "";
      list[idx].reply_at = "";
      writeJson(KEY_REVIEWS, list);
      return list[idx];
    }
    return null;
  }

  /* --- Simulasi Tanggal & Tagihan Saya --- */
  function getTodayDate() {
    const sim = localStorage.getItem(KEY_SIM_DATE);
    if (sim && /^\d{4}-\d{2}-\d{2}$/.test(sim)) {
      const parts = sim.split("-");
      return new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    }
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }

  function getTodayIso() {
    const d = getTodayDate();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return y + "-" + m + "-" + day;
  }

  function setSimulatedDate(isoDate) {
    if (isoDate) {
      localStorage.setItem(KEY_SIM_DATE, isoDate);
    }
  }

  function resetSimulatedDate() {
    localStorage.removeItem(KEY_SIM_DATE);
  }

  function addMonthsClamp(baseDate, monthsToAdd) {
    const targetMonth = baseDate.getMonth() + monthsToAdd;
    const year = baseDate.getFullYear() + Math.floor(targetMonth / 12);
    const month = ((targetMonth % 12) + 12) % 12;
    const lastDayOfMonth = new Date(year, month + 1, 0).getDate();
    const day = Math.min(baseDate.getDate(), lastDayOfMonth);
    return new Date(year, month, day);
  }

  function toIsoDate(d) {
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }

  function getBills() {
    return readJson(KEY_BILLS, []);
  }

  function getBillsByUser(userId) {
    return getBills().filter((b) => b.user_id === userId);
  }

  /* Bukti transfer: screenshot diperkecil dulu agar muat di penyimpanan peramban */
  function readProof(file) {
    return new Promise((resolve) => {
      if (!file || !/^image\//.test(file.type)) return resolve("");
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, 1000 / Math.max(img.width, img.height));
        const c = document.createElement("canvas");
        c.width = Math.max(1, Math.round(img.width * scale));
        c.height = Math.max(1, Math.round(img.height * scale));
        const ctx = c.getContext("2d");
        ctx.fillStyle = "#fff";
        ctx.fillRect(0, 0, c.width, c.height);
        ctx.drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        resolve(c.toDataURL("image/jpeg", 0.7));
      };
      img.onerror = () => { URL.revokeObjectURL(url); resolve(""); };
      img.src = url;
    });
  }

  function proofHtml(data, label) {
    if (!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(data || "")) return "";
    return '<details class="proof"><summary>' + label + '</summary><img src="' + data + '" alt="' + label +
      '" style="max-width:100%;margin-top:8px;border-radius:8px;"></details>';
  }

  function disburseApplication(appId, adminName, firstDue, proof) {
    const apps = readJson(KEY_APPLICATIONS, []);
    const appIdx = apps.findIndex((a) => a.id === appId);
    if (appIdx < 0) return { ok: false, message: "Pengajuan tidak ditemukan." };
    const app = apps[appIdx];
    if (app.klasifikasi !== "Layak") {
      return { ok: false, message: "Hanya pengajuan Layak yang dapat dicairkan." };
    }
    const bills = getBills();
    if (bills.some((b) => b.application_id === appId)) {
      return { ok: false, message: "Pengajuan ini sudah dicairkan sebelumnya." };
    }

    const tenor = Math.max(1, Number(app.tenor) || 1);
    const jumlah = Number(app.jumlah) || 0;
    const hasManual = app.perkiraan_cicilan_baru !== null && app.perkiraan_cicilan_baru !== undefined && String(app.perkiraan_cicilan_baru).trim() !== "";
    if (app.status_verifikasi !== "ACC / Layak Lanjut") return { ok: false, message: "Pengajuan belum di-ACC." };
    if (!firstDue || firstDue <= getTodayIso()) return { ok: false, message: "Isi tanggal jatuh tempo pertama (setelah hari ini)." };
    if (!proof) return { ok: false, message: "Upload screenshot bukti transfer terlebih dahulu." };
    const installments = [];

    if (hasManual) {
      const cicilan = Math.round(Number(app.cicilan_baru) || 0);
      for (let i = 1; i <= tenor; i++) {
        installments.push({
          bulan_ke: i,
          jatuh_tempo: toIsoDate(addMonthsClamp(new Date(firstDue + "T00:00:00"), i - 1)),
          nominal: cicilan,
          status: "Belum Bayar",
          bank: "",
          paid_at: "",
          rejected_note: "",
        });
      }
    } else {
      const baseNominal = Math.floor(jumlah / tenor);
      const remainder = Math.round(jumlah - baseNominal * tenor);
      for (let i = 1; i <= tenor; i++) {
        const nom = i === tenor ? baseNominal + remainder : baseNominal;
        installments.push({
          bulan_ke: i,
          jatuh_tempo: toIsoDate(addMonthsClamp(new Date(firstDue + "T00:00:00"), i - 1)),
          nominal: nom,
          status: "Belum Bayar",
          bank: "",
          paid_at: "",
          rejected_note: "",
        });
      }
    }

    const totalKewajiban = installments.reduce((s, it) => s + it.nominal, 0);
    const bungaSimulasi = totalKewajiban > jumlah ? totalKewajiban - jumlah : 0;

    const baseDate = getTodayDate();
    const bill = {
      id: "bill-" + Date.now(),
      application_id: app.id,
      user_id: app.user_id,
      nama_usaha: app.nama_usaha,
      nama_pemohon: app.nama_pemohon,
      jumlah_pinjaman: jumlah,
      tenor: tenor,
      total_kewajiban: totalKewajiban,
      bunga_simulasi: bungaSimulasi,
      tanggal_cair: toIsoDate(baseDate),
      disbursed_by: adminName || "Analis",
      installments: installments,
      bukti_cair: proof,
    };

    bills.unshift(bill);
    try {
      writeJson(KEY_BILLS, bills);
    } catch (err) {
      return { ok: false, message: "Penyimpanan peramban penuh, data tidak tersimpan." };
    }

    apps[appIdx].status = "ACC / Layak Lanjut";
    apps[appIdx].status_verifikasi = "ACC / Layak Lanjut";
    apps[appIdx].disbursed = true;
    apps[appIdx].tanggal_verifikasi = new Date().toISOString();
    apps[appIdx].pemeriksa = adminName || "Analis";
    writeJson(KEY_APPLICATIONS, apps);

    return { ok: true, bill: bill };
  }

  function submitBillPayment(billId, bulanKe, bank, proof) {
    const bills = getBills();
    const bIdx = bills.findIndex((b) => b.id === billId);
    if (bIdx < 0) return null;
    const inst = bills[bIdx].installments.find((i) => i.bulan_ke === bulanKe);
    if (!inst || inst.status !== "Belum Bayar" || !proof) return null;
    inst.bukti = proof;
    inst.notify_status = "";
    inst.status = "Menunggu Konfirmasi";
    inst.bank = bank;
    inst.paid_at = getTodayIso();
    inst.rejected_note = "";
    try {
      writeJson(KEY_BILLS, bills);
    } catch (err) {
      return null;
    }
    return bills[bIdx];
  }

  function confirmBillPayment(billId, bulanKe, approved, adminName) {
    const bills = getBills();
    const bIdx = bills.findIndex((b) => b.id === billId);
    if (bIdx < 0) return null;
    const inst = bills[bIdx].installments.find((i) => i.bulan_ke === bulanKe);
    if (!inst) return null;
    if (approved) {
      inst.status = "Lunas";
      inst.confirmed_by = adminName || "Analis";
      inst.confirmed_at = getTodayIso();
      inst.rejected_note = "";
      inst.notify_status = "dikonfirmasi";
    } else {
      inst.status = "Belum Bayar";
      inst.rejected_note = "Pembayaran ditolak oleh Admin. Silakan ajukan ulang.";
      inst.notify_status = "ditolak";
    }
    writeJson(KEY_BILLS, bills);
    return bills[bIdx];
  }

  function diffDaysIso(fromIso, toIso) {
    const a = new Date(fromIso + "T00:00:00");
    const b = new Date(toIso + "T00:00:00");
    return Math.round((b - a) / 86400000);
  }

  function getNotifications(user) {
    if (!user) return [];
    const todayIso = getTodayIso();
    const notifs = [];

    if (user.role === "pemohon") {
      const bills = getBillsByUser(user.id);
      bills.forEach((b) => {
        let overdueCount = 0;
        let overdueTotal = 0;
        let maxOverdueDays = 0;

        b.installments.forEach((inst) => {
          if (inst.notify_status === "dikonfirmasi") {
            notifs.push({
              type: "success",
              text: "Pembayaran bulan ke-" + inst.bulan_ke + " (" + b.nama_usaha + ") telah dikonfirmasi Lunas.",
            });
          } else if (inst.notify_status === "ditolak") {
            notifs.push({
              type: "error",
              text: "Pembayaran bulan ke-" + inst.bulan_ke + " (" + b.nama_usaha + ") ditolak. Silakan kirim ulang.",
            });
          }

          if (inst.status === "Belum Bayar") {
            const daysUntilDue = diffDaysIso(todayIso, inst.jatuh_tempo);
            if (daysUntilDue < 0) {
              const lateDays = Math.abs(daysUntilDue);
              overdueCount++;
              overdueTotal += inst.nominal;
              if (lateDays > maxOverdueDays) maxOverdueDays = lateDays;
            } else if (daysUntilDue === 0) {
              notifs.push({
                type: "warn",
                text: "Hari ini jatuh tempo cicilan bulan ke-" + inst.bulan_ke + " (" + b.nama_usaha + ").",
              });
            } else if (daysUntilDue <= 7) {
              notifs.push({
                type: "info",
                text: "H-" + daysUntilDue + " menuju jatuh tempo cicilan bulan ke-" + inst.bulan_ke + " (" + inst.jatuh_tempo + ").",
              });
            }
          }
        });

        if (overdueCount > 0) {
          notifs.push({
            type: "error",
            text: "Menunggak " + maxOverdueDays + " hari (" + overdueCount + " tagihan, total Rp " + overdueTotal.toLocaleString("id-ID") + ").",
          });
        }
      });

      const myReplied = getReviews().filter((r) => r.user_id === user.id && r.reply);
      myReplied.forEach((r) => {
        notifs.push({
          type: "info",
          text: "Ulasan Anda mendapat balasan dari Admin: \"" + r.reply + "\"",
        });
      });
    } else if (user.role === "analis") {
      const bills = getBills();
      let pendingPayments = 0;
      const overdueBorrowers = [];

      bills.forEach((b) => {
        let userOverdue = 0;
        b.installments.forEach((inst) => {
          if (inst.status === "Menunggu Konfirmasi") pendingPayments++;
          if (inst.status === "Belum Bayar" && diffDaysIso(todayIso, inst.jatuh_tempo) < 0) {
            userOverdue += inst.nominal;
          }
        });
        if (userOverdue > 0) {
          overdueBorrowers.push(b.nama_usaha + " (Rp " + userOverdue.toLocaleString("id-ID") + ")");
        }
      });

      if (pendingPayments > 0) {
        notifs.push({
          type: "warn",
          text: pendingPayments + " pembayaran cicilan menunggu konfirmasi Admin.",
        });
      }
      if (overdueBorrowers.length > 0) {
        notifs.push({
          type: "error",
          text: "Penunggak aktif: " + overdueBorrowers.join(", "),
        });
      }
    }

    return notifs;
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
    editApplication: editApplication,
    updateApplicationStatus: updateApplicationStatus,
    statusBadgeClass: statusBadgeClass,
    getReviews: getReviews,
    getApprovedReviews: getApprovedReviews,
    getReviewByApplication: getReviewByApplication,
    addReview: addReview,
    updateReviewStatus: updateReviewStatus,
    deleteReview: deleteReview,
    updateReviewReply: updateReviewReply,
    deleteReviewReply: deleteReviewReply,
    getTodayDate: getTodayDate,
    getTodayIso: getTodayIso,
    setSimulatedDate: setSimulatedDate,
    resetSimulatedDate: resetSimulatedDate,
    getBills: getBills,
    getBillsByUser: getBillsByUser,
    disburseApplication: disburseApplication,
    readProof: readProof,
    proofHtml: proofHtml,
    submitBillPayment: submitBillPayment,
    confirmBillPayment: confirmBillPayment,
    getNotifications: getNotifications,
    badgeClass: badgeClass,
    formatTanggal: formatTanggal,
  };
})(window);
