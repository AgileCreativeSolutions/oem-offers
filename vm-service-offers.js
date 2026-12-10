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

function setText(card, cls, val) {
var el = card.querySelector("." + cls);
if (!el) return;
if (val) { el.textContent = val; el.style.removeProperty("display"); }
else { el.style.display = "none"; }
}

function fillCard(card, data) {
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
