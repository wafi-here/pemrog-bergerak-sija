const STORAGE_KEY = 'xi_toi_a_students';
const THEME_KEY = 'xi_toi_a_theme';
const DEFAULT_CLASS = 'XI TOI A';

// DOM Elements
const studentForm = document.getElementById('studentForm');
const namaInput = document.getElementById('nama');
const kelasInput = document.getElementById('kelas');
const absenInput = document.getElementById('absen');
const catatanInput = document.getElementById('catatan');
const namaError = document.getElementById('namaError');
const kelasError = document.getElementById('kelasError');

const studentTableBody = document.getElementById('studentTableBody');
const recordCountEl = document.getElementById('recordCount');
const clearAllBtn = document.getElementById('clearAllBtn');
const searchInput = document.getElementById('searchInput');

const themeToggleBtn = document.getElementById('themeToggleBtn');
const seedSampleBtn = document.getElementById('seedSampleBtn');
const exportJsonBtn = document.getElementById('exportJsonBtn');
const importJsonBtn = document.getElementById('importJsonBtn');
const importFileInput = document.getElementById('importFileInput');

// Spatial Continuity Detail Modal
const detailModal = document.getElementById('detailModal');
const detailModalCard = document.getElementById('detailModalCard');
const editStudentForm = document.getElementById('editStudentForm');
const editIndexInput = document.getElementById('editIndex');
const editNamaInput = document.getElementById('editNama');
const editKelasInput = document.getElementById('editKelas');
const editAbsenInput = document.getElementById('editAbsen');
const editCatatanInput = document.getElementById('editCatatan');
const editNamaError = document.getElementById('editNamaError');
const closeDetailBtn = document.getElementById('closeDetailBtn');
const cancelDetailBtn = document.getElementById('cancelDetailBtn');

// Command Palette
const openCmdBtn = document.getElementById('openCmdBtn');
const cmdModal = document.getElementById('cmdModal');
const cmdSearchInput = document.getElementById('cmdSearchInput');
const cmdList = document.getElementById('cmdList');

const toastBanner = document.getElementById('toastBanner');
const a11yAnnouncer = document.getElementById('a11yAnnouncer');

// Application State
let students = loadStudentsFromStorage();
let searchQuery = '';
let activeOriginRect = null;
let lastFocusedElement = null;
let cmdSelectedIndex = 0;
let currentCmdItems = [];
let toastTimer = null;

const prefersReducedMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ==========================================================================
   1. LOCALSTORAGE PERSISTENCE ENGINE
   ========================================================================== */
function loadStudentsFromStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.error('Gagal membaca LocalStorage:', err);
    return [];
  }
}

function saveStudentsToStorage() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(students));
}

/* ==========================================================================
   2. THEME & ACCESSIBILITY FEEDBACK HELPERS
   ========================================================================== */
function initTheme() {
  const savedTheme = localStorage.getItem(THEME_KEY) || 'dark';
  applyTheme(savedTheme, false);
}

function applyTheme(theme, announce = true) {
  document.documentElement.setAttribute('data-theme', theme);
  localStorage.setItem(THEME_KEY, theme);
  const isDark = theme === 'dark';
  themeToggleBtn.setAttribute('aria-checked', String(isDark));
  if (announce) {
    notify(`Tema diubah ke mode ${isDark ? 'gelap' : 'terang'}`);
  }
}

themeToggleBtn.addEventListener('click', () => {
  const current = document.documentElement.getAttribute('data-theme');
  applyTheme(current === 'dark' ? 'light' : 'dark');
});

function notify(message) {
  a11yAnnouncer.textContent = message;
  toastBanner.textContent = message;
  toastBanner.classList.add('is-visible');

  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastBanner.classList.remove('is-visible');
  }, 2600);
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/* ==========================================================================
   3. SKELETON SCREEN & RESILIENT TABLE RENDERING
   ========================================================================== */
function renderSkeletonRows(count = 4) {
  studentTableBody.innerHTML = Array.from({ length: count })
    .map(
      () => `
      <tr aria-hidden="true">
        <td><div class="skeleton-bar" style="width: 24px;"></div></td>
        <td><div class="skeleton-bar" style="width: 68%;"></div></td>
        <td><div class="skeleton-bar" style="width: 78px;"></div></td>
        <td><div class="skeleton-bar" style="width: 64px; margin-left: auto;"></div></td>
      </tr>
    `
    )
    .join('');
}

function renderTable() {
  const totalCount = students.length;
  recordCountEl.textContent = `${totalCount} Entri`;
  clearAllBtn.disabled = totalCount === 0;

  const filtered = students
    .map((student, originalIndex) => ({ student, originalIndex }))
    .filter(({ student }) => {
      if (!searchQuery) return true;
      const q = searchQuery.toLowerCase();
      return (
        student.nama.toLowerCase().includes(q) ||
        student.kelas.toLowerCase().includes(q) ||
        (student.catatan && student.catatan.toLowerCase().includes(q)) ||
        (student.absen && String(student.absen).includes(q))
      );
    });

  // Edge Case 1: Empty LocalStorage
  if (totalCount === 0) {
    studentTableBody.innerHTML = `
      <tr>
        <td colspan="4">
          <div class="empty-card">
            <svg class="empty-card__illustration" width="52" height="52" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="1.75" aria-hidden="true">
              <rect x="10" y="14" width="44" height="36" rx="4"/>
              <line x1="10" y1="24" x2="54" y2="24"/>
              <circle cx="16" cy="19" r="1.5" fill="currentColor"/>
              <circle cx="21" cy="19" r="1.5" fill="currentColor"/>
              <path d="M24 37h16M32 31v12" stroke-linecap="round"/>
            </svg>
            <h3 class="empty-card__title">Belum Ada Data Siswa XI TOI A</h3>
            <p class="empty-card__desc">
              Penyimpanan lokal peramban masih kosong. Tambahkan siswa pertama melalui formulir di samping atau muat data contoh kelas XI TOI A.
            </p>
            <div class="empty-card__actions">
              <button type="button" class="btn btn--primary btn--sm" data-empty-action="focus-form">
                Mulai Input Siswa
              </button>
              <button type="button" class="btn btn--secondary btn--sm" data-empty-action="seed-sample">
                Muat 3 Contoh Data
              </button>
            </div>
          </div>
        </td>
      </tr>
    `;
    return;
  }

  // Edge Case 2: Filter / Search Yields Zero Results
  if (filtered.length === 0) {
    studentTableBody.innerHTML = `
      <tr>
        <td colspan="4">
          <div class="empty-card">
            <svg class="empty-card__illustration" width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" aria-hidden="true">
              <circle cx="11" cy="11" r="8"/>
              <line x1="21" y1="21" x2="16.65" y2="16.65"/>
              <line x1="8" y1="11" x2="14" y2="11"/>
            </svg>
            <h3 class="empty-card__title">Tidak Ditemukan Hasil</h3>
            <p class="empty-card__desc">
              Tidak ada siswa XI TOI A yang cocok dengan kata kunci "<strong>${escapeHtml(searchQuery)}</strong>".
            </p>
            <div class="empty-card__actions">
              <button type="button" class="btn btn--secondary btn--sm" data-empty-action="reset-search">
                Reset Pencarian
              </button>
            </div>
          </div>
        </td>
      </tr>
    `;
    return;
  }

  // Populated Rows
  studentTableBody.innerHTML = filtered
    .map(({ student, originalIndex }, displayIdx) => {
      const displayNo = student.absen
        ? String(student.absen).padStart(2, '0')
        : String(displayIdx + 1).padStart(2, '0');
      const noteLine = student.catatan
        ? `<span class="student-identity__note" title="${escapeHtml(student.catatan)}">${escapeHtml(student.catatan)}</span>`
        : '';

      return `
        <tr class="ledger-row" data-index="${originalIndex}" tabindex="0" aria-label="Buka detail ${escapeHtml(student.nama)}">
          <td class="cell-index">${escapeHtml(displayNo)}</td>
          <td>
            <div class="student-identity">
              <span class="student-identity__name" title="${escapeHtml(student.nama)}">${escapeHtml(student.nama)}</span>
              ${noteLine}
            </div>
          </td>
          <td><span class="class-badge">${escapeHtml(student.kelas)}</span></td>
          <td class="col-aksi">
            <div class="row-actions">
              <button
                type="button"
                class="btn btn--secondary btn--sm"
                data-action="inspect"
                data-index="${originalIndex}"
                aria-label="Edit ${escapeHtml(student.nama)}"
              >
                Edit
              </button>
              <button
                type="button"
                class="btn btn--danger btn--sm"
                data-action="delete"
                data-index="${originalIndex}"
                aria-label="Hapus ${escapeHtml(student.nama)}"
              >
                Hapus
              </button>
            </div>
          </td>
        </tr>
      `;
    })
    .join('');
}

/* ==========================================================================
   4. GRACEFUL INLINE FORM VALIDATION & CRUD OPERATIONS
   ========================================================================== */
function validateNameField(inputEl, errorEl, ignoreIndex = -1) {
  const val = inputEl.value.trim();
  if (!val) {
    setFieldError(inputEl, errorEl, 'Nama siswa wajib diisi sebelum menyimpan.');
    return false;
  }
  if (val.length < 2) {
    setFieldError(inputEl, errorEl, 'Masukkan minimal 2 karakter untuk nama lengkap.');
    return false;
  }
  const duplicate = students.some(
    (s, idx) => idx !== ignoreIndex && s.nama.toLowerCase() === val.toLowerCase()
  );
  if (duplicate) {
    setFieldError(inputEl, errorEl, `"${val}" sudah terdaftar di XI TOI A.`);
    return false;
  }
  clearFieldError(inputEl, errorEl);
  return true;
}

function validateClassField(inputEl, errorEl) {
  const val = inputEl.value.trim();
  if (!val) {
    setFieldError(inputEl, errorEl, 'Nama kelas tidak boleh kosong (contoh: XI TOI A).');
    return false;
  }
  clearFieldError(inputEl, errorEl);
  return true;
}

function setFieldError(inputEl, errorEl, msg) {
  inputEl.setAttribute('aria-invalid', 'true');
  errorEl.textContent = msg;
  errorEl.classList.add('is-visible');
}

function clearFieldError(inputEl, errorEl) {
  inputEl.removeAttribute('aria-invalid');
  errorEl.textContent = '';
  errorEl.classList.remove('is-visible');
}

namaInput.addEventListener('input', () => {
  if (namaInput.hasAttribute('aria-invalid')) {
    validateNameField(namaInput, namaError);
  }
});

kelasInput.addEventListener('input', () => {
  if (kelasInput.hasAttribute('aria-invalid')) {
    validateClassField(kelasInput, kelasError);
  }
});

studentForm.addEventListener('submit', (e) => {
  e.preventDefault();

  const isNameValid = validateNameField(namaInput, namaError);
  const isClassValid = validateClassField(kelasInput, kelasError);

  if (!isNameValid) {
    namaInput.focus();
    return;
  }
  if (!isClassValid) {
    kelasInput.focus();
    return;
  }

  const newStudent = {
    nama: namaInput.value.trim(),
    kelas: kelasInput.value.trim().toUpperCase(),
    absen: absenInput.value ? Number(absenInput.value) : null,
    catatan: catatanInput.value.trim(),
    updatedAt: new Date().toISOString()
  };

  students.push(newStudent);
  saveStudentsToStorage();

  // Reset form while preserving XI TOI A default class
  namaInput.value = '';
  kelasInput.value = DEFAULT_CLASS;
  absenInput.value = '';
  catatanInput.value = '';
  clearFieldError(namaInput, namaError);
  clearFieldError(kelasInput, kelasError);
  namaInput.focus();

  renderTable();
  notify(`Tersimpan: ${newStudent.nama} (${newStudent.kelas})`);
});

function deleteStudent(index) {
  const target = students[index];
  if (!target) return;
  students.splice(index, 1);
  saveStudentsToStorage();
  renderTable();
  notify(`Data ${target.nama} dihapus dari LocalStorage`);
}

clearAllBtn.addEventListener('click', () => {
  if (students.length === 0) return;
  if (confirm('Hapus seluruh data siswa XI TOI A dari LocalStorage peramban?')) {
    students = [];
    localStorage.removeItem(STORAGE_KEY);
    renderTable();
    notify('Seluruh data XI TOI A telah dibersihkan');
  }
});

searchInput.addEventListener('input', (e) => {
  searchQuery = e.target.value.trim();
  renderTable();
});

// Event delegation for table rows, edit/delete actions, and empty state CTAs
studentTableBody.addEventListener('click', (e) => {
  const emptyAction = e.target.closest('[data-empty-action]');
  if (emptyAction) {
    const type = emptyAction.dataset.emptyAction;
    if (type === 'focus-form') namaInput.focus();
    if (type === 'seed-sample') seedSampleData();
    if (type === 'reset-search') {
      searchQuery = '';
      searchInput.value = '';
      renderTable();
      searchInput.focus();
    }
    return;
  }

  const actionBtn = e.target.closest('[data-action]');
  if (actionBtn) {
    e.stopPropagation();
    const index = Number(actionBtn.dataset.index);
    if (actionBtn.dataset.action === 'delete') {
      deleteStudent(index);
    } else if (actionBtn.dataset.action === 'inspect') {
      const rowEl = actionBtn.closest('tr');
      openDetailModal(index, rowEl);
    }
    return;
  }

  const rowEl = e.target.closest('.ledger-row');
  if (rowEl) {
    openDetailModal(Number(rowEl.dataset.index), rowEl);
  }
});

studentTableBody.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && e.target.classList.contains('ledger-row')) {
    e.preventDefault();
    openDetailModal(Number(e.target.dataset.index), e.target);
  }
});

/* ==========================================================================
   5. SPATIAL CONTINUITY DETAIL & EDIT MODAL (FLIP EXPANSION)
   ========================================================================== */
function openDetailModal(index, sourceEl = null) {
  const student = students[index];
  if (!student) return;

  lastFocusedElement = document.activeElement;
  editIndexInput.value = String(index);
  editNamaInput.value = student.nama;
  editKelasInput.value = student.kelas;
  editAbsenInput.value = student.absen || '';
  editCatatanInput.value = student.catatan || '';
  clearFieldError(editNamaInput, editNamaError);

  activeOriginRect = sourceEl ? sourceEl.getBoundingClientRect() : null;
  detailModal.classList.add('is-open');

  // Shared-element FLIP transition from the clicked row into the modal card
  if (activeOriginRect && !prefersReducedMotion()) {
    const targetRect = detailModalCard.getBoundingClientRect();
    const dx = activeOriginRect.left + activeOriginRect.width / 2 - (targetRect.left + targetRect.width / 2);
    const dy = activeOriginRect.top + activeOriginRect.height / 2 - (targetRect.top + targetRect.height / 2);
    const scaleX = Math.max(0.35, activeOriginRect.width / targetRect.width);
    const scaleY = Math.max(0.18, activeOriginRect.height / targetRect.height);

    detailModalCard.style.transition = 'none';
    detailModalCard.style.transform = `translate(${dx}px, ${dy}px) scale(${scaleX}, ${scaleY})`;
    detailModalCard.style.opacity = '0.4';

    requestAnimationFrame(() => {
      detailModalCard.style.transition = '';
      detailModalCard.style.transform = 'translate(0, 0) scale(1, 1)';
      detailModalCard.style.opacity = '1';
    });
  }

  setTimeout(() => editNamaInput.focus(), 40);
}

function closeDetailModal() {
  if (!detailModal.classList.contains('is-open')) return;

  if (activeOriginRect && !prefersReducedMotion()) {
    const targetRect = detailModalCard.getBoundingClientRect();
    const dx = activeOriginRect.left + activeOriginRect.width / 2 - (targetRect.left + targetRect.width / 2);
    const dy = activeOriginRect.top + activeOriginRect.height / 2 - (targetRect.top + targetRect.height / 2);
    detailModalCard.style.transform = `translate(${dx}px, ${dy}px) scale(0.88, 0.45)`;
    detailModalCard.style.opacity = '0';
  }

  detailModal.classList.remove('is-open');
  setTimeout(() => {
    detailModalCard.style.transform = '';
    detailModalCard.style.opacity = '';
    if (lastFocusedElement) lastFocusedElement.focus();
  }, prefersReducedMotion() ? 0 : 220);
}

editStudentForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const idx = Number(editIndexInput.value);
  if (!validateNameField(editNamaInput, editNamaError, idx)) {
    editNamaInput.focus();
    return;
  }

  students[idx] = {
    ...students[idx],
    nama: editNamaInput.value.trim(),
    kelas: editKelasInput.value.trim().toUpperCase() || DEFAULT_CLASS,
    absen: editAbsenInput.value ? Number(editAbsenInput.value) : null,
    catatan: editCatatanInput.value.trim(),
    updatedAt: new Date().toISOString()
  };

  saveStudentsToStorage();
  renderTable();
  closeDetailModal();
  notify(`Perubahan untuk ${students[idx].nama} disimpan`);
});

closeDetailBtn.addEventListener('click', closeDetailModal);
cancelDetailBtn.addEventListener('click', closeDetailModal);
detailModal.addEventListener('click', (e) => {
  if (e.target === detailModal) closeDetailModal();
});

/* ==========================================================================
   6. STORAGE UTILITIES (SAMPLE DATA, EXPORT & IMPORT JSON)
   ========================================================================== */
function seedSampleData() {
  const samples = [
    { nama: 'Arif Budiman Santoso', kelas: 'XI TOI A', absen: 1, catatan: 'Panel PLC & HMI' },
    { nama: 'Nadia Putri Maharani', kelas: 'XI TOI A', absen: 14, catatan: 'Sensor & Pneumatik' },
    { nama: 'Dimas Arya Nugraha', kelas: 'XI TOI A', absen: 27, catatan: 'Instalasi Motor 3 Fasa' }
  ];

  samples.forEach((sample) => {
    const exists = students.some((s) => s.nama.toLowerCase() === sample.nama.toLowerCase());
    if (!exists) {
      students.push({ ...sample, updatedAt: new Date().toISOString() });
    }
  });

  saveStudentsToStorage();
  renderTable();
  notify('Contoh data siswa XI TOI A berhasil ditambahkan');
}

function exportJsonBackup() {
  if (students.length === 0) {
    notify('Tidak ada data untuk diekspor');
    return;
  }
  const blob = new Blob([JSON.stringify(students, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `xi-toi-a-ledger-${new Date().toISOString().slice(0, 10)}.json`;
  link.click();
  URL.revokeObjectURL(url);
  notify('File cadangan JSON berhasil diunduh');
}

seedSampleBtn.addEventListener('click', seedSampleData);
exportJsonBtn.addEventListener('click', exportJsonBackup);
importJsonBtn.addEventListener('click', () => importFileInput.click());

importFileInput.addEventListener('change', (e) => {
  const file = e.target.files?.[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = () => {
    try {
      const imported = JSON.parse(String(reader.result));
      if (!Array.isArray(imported)) throw new Error('Format JSON harus berupa array');
      const validRows = imported
        .filter((item) => item && typeof item.nama === 'string' && item.nama.trim())
        .map((item) => ({
          nama: item.nama.trim(),
          kelas: (item.kelas || DEFAULT_CLASS).trim().toUpperCase(),
          absen: item.absen ? Number(item.absen) : null,
          catatan: item.catatan ? String(item.catatan).trim() : '',
          updatedAt: new Date().toISOString()
        }));

      students = validRows;
      saveStudentsToStorage();
      renderTable();
      notify(`${validRows.length} entri berhasil dimuat ke LocalStorage`);
    } catch (err) {
      notify('Gagal mengimpor: format file JSON tidak valid');
    } finally {
      importFileInput.value = '';
    }
  };
  reader.readAsText(file);
});

/* ==========================================================================
   7. KEYBOARD-FIRST COMMAND PALETTE (CTRL+K / CMD+K)
   ========================================================================== */
function getCommandItems(query = '') {
  const q = query.trim().toLowerCase();
  const baseCommands = [
    {
      id: 'new-entry',
      label: 'Tambah Siswa Baru (Fokus Form Input)',
      group: 'Navigasi',
      run: () => namaInput.focus()
    },
    {
      id: 'focus-search',
      label: 'Cari di Daftar Siswa XI TOI A',
      group: 'Navigasi',
      run: () => searchInput.focus()
    },
    {
      id: 'toggle-theme',
      label: 'Ganti Tema Tampilan (Gelap / Terang)',
      group: 'Tampilan',
      run: () => themeToggleBtn.click()
    },
    {
      id: 'seed-data',
      label: 'Muat Contoh Data Siswa XI TOI A',
      group: 'LocalStorage',
      run: () => seedSampleData()
    },
    {
      id: 'export-json',
      label: 'Ekspor Cadangan Data (.JSON)',
      group: 'LocalStorage',
      run: () => exportJsonBackup()
    }
  ];

  const studentCommands = students.map((s, idx) => ({
    id: `student-${idx}`,
    label: `${s.nama} — ${s.kelas}`,
    group: 'Inspeksi Siswa',
    run: () => openDetailModal(idx)
  }));

  const combined = [...baseCommands, ...studentCommands];
  if (!q) return combined;
  return combined.filter(
    (item) =>
      item.label.toLowerCase().includes(q) || item.group.toLowerCase().includes(q)
  );
}

function renderCommandList() {
  currentCmdItems = getCommandItems(cmdSearchInput.value);
  cmdSelectedIndex = 0;

  if (currentCmdItems.length === 0) {
    cmdList.innerHTML = `<li class="palette-item">Tidak ada aksi yang cocok.</li>`;
    return;
  }

  cmdList.innerHTML = currentCmdItems
    .map(
      (item, idx) => `
      <li
        class="palette-item ${idx === cmdSelectedIndex ? 'is-active' : ''}"
        role="option"
        aria-selected="${idx === cmdSelectedIndex}"
        data-cmd-idx="${idx}"
      >
        <span>${escapeHtml(item.label)}</span>
        <span class="palette-item__group">${escapeHtml(item.group)}</span>
      </li>
    `
    )
    .join('');
}

function openCommandPalette() {
  lastFocusedElement = document.activeElement;
  cmdSearchInput.value = '';
  renderCommandList();
  cmdModal.classList.add('is-open');
  setTimeout(() => cmdSearchInput.focus(), 20);
}

function closeCommandPalette() {
  if (!cmdModal.classList.contains('is-open')) return;
  cmdModal.classList.remove('is-open');
  if (lastFocusedElement) lastFocusedElement.focus();
}

openCmdBtn.addEventListener('click', openCommandPalette);
cmdModal.addEventListener('click', (e) => {
  if (e.target === cmdModal) closeCommandPalette();
});

cmdSearchInput.addEventListener('input', renderCommandList);

cmdSearchInput.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowDown') {
    e.preventDefault();
    if (currentCmdItems.length > 0) {
      cmdSelectedIndex = (cmdSelectedIndex + 1) % currentCmdItems.length;
      updateActiveCmdVisual();
    }
  } else if (e.key === 'ArrowUp') {
    e.preventDefault();
    if (currentCmdItems.length > 0) {
      cmdSelectedIndex = (cmdSelectedIndex - 1 + currentCmdItems.length) % currentCmdItems.length;
      updateActiveCmdVisual();
    }
  } else if (e.key === 'Enter') {
    e.preventDefault();
    const chosen = currentCmdItems[cmdSelectedIndex];
    if (chosen) {
      closeCommandPalette();
      chosen.run();
    }
  }
});

function updateActiveCmdVisual() {
  const items = cmdList.querySelectorAll('.palette-item');
  items.forEach((el, idx) => {
    const active = idx === cmdSelectedIndex;
    el.classList.toggle('is-active', active);
    el.setAttribute('aria-selected', String(active));
    if (active) el.scrollIntoView({ block: 'nearest' });
  });
}

cmdList.addEventListener('click', (e) => {
  const itemEl = e.target.closest('[data-cmd-idx]');
  if (!itemEl) return;
  const chosen = currentCmdItems[Number(itemEl.dataset.cmdIdx)];
  if (chosen) {
    closeCommandPalette();
    chosen.run();
  }
});

// Global Keyboard Shortcuts (Ctrl+K / Cmd+K & Escape)
document.addEventListener('keydown', (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    if (cmdModal.classList.contains('is-open')) {
      closeCommandPalette();
    } else {
      closeDetailModal();
      openCommandPalette();
    }
  } else if (e.key === 'Escape') {
    closeCommandPalette();
    closeDetailModal();
  }
});

/* ==========================================================================
   8. INITIALIZATION WITH SKELETON TRANSITION
   ========================================================================== */
document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  renderSkeletonRows(4);

  const bootDelay = prefersReducedMotion() ? 0 : 280;
  setTimeout(() => {
    renderTable();
  }, bootDelay);
});
