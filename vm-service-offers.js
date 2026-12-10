/*
Village Motorcars service specials (MCLD, LD, AMD, MASD)
Reads one store tab of the "Village Denver Service" Google Sheet and fills the
service offer cards on that store's service specials page.

Page markup:
<div class="vm-service-specials" data-store="LD"> ... </div>
Each card: <div class="vm-service-offer" data-offer="LD-Service1"> ... </div>
Each disclaimer: <p class="offer-disclaimer" data-offer="LD-Service1"></p>
*/
(function () {
"use strict";

// ---------- SHEET (published to web, one tab per store) ----------
var PUB_BASE = "https://docs.google.com/spreadsheets/d/e/2PACX-1vTm4MEl2lpaIlbh1kNsvfl49fbLCuu84T26WhLnPWmuCu2is1bCA2bYXKqbFHfIQ3GWeOV6R5yZGaJm/pub?output=csv&gid=";
var TAB_GIDS = {
"MCLD": "0",
"LD": "1001",
"AMD": "1002",
"MASD": "1003"
};

// ---------- CSV PARSER (handles quoted cells and line breaks inside cells) ----------
function parseCSV(csv) {
var rows = [], row = [], cell = "", inQuotes = false;
for (var i = 0; i < csv.length; i++) {
var ch = csv[i], next = csv[i + 1];
if (ch === '"' && inQuotes && next === '"') { cell += '"'; i++; }
else if (ch === '"') { inQuotes = !inQuotes; }
else if (ch === "," && !inQuotes) { row.push(cell.trim()); cell = ""; }
else if (ch === "\n" && !inQuotes) { row.push(cell.trim()); rows.push(row); row = []; cell = ""; }
else if (ch !== "\r" || inQuotes) { cell += ch; }
}
if (cell.length || row.length) { row.push(cell.trim()); rows.push(row); }
return rows;
}

// Fields as rows (column A), offers as columns (row 1 holds the offer keys)
function toOffers(rows) {
var offers = {};
if (!rows.length) return offers;
var keys = rows[0];
for (var c = 1; c < keys.length; c++) {
var key = keys[c];
if (!key) continue;
offers[key] = {};
for (var r = 1; r < rows.length; r++) {
var label = rows[r][0];
if (label) offers[key][label] = rows[r][c] || "";
}
}
return offers;
}

function isHide(val) {
var v = String(val || "").trim().toLowerCase();
return v === "hide" || v === "hidden" || v === "no" || v === "false" || v === "0";
}

// ---------- ICONS (sheet row "Offer Icon": one of these names, or an https image URL) ----------
var ICONS = {
"inspection": ["M20 13 H16 Q13 13 13 16 V53 Q13 56 16 56 H48 Q51 56 51 53 V16 Q51 13 48 13 H44", "M24 9 H40 V17 H24 Z", "M23 35 L30 42 L42 28"],
"wiper": ["M9 22 Q10 16 16 16 H48 Q54 16 55 22 L58 41 Q59 46 54 47 Q32 52 10 47 Q5 46 6 41 Z", "M32 16 V22", "M27 22 H37", "M21 47 L30 36", "M36 47 L45 36"],
"tire": ["M32 8 A24 24 0 1 0 32.01 8 Z", "M32 15 A17 17 0 1 0 32.01 15 Z", "M32 25 A7 7 0 1 0 32.01 25 Z", "M49.0 32.0 L56.0 32.0", "M46.7 40.5 L52.8 44.0", "M40.5 46.7 L44.0 52.8", "M32.0 49.0 L32.0 56.0", "M23.5 46.7 L20.0 52.8", "M17.3 40.5 L11.2 44.0", "M15.0 32.0 L8.0 32.0", "M17.3 23.5 L11.2 20.0", "M23.5 17.3 L20.0 11.2", "M32.0 15.0 L32.0 8.0", "M40.5 17.3 L44.0 11.2", "M46.7 23.5 L52.8 20.0"],
"ppf": ["M32 7 L52 14 V31 C52 44 43 52 32 57 C21 52 12 44 12 31 V14 Z", "M32 21 L35 29 L43 32 L35 35 L32 43 L29 35 L21 32 L29 29 Z"],
"battery": ["M10 20 H54 Q56 20 56 22 V50 Q56 52 54 52 H10 Q8 52 8 50 V22 Q8 20 10 20 Z", "M16 14 H24 V20 H16 Z", "M40 14 H48 V20 H40 Z", "M16 36 H26", "M21 31 V41", "M38 36 H48"],
"snowflake": ["M32.0 9.0 L32.0 55.0", "M51.9 20.5 L12.1 43.5", "M51.9 43.5 L12.1 20.5", "M32.0 45.0 L36.9 49.9", "M32.0 45.0 L27.1 49.9", "M20.7 38.5 L18.9 45.3", "M20.7 38.5 L14.0 36.7", "M20.7 25.5 L14.0 27.3", "M20.7 25.5 L18.9 18.7", "M32.0 19.0 L27.1 14.1", "M32.0 19.0 L36.9 14.1", "M43.3 25.5 L45.1 18.7", "M43.3 25.5 L50.0 27.3", "M43.3 38.5 L50.0 36.7", "M43.3 38.5 L45.1 45.3"],
"oil": ["M32 8 C32 8 16 28 16 39 A16 16 0 0 0 48 39 C48 28 32 8 32 8 Z", "M25 40 A7 7 0 0 0 32 47"],
"wrench": ["M42 8 A13 13 0 0 0 29 25 L10 44 A5 5 0 0 0 17 51 L36 32 A13 13 0 0 0 54 20 L46 26 L39 24 L38 17 L44 10 Z"]
};

function iconSVG(name) {
var paths = ICONS[name];
if (!paths) return null;
var ns = "http://www.w3.org/2000/svg";
var svg = document.createElementNS(ns, "svg");
svg.setAttribute("viewBox", "0 0 64 64");
svg.setAttribute("width", "72");
svg.setAttribute("height", "72");
svg.setAttribute("aria-hidden", "true");
svg.setAttribute("focusable", "false");
svg.style.display = "block";
svg.style.margin = "0 auto";
paths.forEach(function (d) {
var p = document.createElementNS(ns, "path");
p.setAttribute("d", d);
p.setAttribute("fill", "none");
p.setAttribute("stroke", "currentColor");
p.setAttribute("stroke-width", "3.5");
p.setAttribute("stroke-linecap", "round");
p.setAttribute("stroke-linejoin", "round");
svg.appendChild(p);
});
return svg;
}

function setIcon(card, val) {
var band = card.querySelector(".offer-icon");
if (!band) return;
band.innerHTML = "";
var v = String(val || "").trim();
var el = null;
if (/^https:\/\//i.test(v)) {
el = document.createElement("img");
el.src = v;
el.alt = "";
el.style.display = "block";
el.style.margin = "0 auto";
el.style.maxHeight = "72px";
} else if (v) {
el = iconSVG(v.toLowerCase());
}
if (el) { band.appendChild(el); band.style.removeProperty("display"); }
else { band.style.display = "none"; }
}

// No pipe separator in front of an item that starts a new line
function markLineStarts(root) {
root.querySelectorAll(".offer-includes").forEach(function (list) {
var prevTop = null;
Array.prototype.forEach.call(list.children, function (li) {
var top = li.offsetTop;
li.classList.toggle("vm-line-start", prevTop === null || top > prevTop + 2);
prevTop = top;
});
});
}

// "Icon Band Color" / "Icon Color" rows: blank keeps the OEM stylesheet default,
// any valid CSS color (e.g. #00665e) overrides it for that offer
function validColor(v) {
v = String(v || "").trim();
if (!v) return "";
if (window.CSS && CSS.supports && !CSS.supports("color", v)) return "";
return v;
}

function setIconColors(card, data) {
var band = card.querySelector(".offer-icon");
if (!band) return;
var bg = validColor(data["Icon Band Color"]);
var fg = validColor(data["Icon Color"]);
if (bg) band.style.backgroundColor = bg; else band.style.removeProperty("background-color");
if (fg) band.style.color = fg; else band.style.removeProperty("color");
}

function setText(card, cls, val) {
var el = card.querySelector("." + cls);
if (!el) return;
if (val) { el.textContent = val; el.style.removeProperty("display"); }
else { el.style.display = "none"; }
}

function fillCard(card, data) {
setIcon(card, data["Offer Icon"]);
setIconColors(card, data);
setText(card, "offer-headline", data["Offer Headline"]);
setText(card, "offer-title", data["Offer Title"]);
setText(card, "offer-description", data["Offer Description"]);
setText(card, "offer-expires", data["Offer Expires"]);

// "Offer Includes": items separated by |
var list = card.querySelector(".offer-includes");
if (list) {
var items = String(data["Offer Includes"] || "").split("|").map(function (s) { return s.trim(); }).filter(Boolean);
list.innerHTML = "";
items.forEach(function (item) {
var li = document.createElement("li");
li.textContent = item;
list.appendChild(li);
});
list.style.display = items.length ? "" : "none";
}

var btn = card.querySelector(".offer-button");
if (btn) {
var text = data["Button Text"], link = data["Button Link"];
var url = null;
try {
if (link) {
var u = new URL(link, location.origin);
if (u.protocol === "http:" || u.protocol === "https:") url = u.href;
}
} catch (e) {}
if (text && url) {
btn.textContent = text;
btn.href = url;
btn.style.removeProperty("display");
} else {
btn.style.display = "none";
}
}
}

async function run(root) {
var store = (root.getAttribute("data-store") || "").trim().toUpperCase();
var gid = TAB_GIDS[store];
if (!gid) { console.warn("vm-service-offers: unknown data-store", store); return; }

var offers = {};
try {
var res = await fetch(PUB_BASE + gid, { cache: "no-store" });
if (!res.ok) throw new Error("HTTP " + res.status);
offers = toOffers(parseCSV(await res.text()));
} catch (err) {
console.error("vm-service-offers: could not load sheet", err);
}

var visible = [];
root.querySelectorAll(".vm-service-offer").forEach(function (card) {
var key = card.getAttribute("data-offer");
var data = offers[key];
var disc = root.querySelector('.offer-disclaimer[data-offer="' + key + '"]');
if (!data || isHide(data["Visibility"])) {
card.style.display = "none";
if (disc) disc.style.display = "none";
return;
}
fillCard(card, data);
if (disc) {
var d = data["Offer Disclaimer"];
if (d) { disc.textContent = d; disc.style.removeProperty("display"); }
else { disc.style.display = "none"; }
}
card.style.removeProperty("display");
visible.push(card);
});

// An odd card out goes full width rather than sitting alone in half the row
visible.forEach(function (card) { card.classList.remove("vm-full"); });
if (visible.length % 2 === 1) visible[visible.length - 1].classList.add("vm-full");

// Hide the disclaimer block if nothing in it is showing
var discWrap = root.querySelector(".vm-service-disclaimers");
if (discWrap) {
var any = Array.prototype.some.call(discWrap.querySelectorAll(".offer-disclaimer"), function (p) {
return p.style.display !== "none" && p.textContent.trim();
});
discWrap.style.display = any ? "" : "none";
}

root.classList.remove("vm-loading");
markLineStarts(root);
var t;
window.addEventListener("resize", function () {
clearTimeout(t);
t = setTimeout(function () { markLineStarts(root); }, 150);
});
if (document.fonts && document.fonts.ready) {
document.fonts.ready.then(function () { markLineStarts(root); });
}
}

function boot(retries) {
var roots = document.querySelectorAll(".vm-service-specials");
if (roots.length) { roots.forEach(function (r) { run(r); }); }
else if (retries > 0) { setTimeout(function () { boot(retries - 1); }, 300); }
else { console.warn("vm-service-offers: .vm-service-specials not found"); }
}

if (document.readyState === "loading") {
document.addEventListener("DOMContentLoaded", function () { boot(20); });
} else {
boot(20);
}
})();
