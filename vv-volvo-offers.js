// ============================================================
// Volvo Village — Volvo Specials
// https://AgileCreativeSolutions.github.io/oem-offers/vv-volvo-offers.js
// Sheet tab: VV (gid=726262632)
// ============================================================

// ---------- CSV PARSER ----------
function parseCSV(csv) {
    const rows = [];
    let inQuotes = false, row = [], cell = '';
    for (let i = 0; i < csv.length; i++) {
        const char = csv[i], nextChar = csv[i + 1];
        if (char === '"' && inQuotes && nextChar === '"') { cell += '"'; i++; }
        else if (char === '"') { inQuotes = !inQuotes; }
        else if (char === ',' && !inQuotes) { row.push(cell.trim()); cell = ''; }
        else if (char === '\n' && !inQuotes) { row.push(cell.trim()); rows.push(row); row = []; cell = ''; }
        else if (char !== '\r' || inQuotes) { cell += char; }
    }
    if (cell.length || row.length) { row.push(cell.trim()); rows.push(row); }
    return rows;
}

// ---------- HELPERS ----------
function getPageType() {
    const fromHtml = document.documentElement?.dataset?.pageType;
    if (fromHtml === 'specials' || fromHtml === 'model') return fromHtml;
    const fromBody = document.body?.dataset?.pageType;
    if (fromBody === 'specials' || fromBody === 'model') return fromBody;
    const node = document.querySelector('[data-page-type]');
    const val = node?.getAttribute('data-page-type')?.toLowerCase();
    if (val === 'specials' || val === 'model') return val;
    if (document.querySelector('.acs-specials')) return 'specials';
    return 'unknown';
}

function isHide(val) {
    if (val == null) return false;
    const v = String(val).trim().toLowerCase();
    return v === 'hide' || v === 'hidden' || v === 'no' || v === '0' || v === 'false';
}

// ---------- MAIN ----------
async function updateOffersFromSheet() {
    const CSV_URL = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vTEWsgxFFx00uATI45EdH8jcE8cjwD8yG0r2pbZv_5Ra__-cExJEEDdNNmiQrQBT2dXYcqoACJHp4pX/pub?output=csv';

    let modelData = {};
    try {
        const response = await fetch(CSV_URL, { cache: 'no-store' });
        if (!response.ok) throw new Error(`Fetch failed: ${response.status}`);
        const parsed = parseCSV(await response.text());
        if (!parsed.length) throw new Error('Empty CSV');
        const headerIdx = parsed.findIndex(row => row[0] === 'Field');
        if (headerIdx === -1) throw new Error('Header row not found');
        const fields = parsed[headerIdx];
        const dataRows = parsed.slice(headerIdx + 1);
        for (let col = 1; col < fields.length; col++) {
            const modelName = fields[col];
            if (!modelName) continue;
            modelData[modelName] = {};
            for (const row of dataRows) {
                if (!row || row.length <= col) continue;
                const label = row[0];
                if (!label) continue;
                modelData[modelName][label] = { value: row[col] };
            }
        }
    } catch (err) {
        console.error('[VV Volvo] Error fetching sheet:', err);
        return;
    }

    const hideMap = {
        'APR Card':      'apr-card',
        'Lease Card':    'lease-card',
        'Purchase Card': 'purchase-card',
        'Buy Card':      'buy-card',
        'Bonus Offers':  'bonus-offers',
        'Title Card':    'acs-title-card',
        'Offer 1 Card':  'offer-1-card',
        'Offer 2 Card':  'offer-2-card',
        'Offer 3 Card':  'offer-3-card',
        'Offer 4 Card':  'offer-4-card'
    };

    const textMap = {
        'model-title':        'Model Title',
        'model-details':      'Model Details',
        'model':              'Model',
        'trim-level':         'Trim Level',
        'msrp':               'MSRP',
        'model-bonus':        'Model Bonus',
        'lease-payment':      'Lease Payment',
        'lease-terms':        'Lease Terms',
        'lease-disclaimer':   'Lease Disclaimer',
        'apr':                'APR',
        'apr-terms':          'APR Terms',
        'apr-disclaimer':     'APR Disclaimer',
        'buy':                'Buy',
        'buy-terms':          'Buy Terms',
        'buy-disclaimer':     'Buy Disclaimer',
        'purchase':           'Purchase',
        'purchase-terms':     'Purchase Terms',
        'purchase-disclaimer':'Purchase Disclaimer',
        'bonus-1-headline':   'Bonus 1 Headline',
        'bonus-1-details':    'Bonus 1 Details',
        'bonus-1-disclaimer': 'Bonus 1 Disclaimer',
        'bonus-2-headline':   'Bonus 2 Headline',
        'bonus-2-details':    'Bonus 2 Details',
        'bonus-2-disclaimer': 'Bonus 2 Disclaimer',
        'bonus-3-headline':   'Bonus 3 Headline',
        'bonus-3-details':    'Bonus 3 Details',
        'bonus-3-disclaimer': 'Bonus 3 Disclaimer',
        'bonus-4-headline':   'Bonus 4 Headline',
        'bonus-4-details':    'Bonus 4 Details',
        'bonus-4-disclaimer': 'Bonus 4 Disclaimer',
        'bonus-5-headline':   'Bonus 5 Headline',
        'bonus-5-details':    'Bonus 5 Details',
        'bonus-5-disclaimer': 'Bonus 5 Disclaimer',
        'lease-allowance':    'Lease Allowance',
        'purchase-allowance': 'Purchase Allowance',
        'loyalty-bonus':      'Loyalty Bonus',
        'savings':            'Savings',
        'offer-1-type':       'Offer 1 Type',
        'offer-1-headline':   'Offer 1 Headline',
        'offer-1-terms':      'Offer 1 Terms',
        'offer-1-disclaimer': 'Offer 1 Disclaimer',
        'offer-2-type':       'Offer 2 Type',
        'offer-2-headline':   'Offer 2 Headline',
        'offer-2-terms':      'Offer 2 Terms',
        'offer-2-disclaimer': 'Offer 2 Disclaimer',
        'offer-3-type':       'Offer 3 Type',
        'offer-3-headline':   'Offer 3 Headline',
        'offer-3-terms':      'Offer 3 Terms',
        'offer-3-disclaimer': 'Offer 3 Disclaimer',
        'offer-4-type':       'Offer 4 Type',
        'offer-4-headline':   'Offer 4 Headline',
        'offer-4-terms':      'Offer 4 Terms',
        'offer-4-disclaimer': 'Offer 4 Disclaimer',
        'shopping-link-text': 'Shopping Link Text',
        'tagline':            'Tagline'
    };

    const linkMap = {
        'cta-1':        'CTA 1 Link',
        'cta-2':        'CTA 2 Link',
        'cta-3':        'CTA 3 Link',
        'shopping-link':'Shopping Link'
    };

    const pageType = getPageType();
    const visibleAnchors = [];
    const usedAnchorIds = new Set();

    document.querySelectorAll('.car-offer').forEach(section => {
        const modelKey = section.dataset.model;
        const data = modelData[modelKey];

        if (!data) {
            section.style.display = 'none';
            section.setAttribute('aria-hidden', 'true');
            return;
        }

        const hideGlobal     = isHide(data['Visibility']?.value);
        const hideOnSpecials = pageType === 'specials' && isHide(data['Specials Page Visibility']?.value);
        const hideOnModel    = pageType === 'model'    && isHide(data['Model Page Visibility']?.value);

        if (hideGlobal || hideOnSpecials || hideOnModel) {
            section.style.display = 'none';
            section.setAttribute('aria-hidden', 'true');
            return;
        }

        // Show section (CSS hides all .car-offer by default to prevent flash)
        section.style.display = '';
        section.removeAttribute('aria-hidden');

        Object.entries(hideMap).forEach(([label, className]) => {
            if (isHide(data[label]?.value)) {
                const el = section.querySelector(`.${className}`);
                if (el) el.style.display = 'none';
            }
        });

        const imgEl = section.querySelector('.offer-image');
        if (imgEl && data['Offer Image']?.value) {
            imgEl.src = data['Offer Image'].value;
            imgEl.alt = data['Model Title']?.value || '';
        }

        Object.entries(textMap).forEach(([className, key]) => {
            const val = data[key]?.value;
            if (val == null) return;
            const el = section.querySelector(`.${className}`);
            if (el) el.textContent = val;
        });

        // Hide each offer's disclaimer when its offer card is hidden or the text is blank,
        // then hide any Disclaimer dropdown that has nothing left to show
        section.querySelectorAll('[class*="disclaimer"]').forEach(function (el) {
          var m = el.className.match(/(?:^|\s)offer-(\d+)-disclaimer(?:\s|$)/);
          var card = m ? section.querySelector('.offer-' + m[1] + '-card') : null;
          var cardHidden = !!card && card.style.display === 'none';
          if (cardHidden || !el.textContent.trim()) el.style.display = 'none';
        });
        section.querySelectorAll('details').forEach(function (d) {
          var lines = d.querySelectorAll('p');
          var anyShown = Array.prototype.some.call(lines, function (p) {
            return p.style.display !== 'none' && p.textContent.trim();
          });
          if (lines.length && !anyShown) d.style.display = 'none';
        });

        Object.entries(linkMap).forEach(([className, key]) => {
            const value = data[key]?.value;
            if (!value) return;
            try {
                const url = new URL(value, location.origin);
                if (url.protocol === 'http:' || url.protocol === 'https:') {
                    const el = section.querySelector(`.${className}`);
                    if (el) { el.href = url.href; el.style.display = 'inline-block'; }
                }
            } catch {}
        });

        // Compute nav label first — drives both the section anchor ID and the nav text
        const navLabel = (data['Nav Label']?.value || data['Model Title']?.value || '').trim();

        // Derive a sanitized anchor ID from the nav label and apply it to section.id
        // (with duplicate guard). Falls back to any hardcoded HTML id if navLabel is empty.
        if (navLabel) {
            const cleanId = navLabel.toLowerCase()
                .replace(/[^a-z0-9-]/g, '-')
                .replace(/-+/g, '-')
                .replace(/^-|-$/g, '');
            if (cleanId) {
                if (usedAnchorIds.has(cleanId)) {
                    console.warn(`[VV Volvo] Duplicate Anchor ID "${cleanId}" on ${modelKey} — skipping. First-in-DOM wins.`);
                } else {
                    section.id = cleanId;
                }
            }
        }
        if (section.id) usedAnchorIds.add(section.id);

        // Collect for anchor nav — only if section has an id and a non-empty label
        if (section.id && navLabel) {
            visibleAnchors.push({ id: section.id, label: navLabel });
        }
    });

    // ---------- POPULATE PAGE-LEVEL TAGLINE ----------
    // Targets any .tagline element NOT inside a .car-offer. Reads the first
    // non-empty `Tagline` value across all columns, so filling in Tagline on
    // any one column in the sheet (typically VV-Offer1) populates this.
    const pageTaglineEls = Array.from(document.querySelectorAll('.tagline'))
        .filter(el => !el.closest('.car-offer'));

    if (pageTaglineEls.length) {
        let taglineText = '';
        for (const modelName of Object.keys(modelData)) {
            const val = modelData[modelName]?.['Tagline']?.value;
            if (val && String(val).trim()) { taglineText = String(val).trim(); break; }
        }
        pageTaglineEls.forEach(el => { el.textContent = taglineText; });
    }

    // ---------- REBUILD ANCHOR NAVS ----------
    // Targets any element with data-nav="links" — add this attribute to the
    // <span> wrapping the anchor links in both the top nav and bottom nav bar.
    if (visibleAnchors.length) {
        const navHTML = visibleAnchors
            .map(a => `<a href="#${a.id}" class="acs-accent"> ${a.label}</a>`)
            .join(' | ');
        document.querySelectorAll('[data-nav="links"]').forEach(el => {
            el.innerHTML = navHTML;
        });
    }
}

// ---------- BOOTSTRAP ----------
function waitForOffersToLoad(retries = 20) {
    if (document.querySelector('.car-offer')) updateOffersFromSheet();
    else if (retries > 0) setTimeout(() => waitForOffersToLoad(retries - 1), 300);
    else console.warn('[VV Volvo] .car-offer not found after retries — script aborted.');
}
waitForOffersToLoad();
