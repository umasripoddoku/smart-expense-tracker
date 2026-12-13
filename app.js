// State & Storage
let transactions = JSON.parse(localStorage.getItem('voice_tracker_data')) || [];
let currentFolder = 'outgoing';
let editingId = null;

const now = new Date();
const monthSelect = document.getElementById('monthSelect');
const yearSelect = document.getElementById('yearSelect');
const transactionList = document.getElementById('transactionList');
const emptyMsg = document.getElementById('emptyMsg');
const voiceStatus = document.getElementById('voiceStatus');
const micBtn = document.getElementById('micBtn');
const manualInput = document.getElementById('manualInput');
const addBtn = document.getElementById('addBtn');

// Populate Years (2025 to 2030)
const currentYear = now.getFullYear();
for (let y = 2025; y <= 2030; y++) {
  const opt = document.createElement('option');
  opt.value = y;
  opt.textContent = y;
  if (y === currentYear) opt.selected = true;
  yearSelect.appendChild(opt);
}
monthSelect.value = now.getMonth().toString();

// Format Date & Time (DD/MM/YYYY HH:MM)
function formatDateTime(dateObj) {
  const dd = String(dateObj.getDate()).padStart(2, '0');
  const mm = String(dateObj.getMonth() + 1).padStart(2, '0');
  const yyyy = dateObj.getFullYear();
  const hh = String(dateObj.getHours()).padStart(2, '0');
  const min = String(dateObj.getMinutes()).padStart(2, '0');
  return `${dd}/${mm}/${yyyy} ${hh}:${min}`;
}

// Smart Parser: Extracts Amount and Item Name (Telugu & English)
function parseSpeechText(rawText) {
  const numberMatch = rawText.match(/(\d+(\.\d+)?)/);
  if (!numberMatch) return null;

  const amount = parseFloat(numberMatch[0]);
  let name = rawText
    .replace(numberMatch[0], '')
    .replace(/\b(for|rs|rupees|rupee|spent|received|from|to)\b/gi, '')
    .replace(/(రూపాయలు|ఖర్చు|వచ్చాయి|ఇచ్చారు|కోసం|కి)/g, '')
    .trim();

  if (!name) name = 'General';
  return { name, amount };
}

// Add Transaction
function addTransaction(rawText) {
  const parsed = parseSpeechText(rawText);
  if (!parsed) {
    voiceStatus.textContent = '❌ అమౌంట్ వినిపించలేదు! మళ్ళీ చెప్పండి (ఉదా: biryani 100)';
    return;
  }

  const entryDate = new Date();
  const newTx = {
    id: Date.now(),
    folder: currentFolder,
    name: parsed.name,
    amount: parsed.amount,
    dateStr: formatDateTime(entryDate),
    month: entryDate.getMonth(),
    year: entryDate.getFullYear()
  };

  transactions.unshift(newTx);
  saveAndRender();
  voiceStatus.textContent = `✅ Saved: ${parsed.name} - ₹${parsed.amount}`;
}

function saveAndRender() {
  localStorage.setItem('voice_tracker_data', JSON.stringify(transactions));
  renderUI();
}

// Render List & Auto-Calculator
function renderUI() {
  const selectedYear = parseInt(yearSelect.value);
  const selectedMonth = monthSelect.value;

  const yearTx = transactions.filter(t => t.year === selectedYear);

  // Calculate Totals
  const filteredForTotals = selectedMonth === 'all'
    ? yearTx
    : yearTx.filter(t => t.month === parseInt(selectedMonth));

  const incomingSum = filteredForTotals
    .filter(t => t.folder === 'incoming')
    .reduce((sum, t) => sum + t.amount, 0);

  const outgoingSum = filteredForTotals
    .filter(t => t.folder === 'outgoing')
    .reduce((sum, t) => sum + t.amount, 0);

  document.getElementById('totalIncoming').textContent = `₹${incomingSum}`;
  document.getElementById('totalOutgoing').textContent = `₹${outgoingSum}`;
  document.getElementById('totalBalance').textContent = `₹${incomingSum - outgoingSum}`;

  transactionList.innerHTML = '';

  // Yearly Month-by-Month Summary View
  if (selectedMonth === 'all') {
    document.getElementById('folderTabs').style.display = 'none';
    document.getElementById('listHeader').innerHTML = `<span>Month (${selectedYear})</span><span>In / Out</span>`;
    const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    
    let hasAny = false;
    monthNames.forEach((mName, idx) => {
      const mTx = yearTx.filter(t => t.month === idx);
      if (mTx.length > 0) {
        hasAny = true;
        const mIn = mTx.filter(t => t.folder === 'incoming').reduce((s, t) => s + t.amount, 0);
        const mOut = mTx.filter(t => t.folder === 'outgoing').reduce((s, t) => s + t.amount, 0);
        const li = document.createElement('li');
        li.className = 'tx-item';
        li.innerHTML = `
          <div class="tx-left">${mName}</div>
          <div class="tx-right">
            <span style="color:#4ade80">In: ₹${mIn}</span> | <span style="color:#f87171">Out: ₹${mOut}</span>
          </div>`;
        transactionList.appendChild(li);
      }
    });
    emptyMsg.style.display = hasAny ? 'none' : 'block';
    return;
  }

  // Normal Monthly Folder View
  document.getElementById('folderTabs').style.display = 'flex';
  document.getElementById('listHeader').innerHTML = `<span>Item - Amount</span><span>Date & Time</span>`;

  const displayTx = filteredForTotals.filter(t => t.folder === currentFolder);
  emptyMsg.style.display = displayTx.length ? 'none' : 'block';

  displayTx.forEach(tx => {
    const li = document.createElement('li');
    li.className = 'tx-item';
    li.innerHTML = `
      <div class="tx-left">
        ${tx.name} - <span class="tx-amount">₹${tx.amount}</span>
      </div>
      <div class="tx-right">
        <div>${tx.dateStr}</div>
        <div class="tx-actions">
          <button onclick="openEdit(${tx.id})">Edit</button>
          <button onclick="deleteTx(${tx.id})">Del</button>
        </div>
      </div>
    `;
    transactionList.appendChild(li);
  });
}

// Folder Tab Switching
document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentFolder = btn.dataset.folder;
    renderUI();
  });
});

monthSelect.addEventListener('change', renderUI);
yearSelect.addEventListener('change', renderUI);

// Manual Add
addBtn.addEventListener('click', () => {
  if (manualInput.value.trim()) {
    addTransaction(manualInput.value.trim());
    manualInput.value = '';
  }
});
manualInput.addEventListener('keypress', e => {
  if (e.key === 'Enter') addBtn.click();
});

// Edit & Delete Functions
window.deleteTx = function(id) {
  transactions = transactions.filter(t => t.id !== id);
  saveAndRender();
};

window.openEdit = function(id) {
  const tx = transactions.find(t => t.id === id);
  if (!tx) return;
  editingId = id;
  document.getElementById('editName').value = tx.name;
  document.getElementById('editAmount').value = tx.amount;
  document.getElementById('editModal').classList.remove('hidden');
};

document.getElementById('cancelEdit').addEventListener('click', () => {
  document.getElementById('editModal').classList.add('hidden');
});

document.getElementById('saveEdit').addEventListener('click', () => {
  const newName = document.getElementById('editName').value.trim();
  const newAmt = parseFloat(document.getElementById('editAmount').value);
  if (newName && !isNaN(newAmt)) {
    const tx = transactions.find(t => t.id === editingId);
    if (tx) {
      tx.name = newName;
      tx.amount = newAmt;
      saveAndRender();
    }
  }
  document.getElementById('editModal').classList.add('hidden');
});

// Voice Recognition (Seamless Telugu + English)
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
if (SpeechRecognition) {
  const recognition = new SpeechRecognition();
  recognition.lang = 'te-IN'; // Understands both Telugu and Indian English words
  recognition.interimResults = false;

  micBtn.addEventListener('click', () => {
    recognition.start();
    micBtn.classList.add('listening');
    voiceStatus.textContent = '🎙️ వింటున్నాను... మాట్లాడండి...';
  });

  recognition.onresult = (event) => {
    const transcript = event.results[0][0].transcript;
    addTransaction(transcript);
  };

  recognition.onerror = () => {
    voiceStatus.textContent = '⚠️ వాయిస్ వినిపించలేదు. మళ్ళీ ప్రయత్నించండి లేదా టైప్ చేయండి.';
  };

  recognition.onend = () => {
    micBtn.classList.remove('listening');
  };
} else {
  voiceStatus.textContent = '⚠️ ఈ బ్రౌజర్‌లో వాయిస్ సపోర్ట్ లేదు. కింద టైప్ చేయండి.';
}

renderUI();
// Register Offline Service Worker
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js');
}