(function () {
  "use strict";

  var cfg = window.NEXOVA_CONFIG || {};
  var box = document.getElementById("qr");
  var link = document.getElementById("qr-url");
  var note = document.getElementById("setup-note");

  // Where the code sends people: the configured address, or the folder this page is in.
  var base = (cfg.landingUrl || "").trim() || new URL("./", window.location.href).href;
  var target = new URL(base);
  target.searchParams.set("src", "qr");

  link.href = base;
  link.textContent = (target.host + target.pathname).replace(/\/(index\.html)?$/, "");

  var local =
    target.protocol === "file:" ||
    /^(localhost|127\.0\.0\.1|\[::1\])$/.test(target.hostname);
  if (local) {
    link.textContent = "";
    note.hidden = false;
  }

  if (typeof window.qrcode !== "function") {
    box.innerHTML = '<p class="qr-fallback">QR code could not load. Check the internet connection and refresh.</p>';
    return;
  }

  var qr = window.qrcode(0, "M");
  qr.addData(target.href);
  qr.make();

  var count = qr.getModuleCount();
  var quiet = 4;
  var size = count + quiet * 2;
  var path = "";
  for (var row = 0; row < count; row++) {
    for (var col = 0; col < count; col++) {
      if (qr.isDark(row, col)) path += "M" + (col + quiet) + " " + (row + quiet) + "h1v1h-1z";
    }
  }

  box.innerHTML =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + size + " " + size +
    '" shape-rendering="crispEdges" aria-hidden="true">' +
    '<rect width="100%" height="100%" fill="#fff"/>' +
    '<path d="' + path + '" fill="#0b0d11"/></svg>';
})();
