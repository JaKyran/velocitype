/* VelociType — typing speed test. Vanilla JS, no dependencies. */

const WORDS = (
  "the of and to in is you that it he was for on are as with his they at be this have from or one had by word but not what all were we when your can said there use an each which she do how their if will up other about out many then them these so some her would make like him into time has look two more write go see number no way could people my than first water been call who oil its now find long down day did get come made may part over new sound take only little work know place year live me back give most very after thing our just name good sentence man think say great where help through much before line right too mean old any same tell boy follow came want show also around form three small set put end does another well large must big even such because turn here why ask went men read need land different home us move try kind hand picture again change off play spell air away animal house point page letter mother answer found study still learn should world high every near add food between own below country plant last school father keep tree never start city earth eye light thought head under story saw left few while along might close something seem next hard open example begin life always those both paper together got group often run"
).split(" ");

// ---------- dom ----------
const $ = (id) => document.getElementById(id);
const wordsEl = $("words"), caretEl = $("caret"), ghost = $("ghost"), hint = $("hint");
const liveWpm = $("liveWpm"), liveAcc = $("liveAcc"), liveTime = $("liveTime");
const livebar = $("livebar"), testScreen = $("testScreen"), resultsScreen = $("resultsScreen");

// ---------- state ----------
let duration = 30;
let source = "lyrics"; // "words" | "lyrics"
let chars = [];        // flat list of span elements
let target = "";       // the full string to type
let pos = 0;           // current index into target
let started = false, finished = false;
let startTime = 0, timerId = null, sampleId = null;
let correct = 0, errors = 0;
let samples = [];      // wpm per second, for the chart

// ---------- test setup ----------
function cleanLine(line) {
  return line
    .toLowerCase()
    .replace(/[‘’]/g, "'")
    .replace(/[^a-z0-9' ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function lyricLines() {
  if (typeof LYRICS === "undefined") return [];
  return LYRICS.map(cleanLine).filter(Boolean);
}

function generate() {
  const count = duration * 4 + 40; // more than anyone can type
  let picked = [];
  const lines = source === "lyrics" ? lyricLines() : [];
  if (lines.length) {
    while (picked.length < count) {
      // shuffle the lines, then take words until we have enough
      const order = [...lines].sort(() => Math.random() - 0.5);
      for (const line of order) {
        picked.push(...line.split(" "));
        if (picked.length >= count) break;
      }
    }
    picked = picked.slice(0, count);
  } else {
    for (let i = 0; i < count; i++) {
      let w = WORDS[(Math.random() * WORDS.length) | 0];
      if (picked.length && w === picked[picked.length - 1]) { i--; continue; }
      picked.push(w);
    }
  }
  target = picked.join(" ");
  wordsEl.innerHTML = picked
    .map((w) => `<span class="w">${[...w].map((c) => `<span class="c">${c}</span>`).join("")}</span>`)
    .join("");
  chars = [];
  for (const w of wordsEl.querySelectorAll(".w")) {
    chars.push(...w.querySelectorAll(".c"));
    chars.push(null); // the space between words has no span
  }
  chars.pop();
}

function reset() {
  clearInterval(timerId); clearInterval(sampleId);
  started = false; finished = false;
  pos = 0; correct = 0; errors = 0; samples = [];
  liveWpm.textContent = "0";
  liveAcc.textContent = "100";
  liveTime.textContent = duration;
  livebar.classList.remove("running");
  hint.classList.remove("gone");
  resultsScreen.classList.add("hidden");
  testScreen.classList.remove("hidden");
  generate();
  wordsEl.style.transform = "translateY(0)";
  ghost.value = "";
  ghost.focus();
  requestAnimationFrame(placeCaret);
}

// ---------- caret & scrolling ----------
function placeCaret() {
  // anchor on the next real char (or the end of the previous one)
  let el = chars[pos], after = false;
  if (!el) { el = chars[pos - 1] ?? chars[pos + 1]; after = chars[pos - 1] != null; }
  if (!el) return;
  const r = el.getBoundingClientRect();
  const wr = wordsEl.parentElement.getBoundingClientRect();
  caretEl.style.left = (after ? r.right : r.left) - wr.left + "px";
  caretEl.style.top = r.top - wr.top + 7 + "px";

  // keep the active line vertically centered (3 lines visible)
  const lineH = 48;
  const wordsTop = wordsEl.getBoundingClientRect().top;
  const line = Math.round((r.top - wordsTop) / lineH);
  if (line > 1) {
    const shift = (line - 1) * lineH;
    wordsEl.style.transform = `translateY(-${shift}px)`;
  }
  caretEl.classList.add("moving");
  clearTimeout(placeCaret._t);
  placeCaret._t = setTimeout(() => caretEl.classList.remove("moving"), 400);
}

// ---------- stats ----------
const minutes = () => (performance.now() - startTime) / 60000;
const grossWpm = () => (pos / 5) / Math.max(minutes(), 1 / 60);
const netWpm = () => (correct / 5) / Math.max(minutes(), 1 / 60);
const accuracy = () => (correct + errors === 0 ? 100 : (correct / (correct + errors)) * 100);

function tickStats() {
  liveWpm.textContent = Math.round(netWpm());
  liveAcc.textContent = Math.round(accuracy());
}

function begin() {
  started = true;
  startTime = performance.now();
  livebar.classList.add("running");
  hint.classList.add("gone");
  let remaining = duration;
  timerId = setInterval(() => {
    remaining--;
    liveTime.textContent = remaining;
    if (remaining <= 0) finish();
  }, 1000);
  sampleId = setInterval(() => {
    samples.push(netWpm());
    tickStats();
  }, 1000);
}

// ---------- typing ----------
function onKey(e) {
  if (e.key === "Tab") { e.preventDefault(); reset(); return; }
  if (finished) return;

  if (e.key === "Backspace") {
    if (pos > 0) {
      pos--;
      const el = chars[pos];
      if (el) {
        if (el.classList.contains("ok")) correct--;
        else if (el.classList.contains("err")) errors--;
        el.classList.remove("ok", "err");
      }
      placeCaret();
    }
    return;
  }

  if (e.key.length !== 1) return;
  e.preventDefault();
  if (!started) begin();
  if (pos >= target.length) return;

  const expected = target[pos];
  const el = chars[pos];
  const ok = e.key === expected;
  if (el) el.classList.add(ok ? "ok" : "err");
  if (ok) correct++; else errors++;
  pos++;
  tickStats();
  placeCaret();
  if (pos >= target.length) finish();
}

// ---------- results ----------
function finish() {
  finished = true;
  clearInterval(timerId); clearInterval(sampleId);
  samples.push(netWpm());

  const wpm = Math.round(netWpm());
  const best = Math.max(wpm, +(localStorage.getItem("vt_best") || 0));
  try { localStorage.setItem("vt_best", best); } catch {}

  $("resWpm").textContent = wpm;
  $("resAcc").innerHTML = Math.round(accuracy()) + "<i>%</i>";
  $("resRaw").textContent = Math.round(grossWpm());
  $("resChars").textContent = `${correct}/${errors}`;
  $("resBest").textContent = best;

  // consistency = 100 - coefficient of variation of the wpm samples
  const s = samples.filter((v) => isFinite(v));
  const mean = s.reduce((a, b) => a + b, 0) / s.length || 0;
  const sd = Math.sqrt(s.reduce((a, b) => a + (b - mean) ** 2, 0) / s.length) || 0;
  $("resConsist").textContent = mean ? Math.max(0, Math.round(100 - (sd / mean) * 100)) + "%" : "—";

  testScreen.classList.add("hidden");
  resultsScreen.classList.remove("hidden");
  drawChart(s);
  updatePbLine();
}

function drawChart(data) {
  const cv = $("chart"), ctx = cv.getContext("2d");
  const W = cv.width, H = cv.height, padL = 34, padB = 22, padT = 12;
  ctx.clearRect(0, 0, W, H);
  if (data.length < 2) data = [0, ...data];
  const max = Math.max(...data, 10) * 1.15;
  const x = (i) => padL + (i / (data.length - 1)) * (W - padL - 8);
  const y = (v) => padT + (1 - v / max) * (H - padT - padB);

  // gridlines + labels
  ctx.strokeStyle = "#23272e"; ctx.fillStyle = "#6b7280";
  ctx.font = "11px JetBrains Mono, monospace"; ctx.textAlign = "right";
  for (let g = 0; g <= 3; g++) {
    const v = Math.round((max / 3) * g);
    ctx.beginPath(); ctx.moveTo(padL, y(v)); ctx.lineTo(W - 8, y(v)); ctx.stroke();
    ctx.fillText(v, padL - 7, y(v) + 4);
  }
  ctx.textAlign = "center";
  ctx.fillText("seconds →", W / 2, H - 4);

  // area fill
  const grad = ctx.createLinearGradient(0, padT, 0, H - padB);
  grad.addColorStop(0, "rgba(251,191,36,0.28)");
  grad.addColorStop(1, "rgba(251,191,36,0)");
  ctx.beginPath();
  data.forEach((v, i) => (i ? ctx.lineTo(x(i), y(v)) : ctx.moveTo(x(0), y(v))));
  ctx.lineTo(x(data.length - 1), H - padB); ctx.lineTo(x(0), H - padB); ctx.closePath();
  ctx.fillStyle = grad; ctx.fill();

  // line
  ctx.beginPath();
  data.forEach((v, i) => (i ? ctx.lineTo(x(i), y(v)) : ctx.moveTo(x(0), y(v))));
  ctx.strokeStyle = "#fbbf24"; ctx.lineWidth = 2.5;
  ctx.lineJoin = "round"; ctx.stroke();

  // dots
  ctx.fillStyle = "#fbbf24";
  data.forEach((v, i) => { ctx.beginPath(); ctx.arc(x(i), y(v), 3, 0, 7); ctx.fill(); });
}

function updatePbLine() {
  const best = localStorage.getItem("vt_best");
  $("pbLine").textContent = best ? `personal best: ${best} wpm` : "";
}

// ---------- wiring ----------
document.getElementById("modes").addEventListener("click", (e) => {
  const btn = e.target.closest(".mode-btn");
  if (!btn) return;
  document.querySelectorAll("#modes .mode-btn").forEach((b) => b.classList.toggle("active", b === btn));
  duration = +btn.dataset.time;
  reset();
});
document.getElementById("sources").addEventListener("click", (e) => {
  const btn = e.target.closest(".mode-btn");
  if (!btn) return;
  document.querySelectorAll("#sources .mode-btn").forEach((b) => b.classList.toggle("active", b === btn));
  source = btn.dataset.source;
  reset();
});
$("restartBtn").addEventListener("click", reset);
document.addEventListener("keydown", onKey);
document.addEventListener("click", () => ghost.focus());
window.addEventListener("resize", placeCaret);

try { updatePbLine(); } catch {}
reset();
