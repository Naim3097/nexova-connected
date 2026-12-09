// Settings for the landing page (index.html) and the QR page (qr.html).
window.NEXOVA_CONFIG = {
  // Google Sheet web app URL. Registrations are added to the sheet as rows.
  // Setup steps are at the top of google-sheets/Code.gs.
  // Looks like "https://script.google.com/macros/s/.../exec"
  sheetUrl: "https://script.google.com/macros/s/AKfycbyr8EpL0A1dofSFyoTVM-1Lqlg0Enzho4U_R9ibAS6PIKm2jTZFuBDIezAKCfLAWQhR0w/exec",

  // Public address of the landing page, e.g. "https://nexova.my/connected".
  // The QR code points here. Leave blank to use the folder qr.html is served from.
  landingUrl: "https://connectdx.nexova.my/"
};
