(function () {
  "use strict";

  var cfg = window.NEXOVA_CONFIG || {};
  var form = document.getElementById("register-form");
  if (!form) return;

  var done = document.getElementById("register-done");
  var intro = document.getElementById("register-intro");
  var formError = document.getElementById("form-error");
  var button = form.querySelector('button[type="submit"]');
  var buttonLabel = button.textContent;
  var busy = false;

  // "0123456789", "60123456789", "+60 12-345 6789" -> "+60123456789"
  function normalisePhone(raw) {
    var v = raw.replace(/[\s\-().]/g, "");
    if (!/^\+?\d+$/.test(v)) return null;
    var plus = v.charAt(0) === "+";
    var d = plus ? v.slice(1) : v;
    if (!plus) {
      if (d.charAt(0) === "0") d = "60" + d.slice(1);
      else if (d.charAt(0) === "1") d = "60" + d;
    }
    if (d.indexOf("60") === 0 && (d.length < 10 || d.length > 12)) return null;
    if (d.length < 8 || d.length > 15) return null;
    return "+" + d;
  }

  var rules = {
    full_name: function (v) {
      return v.length >= 2 ? "" : "Enter your full name.";
    },
    business_name: function (v) {
      return v.length >= 2 ? "" : "Enter your business name.";
    },
    phone: function (v) {
      return normalisePhone(v) ? "" : "Enter a valid phone number, e.g. 012 345 6789.";
    },
    email: function (v) {
      return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? "" : "Enter a valid email address.";
    }
  };

  function input(name) {
    return form.elements[name];
  }

  function setError(name, message) {
    var el = input(name);
    var note = document.getElementById(name + "-error");
    if (message) {
      el.setAttribute("aria-invalid", "true");
      note.textContent = message;
      note.hidden = false;
    } else {
      el.removeAttribute("aria-invalid");
      note.textContent = "";
      note.hidden = true;
    }
  }

  function showFormError(message) {
    formError.textContent = message;
    formError.hidden = !message;
  }

  Object.keys(rules).forEach(function (name) {
    input(name).addEventListener("input", function () {
      if (input(name).hasAttribute("aria-invalid")) setError(name, "");
    });
  });

  function showDone(fullName) {
    var first = fullName.split(/\s+/)[0];
    document.getElementById("done-name").textContent = first ? ", " + first : "";
    form.hidden = true;
    intro.hidden = true;
    done.hidden = false;
    done.focus();
    done.scrollIntoView({ block: "center" });
  }

  function source() {
    var src = new URLSearchParams(window.location.search).get("src") || "direct";
    return src.replace(/[^a-z0-9_-]/gi, "").slice(0, 40) || "direct";
  }

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    if (busy) return;
    showFormError("");

    var values = {};
    var firstInvalid = null;
    Object.keys(rules).forEach(function (name) {
      values[name] = input(name).value.trim();
      var message = rules[name](values[name]);
      setError(name, message);
      if (message && !firstInvalid) firstInvalid = input(name);
    });
    if (firstInvalid) {
      firstInvalid.focus();
      return;
    }

    // Hidden field that people never see. Only bots fill it in.
    if (input("website").value) {
      showDone(values.full_name);
      return;
    }

    if (!cfg.sheetUrl) {
      showFormError(
        "Registration is not connected yet. Add the Google Sheet web app URL in assets/config.js."
      );
      return;
    }

    var payload = {
      full_name: values.full_name,
      business_name: values.business_name,
      phone: normalisePhone(values.phone),
      email: values.email.toLowerCase(),
      source: source()
    };

    busy = true;
    button.disabled = true;
    button.textContent = "Registering…";

    var controller = new AbortController();
    var timer = setTimeout(function () {
      controller.abort();
    }, 20000);

    // Sent as plain text so the browser makes one simple request;
    // the Apps Script web app does not answer CORS preflight checks.
    fetch(cfg.sheetUrl, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(payload),
      signal: controller.signal
    })
      .then(function (res) {
        if (!res.ok) throw new Error("Google Sheet responded " + res.status);
        return res.json();
      })
      .then(function (result) {
        if (!result || !result.ok) {
          throw new Error("Google Sheet: " + ((result && result.error) || "not saved"));
        }
        showDone(values.full_name);
      })
      .catch(function (err) {
        console.error(err);
        showFormError(
          "We could not save your registration. Check your connection and try again, or speak to the Nexova team."
        );
      })
      .then(function () {
        clearTimeout(timer);
        busy = false;
        button.disabled = false;
        button.textContent = buttonLabel;
      });
  });
})();
