/* VelociType — typing speed test. Vanilla JS, no dependencies. */

const SENTENCES = [
  "The quick brown fox jumps over the lazy dog.",
  "She left the window open so the rain could talk to her.",
  "Nobody remembers who parked the boat on the roof.",
  "The coffee went cold while he argued with the printer.",
  "Every map in the glovebox leads to a place that closed years ago.",
  "The cat treats the keyboard like it owes her money.",
  "We planted tomatoes and somehow grew a small jungle.",
  "His handwriting looks like a seismograph during an earthquake.",
  "The elevator music followed me home and now it lives here.",
  "You can't rush a good sandwich and everyone knows it.",
  "The library smells like dust and quiet ambition.",
  "My neighbor waves at planes like they might wave back.",
  "The last slice of pizza is a test of character.",
  "A wrong turn in autumn is still a beautiful drive.",
  "The wifi goes out exactly when the movie gets good.",
  "Grandpa swears the fish was twice the size of the boat!",
  "Monday arrived uninvited and stayed the whole week.",
  "The vending machine ate my dollar and my dignity!",
  "Somewhere a sock is living its best life without its pair.",
  "The thunder rolled in like it had something to prove.",
  "Her playlist can turn a traffic jam into a concert.",
  "The recipe said simmer gently so naturally I walked away.",
  "Old keys collect in drawers waiting for doors that no longer exist.",
  "The moon looked close enough to borrow sugar from.",
  "Typing fast feels like magic until you hit the wrong key.",
  "The dog barks at the mailman like it's a rivalry for the ages.",
  "We agreed to split the fries and then war broke out!",
  "The museum guard knows every painting by its first name.",
  "Morning fog makes the whole town look unfinished.",
  "His excuse was so creative we almost gave him extra credit.",
  "The shopping cart with the squeaky wheel always finds me.",
  "A good chair is worth more than a bad throne.",
  "The stars came out early like they had front row seats.",
  "Someone taught the parrot sarcasm and now there's no peace.",
  "The road trip really starts when the snacks are opened.",
  "Winter promised snow and delivered three months of gray.",
];

// ---------- dom ----------
const $ = (id) => document.getElementById(id);
const wordsEl = $("words"), caretEl = $("caret"), ghost = $("ghost"), hint = $("hint");
const liveWpm = $("liveWpm"), liveAcc = $("liveAcc"), liveTime = $("liveTime");
const livebar = $("livebar"), testScreen = $("testScreen"), resultsScreen = $("resultsScreen");

// ---------- state ----------
let duration = 30;
let chars = [];        // flat list of span elements
let target = "";       // the full string to type
let pos = 0;           // current index into target
let started = false, finished = false;
let startTime = 0, timerId = null, sampleId = null;
let correct = 0, errors = 0;
let samples = [];      // wpm per second, for the chart

// ---------- test setup ----------
function generate() {
  const count = duration * 4 + 40; // more than anyone can type
  const picked = [];
  // shuffle the sentence bank, then take whole sentences until we have enough
  while (picked.length < count) {
    const order = [...SENTENCES].sort(() => Math.random() - 0.5);
    for (const s of order) {
      picked.push(...s.split(" "));
      if (picked.length >= count) break;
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
  grad.addColorStop(0, "rgba(74,222,128,0.28)");
  grad.addColorStop(1, "rgba(74,222,128,0)");
  ctx.beginPath();
  data.forEach((v, i) => (i ? ctx.lineTo(x(i), y(v)) : ctx.moveTo(x(0), y(v))));
  ctx.lineTo(x(data.length - 1), H - padB); ctx.lineTo(x(0), H - padB); ctx.closePath();
  ctx.fillStyle = grad; ctx.fill();

  // line
  ctx.beginPath();
  data.forEach((v, i) => (i ? ctx.lineTo(x(i), y(v)) : ctx.moveTo(x(0), y(v))));
  ctx.strokeStyle = "#4ade80"; ctx.lineWidth = 2.5;
  ctx.lineJoin = "round"; ctx.stroke();

  // dots
  ctx.fillStyle = "#4ade80";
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
$("restartBtn").addEventListener("click", reset);
document.addEventListener("keydown", onKey);
document.addEventListener("click", () => ghost.focus());
window.addEventListener("resize", placeCaret);

try { updatePbLine(); } catch {}
reset();
