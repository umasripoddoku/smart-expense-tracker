let transactions = JSON.parse(localStorage.getItem('voice_tracker_data')) || [];
let currentFolder = 'outgoing', editingId = null, searchQuery = '', isSelectMode = false, pressTimer = null;
let selectedIds = new Set();

const now = new Date();
const monthSelect = document.getElementById('monthSelect'), yearSelect = document.getElementById('yearSelect');
const transactionList = document.getElementById('transactionList'), emptyMsg = document.getElementById('emptyMsg');
const voiceStatus = document.getElementById('voiceStatus'), micBtn = document.getElementById('micBtn');
const manualInput = document.getElementById('manualInput'), addBtn = document.getElementById('addBtn');
const searchContainer = document.getElementById('searchContainer'), searchInput = document.getElementById('searchInput');
const clearSearchBtn = document.getElementById('clearSearchBtn'), searchTotalBtn = document.getElementById('searchTotalBtn');
const searchTotalResult = document.getElementById('searchTotalResult'), selectBar = document.getElementById('selectBar');
const selectedCountText = document.getElementById('selectedCountText'), selectedTotalResult = document.getElementById('selectedTotalResult');
const calcSelectedBtn = document.getElementById('calcSelectedBtn'), cancelSelectBtn = document.getElementById('cancelSelectBtn');

for (let y = 2025; y <= 2030; y++) {
  const opt = document.createElement('option');
  opt.value = y; opt.textContent = y;
  if (y === now.getFullYear()) opt.selected = true;
  yearSelect.appendChild(opt);
}
monthSelect.value = now.getMonth().toString();

function formatDateTime(d) {
  const p = n => String(n).padStart(2, '0');
  return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

function parseSpeechText(rawText) {
  const num = rawText.match(/(\d+(\.\d+)?)/);
  if (!num) return null;
  let name = rawText.replace(num[0], '').replace(/\b(for|rs|rupees|rupee|spent|received|from|to)\b/gi, '').replace(/(రూపాయలు|ఖర్చు|వచ్చాయి|ఇచ్చారు|కోసం|కి)/g, '').trim();
  return { name: name || 'General', amount: parseFloat(num[0]) };
}

function addTransaction(rawText) {
  const parsed = parseSpeechText(rawText);
  if (!parsed) { voiceStatus.textContent = '❌ అమౌంట్ వినిపించలేదు! మళ్ళీ చెప్పండి (ఉదా: biryani 100)'; return; }
  const d = new Date();
  transactions.unshift({ id: Date.now(), folder: currentFolder, name: parsed.name, amount: parsed.amount, dateStr: formatDateTime(d), month: d.getMonth(), year: d.getFullYear() });
  saveAndRender();
  voiceStatus.textContent = `✅ Saved: ${parsed.name} - ₹${parsed.amount}`;
}

function saveAndRender() {
  localStorage.setItem('voice_tracker_data', JSON.stringify(transactions));
  renderUI();
}

function getCurrentDisplayList() {
  if (monthSelect.value === 'all') return [];
  return transactions.filter(t => t.year === parseInt(yearSelect.value) && t.month === parseInt(monthSelect.value) && t.folder === currentFolder && t.name.toLowerCase().includes(searchQuery.toLowerCase()));
}

function renderUI() {
  const selYear = parseInt(yearSelect.value), selMonth = monthSelect.value;
  const yearTx = transactions.filter(t => t.year === selYear);
  const filtered = selMonth === 'all' ? yearTx : yearTx.filter(t => t.month === parseInt(selMonth));
  const inSum = filtered.filter(t => t.folder === 'incoming').reduce((s, t) => s + t.amount, 0);
  const outSum = filtered.filter(t => t.folder === 'outgoing').reduce((s, t) => s + t.amount, 0);

  document.getElementById('totalIncoming').textContent = `₹${inSum}`;
  document.getElementById('totalOutgoing').textContent = `₹${outSum}`;
  document.getElementById('totalBalance').textContent = `₹${inSum - outSum}`;
  transactionList.innerHTML = '';

  if (selMonth === 'all') {
    document.getElementById('folderTabs').style.display = 'none';
    if (searchContainer) searchContainer.classList.add('hidden');
    exitSelectMode(false);
    document.getElementById('listHeader').innerHTML = `<span>Month (${selYear})</span><span>In / Out</span>`;
    const mNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    let hasAny = false;
    mNames.forEach((mName, idx) => {
      const mTx = yearTx.filter(t => t.month === idx);
      if (mTx.length > 0) {
        hasAny = true;
        const mIn = mTx.filter(t => t.folder === 'incoming').reduce((s, t) => s + t.amount, 0);
        const mOut = mTx.filter(t => t.folder === 'outgoing').reduce((s, t) => s + t.amount, 0);
        const li = document.createElement('li'); li.className = 'tx-item';
        li.innerHTML = `<div class="tx-left">${mName}</div><div class="tx-right"><span style="color:#4ade80">In: ₹${mIn}</span> | <span style="color:#f87171">Out: ₹${mOut}</span></div>`;
        transactionList.appendChild(li);
      }
    });
    emptyMsg.style.display = hasAny ? 'none' : 'block';
    return;
  }

  document.getElementById('folderTabs').style.display = 'flex';
  if (searchContainer) searchContainer.classList.remove('hidden');
  document.getElementById('listHeader').innerHTML = `<span>Item - Amount</span><span>Date & Time</span>`;

  const displayTx = getCurrentDisplayList();
  emptyMsg.style.display = displayTx.length ? 'none' : 'block';

  displayTx.forEach(tx => {
    const li = document.createElement('li');
    const isSel = selectedIds.has(tx.id);
    li.className = `tx-item ${isSel ? 'selected' : ''}`;
    const checkIcon = isSelectMode ? (isSel ? '☑️ ' : '⬜ ') : '';
    li.innerHTML = `<div class="tx-left"><span>${checkIcon}${tx.name} - <span class="tx-amount">₹${tx.amount}</span></span></div><div class="tx-right"><div>${tx.dateStr}</div><div class="tx-actions"><button onclick="event.stopPropagation(); openEdit(${tx.id})">Edit</button><button onclick="event.stopPropagation(); deleteTx(${tx.id})">Del</button></div></div>`;

    const startPress = e => { if (e.target.tagName !== 'BUTTON') pressTimer = setTimeout(() => { if (!isSelectMode) { isSelectMode = true; toggleSelectItem(tx.id); } }, 500); };
    const cancelPress = () => clearTimeout(pressTimer);
    li.addEventListener('mousedown', startPress); li.addEventListener('touchstart', startPress, { passive: true });
    li.addEventListener('mouseup', cancelPress); li.addEventListener('mouseleave', cancelPress);
    li.addEventListener('touchend', cancelPress); li.addEventListener('touchmove', cancelPress);
    li.addEventListener('click', e => { if (e.target.tagName !== 'BUTTON' && isSelectMode) toggleSelectItem(tx.id); });
    transactionList.appendChild(li);
  });
}

if (searchInput) {
  searchInput.addEventListener('input', e => { searchQuery = e.target.value.trim(); clearSearchBtn.classList.toggle('hidden', !searchQuery); searchTotalResult.classList.add('hidden'); renderUI(); });
  searchInput.addEventListener('keypress', e => { if (e.key === 'Enter') searchTotalBtn.click(); });
}
if (clearSearchBtn) clearSearchBtn.addEventListener('click', () => { searchInput.value = ''; searchQuery = ''; clearSearchBtn.classList.add('hidden'); searchTotalResult.classList.add('hidden'); renderUI(); });
if (searchTotalBtn) searchTotalBtn.addEventListener('click', () => { const sum = getCurrentDisplayList().reduce((a, i) => a + i.amount, 0); searchTotalResult.textContent = `Total: ₹${sum}`; searchTotalResult.classList.remove('hidden'); });

function toggleSelectItem(id) {
  selectedIds.has(id) ? selectedIds.delete(id) : selectedIds.add(id);
  if (selectedIds.size === 0) exitSelectMode(true);
  else { selectBar.classList.remove('hidden'); selectedCountText.textContent = `Selected: ${selectedIds.size}`; selectedTotalResult.classList.add('hidden'); renderUI(); }
}
if (calcSelectedBtn) calcSelectedBtn.addEventListener('click', () => { let sum = 0; transactions.forEach(tx => { if (selectedIds.has(tx.id)) sum += tx.amount; }); selectedTotalResult.textContent = `Total: ₹${sum}`; selectedTotalResult.classList.remove('hidden'); });
function exitSelectMode(shouldRender = true) { isSelectMode = false; selectedIds.clear(); if (selectBar) selectBar.classList.add('hidden'); if (selectedTotalResult) selectedTotalResult.classList.add('hidden'); if (shouldRender) renderUI(); }
if (cancelSelectBtn) cancelSelectBtn.addEventListener('click', () => exitSelectMode(true));

document.querySelectorAll('.tab-btn').forEach(btn => btn.addEventListener('click', () => { document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active')); btn.classList.add('active'); currentFolder = btn.dataset.folder; searchTotalResult.classList.add('hidden'); exitSelectMode(false); renderUI(); }));
monthSelect.addEventListener('change', () => { searchTotalResult.classList.add('hidden'); exitSelectMode(false); renderUI(); });
yearSelect.addEventListener('change', () => { searchTotalResult.classList.add('hidden'); exitSelectMode(false); renderUI(); });

addBtn.addEventListener('click', () => { if (manualInput.value.trim()) { addTransaction(manualInput.value.trim()); manualInput.value = ''; } });
manualInput.addEventListener('keypress', e => { if (e.key === 'Enter') addBtn.click(); });

window.deleteTx = id => { transactions = transactions.filter(t => t.id !== id); selectedIds.delete(id); saveAndRender(); };
window.openEdit = id => { const tx = transactions.find(t => t.id === id); if (!tx) return; editingId = id; document.getElementById('editName').value = tx.name; document.getElementById('editAmount').value = tx.amount; document.getElementById('editModal').classList.remove('hidden'); };
document.getElementById('cancelEdit').addEventListener('click', () => document.getElementById('editModal').classList.add('hidden'));
document.getElementById('saveEdit').addEventListener('click', () => { const n = document.getElementById('editName').value.trim(), a = parseFloat(document.getElementById('editAmount').value); if (n && !isNaN(a)) { const tx = transactions.find(t => t.id === editingId); if (tx) { tx.name = n; tx.amount = a; saveAndRender(); } } document.getElementById('editModal').classList.add('hidden'); });
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
if (SpeechRecognition) {
const recognition = new SpeechRecognition();
recognition.lang = 'te-IN'; recognition.interimResults = false;
micBtn.addEventListener('click', () => { recognition.start(); micBtn.classList.add('listening'); voiceStatus.textContent = '🎙️ వింటున్నాను... మాట్లాడండి...'; });
recognition.onresult = event => addTransaction(event.results[0][0].transcript);
recognition.onerror = () => { voiceStatus.textContent = '⚠️ వాయిస్ వినిపించలేదు. మళ్ళీ ప్రయత్నించండి లేదా టైప్ చేయండి.'; };
recognition.onend = () => micBtn.classList.remove('listening');
} else { voiceStatus.textContent = '⚠️ ఈ బ్రౌజర్‌లో వాయిస్ సపోర్ట్ లేదు. కింద టైప్ చేయండి.'; }
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js');
renderUI();