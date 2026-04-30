/* ============================================================
   Tools Hub — script.js
   Refactored & improved from original index.html logic
   ============================================================ */

/* ── State ── */
const state = {
  aspectRatioLocked: true,
  originalWidth: 0,
  originalHeight: 0,
  selectedFormat: 'image/png',
};

/* ============================================================
   NAVBAR
   ============================================================ */
function toggleMenu() {
  const nav = document.getElementById('navLinks');
  const btn = document.querySelector('.menu-toggle');
  if (!nav) return;
  nav.classList.toggle('open');
  btn.classList.toggle('open');
}

/* ============================================================
   TAB SWITCHING (tools.html)
   ============================================================ */
function switchTab(toolId) {
  document.querySelectorAll('.tool-panel').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));

  const panel = document.getElementById(toolId);
  const tab = document.getElementById('tab-' + toolId);
  if (panel) panel.classList.add('active');
  if (tab) tab.classList.add('active');
}

/* Open tool tab from URL hash (e.g. tools.html#compress) */
function initTabFromHash() {
  const hash = window.location.hash.replace('#', '');
  const validTabs = ['convert', 'compress', 'resize'];
  if (hash && validTabs.includes(hash)) {
    switchTab(hash);
  }
}

/* ============================================================
   DRAG & DROP
   ============================================================ */
function initDropZones() {
  document.querySelectorAll('.drop-zone').forEach(zone => {
    zone.addEventListener('dragover', e => {
      e.preventDefault();
      zone.classList.add('dragging');
    });
    zone.addEventListener('dragleave', () => zone.classList.remove('dragging'));
    zone.addEventListener('drop', e => {
      e.preventDefault();
      zone.classList.remove('dragging');
      const file = e.dataTransfer.files[0];
      if (!file || !file.type.startsWith('image/')) {
        showToast('Please drop an image file.', 'error');
        return;
      }
      const input = zone.querySelector('input[type="file"]');
      if (!input) return;
      // Assign file to input via DataTransfer
      const dt = new DataTransfer();
      dt.items.add(file);
      input.files = dt.files;
      input.dispatchEvent(new Event('change'));
    });
  });
}

/* ============================================================
   FILE SELECT PREVIEW
   ============================================================ */
function handleFileSelect(inputId, dropzoneId, toolHint) {
  const input = document.getElementById(inputId);
  const zone = document.getElementById(dropzoneId);
  if (!input || !input.files[0]) return;

  const file = input.files[0];
  const reader = new FileReader();

  reader.onload = function (e) {
    const dropContent = zone.querySelector('.drop-content');
    const dropPreview = zone.querySelector('.drop-preview');
    const previewImg = zone.querySelector('.drop-preview img');
    const fileName = zone.querySelector('.drop-filename');

    if (dropContent) dropContent.classList.add('hidden');
    if (dropPreview) dropPreview.classList.remove('hidden');
    if (previewImg) previewImg.src = e.target.result;
    if (fileName) fileName.textContent = file.name + ' (' + formatBytes(file.size) + ')';

    // For resize tool: read original dimensions
    if (toolHint === 'resize' || inputId === 'file3') {
      const img = new Image();
      img.onload = function () {
        state.originalWidth = img.width;
        state.originalHeight = img.height;
        const dimsLabel = document.getElementById('originalDims');
        if (dimsLabel) dimsLabel.textContent = 'Original: ' + img.width + ' × ' + img.height + ' px';
        // Pre-fill inputs
        const wInput = document.getElementById('width');
        const hInput = document.getElementById('height');
        if (wInput) wInput.value = img.width;
        if (hInput) hInput.value = img.height;
      };
      img.src = e.target.result;
    }
  };

  reader.readAsDataURL(file);
}

/* ============================================================
   FORMAT SELECTION (Convert)
   ============================================================ */
function selectFormat(btn, format) {
  document.querySelectorAll('.format-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  state.selectedFormat = format;
}

/* ============================================================
   SPINNER
   ============================================================ */
function showSpinner() {
  const s = document.getElementById('spinner');
  if (s) s.classList.remove('hidden');
}
function hideSpinner() {
  const s = document.getElementById('spinner');
  if (s) s.classList.add('hidden');
}

/* ============================================================
   TOAST NOTIFICATIONS
   ============================================================ */
let toastTimer;
function showToast(msg, type = '') {
  const toast = document.getElementById('toast');
  if (!toast) return;
  toast.textContent = msg;
  toast.className = 'toast show ' + type;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.className = 'toast';
  }, 3000);
}

/* ============================================================
   UTILITY: read file as Image element
   ============================================================ */
function readFileAsImage(file) {
  return new Promise((resolve, reject) => {
    if (!file) { reject(new Error('No file selected.')); return; }
    if (!file.type.startsWith('image/')) { reject(new Error('File must be an image.')); return; }
    const reader = new FileReader();
    reader.onload = e => {
      const img = new Image();
      img.onload = () => resolve({ img, dataUrl: e.target.result });
      img.onerror = () => reject(new Error('Could not load image.'));
      img.src = e.target.result;
    };
    reader.onerror = () => reject(new Error('Could not read file.'));
    reader.readAsDataURL(file);
  });
}

function formatBytes(bytes) {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
}

function dataUrlToBytes(dataUrl) {
  const base64 = dataUrl.split(',')[1];
  return Math.round((base64.length * 3) / 4);
}

function getExtension(mimeType) {
  const map = {
    'image/png': 'png',
    'image/jpeg': 'jpg',
    'image/webp': 'webp',
  };
  return map[mimeType] || 'png';
}

/* ============================================================
   CONVERT TOOL — improved from original convert()
   ============================================================ */
async function convertImage() {
  const file = document.getElementById('file1')?.files[0];
  if (!file) { showToast('Please select an image first.', 'error'); return; }

  showSpinner();
  try {
    const { img } = await readFileAsImage(file);
    const canvas = document.createElement('canvas');
    canvas.width = img.width;
    canvas.height = img.height;
    const ctx = canvas.getContext('2d');

    // Fill white background for JPEG (no transparency)
    if (state.selectedFormat === 'image/jpeg') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    ctx.drawImage(img, 0, 0);

    const result = canvas.toDataURL(state.selectedFormat, 0.92);
    const ext = getExtension(state.selectedFormat);
    const baseName = file.name.replace(/\.[^.]+$/, '');

    // Show result
    const outImg = document.getElementById('out1');
    const link = document.getElementById('download1');
    const resultArea = document.getElementById('result1');

    if (outImg) outImg.src = result;
    if (link) {
      link.href = result;
      link.download = baseName + '-converted.' + ext;
    }
    if (resultArea) resultArea.classList.remove('hidden');
    showToast('✓ Image converted successfully!', 'success');
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    hideSpinner();
  }
}

/* ============================================================
   COMPRESS TOOL — improved from original compress()
   ============================================================ */
async function compressImage() {
  const file = document.getElementById('file2')?.files[0];
  if (!file) { showToast('Please select an image first.', 'error'); return; }

  const qualityInput = document.getElementById('quality');
  const quality = qualityInput ? parseInt(qualityInput.value) / 100 : 0.7;

  showSpinner();
  try {
    const { img } = await readFileAsImage(file);
    const canvas = document.createElement('canvas');
    canvas.width = img.width;
    canvas.height = img.height;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0);

    const result = canvas.toDataURL('image/jpeg', quality);

    const originalBytes = file.size;
    const compressedBytes = dataUrlToBytes(result);
    const saved = Math.max(0, Math.round((1 - compressedBytes / originalBytes) * 100));

    // Populate result
    document.getElementById('out2').src = result;
    document.getElementById('originalSize').textContent = formatBytes(originalBytes);
    document.getElementById('compressedSize').textContent = formatBytes(compressedBytes);
    document.getElementById('savedPercent').textContent = saved + '% smaller';

    const link = document.getElementById('download2');
    if (link) {
      const baseName = file.name.replace(/\.[^.]+$/, '');
      link.href = result;
      link.download = baseName + '-compressed.jpg';
    }

    document.getElementById('result2').classList.remove('hidden');
    showToast('✓ Image compressed! Saved ' + saved + '%.', 'success');
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    hideSpinner();
  }
}

/* ============================================================
   RESIZE TOOL — improved from original resizeImage()
   ============================================================ */
async function resizeImage() {
  const file = document.getElementById('file3')?.files[0];
  if (!file) { showToast('Please select an image first.', 'error'); return; }

  const widthInput = document.getElementById('width');
  const heightInput = document.getElementById('height');
  const w = parseInt(widthInput?.value);
  const h = parseInt(heightInput?.value);

  if (!w || !h || w <= 0 || h <= 0) {
    showToast('Please enter valid width and height values.', 'error');
    return;
  }
  if (w > 10000 || h > 10000) {
    showToast('Dimensions must be under 10,000 px.', 'error');
    return;
  }

  showSpinner();
  try {
    const { img } = await readFileAsImage(file);
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0, w, h);

    const result = canvas.toDataURL('image/png');
    const baseName = file.name.replace(/\.[^.]+$/, '');

    document.getElementById('out3').src = result;
    const link = document.getElementById('download3');
    if (link) {
      link.href = result;
      link.download = baseName + '-' + w + 'x' + h + '.png';
    }
    document.getElementById('result3').classList.remove('hidden');
    showToast('✓ Image resized to ' + w + ' × ' + h + ' px!', 'success');
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    hideSpinner();
  }
}

/* ============================================================
   ASPECT RATIO LOCK
   ============================================================ */
function toggleAspectLock() {
  state.aspectRatioLocked = !state.aspectRatioLocked;
  const btn = document.getElementById('lockBtn');
  if (btn) btn.classList.toggle('active', state.aspectRatioLocked);
  showToast(state.aspectRatioLocked ? '🔗 Aspect ratio locked' : '🔓 Aspect ratio unlocked');
}

function syncAspect(changed) {
  if (!state.aspectRatioLocked || !state.originalWidth || !state.originalHeight) return;
  const ratio = state.originalWidth / state.originalHeight;
  const wInput = document.getElementById('width');
  const hInput = document.getElementById('height');
  if (!wInput || !hInput) return;

  if (changed === 'width') {
    const w = parseInt(wInput.value);
    if (w > 0) hInput.value = Math.round(w / ratio);
  } else {
    const h = parseInt(hInput.value);
    if (h > 0) wInput.value = Math.round(h * ratio);
  }
}

/* ============================================================
   INIT
   ============================================================ */
document.addEventListener('DOMContentLoaded', () => {
  initDropZones();
  initTabFromHash();
});