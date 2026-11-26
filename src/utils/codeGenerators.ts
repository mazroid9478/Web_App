import { BloggerExportFormat, FormConfig, FormField, FormValues } from '../types/builder';

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getBackdropHex(theme: FormConfig['backdropTheme']): string {
  switch (theme) {
    case 'cool-blue':
      return '#eef4fb';
    case 'slate-neutral':
      return '#f1f5f9';
    case 'clean-white':
      return '#ffffff';
  }
}

export function formatWhatsAppBrief(config: FormConfig, values: FormValues): string {
  const lines: string[] = [];
  lines.push(`*${config.title}*`);
  lines.push('================================');

  for (const section of config.sections) {
    if (!section.enabled) continue;
    const sectionLines: string[] = [];
    for (const field of section.fields) {
      const raw = values[field.id];
      const formatted = Array.isArray(raw)
        ? raw.length > 0
          ? raw.join(', ')
          : '-'
        : raw && raw.trim() !== ''
          ? raw.trim()
          : '-';
      sectionLines.push(`• ${field.label}: ${formatted}`);
    }
    if (sectionLines.length > 0) {
      lines.push('');
      lines.push(`*${section.title}*`);
      lines.push(...sectionLines);
    }
  }

  return lines.join('\n');
}

function renderFieldHtml(field: FormField): string {
  const reqAttr = field.required ? ' required' : '';
  const reqMark = field.required ? '<span class="wab-req">*</span>' : '';
  const colClass = field.width === 'half' ? 'wab-col-half' : 'wab-col-full';
  const labelHtml = field.hideLabel
    ? ''
    : `<label class="wab-label" for="wab_${escapeHtml(field.id)}">${escapeHtml(field.label)}${reqMark}</label>`;

  if (field.type === 'textarea') {
    return `
      <div class="wab-field ${colClass}">
        ${labelHtml}
        <textarea class="wab-textarea" id="wab_${escapeHtml(field.id)}" name="${escapeHtml(field.id)}" rows="3" placeholder="${escapeHtml(field.placeholder || '')}"${reqAttr}></textarea>
      </div>`;
  }

  if (field.type === 'select') {
    const options = (field.options || ['Ya', 'Tidak'])
      .map((opt) => {
        const selected = field.defaultValue === opt ? ' selected' : '';
        return `<option value="${escapeHtml(opt)}"${selected}>${escapeHtml(opt)}</option>`;
      })
      .join('');
    return `
      <div class="wab-field ${colClass}">
        ${labelHtml}
        <select class="wab-select" id="wab_${escapeHtml(field.id)}" name="${escapeHtml(field.id)}"${reqAttr}>
          ${options}
        </select>
      </div>`;
  }

  if (field.type === 'checkbox-grid') {
    const checkboxes = (field.options || [])
      .map(
        (opt, idx) => `
          <label class="wab-check-card" for="wab_${escapeHtml(field.id)}_${idx}">
            <input type="checkbox" id="wab_${escapeHtml(field.id)}_${idx}" name="${escapeHtml(field.id)}" value="${escapeHtml(opt)}" />
            <span>${escapeHtml(opt)}</span>
          </label>`
      )
      .join('');
    return `
      <div class="wab-field ${colClass}">
        ${labelHtml}
        <div class="wab-check-grid">
          ${checkboxes}
        </div>
      </div>`;
  }

  const inputType = field.type === 'date' ? 'date' : field.type === 'email' ? 'email' : field.type === 'tel' ? 'tel' : 'text';
  return `
    <div class="wab-field ${colClass}">
      ${labelHtml}
      <input class="wab-input" type="${inputType}" id="wab_${escapeHtml(field.id)}" name="${escapeHtml(field.id)}" placeholder="${escapeHtml(field.placeholder || '')}"${reqAttr} />
    </div>`;
}

export function generateBloggerHtml(
  config: FormConfig,
  format: BloggerExportFormat
): string {
  if (format === 'blogger-iframe') {
    const targetUrl =
      config.appsScriptUrl.trim() ||
      'https://script.google.com/macros/s/MASUKKAN_ID_DEPLOYMENT_ANDA/exec';
    return `<!-- Embed WebApp ke Halaman Blogger (Tampilan HTML) -->
<div style="width:100%;max-width:960px;margin:0 auto;padding:0;box-sizing:border-box;">
  <iframe
    src="${escapeHtml(targetUrl)}"
    title="${escapeHtml(config.title)}"
    style="width:100%;min-height:1180px;border:0;border-radius:16px;background:#eef4fb;display:block;"
    loading="lazy"
    allow="clipboard-write"
  ></iframe>
</div>`;
  }

  const backdropHex = getBackdropHex(config.backdropTheme);
  const accentHex = config.accentColor || '#2563EB';
  const maxWidth = config.cardWidth === '100%' ? '100%' : config.cardWidth;
  const cleanWaNumber = config.whatsappNumber.replace(/[^0-9]/g, '');
  const appsScriptEndpoint = config.appsScriptUrl.trim();
  const fbEmbed = config.firebaseEmbed;
  const isFbEnabled = Boolean(
    fbEmbed?.enabled && fbEmbed.apiKey.trim() && fbEmbed.projectId.trim()
  );
  const fbCollectionName = (fbEmbed?.collectionName || 'webapp_requests').trim();
  const fbSdkTags = isFbEnabled
    ? `<script src="https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js"></script>\n<script src="https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore-compat.js"></script>\n`
    : '';

  const sectionsHtml = config.sections
    .filter((s) => s.enabled)
    .map((section) => {
      const fieldsHtml = section.fields.map(renderFieldHtml).join('');
      return `
        <div class="wab-section">
          <h2 class="wab-section-title">${escapeHtml(section.title)}</h2>
          <div class="wab-grid">
            ${fieldsHtml}
          </div>
        </div>`;
    })
    .join('\n');

  const fieldMetaJson = JSON.stringify(
    config.sections
      .filter((s) => s.enabled)
      .map((s) => ({
        title: s.title,
        fields: s.fields.map((f) => ({
          id: f.id,
          label: f.label,
          type: f.type,
        })),
      }))
  );

  const widgetHtml = `<style>
  #wab-root, #wab-root * {
    box-sizing: border-box;
    font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  }
  #wab-root {
    background: ${backdropHex};
    padding: 28px 16px 40px;
    border-radius: 12px;
    color: #0f172a;
    line-height: 1.5;
  }
  #wab-root .wab-card {
    max-width: ${maxWidth};
    margin: 0 auto;
    background: #ffffff;
    border: 1px solid #e2e8f0;
    border-radius: 16px;
    padding: 36px 40px;
    box-shadow: 0 10px 30px -10px rgba(15, 23, 42, 0.08);
  }
  #wab-root .wab-title {
    margin: 0 0 6px;
    font-size: 26px;
    font-weight: 700;
    color: #0f172a;
    letter-spacing: -0.02em;
    line-height: 1.25;
  }
  #wab-root .wab-subtitle {
    margin: 0 0 28px;
    font-size: 14px;
    color: #64748b;
  }
  #wab-root .wab-section {
    margin-bottom: 28px;
  }
  #wab-root .wab-section-title {
    margin: 0 0 16px;
    padding-bottom: 10px;
    font-size: 16px;
    font-weight: 600;
    color: #1e293b;
    border-bottom: 1px solid #e2e8f0;
  }
  #wab-root .wab-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 16px 20px;
  }
  #wab-root .wab-col-half {
    grid-column: span 1 / span 1;
  }
  #wab-root .wab-col-full {
    grid-column: 1 / -1;
  }
  #wab-root .wab-label {
    display: block;
    margin-bottom: 6px;
    font-size: 13px;
    font-weight: 600;
    color: #334155;
  }
  #wab-root .wab-req {
    color: #dc2626;
    margin-left: 3px;
  }
  #wab-root .wab-input,
  #wab-root .wab-select,
  #wab-root .wab-textarea {
    width: 100%;
    padding: 10px 13px;
    font-size: 14px;
    color: #0f172a;
    background: #ffffff;
    border: 1px solid #cbd5e1;
    border-radius: 10px;
    outline: none;
    transition: border-color 0.15s ease, box-shadow 0.15s ease;
  }
  #wab-root .wab-input:focus,
  #wab-root .wab-select:focus,
  #wab-root .wab-textarea:focus {
    border-color: ${accentHex};
    box-shadow: 0 0 0 3px ${accentHex}22;
  }
  #wab-root .wab-textarea {
    resize: vertical;
    min-height: 84px;
  }
  #wab-root .wab-check-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 12px 16px;
  }
  #wab-root .wab-check-card {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 12px 14px;
    border: 1px solid #e2e8f0;
    border-radius: 10px;
    background: #f8fafc;
    font-size: 14px;
    font-weight: 500;
    color: #1e293b;
    cursor: pointer;
    transition: border-color 0.15s ease, background-color 0.15s ease;
  }
  #wab-root .wab-check-card:hover {
    border-color: #94a3b8;
    background: #f1f5f9;
  }
  #wab-root .wab-check-card input[type="checkbox"] {
    width: 16px;
    height: 16px;
    accent-color: ${accentHex};
    cursor: pointer;
    margin: 0;
  }
  #wab-root .wab-actions {
    margin-top: 28px;
    padding-top: 20px;
    border-top: 1px solid #e2e8f0;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 14px;
  }
  #wab-root .wab-footer-note {
    margin: 0;
    font-size: 12px;
    color: #64748b;
  }
  #wab-root .wab-btn-primary {
    background: ${accentHex};
    color: #ffffff;
    border: 0;
    border-radius: 10px;
    padding: 12px 24px;
    font-size: 14px;
    font-weight: 600;
    cursor: pointer;
    transition: opacity 0.15s ease;
  }
  #wab-root .wab-btn-primary:hover {
    opacity: 0.92;
  }
  #wab-root .wab-btn-secondary {
    background: #f1f5f9;
    color: #0f172a;
    border: 1px solid #cbd5e1;
    border-radius: 10px;
    padding: 10px 18px;
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
    text-decoration: none;
    display: inline-block;
  }
  #wab-root .wab-result {
    display: none;
    margin-top: 24px;
    padding: 20px;
    border: 1px solid #bbf7d0;
    background: #f0fdf4;
    border-radius: 12px;
  }
  #wab-root .wab-result h3 {
    margin: 0 0 6px;
    font-size: 16px;
    color: #166534;
  }
  #wab-root .wab-result p {
    margin: 0 0 14px;
    font-size: 13px;
    color: #15803d;
  }
  #wab-root .wab-result pre {
    margin: 0 0 14px;
    padding: 12px;
    background: #ffffff;
    border: 1px solid #dcfce7;
    border-radius: 8px;
    font-size: 12px;
    white-space: pre-wrap;
    color: #1e293b;
  }
  #wab-root .wab-result-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
  }
  @media (max-width: 640px) {
    #wab-root .wab-card {
      padding: 24px 18px;
    }
    #wab-root .wab-grid,
    #wab-root .wab-check-grid {
      grid-template-columns: 1fr;
    }
    #wab-root .wab-col-half {
      grid-column: 1 / -1;
    }
  }
</style>

<div id="wab-root">
  <div class="wab-card">
    <h1 class="wab-title">${escapeHtml(config.title)}</h1>
    <p class="wab-subtitle">${escapeHtml(config.subtitle)}</p>

    <form id="wab-form">
      ${sectionsHtml}

      <div class="wab-actions">
        <p class="wab-footer-note">${escapeHtml(config.footerNote)}</p>
        <button type="submit" class="wab-btn-primary" id="wab-submit-btn">${escapeHtml(config.submitButtonText)}</button>
      </div>
    </form>

    <div id="wab-result" class="wab-result">
      <h3>Request Berhasil Disiapkan</h3>
      <p id="wab-status-msg">Ringkasan data Anda siap dikirim ke WhatsApp admin.</p>
      <pre id="wab-summary-text"></pre>
      <div class="wab-result-actions">
        <a id="wab-wa-link" class="wab-btn-primary" href="#" target="_blank" rel="noopener noreferrer" style="text-decoration:none;">Kirim via WhatsApp</a>
        <button type="button" class="wab-btn-secondary" id="wab-copy-summary">Salin Ringkasan</button>
      </div>
    </div>
  </div>
</div>

${fbSdkTags}<script>
(function() {
  var form = document.getElementById('wab-form');
  var submitBtn = document.getElementById('wab-submit-btn');
  var resultBox = document.getElementById('wab-result');
  var summaryEl = document.getElementById('wab-summary-text');
  var statusEl = document.getElementById('wab-status-msg');
  var waLink = document.getElementById('wab-wa-link');
  var copyBtn = document.getElementById('wab-copy-summary');
  var schema = ${fieldMetaJson};
  var waNumber = "${cleanWaNumber}";
  var scriptUrl = "${escapeHtml(appsScriptEndpoint)}";
  var formTitle = "${escapeHtml(config.title)}";
  var fbEnabled = ${isFbEnabled ? 'true' : 'false'};
  var fbCollection = "${escapeHtml(fbCollectionName)}";
  var fbDb = null;
  if (fbEnabled && typeof firebase !== 'undefined') {
    try {
      var fbApp = firebase.apps && firebase.apps.length
        ? firebase.app()
        : firebase.initializeApp({
            apiKey: "${escapeHtml(fbEmbed?.apiKey || '')}",
            authDomain: "${escapeHtml(fbEmbed?.authDomain || '')}",
            projectId: "${escapeHtml(fbEmbed?.projectId || '')}",
            appId: "${escapeHtml(fbEmbed?.appId || '')}"
          });
      fbDb = ${fbEmbed?.firestoreDatabaseId ? `firebase.firestore(fbApp, "${escapeHtml(fbEmbed.firestoreDatabaseId)}")` : 'firebase.firestore(fbApp)'};
    } catch (err) {
      fbDb = null;
    }
  }

  if (!form) return;

  form.addEventListener('submit', function(e) {
    e.preventDefault();
    var lines = ['*' + formTitle + '*', '================================'];
    var payload = { formTitle: formTitle, submittedAt: new Date().toISOString() };

    schema.forEach(function(sec) {
      lines.push('');
      lines.push('*' + sec.title + '*');
      sec.fields.forEach(function(f) {
        var val = '-';
        if (f.type === 'checkbox-grid') {
          var checked = form.querySelectorAll('input[name="' + f.id + '"]:checked');
          var arr = [];
          checked.forEach(function(cb) { arr.push(cb.value); });
          val = arr.length ? arr.join(', ') : '-';
          payload[f.id] = arr;
        } else {
          var el = form.elements[f.id];
          val = el && el.value ? el.value.trim() : '-';
          payload[f.id] = val;
        }
        lines.push('• ' + f.label + ': ' + val);
      });
    });

    var text = lines.join('\\n');
    summaryEl.textContent = text;
    if (waNumber) {
      waLink.href = 'https://wa.me/' + waNumber + '?text=' + encodeURIComponent(text);
      waLink.style.display = 'inline-block';
    } else {
      waLink.style.display = 'none';
    }

    if (fbEnabled && fbDb) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Menyimpan ke Firebase...';
      fbDb.collection(fbCollection).add(payload)
      .then(function() {
        statusEl.textContent = 'Data berhasil disimpan ke Firebase Firestore & siap diteruskan via WhatsApp.';
      })
      .catch(function() {
        statusEl.textContent = 'Ringkasan siap dikirim via WhatsApp.';
      })
      .finally(function() {
        submitBtn.disabled = false;
        submitBtn.textContent = "${escapeHtml(config.submitButtonText)}";
        resultBox.style.display = 'block';
        resultBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      });
    } else if (scriptUrl) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Mengirim...';
      fetch(scriptUrl, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(payload)
      })
      .then(function() {
        statusEl.textContent = 'Data berhasil dikirim ke Google Sheets & siap diteruskan via WhatsApp.';
      })
      .catch(function() {
        statusEl.textContent = 'Ringkasan siap dikirim via WhatsApp.';
      })
      .finally(function() {
        submitBtn.disabled = false;
        submitBtn.textContent = "${escapeHtml(config.submitButtonText)}";
        resultBox.style.display = 'block';
        resultBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      });
    } else {
      resultBox.style.display = 'block';
      resultBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  });

  if (copyBtn) {
    copyBtn.addEventListener('click', function() {
      navigator.clipboard.writeText(summaryEl.textContent || '');
      copyBtn.textContent = 'Tersalin!';
      setTimeout(function() { copyBtn.textContent = 'Salin Ringkasan'; }, 1800);
    });
  }
})();
</script>`;

  if (format === 'blogger-page') {
    return widgetHtml;
  }

  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(config.title)}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <style>
    body { margin: 0; background: ${backdropHex}; }
  </style>
</head>
<body>
${widgetHtml}
</body>
</html>`;
}

export function generateAppsScriptCodeGs(config: FormConfig): string {
  const allFields = config.sections
    .filter((s) => s.enabled)
    .flatMap((s) => s.fields);

  const headerArray = ['Timestamp', ...allFields.map((f) => f.label)];
  const rowMapping = allFields
    .map((f) =>
      f.type === 'checkbox-grid'
        ? `Array.isArray(data["${f.id}"]) ? data["${f.id}"].join(", ") : (data["${f.id}"] || "")`
        : `data["${f.id}"] || ""`
    )
    .join(',\n    ');

  return `// Tempel kode ini di Code.gs pada Google Apps Script (script.google.com)

function doGet() {
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle('${config.title.replace(/'/g, "\\'")}')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

function doPost(e) {
  try {
    var data = JSON.parse(e.postData.contents);
    var result = saveToSheet(data);
    return ContentService
      .createTextOutput(JSON.stringify({ status: 'success', row: result }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({ status: 'error', message: err.toString() }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

function submitRequest(data) {
  return saveToSheet(data);
}

function saveToSheet(data) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) {
    ss = SpreadsheetApp.create('Data ${config.title.replace(/'/g, "\\'")}');
  }
  var sheet = ss.getSheetByName('Responses') || ss.insertSheet('Responses');

  var headers = ${JSON.stringify(headerArray)};
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(headers);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold');
  }

  var row = [
    new Date(),
    ${rowMapping}
  ];

  sheet.appendRow(row);
  return sheet.getLastRow();
}`;
}

export function generateAppsScriptIndexHtml(config: FormConfig): string {
  const standalone = generateBloggerHtml(
    {
      ...config,
      appsScriptUrl: '',
      firebaseEmbed: config.firebaseEmbed
        ? { ...config.firebaseEmbed, enabled: false }
        : undefined,
    },
    'standalone-html'
  );

  return standalone.replace(
    'if (fbEnabled && fbDb) {',
    `if (typeof google !== 'undefined' && google.script && google.script.run) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Menyimpan ke Google Sheets...';
      google.script.run
        .withSuccessHandler(function() {
          statusEl.textContent = 'Data berhasil disimpan ke Google Sheets & siap diteruskan via WhatsApp.';
          submitBtn.disabled = false;
          submitBtn.textContent = "${escapeHtml(config.submitButtonText)}";
          resultBox.style.display = 'block';
        })
        .withFailureHandler(function() {
          statusEl.textContent = 'Ringkasan siap dikirim via WhatsApp.';
          submitBtn.disabled = false;
          submitBtn.textContent = "${escapeHtml(config.submitButtonText)}";
          resultBox.style.display = 'block';
        })
        .submitRequest(payload);
      return;
    }
    if (fbEnabled && fbDb) {`
  );
}

export function generateBloggerFirestoreRules(collectionName: string): string {
  const safeCol = collectionName.replace(/[^a-zA-Z0-9_-]/g, '') || 'webapp_requests';
  return `rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /${safeCol}/{docId} {
      // Izinkan pengunjung Blogger mengirim formulir (create-only),
      // tetapi lindungi agar data tidak dapat dibaca atau diubah publik.
      allow create: if request.resource.data.keys().hasAll(['formTitle', 'submittedAt'])
        && request.resource.data.formTitle is string
        && request.resource.data.formTitle.size() <= 160;
      allow read, update, delete: if false;
    }
  }
}`;
}
