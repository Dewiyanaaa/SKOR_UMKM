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
      pemohonTagihan: root + "pemohon/html/tagihan.html",
      pemohonPanduan: root + "pemohon/html/panduan.html",
      pemohonCerita: root + "pemohon/html/cerita.html",
      analisDaftar: root + "analis/html/daftar.html",
      analisLaporan: root + "analis/html/laporan.html",
      analisPembayaran: root + "analis/html/pembayaran.html",
      analisUlasan: root + "analis/html/ulasan.html",
      analisBeranda: root + "analis/html/beranda.html",
    };
  }

  function getMenuItems(role, paths, notifCount) {
    if (role === "pemohon") {
      return [
        { id: "usaha", label: "Profil usaha", href: paths.pemohonUsaha },
        { id: "pengajuan", label: "Pengajuan", href: paths.pemohonPengajuan },
        { id: "tagihan", label: "Tagihan Saya", href: paths.pemohonTagihan, badge: notifCount },
        { id: "panduan", label: "Panduan skor", href: paths.pemohonPanduan },
        { id: "cerita", label: "Cerita Anda", href: paths.pemohonCerita },
        { id: "keluar", label: "Keluar", action: "logout" },
      ];
    }
    if (role === "analis") {
      return [
        { id: "analis_pengajuan", label: "Daftar Pengajuan", href: paths.analisDaftar },
        { id: "analis_laporan", label: "Laporan Keuangan", href: paths.analisLaporan },
        { id: "analis_pembayaran", label: "Pencairan & Pembayaran", href: paths.analisPembayaran, badge: notifCount },
        { id: "analis_ulasan", label: "Ulasan & Keluhan", href: paths.analisUlasan },
        { id: "analis_beranda", label: "Tampilan Beranda", href: paths.analisBeranda },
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
    const homeUrl =
      role === "analis"
        ? paths.analisDaftar
        : role === "pemohon" && global.SkorStorage && global.SkorStorage.getPemohonHomeUrl
          ? global.SkorStorage.getPemohonHomeUrl(sess.id, depth === 0 ? "" : "../../")
          : paths.index;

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
        '</header>';
    }

    const oldBackdrop = document.getElementById("hbBackdrop");
    if (oldBackdrop) oldBackdrop.remove();
    const oldDrawer = document.getElementById("hbDrawer");
    if (oldDrawer) oldDrawer.remove();

    const notifs = (sess && global.SkorStorage && global.SkorStorage.getNotifications)
      ? global.SkorStorage.getNotifications(sess)
      : [];
    const items = getMenuItems(role, paths, notifs.length);

    const renderItem = function (it) {
      const isActive = it.id === activeId;
      const cls = "hb-item" + (isActive ? " active" : "") + (it.action === "logout" ? " hb-logout" : "");
      const badgeHtml = it.badge && it.badge > 0
        ? '<span class="hb-nav-badge tabular-nums">' + it.badge + '</span>'
        : '';
      if (it.action) {
        return '<button type="button" class="' + cls + '" data-hb-action="' + it.action + '">' +
          '<span>' + it.label + '</span>' + badgeHtml +
        '</button>';
      }
      return '<a href="' + it.href + '" class="' + cls + '" data-hb-link="1">' +
        '<span>' + it.label + '</span>' + badgeHtml +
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
      btn.addEventListener("click", function (e) {
        e.preventDefault();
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
          } else if (global.SkorStorage && global.SkorStorage.logout) {
            global.SkorStorage.logout(paths.index);
          }
        }
      });
    });
  }

  global.SkorNav = { init: initHamburgerNav };
})(window);

/* Segarkan halaman saat data berubah di tab lain, kecuali sedang ada isian */
window.addEventListener("storage", function (e) {
  if (!e.key || !/^skorumkm_(applications|bills)_/.test(e.key)) return;
  var typing = Array.prototype.some.call(document.querySelectorAll("input, textarea"), function (el) {
    return el.type !== "file" && el.value !== el.defaultValue;
  });
  if (!typing) window.location.reload();
});
