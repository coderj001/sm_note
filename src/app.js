import { marked } from 'https://cdn.jsdelivr.net/npm/marked@15.0.7/lib/marked.esm.js';
import DOMPurify from 'https://cdn.jsdelivr.net/npm/dompurify@3.2.5/dist/purify.es.mjs';
import { sha256hex } from './hash.js';
import { toBase64url } from './encoding.js';
import { addNote, getNoteList, deleteNote } from './storage.js';
import { parseFragment, buildFragmentUrl } from './router.js';

// ── DOM references ──────────────────────────────────────────────────────────
const editorSection  = document.getElementById('editor-section');
const viewSection    = document.getElementById('view-section');
const listSection    = document.getElementById('list-section');
const textarea       = document.getElementById('note-textarea');
const previewPane    = document.getElementById('preview-pane');
const editorPanes    = document.getElementById('editor-panes');
const saveBtn        = document.getElementById('save-btn');
const errorMsg       = document.getElementById('error-msg');
const charCounter    = document.getElementById('char-counter');
const renderedContent = document.getElementById('rendered-content');
const copyUrlBtn     = document.getElementById('copy-url-btn');
const backBtn        = document.getElementById('back-btn');
const newNoteBtn     = document.getElementById('new-note-btn');
const myNotesBtn     = document.getElementById('my-notes-btn');
const notesList      = document.getElementById('notes-list');
const emptyState     = document.getElementById('empty-state');
const loadingOverlay = document.getElementById('loading-overlay');
const modeBtns       = document.querySelectorAll('.mode-btn');

const MAX_CHARS = 10_000;

// ── Section visibility ───────────────────────────────────────────────────────
function showSection(which) {
  editorSection.style.display = which === 'editor' ? 'block' : 'none';
  viewSection.style.display   = which === 'view'   ? 'block' : 'none';
  listSection.style.display   = which === 'list'   ? 'block' : 'none';
}

// ── Markdown rendering ───────────────────────────────────────────────────────
function renderMarkdown(content) {
  // Normalize headings: insert space after # when immediately followed by text (e.g. #Header → # Header)
  const normalized = content.replace(/^(#{1,6})([^ #\n])/gm, '$1 $2');
  return DOMPurify.sanitize(marked.parse(normalized));
}

// ── Editor mode toggle ───────────────────────────────────────────────────────
let currentMode = 'edit';

function setMode(mode) {
  currentMode = mode;
  editorPanes.className = `editor-panes mode-${mode}`;
  modeBtns.forEach(btn => {
    btn.classList.toggle('active', btn.dataset.mode === mode);
  });
  if (mode === 'split' || mode === 'preview') {
    previewPane.innerHTML = renderMarkdown(textarea.value);
  }
}

modeBtns.forEach(btn => {
  btn.addEventListener('click', () => setMode(btn.dataset.mode));
});

// Live preview update while typing
textarea.addEventListener('input', () => {
  updateCharCounter();
  if (currentMode === 'split' || currentMode === 'preview') {
    previewPane.innerHTML = renderMarkdown(textarea.value);
  }
});

// ── Character counter ────────────────────────────────────────────────────────
function updateCharCounter() {
  const len = textarea.value.length;
  charCounter.textContent = `${len.toLocaleString()} / 10,000`;
  charCounter.classList.toggle('warning', len > MAX_CHARS);
}

// ── Error display ─────────────────────────────────────────────────────────────
function showError(msg) { errorMsg.textContent = msg; }
function clearError()   { errorMsg.textContent = ''; }

// ── Note creation ────────────────────────────────────────────────────────────
saveBtn.addEventListener('click', async () => {
  clearError();
  const content = textarea.value;

  if (!content.trim()) {
    showError('Content cannot be empty.');
    return;
  }
  if (content.length > MAX_CHARS) {
    showError(`Note exceeds the ${MAX_CHARS.toLocaleString()}-character limit.`);
    return;
  }

  const fragment = toBase64url(content);
  const hash     = await sha256hex(content);
  const url      = buildFragmentUrl(content);

  addNote(localStorage, {
    hash,
    preview: content.slice(0, 100),
    url,
    created_at: Date.now(),
  });

  window.location.hash = fragment;
});

// ── Note view rendering ──────────────────────────────────────────────────────
function routeByFragment() {
  const fragment = window.location.hash.slice(1);

  if (!fragment) {
    loadingOverlay.classList.add('hidden');
    showSection('editor');
    return;
  }

  const content = parseFragment(fragment);
  showSection('view');

  if (content === null) {
    renderedContent.innerHTML = '';
    const errDiv = document.createElement('div');
    errDiv.className = 'error-view';
    errDiv.textContent = 'Invalid or empty note.';
    renderedContent.appendChild(errDiv);
  } else {
    renderedContent.innerHTML = renderMarkdown(content);
  }

  loadingOverlay.classList.add('hidden');
}

// ── Copy URL ──────────────────────────────────────────────────────────────────
copyUrlBtn.addEventListener('click', () => {
  navigator.clipboard.writeText(window.location.href).then(() => {
    copyUrlBtn.textContent = 'Copied!';
    setTimeout(() => { copyUrlBtn.textContent = 'Copy URL'; }, 2000);
  });
});

// ── Navigation ────────────────────────────────────────────────────────────────
backBtn.addEventListener('click', () => {
  window.location.hash = '';
  showSection('editor');
});

newNoteBtn.addEventListener('click', () => {
  window.location.hash = '';
  showSection('editor');
});

myNotesBtn.addEventListener('click', () => {
  showSection('list');
  renderNoteList();
});

// ── Notes list ────────────────────────────────────────────────────────────────
function renderNoteList() {
  const list = getNoteList(localStorage);
  notesList.innerHTML = '';

  if (list.length === 0) {
    emptyState.style.display = '';
    return;
  }

  emptyState.style.display = 'none';
  list.forEach(entry => {
    const li = document.createElement('li');

    const preview = document.createElement('span');
    preview.className = 'preview-text';
    preview.textContent = entry.preview || '(no preview)';

    const link = document.createElement('a');
    link.href = entry.url;
    link.textContent = 'View';

    const delBtn = document.createElement('button');
    delBtn.className = 'delete-btn';
    delBtn.textContent = 'Delete';
    delBtn.dataset.hash = entry.hash;

    li.append(preview, link, delBtn);
    notesList.appendChild(li);
  });
}

notesList.addEventListener('click', e => {
  const btn = e.target.closest('.delete-btn');
  if (!btn) return;
  deleteNote(localStorage, btn.dataset.hash);
  renderNoteList();
});

// ── Theme toggle ──────────────────────────────────────────────────────────────
document.getElementById('theme-toggle').addEventListener('click', () => {
  const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  localStorage.setItem('sm-note-theme', next);
});

// ── Init ───────────────────────────────────────────────────────────────────────
window.addEventListener('hashchange', routeByFragment);

document.addEventListener('DOMContentLoaded', () => {
  updateCharCounter();
  routeByFragment();
});
