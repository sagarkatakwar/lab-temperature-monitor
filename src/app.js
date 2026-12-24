const HISTORY = 360;      // minutes shown on the chart
const STEP_MS = 200;      // real time for one simulated minute

const $ = (id) => document.getElementById(id);
const lab = createLab(6 * 60);
const monitor = createMonitor(28);
const readings = [];
const events = [];
let paused = false, hover = null, beeper = null;

const clock = (minute) => {
  const m = ((minute % 1440) + 1440) % 1440, h = Math.floor(m / 60);
  return `${h % 12 || 12}:${String(m % 60).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
};
const degrees = (t) => `${t.toFixed(1)} °C`;

function log(text, reading) {
  events.unshift({ minute: reading.minute, text, temperature: reading.temperature });
  events.length = Math.min(events.length, 8);
  $("log").tBodies[0].innerHTML = events
    .map((e) => `<tr><td>${clock(e.minute)}</td><td>${e.text}</td><td class="num">${degrees(e.temperature)}</td></tr>`).join("");
}

function tick() {
  const reading = lab.step();
  readings.push(reading);
  if (readings.length > HISTORY + 1) readings.shift();

  const change = monitor.check(reading.temperature);
  if (change === "alert") {
    log("Too hot. App alert and SMS sent, buzzer on", reading);
    setChannels(reading);
  } else if (change === "clear") {
    log("Back to normal. Buzzer off", reading);
    setChannels(null);
  }
}

function setChannels(reading) {
  for (const id of ["app", "sms", "buzzer"]) {
    $(id).classList.toggle("on", Boolean(reading));
    $(id).querySelector("span").textContent = !reading ? "Waiting"
      : id === "buzzer" ? "Buzzing in the lab" : `Sent at ${clock(reading.minute)}`;
  }
  const state = reading ? "Too hot" : "Normal";
  $("state").textContent = reading ? `▲ ${state}` : `✓ ${state}`;
  document.body.classList.toggle("hot", Boolean(reading));
}

// ---- drawing
let size = { w: 0, h: 330, l: 34, r: 14, t: 14, b: 28 };
const x = (i) => size.l + (i / HISTORY) * (size.w - size.l - size.r);
let y;

function draw() {
  const last = readings[readings.length - 1];
  $("clock").textContent = clock(last.minute);
  $("temperature").textContent = last.temperature.toFixed(1);
  // Below 24.5 °C a rise is just the thermostat waiting to switch on.
  const left = monitor.tooHot || last.temperature < 24.5 ? null : minutesToLimit(readings, monitor.limit);
  $("forecast").textContent = left && left <= 240 ? `At this rate it passes ${degrees(monitor.limit)} in about ${left} min.` : "";

  size.w = $("plot").clientWidth;
  size.h = size.w < 480 ? 250 : 330;
  const lo = 20, top = Math.max(monitor.limit + 2, ...readings.map((r) => r.temperature + 1));
  const hi = Math.ceil(top / 2) * 2;
  y = (t) => size.h - size.b - ((Math.max(t, lo) - lo) / (hi - lo)) * (size.h - size.t - size.b);

  const parts = [];
  for (let t = lo; t <= hi; t += hi - lo > 16 ? 4 : 2) {
    parts.push(`<path class="grid" d="M${size.l} ${y(t)}H${size.w - size.r}"/><text x="${size.l - 8}" y="${y(t) + 4}" text-anchor="end">${t}</text>`);
  }
  const every = size.w < 480 ? 120 : 60;
  readings.forEach((r, i) => {
    if (r.minute % every === 0 && x(i) > size.l + 16 && x(i) < size.w - size.r - 16) {
      parts.push(`<text x="${x(i)}" y="${size.h - 6}" text-anchor="middle">${clock(r.minute).replace(":00", "")}</text>`);
    }
  });
  const limitY = y(monitor.limit);
  parts.push(`<rect class="over" x="${size.l}" y="${size.t}" width="${size.w - size.l - size.r}" height="${Math.max(0, limitY - size.t)}"/>`);
  parts.push(`<path class="limit-line" d="M${size.l} ${limitY}H${size.w - size.r}"/>`);
  parts.push(`<path class="line" d="M${readings.map((r, i) => `${x(i).toFixed(1)} ${y(r.temperature).toFixed(1)}`).join("L")}"/>`);
  parts.push(`<circle class="end" cx="${x(readings.length - 1)}" cy="${y(last.temperature)}" r="5.5"/>`);
  parts.push(`<text class="limit-label" x="${size.l + 8}" y="${size.t + 17}">Above the limit</text>`);
  if (hover !== null) {
    const r = readings[hover];
    parts.push(`<path class="cross" d="M${x(hover)} ${size.t}V${size.h - size.b}"/><circle class="end" cx="${x(hover)}" cy="${y(r.temperature)}" r="5"/>`);
    $("tip").textContent = `${clock(r.minute)}  ${degrees(r.temperature)}`;
    const tipW = $("tip").offsetWidth, px = x(hover);
    $("tip").style.left = `${px + tipW + 14 > size.w ? px - tipW - 10 : px + 10}px`;
    $("tip").style.top = `${$("plot").offsetTop + size.t}px`;
  }
  $("tip").hidden = hover === null;
  $("plot").innerHTML = `<svg viewBox="0 0 ${size.w} ${size.h}" height="${size.h}" aria-hidden="true">${parts.join("")}</svg>`;
}

function labels() {
  $("ac").textContent = lab.acWorks ? "Switch the AC off" : "Switch the AC on";
  $("oven").textContent = lab.oven ? "Stop the lab oven" : "Run the lab oven";
  $("limit-value").textContent = degrees(monitor.limit);
  $("pause").textContent = paused ? "Continue" : "Pause";
}

// ---- controls
const latest = () => readings[readings.length - 1];
$("ac").onclick = () => { lab.acWorks = !lab.acWorks; log(lab.acWorks ? "You switched the AC on" : "You switched the AC off", latest()); labels(); };
$("oven").onclick = () => { lab.oven = !lab.oven; log(lab.oven ? "You started the lab oven" : "You stopped the lab oven", latest()); labels(); };
$("limit").oninput = (e) => { monitor.limit = Number(e.target.value); labels(); draw(); };
$("pause").onclick = () => { paused = !paused; labels(); };

$("sound").onclick = () => {
  if (beeper) { beeper.close(); beeper = null; } else { beeper = new AudioContext(); }
  $("sound").textContent = beeper ? "Sound on" : "Sound off";
  $("sound").setAttribute("aria-pressed", Boolean(beeper));
};
function beep() {
  if (!beeper || paused || !monitor.tooHot || document.hidden) return;
  const tone = beeper.createOscillator(), volume = beeper.createGain();
  tone.frequency.value = 1800;
  volume.gain.value = 0.04;
  tone.connect(volume).connect(beeper.destination);
  tone.start();
  tone.stop(beeper.currentTime + 0.12);
}

const clampIndex = (i) => Math.max(0, Math.min(readings.length - 1, i));
$("plot").onpointermove = (e) => {
  const box = $("plot").getBoundingClientRect();
  hover = clampIndex(Math.round(((e.clientX - box.left - size.l) / (size.w - size.l - size.r)) * HISTORY));
  draw();
};
$("plot").onpointerleave = $("plot").onblur = () => { hover = null; draw(); };
$("plot").onkeydown = (e) => {
  const move = { ArrowLeft: -10, ArrowRight: 10 }[e.key];
  if (!move) return;
  e.preventDefault();
  hover = clampIndex((hover ?? readings.length - 1) + move);
  draw();
};

// ---- start with 6 hours of history, including one overheating earlier on
setChannels(null);
for (let i = 0; i <= HISTORY; i++) {
  if (i === 60) lab.acWorks = false;
  if (i === 60) events.length = 0;
  tick();
  if (i === 60) log("AC stopped working", latest());
  if (i === 175) { lab.acWorks = true; log("AC working again", latest()); }
}
labels();
draw();
setInterval(() => { if (!paused && !document.hidden) { tick(); draw(); } }, STEP_MS);
setInterval(beep, 500);
window.addEventListener("resize", draw);
