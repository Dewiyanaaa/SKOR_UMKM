/* Menu hamburger drawer bersama untuk seluruh halaman SkorUMKM (HP & Laptop) */
(function (global) {
  "use strict";

  function buildPaths(depth) {
    const root = depth === 0 ? "" : "../../";
    return {
      index: root + "index.html",
      register: root + "pemohon/html/register.html",
      pemohonUsaha: root + "pemohon/html/usaha.html",
      pemohonPengajuan: root + "pemohon/html/pengajuan.html",
      pemohonPanduan: root + "pemohon/html/panduan.html",
      pemohonCerita: root + "pemohon/html/cerita.html",
      analisDash: root + "analis/html/dashboard.html",
      analisDaftar: root + "analis/html/daftar.html",
    };
  }

  function getMenuItems(role, paths) {
    if (role === "pemohon") {
      return [
        { id: "usaha", label: "Profil usaha", href: paths.pemohonUsaha },
        { id: "pengajuan", label: "Pengajuan", href: paths.pemohonPengajuan },
        { id: "panduan", label: "Panduan skor", href: paths.pemohonPanduan },
        { id: "cerita", label: "Cerita Anda", href: paths.pemohonCerita },
        { id: "keluar", label: "Keluar", action: "logout" },
      ];
    }
    if (role === "analis") {
      return [
        { id: "analis_dashboard", label: "Dashboard", href: paths.analisDash },
        { id: "analis_pengajuan", label: "Pengajuan", href: paths.analisDaftar },
        { id: "analis_statistik", label: "Statistik", href: paths.analisDash + "#statistik" },
        { id: "analis_ulasan", label: "Ulasan", href: paths.analisDash + "#ulasan" },
        { id: "keluar", label: "Keluar", action: "logout" },
      ];
    }
    return [
      { id: "cerita", label: "Cerita Anda", href: paths.index + "#cerita" },
      { id: "panduan", label: "Panduan skor", href: paths.index + "#dinilai" },
      { id: "masuk", label: "Masuk", action: "login" },
      { id: "register", label: "Daftar", href: paths.register },
    ];
  }

  function initHamburgerNav(config) {
    const opts = config || {};
    const depth = typeof opts.depth === "number" ? opts.depth : 0;
    const activeId = opts.active || "";
    const paths = buildPaths(depth);
    const sess = global.SkorStorage && global.SkorStorage.getSession ? global.SkorStorage.getSession() : null;
    const role = sess ? sess.role : null;

    const headerMount = document.getElementById("skorHeaderMount");
    const isHomePage =
      activeId === "beranda" ||
      activeId === "analis_dashboard";

    const homeUrl =
      role === "analis"
        ? paths.analisDash
        : role === "pemohon" && global.SkorStorage && global.SkorStorage.getPemohonHomeUrl
          ? global.SkorStorage.getPemohonHomeUrl(sess.id, depth === 0 ? "" : "../../")
          : paths.index;

    const backBarHtml = isHomePage
      ? ""
      : '<div class="skor-back-bar no-print">' +
          '<button type="button" id="skorBackBtn" class="skor-back-btn" aria-label="Kembali ke halaman sebelumnya">' +
            '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
              '<line x1="19" y1="12" x2="5" y2="12"></line>' +
              '<polyline points="12 19 5 12 12 5"></polyline>' +
            '</svg>' +
            '<span>Kembali</span>' +
          '</button>' +
        '</div>';

    if (headerMount) {
      headerMount.innerHTML =
        '<header class="hb-header no-print">' +
          '<div class="hb-header-inner">' +
            '<button type="button" id="hbOpenBtn" class="hb-trigger" aria-label="Buka menu navigasi" aria-expanded="false" aria-controls="hbDrawer">' +
              '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true">' +
                '<line x1="3" y1="6" x2="21" y2="6"></line>' +
                '<line x1="3" y1="12" x2="21" y2="12"></line>' +
                '<line x1="3" y1="18" x2="21" y2="18"></line>' +
              '</svg>' +
            '</button>' +
            '<a href="' + paths.index + '" class="hb-brand">SkorUMKM</a>' +
          '</div>' +
        '</header>' +
        backBarHtml;
    }

    const backBtn = document.getElementById("skorBackBtn");
    if (backBtn) {
      backBtn.addEventListener("click", function () {
        // Jika sedang di halaman Ajukan, simpan draft otomatis sebelum pindah
        if (typeof global.SkorSaveAjukanDraft === "function") {
          global.SkorSaveAjukanDraft();
        } else {
          const ajForm = document.getElementById("ajukanForm");
          if (ajForm) {
            try {
              const fields = [
                "omzet", "biaya", "cicilan_lama", "jumlah",
                "tenor", "perkiraan_cicilan_baru", "riwayat", "nilai_agunan",
              ];
              const draft = {};
              fields.forEach(function (fid) {
                const el = document.getElementById(fid);
                if (el) draft[fid] = el.value;
              });
              localStorage.setItem("skorumkm_draft_ajukan_v1", JSON.stringify(draft));
            } catch (err) {
              // abaikan
            }
          }
        }

        const ref = document.referrer || "";
        const sameOrigin = ref && ref.indexOf(window.location.origin) === 0;
        const isCurrent = ref.split("?")[0] === window.location.href.split("?")[0];

        let canUseReferrer = sameOrigin && !isCurrent;
        if (canUseReferrer) {
          const refPath = ref.toLowerCase();
          const isAuthPage =
            refPath.endsWith("/index.html") ||
            refPath === (window.location.origin + "/").toLowerCase() ||
            refPath.indexOf("/pemohon/html/register.html") !== -1;
          const isAccountPage =
            (refPath.indexOf("/pemohon/html/") !== -1 && refPath.indexOf("/register.html") === -1) ||
            refPath.indexOf("/analis/html/") !== -1;

          // Setelah login, jangan kembali ke halaman Masuk atau Daftar
          if (role && isAuthPage) {
            canUseReferrer = false;
          }
          // Setelah keluar (belum login), jangan kembali ke halaman akun
          if (!role && isAccountPage) {
            canUseReferrer = false;
          }
          // Jangan kembali ke halaman yang sudah dihapus
          if (
            refPath.indexOf("/pemohon/html/ajukan.html") !== -1 ||
            refPath.indexOf("/pemohon/html/hasil.html") !== -1 ||
            refPath.indexOf("/pemohon/html/pinjaman_aman.html") !== -1 ||
            refPath.indexOf("/pemohon/html/dashboard.html") !== -1
          ) {
            canUseReferrer = false;
          }
          if (role === "pemohon" && refPath.indexOf("/analis/html/") !== -1) {
            canUseReferrer = false;
          }
          if (role === "analis" && refPath.indexOf("/pemohon/html/") !== -1) {
            canUseReferrer = false;
          }
        }

        if (canUseReferrer) {
          window.location.href = ref;
        } else {
          window.location.replace(homeUrl);
        }
      });
    }

    const oldBackdrop = document.getElementById("hbBackdrop");
    if (oldBackdrop) oldBackdrop.remove();
    const oldDrawer = document.getElementById("hbDrawer");
    if (oldDrawer) oldDrawer.remove();

    const items = getMenuItems(role, paths);

    const renderItem = function (it) {
      const isActive = it.id === activeId;
      const cls = "hb-item" + (isActive ? " active" : "") + (it.action === "logout" ? " hb-logout" : "");
      if (it.action) {
        return '<button type="button" class="' + cls + '" data-hb-action="' + it.action + '">' +
          '<span>' + it.label + '</span>' +
        '</button>';
      }
      return '<a href="' + it.href + '" class="' + cls + '" data-hb-link="1">' +
        '<span>' + it.label + '</span>' +
      '</a>';
    };

    const backdrop = document.createElement("div");
    backdrop.id = "hbBackdrop";
    backdrop.className = "hb-backdrop no-print";
    backdrop.setAttribute("aria-hidden", "true");

    const drawer = document.createElement("aside");
    drawer.id = "hbDrawer";
    drawer.className = "hb-drawer no-print";
    drawer.setAttribute("role", "dialog");
    drawer.setAttribute("aria-modal", "true");
    drawer.setAttribute("aria-label", "Menu navigasi SkorUMKM");
    drawer.setAttribute("aria-hidden", "true");

    drawer.innerHTML =
      '<div class="hb-drawer-head">' +
        '<span class="hb-drawer-title">SkorUMKM</span>' +
        '<button type="button" id="hbCloseBtn" class="hb-close" aria-label="Tutup menu navigasi">' +
          '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true">' +
            '<line x1="5" y1="5" x2="19" y2="19"></line>' +
            '<line x1="19" y1="5" x2="5" y2="19"></line>' +
          '</svg>' +
        '</button>' +
      '</div>' +
      '<nav class="hb-nav-list" aria-label="Daftar menu">' +
        items.map(renderItem).join("") +
      '</nav>';

    document.body.appendChild(backdrop);
    document.body.appendChild(drawer);

    const openBtn = document.getElementById("hbOpenBtn");
    const closeBtn = document.getElementById("hbCloseBtn");

    function openDrawer() {
      backdrop.classList.add("open");
      drawer.classList.add("open");
      backdrop.setAttribute("aria-hidden", "false");
      drawer.setAttribute("aria-hidden", "false");
      if (openBtn) openBtn.setAttribute("aria-expanded", "true");
      document.body.classList.add("hb-lock");
    }

    function closeDrawer() {
      backdrop.classList.remove("open");
      drawer.classList.remove("open");
      backdrop.setAttribute("aria-hidden", "true");
      drawer.setAttribute("aria-hidden", "true");
      if (openBtn) openBtn.setAttribute("aria-expanded", "false");
      document.body.classList.remove("hb-lock");
    }

    if (openBtn) openBtn.addEventListener("click", openDrawer);
    if (closeBtn) closeBtn.addEventListener("click", closeDrawer);
    backdrop.addEventListener("click", closeDrawer);

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && drawer.classList.contains("open")) {
        closeDrawer();
      }
    });

    drawer.querySelectorAll("[data-hb-link]").forEach(function (link) {
      link.addEventListener("click", closeDrawer);
    });

    drawer.querySelectorAll("[data-hb-action]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const act = btn.getAttribute("data-hb-action");
        closeDrawer();
        if (act === "login") {
          const modal = document.getElementById("loginModal");
          if (modal) {
            modal.classList.remove("hidden");
          } else {
            window.location.href = paths.index;
          }
        } else if (act === "logout") {
          const logoutModal = document.getElementById("logoutModal");
          if (logoutModal) {
            logoutModal.classList.remove("hidden");
          } else {
            global.SkorStorage.logout(paths.index);
          }
        }
      });
    });
  }

  global.SkorNav = { init: initHamburgerNav };
})(window);
