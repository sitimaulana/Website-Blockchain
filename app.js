// ================== DATE & TIME ==================
function updateDateTime() {
  const days = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
  const months = [
    "Januari",
    "Februari",
    "Maret",
    "April",
    "Mei",
    "Juni",
    "Juli",
    "Agustus",
    "September",
    "Oktober",
    "November",
    "Desember",
  ];
  const now = new Date(
    new Date().toLocaleString("en-US", { timeZone: "Asia/Jakarta" })
  );
  const dayName = days[now.getDay()];
  const date = now.getDate();
  const month = months[now.getMonth()];
  const year = now.getFullYear();
  const hh = now.getHours().toString().padStart(2, "0");
  const mm = now.getMinutes().toString().padStart(2, "0");
  const ss = now.getSeconds().toString().padStart(2, "0");
  document.getElementById(
    "datetime"
  ).textContent = `${dayName}, ${date} ${month} ${year} (${hh}:${mm}:${ss} WIB)`;
}
setInterval(updateDateTime, 1000);
updateDateTime();

// ================== SHA-256 ==================
async function sha256(msg) {
  const enc = new TextEncoder();
  const buf = await crypto.subtle.digest("SHA-256", enc.encode(msg));
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

// ================== NAVIGATION ==================
function showPage(pageId) {
  document
    .querySelectorAll(".page")
    .forEach((p) => p.classList.remove("active"));
  document
    .querySelectorAll(".navbar button")
    .forEach((b) => b.classList.remove("active"));
  document.getElementById(pageId).classList.add("active");
  document
    .getElementById("tab-" + pageId.split("-")[1])
    .classList.add("active");
  
  // Update hash pada Block Page saat berpindah ke tab lain
  if (pageId === 'page-block') {
      updateBlockHash();
  }
  
  // Update tabel blockchain saat masuk ke halaman blockchain
  if (pageId === 'page-chain') {
      updateBlockchainTable();
  }
  
  // Update tabel konsensus saat masuk ke halaman konsensus
  if (pageId === 'page-consensus') {
      updateConsensusTable();
  }
}

["home", "hash", "block", "chain", "ecc", "consensus", "about"].forEach((p) => {
  const t = document.getElementById("tab-" + p);
  if (t) t.onclick = () => showPage("page-" + p);
});

// ================== HASH PAGE ==================
document.getElementById("hash-input").addEventListener("input", async (e) => {
  document.getElementById("hash-output").textContent = await sha256(
    e.target.value
  );
});

// ================== BLOCK PAGE ==================
const blockData = document.getElementById("block-data");
const blockNonce = document.getElementById("block-nonce");
const blockHash = document.getElementById("block-hash");
const blockTimestamp = document.getElementById("block-timestamp");
const speedControl = document.getElementById("speed-control");

blockNonce.addEventListener("input", (e) => {
  e.target.value = e.target.value.replace(/[^0-9]/g, "");
  updateBlockHash();
});
blockData.addEventListener("input", updateBlockHash);

async function updateBlockHash() {
  const data = blockData.value;
  const nonce = blockNonce.value || "0";
  blockHash.textContent = await sha256(data + nonce);
}

// Inisialisasi awal pada Block Page
blockNonce.value = "0";
updateBlockHash(); 

document.getElementById("btn-mine").addEventListener("click", async () => {
  const data = blockData.value;
  const speedMultiplier = parseInt(speedControl.value) || 1;
  const baseBatch = 1000;
  const batchSize = baseBatch * speedMultiplier;
  const difficulty = "0000";
  const status = document.getElementById("mining-status");
  const timestamp = new Date().toLocaleString("en-US", {
    timeZone: "Asia/Jakarta",
  });
  blockTimestamp.value = timestamp;
  blockHash.textContent = "";
  blockNonce.value = "0";
  let nonce = 0;
  if (status) status.textContent = "Mining...";
  
  async function mineStep() {
    const promises = [];
    for (let i = 0; i < batchSize; i++) {
      promises.push(sha256(data + timestamp + (nonce + i)));
    }
    const results = await Promise.all(promises);
    for (let i = 0; i < results.length; i++) {
      const h = results[i];
      if (h.startsWith(difficulty)) {
        blockNonce.value = nonce + i;
        blockHash.textContent = h;
        if (status)
          status.textContent = `Mining selesai (Nonce=${nonce + i})`;
        return;
      }
    }
    nonce += batchSize;
    blockNonce.value = nonce;
    if (status) status.textContent = `Mining... Nonce=${nonce}`;
    setTimeout(mineStep, 0);
  }
  mineStep();
});

// ================== BLOCKCHAIN PAGE ==================
const ZERO_HASH = "0".repeat(64);
let blocks = [];
const chainDiv = document.getElementById("blockchain");

function renderChain() {
  chainDiv.innerHTML = "";
  blocks.forEach((blk, i) => {
    const div = document.createElement("div");
    div.className = "blockchain-block-simple";
    div.innerHTML = `
      <h3>Block #${blk.index}</h3>
      <label>Previous Hash:</label><div class="output">${blk.previousHash}</div>
      <label>Data:</label><textarea rows="2" onchange="onChainDataChange(${i},this.value)">${blk.data}</textarea>
      <button onclick="mineChainBlock(${i})" class="btn-small mine">Mine</button>
      <div id="status-${i}" class="status"></div>
      <label>Timestamp:</label><div class="output" id="timestamp-${i}">${blk.timestamp}</div>
      <label>Nonce:</label><div class="output" id="nonce-${i}">${blk.nonce}</div>
      <label>Hash:</label><div class="output" id="hash-${i}">${blk.hash}</div>`;
    chainDiv.appendChild(div);
  });
  
  // Update tabel setelah render
  updateBlockchainTable();
}

function addChainBlock() {
  const idx = blocks.length;
  const prev = idx ? blocks[idx - 1].hash : ZERO_HASH;
  const blk = {
    index: idx,
    data: "",
    previousHash: prev,
    timestamp: "",
    nonce: 0,
    hash: "",
  };
  blocks.push(blk);
  renderChain();
}

window.onChainDataChange = function (i, val) {
  blocks[i].data = val;
  blocks[i].nonce = 0;
  blocks[i].timestamp = "";
  blocks[i].hash = "";
  for (let j = i + 1; j < blocks.length; j++) {
    blocks[j].previousHash = blocks[j - 1].hash;
    blocks[j].nonce = 0;
    blocks[j].timestamp = "";
    blocks[j].hash = "";
  }
  renderChain();
};

window.mineChainBlock = function (i) {
  const blk = blocks[i];
  const prev = blk.previousHash;
  const data = blk.data;
  const difficulty = "0000";
  const batchSize = 1000 * 50;
  blk.nonce = 0;
  blk.timestamp = new Date().toLocaleString("en-US", {
    timeZone: "Asia/Jakarta",
  });
  const t0 = performance.now();
  const status = document.getElementById(`status-${i}`);
  const ndiv = document.getElementById(`nonce-${i}`);
  const hdiv = document.getElementById(`hash-${i}`);
  const tdiv = document.getElementById(`timestamp-${i}`);
  status.textContent = "Proses mining...";
  
  async function step() {
    const promises = [];
    for (let j = 0; j < batchSize; j++)
      promises.push(sha256(prev + data + blk.timestamp + (blk.nonce + j)));
    const results = await Promise.all(promises);
    for (let j = 0; j < results.length; j++) {
      const h = results[j];
      if (h.startsWith(difficulty)) {
        blk.nonce += j;
        blk.hash = h;
        ndiv.textContent = blk.nonce;
        hdiv.textContent = h;
        tdiv.textContent = blk.timestamp;
        const dur = ((performance.now() - t0) / 1000).toFixed(3);
        status.textContent = `Mining selesai (${dur}s)`;
        updateBlockchainTable();
        return;
      }
    }
    blk.nonce += batchSize;
    ndiv.textContent = blk.nonce;
    setTimeout(step, 0);
  }
  step();
};

document.getElementById("btn-add-block").onclick = addChainBlock;

// Fungsi untuk update tabel blockchain
function updateBlockchainTable() {
  const tableBody = document.getElementById('blockchain-table-body');
  tableBody.innerHTML = '';
  
  blocks.forEach((blk, index) => {
    // Validasi blok
    let isValid = true;
    if (index > 0) {
      const previousBlock = blocks[index - 1];
      if (blk.previousHash !== previousBlock.hash || blk.hash === "") {
        isValid = false;
      }
    }
    
    // Validasi hash jika sudah ditambang
    if (blk.hash !== "" && index > 0) {
      const expectedPrev = index === 0 ? ZERO_HASH : blocks[index - 1].hash;
      if (blk.previousHash !== expectedPrev) {
        isValid = false;
      }
    }
    
    const row = document.createElement('tr');
    
    // Potong teks yang terlalu panjang
    const shortHash = blk.hash ? `${blk.hash.substring(0, 16)}...` : '';
    const shortPrevHash = blk.previousHash ? `${blk.previousHash.substring(0, 16)}...` : '';
    const shortData = blk.data ? (blk.data.length > 30 ? `${blk.data.substring(0, 30)}...` : blk.data) : '';
    
    row.innerHTML = `
      <td>${blk.index}</td>
      <td title="${blk.previousHash}">${shortPrevHash}</td>
      <td title="${blk.data}">${shortData}</td>
      <td>${blk.timestamp || '-'}</td>
      <td>${blk.nonce || '0'}</td>
      <td title="${blk.hash}">${shortHash}</td>
      <td><span class="status-cell ${isValid ? 'valid' : 'invalid'}">${isValid ? 'VALID' : 'TIDAK VALID'}</span></td>
    `;
    
    tableBody.appendChild(row);
  });
}

// Tombol verifikasi tabel
document.getElementById('btn-verify-table').addEventListener('click', () => {
  let allValid = true;
  let invalidBlocks = [];
  
  blocks.forEach((blk, index) => {
    let isValid = true;
    
    if (index > 0) {
      const previousBlock = blocks[index - 1];
      if (blk.previousHash !== previousBlock.hash) {
        isValid = false;
        allValid = false;
        invalidBlocks.push(index);
      }
    }
    
    // Validasi hash
    if (blk.hash !== "") {
      const dataToHash = blk.previousHash + blk.data + blk.timestamp + blk.nonce;
      sha256(dataToHash).then(computedHash => {
        if (computedHash !== blk.hash) {
          isValid = false;
          allValid = false;
          invalidBlocks.push(index);
        }
        updateBlockchainTable();
      });
    }
  });
  
  if (allValid) {
    alert('✅ Semua blok dalam blockchain valid!');
  } else {
    alert(`⚠️ Blockchain tidak valid! Blok yang bermasalah: ${invalidBlocks.join(', ')}`);
  }
  
  updateBlockchainTable();
});

// Tombol refresh tabel
document.getElementById('btn-refresh-table').addEventListener('click', updateBlockchainTable);

// Tambahkan blok genesis saat pertama kali
addChainBlock();

// ================== ECC DIGITAL SIGNATURE ==================
const ec = new elliptic.ec("secp256k1");
const eccPrivate = document.getElementById("ecc-private");
const eccPublic = document.getElementById("ecc-public");
const eccMessage = document.getElementById("ecc-message");
const eccSignature = document.getElementById("ecc-signature");
const eccVerifyResult = document.getElementById("ecc-verify-result");

function randomPrivateHex() {
  const arr = new Uint8Array(32);
  crypto.getRandomValues(arr);
  return Array.from(arr)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function normHex(h) {
  if (!h) return "";
  return h.toLowerCase().replace(/^0x/, "");
}

document.getElementById("btn-generate-key").onclick = () => {
  const priv = randomPrivateHex();
  const key = ec.keyFromPrivate(priv, "hex");
  const pub =
    "04" +
    key.getPublic().getX().toString("hex").padStart(64, "0") +
    key.getPublic().getY().toString("hex").padStart(64, "0");
  eccPrivate.value = priv;
  eccPublic.value = pub;
  eccSignature.value = "";
  eccVerifyResult.textContent = "";
};

document.getElementById("btn-sign").onclick = async () => {
  const msg = eccMessage.value;
  if (!msg) {
    alert("Isi pesan!");
    return;
  }
  const priv = normHex(eccPrivate.value.trim());
  if (!priv) {
    alert("Private key kosong!");
    return;
  }
  const hash = await sha256(msg);
  const sig = ec
    .keyFromPrivate(priv, "hex")
    .sign(hash, { canonical: true })
    .toDER("hex");
  eccSignature.value = sig;
  eccVerifyResult.textContent = "";
};

document.getElementById("btn-verify").onclick = async () => {
  try {
    const msg = eccMessage.value,
      sig = normHex(eccSignature.value.trim()),
      pub = normHex(eccPublic.value.trim());
    if (!msg || !sig || !pub) {
      alert("Lengkapi semua field!");
      return;
    }
    const key = ec.keyFromPublic(pub, "hex");
    const valid = key.verify(await sha256(msg), sig);
    eccVerifyResult.textContent = valid
      ? "✅ Signature VALID!"
      : "❌ Signature TIDAK valid!";
    eccVerifyResult.className = valid ? "output result-box success" : "output result-box error";
  } catch (e) {
    eccVerifyResult.textContent = "❌ Error verifikasi";
    eccVerifyResult.className = "output result-box error";
  }
};

// ================== KONSENSUS PAGE ==================
const ZERO = "0".repeat(64);
let balances = { A: 100, B: 100, C: 100 };
let txPool = [];
let chainsConsensus = { A: [], B: [], C: [] };

function updateBalancesDOM() {
  ["A", "B", "C"].forEach((u) => {
    const el = document.getElementById("saldo-" + u);
    if (el) el.textContent = balances[u];
  });
}

function parseTx(line) {
  const m = line.match(/^([A-C])\s*->\s*([A-C])\s*:\s*(\d+)$/);
  if (!m) return null;
  return { from: m[1], to: m[2], amt: parseInt(m[3]) };
}

// ======== Mining Helper ========
async function shaMine(prev, data, timestamp) {
  const diff = "000";
  const base = 1000;
  const batch = base * 50;
  return new Promise((resolve) => {
    let nonce = 0;
    async function loop() {
      const promises = [];
      for (let i = 0; i < batch; i++)
        promises.push(sha256(prev + data + timestamp + (nonce + i)));
      const results = await Promise.all(promises);
      for (let i = 0; i < results.length; i++) {
        const h = results[i];
        if (h.startsWith(diff)) {
          resolve({ nonce: nonce + i, hash: h });
          return;
        }
      }
      nonce += batch;
      setTimeout(loop, 0);
    }
    loop();
  });
}

// ======== Genesis dengan mining ========
async function createGenesisConsensus() {
  const diff = "000";
  const ts = new Date().toLocaleString("en-US", { timeZone: "Asia/Jakarta" });
  for (let u of ["A", "B", "C"]) {
    let nonce = 0;
    let found = "";
    while (true) {
      const h = await sha256(ZERO + "Genesis" + ts + nonce);
      if (h.startsWith(diff)) {
        found = h;
        break;
      }
      nonce++;
    }
    chainsConsensus[u] = [
      {
        index: 0,
        prev: ZERO,
        data: "Genesis Block: 100 coins",
        timestamp: ts,
        nonce,
        hash: found,
        invalid: false,
      },
    ];
  }
  renderConsensusChains();
  updateBalancesDOM();
  updateConsensusTable();
}
createGenesisConsensus();

// ======== Render Konsensus Chain ========
function renderConsensusChains() {
  ["A", "B", "C"].forEach((u) => {
    const cont = document.getElementById("chain-" + u);
    cont.innerHTML = "";
    chainsConsensus[u].forEach((blk, i) => {
      const d = document.createElement("div");
      d.className = "chain-block" + (blk.invalid ? " invalid" : "");
      d.innerHTML = `
        <div class="small"><strong>Block #${blk.index}</strong></div>
        <div class="small">Prev:</div><input class="small" value="${blk.prev}" readonly>
        <div class="small">Data:</div><textarea class="data" rows="3">${blk.data}</textarea>
        <div class="small">Timestamp:</div><input class="small" value="${blk.timestamp}" readonly>
        <div class="small">Nonce:</div><input class="small" value="${blk.nonce}" readonly>
        <div class="small">Hash:</div><input class="small" value="${blk.hash}" readonly>`;

      const ta = d.querySelector("textarea.data");
      ta.addEventListener("input", (e) => {
        chainsConsensus[u][i].data = e.target.value;
      });

      cont.appendChild(d);
    });
  });
  updateConsensusTable();
}

// ======== Update Tabel Konsensus ========
function updateConsensusTable() {
  const tableBody = document.getElementById('blockchain-table-consensus-body');
  tableBody.innerHTML = '';
  
  // Hitung jumlah maksimum blok di semua rantai
  const maxLength = Math.max(
    chainsConsensus.A.length,
    chainsConsensus.B.length,
    chainsConsensus.C.length
  );
  
  for (let i = 0; i < maxLength; i++) {
    ['A', 'B', 'C'].forEach(user => {
      const chain = chainsConsensus[user];
      if (i < chain.length) {
        const blk = chain[i];
        
        // Validasi blok
        let isValid = true;
        if (i > 0) {
          const prevBlk = chain[i - 1];
          if (blk.prev !== prevBlk.hash) {
            isValid = false;
          }
        }
        
        const row = document.createElement('tr');
        const shortHash = blk.hash ? `${blk.hash.substring(0, 16)}...` : '';
        
        row.innerHTML = `
          <td>Pengguna ${user}</td>
          <td>Blok #${blk.index}</td>
          <td title="${blk.hash}">${shortHash}</td>
          <td><span class="status-cell ${isValid ? 'valid' : 'invalid'}">${isValid ? 'VALID' : 'TIDAK VALID'}</span></td>
        `;
        
        tableBody.appendChild(row);
      }
    });
  }
}

// ======== Kirim Transaksi ========
["A", "B", "C"].forEach((u) => {
  document.getElementById("send-" + u).onclick = () => {
    const amt = parseInt(document.getElementById("amount-" + u).value);
    const to = document.getElementById("receiver-" + u).value;
    if (amt <= 0) {
      alert("Jumlah > 0");
      return;
    }
    if (balances[u] < amt) {
      alert("Saldo tidak cukup");
      return;
    }
    const tx = `${u} -> ${to} : ${amt}`;
    txPool.push(tx);
    document.getElementById("mempool").value = txPool.join("\n");
  };
});

// ======== Mine Semua Transaksi ========
document.getElementById("btn-mine-all").onclick = async () => {
  if (txPool.length === 0) {
    alert("Tidak ada transaksi.");
    return;
  }
  const parsed = [];
  for (const t of txPool) {
    const tx = parseTx(t);
    if (!tx) {
      alert("Format salah: " + t);
      return;
    }
    parsed.push(tx);
  }
  const tmp = { ...balances };
  for (const tx of parsed) {
    if (tmp[tx.from] < tx.amt) {
      alert("Saldo " + tx.from + " tidak cukup.");
      return;
    }
    tmp[tx.from] -= tx.amt;
    tmp[tx.to] += tx.amt;
  }
  const ts = new Date().toLocaleString("en-US", { timeZone: "Asia/Jakarta" });
  const data = txPool.join(" | ");
  const mining = ["A", "B", "C"].map(async (u) => {
    const prev = chainsConsensus[u].at(-1).hash;
    const r = await shaMine(prev, data, ts);
    chainsConsensus[u].push({
      index: chainsConsensus[u].length,
      prev,
      data,
      timestamp: ts,
      nonce: r.nonce,
      hash: r.hash,
      invalid: false,
    });
  });
  await Promise.all(mining);
  balances = tmp;
  updateBalancesDOM();
  txPool = [];
  document.getElementById("mempool").value = "";
  renderConsensusChains();
  alert("✅ Mining selesai (50× lebih cepat).");
};

// ======== Tombol VERIFY Konsensus ========
document.getElementById("btn-verify-consensus").onclick = async () => {
  try {
    for (const u of ["A", "B", "C"]) {
      for (let i = 1; i < chainsConsensus[u].length; i++) {
        const blk = chainsConsensus[u][i];
        const expectedPrev = i === 0 ? ZERO : chainsConsensus[u][i - 1].hash;
        const recomputed = await sha256(
          blk.prev + blk.data + blk.timestamp + blk.nonce
        );
        blk.invalid = recomputed !== blk.hash || blk.prev !== expectedPrev;
      }
    }
    renderConsensusChains();
    alert("✅ Verifikasi selesai — blok yang berubah ditandai merah.");
  } catch (err) {
    console.error("Error saat verifikasi Konsensus:", err);
    alert("❌ Terjadi kesalahan saat verifikasi Konsensus.");
  }
};

// ======== Tombol CONSENSUS ========
document.getElementById("btn-consensus").onclick = async () => {
  try {
    const maxLen = Math.max(
      chainsConsensus.A.length,
      chainsConsensus.B.length,
      chainsConsensus.C.length
    );
    for (let i = 0; i < maxLen; i++) {
      const vals = [];
      for (const u of ["A", "B", "C"])
        if (chainsConsensus[u][i]) vals.push(chainsConsensus[u][i].data);
      if (vals.length === 0) continue;
      const freq = {};
      let maj = vals[0];
      let maxc = 0;
      vals.forEach((v) => {
        freq[v] = (freq[v] || 0) + 1;
        if (freq[v] > maxc) {
          maxc = freq[v];
          maj = v;
        }
      });
      for (const u of ["A", "B", "C"]) {
        if (!chainsConsensus[u][i]) continue;
        const blk = chainsConsensus[u][i];
        blk.data = maj;
        blk.prev = i === 0 ? ZERO : chainsConsensus[u][i - 1].hash;
        blk.hash = await sha256(
          blk.prev + blk.data + blk.timestamp + blk.nonce
        );
        blk.invalid = false;
      }
    }
    renderConsensusChains();
    alert("✅ Konsensus selesai, semua blok diseragamkan.");
  } catch (e) {
    console.error(e);
    alert("❌ Error konsensus.");
  }
};

// ======== Footer Navigation ========
document.querySelectorAll('.footer-section a[data-tab]').forEach(link => {
  link.addEventListener('click', (e) => {
    e.preventDefault();
    const tabId = link.getAttribute('data-tab');
    showPage('page-' + tabId.split('-')[1]);
  });
});

// ======== Add Consensus Log ========
function addConsensusLog(action, details) {
  const logContainer = document.getElementById('consensus-log-entries');
  const now = new Date();
  const timestamp = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}:${now.getSeconds().toString().padStart(2, '0')}`;
  
  const logEntry = document.createElement('div');
  logEntry.className = 'log-entry';
  logEntry.innerHTML = `
    <span class="log-timestamp">${timestamp}</span>
    <span class="log-action">${action}:</span>
    <span class="log-details">${details}</span>
  `;
  
  logContainer.insertBefore(logEntry, logContainer.firstChild);
  
  // Batasi jumlah log entries
  if (logContainer.children.length > 10) {
    logContainer.removeChild(logContainer.lastChild);
  }
}

// ======== Inisialisasi ========
// Jalankan fungsi update tabel saat halaman dimuat
document.addEventListener('DOMContentLoaded', () => {
  updateBlockchainTable();
  updateConsensusTable();
});