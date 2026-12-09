/* Lovering Auto Group | Meet Our Staff | dynamic departments from Google Sheet
   Shared by Nashua, Concord and Meredith staff pages. */
(function () {
  function start() {
  /* ===== CONFIG ===== */
  /* Lovering Auto Group Staff sheet: https://docs.google.com/spreadsheets/d/1nrObh_3It0VLOJv1HCh7XqMF6YRYQLoK01x_9Vza8c0/edit
     Each page names its store with data-lvn-store="Nashua" (or Concord, Meredith) on #lvn-staff.
     gid = that store's sheet tab; logo = the store logo shown when someone has no photo. */
  var CSV_BASE = "https://docs.google.com/spreadsheets/d/e/2PACX-1vRUbxO_7TLbS7KY-ho4xIjGPKN-G0IEGoJlVfnR4A5xVHgagHVIXNXpMLY2R-D9iWHGnLzNTNthLb8t/pub?output=csv";
  var STORES = {
    "Nashua": { gid: "0", logo: "lovering-nashua" },
    "Concord": { gid: "1", logo: "lovering-concord" },
    "Meredith": { gid: "2", logo: "lovering-meredith" }
  };
  var PHOTO_BASE = "https://storage.googleapis.com/acs-clients/lovering-auto-group/landing-pages/staff/employees/";

  var root = document.getElementById("lvn-staff");
  if (!root) return;
  var storeKey = root.getAttribute("data-lvn-store");
  var cfg = STORES[storeKey];
  if (!cfg) {
    var m = document.getElementById("lvn-dynamic");
    if (m) m.classList.remove("is-loading");
    if (window.console) console.warn("LVN staff: unknown data-lvn-store", storeKey);
    return;
  }
  var GID = cfg.gid;
  var STORE = "Lovering Volvo Cars " + storeKey;
  var LOGO = "https://storage.googleapis.com/acs-clients/" + cfg.logo + "/logos/dealership-main/PNG/black.png";
  var CENTERED = { "leadership": true };

  root.classList.add("lvn-js");

  var mount = document.getElementById("lvn-dynamic");
  var tabWrap = root.querySelector(".lvn-tabs");
  var tabs = [];
  var io = null;
  var spy = null;

  /* ===== Helpers ===== */
  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function slug(s) {
    return String(s).toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  }

  /* Character-by-character CSV parser (handles quoted cells with line breaks and commas) */
  function parseCSV(text) {
    var rows = [], row = [], cell = "", q = false, i, c;
    text = text.replace(/^﻿/, "");
    for (i = 0; i < text.length; i++) {
      c = text[i];
      if (q) {
        if (c === '"') {
          if (text[i + 1] === '"') { cell += '"'; i++; } else { q = false; }
        } else { cell += c; }
      } else if (c === '"') { q = true; }
      else if (c === ",") { row.push(cell); cell = ""; }
      else if (c === "\r") { /* skip */ }
      else if (c === "\n") { row.push(cell); rows.push(row); row = []; cell = ""; }
      else { cell += c; }
    }
    if (cell !== "" || row.length) { row.push(cell); rows.push(row); }
    return rows;
  }

  /* Rows to objects keyed by header name, so column order in the sheet doesn't matter */
  function toRecords(rows) {
    if (!rows.length) return [];
    var head = rows[0].map(function (h) { return h.trim().toLowerCase(); });
    return rows.slice(1).map(function (r) {
      var o = {};
      head.forEach(function (h, i) { o[h] = (r[i] || "").trim(); });
      return o;
    }).filter(function (o) { return o.name && o.department; });
  }

  function photoUrl(p) {
    if (!p) return "";
    return /^https?:\/\//i.test(p) ? p : PHOTO_BASE + p;
  }

  /* ===== Markup (matches the original static cards) ===== */
  function card(p) {
    var src = photoUrl(p.photo);
    var zoom = p.zoom || "1.0";
    var pos = p.focus || "50% 30%";
    var titleHtml = esc(p.title).replace(/\n/g, "<br />");
    var titlePlain = p.title.replace(/\s*\n\s*/g, " ");
    var img = src
      ? '<img src="' + esc(src) + '" alt="' + esc(p.name + ", " + titlePlain + " at " + STORE) + '" loading="lazy" onerror="this.parentNode.classList.add(\'lvn-noimg\')">\n'
      : "";
    return '' +
      '<div class="lvn-cell acs-six acs-four-md acs-three-lg">\n' +
      '  <article class="lvn-card">\n' +
      '    <div class="lvn-photo' + (src ? "" : " lvn-noimg") + '" style="--zoom: ' + esc(zoom) + '; --pos: ' + esc(pos) + '">\n' +
      '      ' + img +
      '      <img class="lvn-fallback" src="' + LOGO + '" alt="" aria-hidden="true" loading="lazy">\n' +
      '    </div>\n' +
      '    <div class="lvn-body">\n' +
      '      <p class="lvn-name">' + esc(p.name) + '</p>\n' +
      '      <p class="lvn-title">' + titleHtml + '</p>\n' +
      '    </div>\n' +
      '  </article>\n' +
      '</div>\n';
  }

  function section(dept, people, isLast) {
    var id = slug(dept);
    return '' +
      '<section class="lvn-dept ' + (isLast ? "acs-mb-8" : "acs-mb-12") + '" id="' + id + '" aria-labelledby="h-' + id + '">\n' +
      '  <div class="lvn-dept-head acs-mb-8">\n' +
      '    <p class="acs-h2 lvn-dept-name" id="h-' + id + '">' + esc(dept) + '</p>\n' +
      '  </div>\n' +
      '  <div class="acs-row lvn-grid' + (CENTERED[id] ? " acs-justify-content-center" : "") + '">\n' +
      people.map(card).join("") +
      '  </div>\n' +
      '</section>\n';
  }

  /* ===== Render ===== */
  function render(records) {
    var order = [], groups = {};
    records.forEach(function (r) {
      var key = r.department;
      if (!groups[key]) { groups[key] = []; order.push(key); }
      groups[key].push(r);
    });

    mount.innerHTML = order.map(function (d, i) {
      return section(d, groups[d], i === order.length - 1);
    }).join("");

    /* Department tabs after the static Lovering Family tab */
    tabWrap.insertAdjacentHTML("beforeend", order.map(function (d) {
      return '<a class="lvn-tab" role="listitem" href="#' + slug(d) + '">' + esc(d) + '</a>';
    }).join(""));

    /* Structured data: add sheet staff after the static Lovering family entries */
    var ld = document.getElementById("lvn-staff-ld");
    if (ld) {
      try {
        var data = JSON.parse(ld.textContent);
        records.forEach(function (r) {
          data.employee.push({ "@type": "Person", "name": r.name, "jobTitle": r.title.replace(/\s*\n\s*/g, " ") });
        });
        ld.textContent = JSON.stringify(data, null, 2);
      } catch (e) { /* leave static family data as is */ }
    }

    wire();
  }

  /* ===== Behavior: reveal, scroll-spy, tab scrolling ===== */
  function reveal(el) {
    el.classList.add("is-in");
  }

  function setActive(id) {
    tabs.forEach(function (t) {
      var on = t.getAttribute("href") === "#" + id;
      t.classList.toggle("is-active", on);
      if (on && t.parentNode.scrollWidth > t.parentNode.clientWidth) {
        t.parentNode.scrollTo({ left: t.offsetLeft - 16, behavior: "smooth" });
      }
    });
  }

  if ("IntersectionObserver" in window) {
    io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          reveal(e.target);
          io.unobserve(e.target);
        }
      });
    }, { rootMargin: "0px 0px -8% 0px" });

    spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) setActive(e.target.id);
      });
    }, { rootMargin: "-35% 0px -60% 0px" });
  }

  function wire() {
    var depts = Array.prototype.slice.call(root.querySelectorAll(".lvn-dept:not([data-lvn-wired])"));
    tabs = Array.prototype.slice.call(root.querySelectorAll(".lvn-tab"));
    depts.forEach(function (d) {
      d.setAttribute("data-lvn-wired", "");
      var cells = d.querySelectorAll(".lvn-cell");
      Array.prototype.forEach.call(cells, function (c, i) {
        if (io) {
          c.style.setProperty("--d", (i % 4) * 90 + "ms");
          io.observe(c);
        } else {
          reveal(c);
        }
      });
      if (spy) spy.observe(d);
    });
  }

  /* Smooth scroll that respects the sticky bar (delegated so sheet tabs work too) */
  tabWrap.addEventListener("click", function (ev) {
    var t = ev.target.closest ? ev.target.closest(".lvn-tab") : null;
    if (!t) return;
    var target = root.querySelector(t.getAttribute("href"));
    if (!target) return;
    ev.preventDefault();
    var bar = root.querySelector(".lvn-bar");
    var offset = (bar ? bar.offsetHeight : 0) + 24;
    var y = target.getBoundingClientRect().top + window.pageYOffset - offset;
    window.scrollTo({ top: y, behavior: "smooth" });
    setActive(target.id);
  });

  /* Static Lovering Family section */
  wire();

  /* ===== Load the sheet ===== */
  function done() {
    mount.classList.remove("is-loading");
  }

  fetch(CSV_BASE + "&gid=" + GID, { cache: "no-store" })
    .then(function (r) {
      if (!r.ok) throw new Error("Staff sheet HTTP " + r.status);
      return r.text();
    })
    .then(function (text) {
      render(toRecords(parseCSV(text)));
      done();
    })
    .catch(function (err) {
      done();
      if (window.console) console.warn("LVN staff: could not load staff sheet", err);
    });
  }

  /* Wait for the page so #lvn-staff exists even if the platform loads this script early */
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();
