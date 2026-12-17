 // ============================================================
// Lovering Auto Group — Volvo Specials
// https://AgileCreativeSolutions.github.io/oem-offers/lag-offers.js
// Sheet tab: LAG (gid=1204848822)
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
    const CSV_URL = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vQ9hPn5l-8ASjL1236ah9LJf4VBi8QSw531JhWp7-7PMSixmI9xMJmqHQ_SQwYwBODAnV224CEhrdmv/pub?output=csv&gid=1204848822';

    let modelData = {};
    try {
        const response = await fetch(CSV_URL, { cache: 'no-store' });
        if (!response.ok) throw new Error(`Fetch failed: ${response.status}`);
        const parsed = parseCSV(await response.text());
        if (!parsed.length) throw new Error('Empty CSV');
        const [fields, ...dataRows] = parsed;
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
        console.error('[LAG Volvo] Error fetching sheet:', err);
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
        'electric-range':     'Electric Range',
        'electric-range-disclaimer':     'Electric Range Disclaimer',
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
        'shopping-link-text': 'Shopping Link Text'
    };

    const linkMap = {
        'cta-1':        'CTA 1 Link',
        'cta-2':        'CTA 2 Link',
        'cta-3':        'CTA 3 Link',
        'shopping-link':'Shopping Link'
    };

    const pageType = getPageType();
    const visibleAnchors = [];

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
          if (el.tagName === 'DETAILS') return;
          var m = el.className.match(/(?:^|\s)offer-(\d+)-disclaimer(?:\s|$)/);
          var card = m ? section.querySelector('.offer-' + m[1] + '-card') : null;
          var cardHidden = !!card && card.style.display === 'none';
          var line = el.tagName === 'P' ? el : (el.closest('p') || el);
          if (cardHidden || !el.textContent.trim()) line.style.display = 'none';
        });
        section.querySelectorAll('details').forEach(function (d) {
          var lines = d.querySelectorAll('p');
          if (!lines.length) return;
          var anyShown = Array.prototype.some.call(lines, function (p) {
            return p.style.display !== 'none' && p.textContent.trim();
          });
          d.style.display = anyShown ? '' : 'none';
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

        // Collect for anchor nav — strip year + make from Model Title (e.g. "2026 Volvo XC40" → "XC40")
        const sectionId = section.id;
        const rawTitle = (data['Model Title']?.value || '').trim();
        const navLabel = rawTitle.replace(/^\d{4}\s+\S+\s+/i, '').trim();
        if (sectionId && navLabel) {
            visibleAnchors.push({ id: sectionId, label: navLabel });
        }
    });

    // ---------- REBUILD ANCHOR NAV ----------
    if (visibleAnchors.length) {
        const navHTML = visibleAnchors
            .map(a => `<a href="#${a.id}">${a.label}</a>`)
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
    else console.warn('[LAG Volvo] .car-offer not found after retries — script aborted.');
}
waitForOffersToLoad();
