const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

let w = 0;
let h = 0;
let centerX = 0;
let barY = 0;

function resize() {
  w = canvas.width = window.innerWidth;
  h = canvas.height = window.innerHeight;
  centerX = w >> 1;
  barY = h - 220;
}
resize();
window.addEventListener("resize", resize);

// Dot
let dotY = 0;
let dotOpacity = 1;
const DOT_RADIUS = 10;

// Subtle but fuller trail
const TRAIL_LENGTH = 70;
const TRAIL_STEP = 12;
const TRAIL_FADE = 0.08;
const TRAIL_RADIUS = DOT_RADIUS - 1;

// Speeds
const BASE_SPEED = 2;
const SPEED_UP_1 = 1;
const SPEED_UP_2 = 2;
let currentSpeed = BASE_SPEED;

// Bar sizes
let barHalfWidth = 140;
const BAR_HALF_EASY = 140;
const BAR_HALF_MED = 110;
const BAR_HALF_HARD = 80;
const BAR_HEIGHT = 6;

// Scoring
let runScore = 0;
let bestScore = 0;

// State
let canTap = true;
let flashTimer = 0;
let flashColor = null;
let barPulse = 0;
let barPulseActive = false;

// Background tiers
let bgColor = "#05060a";

// Accuracy windows
const PERFECT_RANGE = 10;
const GREAT_RANGE = 25;
const OK_RANGE = 45;

const bestDisplay = document.getElementById("bestDisplay");
const lastDisplay = document.getElementById("lastDisplay");

function resetDot() {
  dotY = 80;
  dotOpacity = 0;
  canTap = true;
}

resetDot();

function handleTap() {
  if (!canTap) return;
  canTap = false;

  const diff = Math.abs(dotY - barY);
  let gained = 0;
  let flash = "#333";

  if (diff <= PERFECT_RANGE) {
    gained = 100;
    flash = "white";
    barPulseActive = true;
    barPulse = 0;
  } else if (diff <= GREAT_RANGE) {
    gained = 60;
    flash = "#B7E3C0";
  } else if (diff <= OK_RANGE) {
    gained = 30;
    flash = "#8FB7D9";
  } else {
    runScore = 0;
    updateUI();
    flashColor = "#333";
    flashTimer = 10;
    lastDisplay.style.transform = "translateX(-50%) scale(1)";
    resetDot();
    return;
  }

  runScore += gained;
  if (runScore > bestScore) bestScore = runScore;

  if (gained >= 60) {
    lastDisplay.style.transform = "translateX(-50%) scale(1.12)";
  } else {
    lastDisplay.style.transform = "translateX(-50%) scale(1.06)";
  }

  flashColor = flash;
  flashTimer = 10;

  updateUI();
  resetDot();
}

window.addEventListener("mousedown", handleTap);
window.addEventListener(
  "touchstart",
  (e) => {
    e.preventDefault();
    handleTap();
  },
  { passive: false }
);

function updateUI() {
  bestDisplay.textContent = "Best: " + bestScore;
  lastDisplay.textContent = runScore;

  if (bestScore >= 50000) bestDisplay.style.color = "#E8DFAF";
  else if (bestScore >= 10000) bestDisplay.style.color = "#C7E8D0";
  else if (bestScore >= 1000) bestDisplay.style.color = "#8CCFA3";
  else if (bestScore >= 100) bestDisplay.style.color = "#B7E3C0";
  else bestDisplay.style.color = "#ffffffcc";
}

function updateDifficulty() {
  // Vertical speed
  let extraSpeed = 0;

  // New: speed up after 500 score
  if (runScore >= 500) {
    extraSpeed += 0.8; // adjust to taste
  }

  if (runScore >= 1000) {
    extraSpeed += SPEED_UP_1;
  }

  if (runScore >= 10000) {
    extraSpeed += SPEED_UP_2;
  }

  currentSpeed = BASE_SPEED + extraSpeed;

  // Bar width
  if (runScore >= 10000) barHalfWidth = BAR_HALF_HARD;
  else if (runScore >= 1000) barHalfWidth = BAR_HALF_MED;
  else barHalfWidth = BAR_HALF_EASY;

  // Background
  if (runScore >= 50000) bgColor = "#0b0d11";
  else if (runScore >= 10000) bgColor = "#0a1110";
  else if (runScore >= 1000) bgColor = "#07090d";
  else bgColor = "#05060a";
}

function update() {
  updateDifficulty();

  dotY += currentSpeed;

  if (dotOpacity < 1) dotOpacity += 0.08;

  if (dotY > barY + OK_RANGE + 80) {
    runScore = 0;
    updateUI();
    flashColor = "#333";
    flashTimer = 10;
    lastDisplay.style.transform = "translateX(-50%) scale(1)";
    resetDot();
  }

  if (flashTimer > 0) {
    flashTimer--;
    if (flashTimer === 0) {
      flashColor = null;
      lastDisplay.style.transform = "translateX(-50%) scale(1)";
    }
  }

  if (barPulseActive) {
    barPulse += 1;
    if (barPulse > 8) barPulseActive = false;
  }

  draw();
  requestAnimationFrame(update);
}

function draw() {
  ctx.clearRect(0, 0, w, h);

  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, w, h);

  const diff = Math.abs(dotY - barY);
  let glow = 0;
  if (diff < PERFECT_RANGE) glow = 0.22;
  else if (diff < GREAT_RANGE) glow = 0.14;
  else if (diff < OK_RANGE) glow = 0.08;

  let barAlpha = 0.16 + glow;
  if (barPulseActive) barAlpha += 0.2;

  ctx.beginPath();
  ctx.rect(
    centerX - barHalfWidth,
    barY - (BAR_HEIGHT >> 1),
    barHalfWidth * 2,
    BAR_HEIGHT
  );
  ctx.fillStyle = "rgba(255,255,255," + barAlpha + ")";
  ctx.fill();

  // Subtle but fuller trail
  for (let i = 0; i < TRAIL_LENGTH; i += TRAIL_STEP) {
    const y = dotY - i;
    if (y < 0) break;

    const alpha = (1 - i / TRAIL_LENGTH) * TRAIL_FADE * dotOpacity;

    ctx.beginPath();
    ctx.arc(centerX, y, TRAIL_RADIUS, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(183,227,192," + alpha + ")";
    ctx.fill();
  }

  ctx.beginPath();
  ctx.arc(centerX, dotY, DOT_RADIUS, 0, Math.PI * 2);

  if (flashColor && flashTimer > 0) {
    ctx.fillStyle = flashColor;
  } else {
    ctx.fillStyle = "rgba(183,227,192," + dotOpacity + ")";
  }

  ctx.fill();
}

update();
