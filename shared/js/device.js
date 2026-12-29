/* Deteksi adaptif perangkat, input sentuh, dan orientasi layar (SkorUMKM) */
(function () {
  "use strict";

  function updateDeviceAttributes() {
    var root = document.documentElement;
    var w = window.innerWidth || document.documentElement.clientWidth || 360;
    var h = window.innerHeight || document.documentElement.clientHeight || 640;

    var device = "desktop";
    if (w < 768) {
      device = "mobile";
    } else if (w < 1024) {
      device = "tablet";
    }

    var isTouch =
      "ontouchstart" in window ||
      (navigator.maxTouchPoints && navigator.maxTouchPoints > 0) ||
      (window.matchMedia && window.matchMedia("(pointer: coarse)").matches);

    var orientation = w >= h ? "landscape" : "portrait";

    root.setAttribute("data-device", device);
    root.setAttribute("data-touch", isTouch ? "true" : "false");
    root.setAttribute("data-orientation", orientation);
  }

  updateDeviceAttributes();

  var resizeTimer = null;
  window.addEventListener("resize", function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(updateDeviceAttributes, 80);
  });

  window.addEventListener("orientationchange", function () {
    setTimeout(updateDeviceAttributes, 100);
  });
})();
