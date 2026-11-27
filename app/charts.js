// charts.js — small canvas charts, no library. Every chart draws from the numbers
// it is handed, so a chart can never show a figure the ledger does not hold.

function setupCanvas(canvas, height) {
  const dpr = window.devicePixelRatio || 1;
  const width = canvas.clientWidth;
  canvas.width = Math.max(1, Math.round(width * dpr));
  canvas.height = Math.round(height * dpr);
  const ctx = canvas.getContext("2d");
  ctx.scale(dpr, dpr);
  return { ctx, width, height };
}

export function drawDonut(canvas, slices) {
  // slices: [{ label, value, color }]; draws a donut with a hole and a legend.
  const { ctx, width, height } = setupCanvas(canvas, 190);
  const total = slices.reduce((a, s) => a + s.value, 0);
  const cx = 95, cy = 95, rOuter = 82, rInner = 52;
  let angle = -Math.PI / 2;
  ctx.clearRect(0, 0, width, height);
  for (const s of slices) {
    const sweep = (s.value / total) * Math.PI * 2;
    ctx.beginPath();
    ctx.fillStyle = s.color;
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, rOuter, angle, angle + sweep);
    ctx.closePath();
    ctx.fill();
    angle += sweep;
  }
  ctx.globalCompositeOperation = "destination-out";
  ctx.beginPath();
  ctx.arc(cx, cy, rInner, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalCompositeOperation = "source-over";
  ctx.fillStyle = "#1d2b26";
  ctx.font = "700 21px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("$" + Math.round(total).toLocaleString("en-US"), cx, cy - 2);
  ctx.fillStyle = "#5c6b64";
  ctx.font = "12px system-ui, sans-serif";
  ctx.fillText("spent in month", cx, cy + 16);
  // Legend to the right of the donut.
  let y = 22;
  ctx.textAlign = "left";
  for (const s of slices) {
    ctx.fillStyle = s.color;
    ctx.fillRect(198, y - 9, 10, 10);
    ctx.fillStyle = "#1d2b26";
    ctx.font = "12px system-ui, sans-serif";
    const pct = Math.round((s.value / total) * 100);
    ctx.fillText(s.label + "  " + pct + "%", 214, y);
    y += 20;
  }
}

export function drawBars(canvas, bars) {
  // bars: [{ label, value, color }]; horizontal bars scaled to the largest value.
  const rowH = 30;
  const { ctx, width, height } = setupCanvas(canvas, bars.length * rowH + 8);
  const max = Math.max(...bars.map((b) => b.value), 1);
  ctx.clearRect(0, 0, width, height);
  bars.forEach((b, i) => {
    const y = 8 + i * rowH;
    const barW = Math.max(4, ((width - 150) * b.value) / max);
    ctx.fillStyle = "#e8ece7";
    ctx.fillRect(118, y, width - 150, 16);
    ctx.fillStyle = b.color;
    ctx.fillRect(118, y, barW, 16);
    ctx.fillStyle = "#1d2b26";
    ctx.font = "12px system-ui, sans-serif";
    ctx.textAlign = "right";
    ctx.fillText(b.label, 110, y + 12);
    // Value inside the bar (white) when it fits, otherwise just past its end.
    const label = "$" + Math.round(b.value).toLocaleString("en-US");
    if (barW >= 62) {
      ctx.fillStyle = "#ffffff";
      ctx.textAlign = "right";
      ctx.fillText(label, 118 + barW - 6, y + 12);
    } else {
      ctx.fillStyle = "#1d2b26";
      ctx.textAlign = "left";
      ctx.fillText(label, 124 + barW, y + 12);
    }
  });
}

export function drawTrend(canvas, points) {
  // points: [{ label, spent, saved }]; grouped bars, spent vs saved per month.
  const { ctx, width, height } = setupCanvas(canvas, 190);
  const max = Math.max(...points.flatMap((p) => [p.spent, p.saved]), 1);
  const padL = 46, padB = 24, padT = 10;
  const plotW = width - padL - 8, plotH = height - padB - padT;
  ctx.clearRect(0, 0, width, height);
  ctx.strokeStyle = "#dfe4de";
  ctx.lineWidth = 1;
  for (let g = 0; g <= 4; g++) {
    const y = padT + (plotH * g) / 4;
    ctx.beginPath();
    ctx.moveTo(padL, y);
    ctx.lineTo(width - 8, y);
    ctx.stroke();
    ctx.fillStyle = "#8a968f";
    ctx.font = "10px system-ui, sans-serif";
    ctx.textAlign = "right";
    ctx.fillText("$" + Math.round((max * (4 - g)) / 4 / 100) * 100, padL - 6, y + 3);
  }
  const slot = plotW / points.length;
  points.forEach((p, i) => {
    const x = padL + i * slot;
    const w = Math.min(26, slot * 0.28);
    const hSpent = (p.spent / max) * plotH;
    const hSaved = (p.saved / max) * plotH;
    ctx.fillStyle = "#3e7cb1";
    ctx.fillRect(x + slot * 0.18, padT + plotH - hSpent, w, hSpent);
    ctx.fillStyle = "#2f6f5e";
    ctx.fillRect(x + slot * 0.18 + w + 4, padT + plotH - hSaved, w, hSaved);
    ctx.fillStyle = "#1d2b26";
    ctx.font = "11px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(p.label, x + slot / 2, height - 8);
  });
  ctx.textAlign = "left";
  ctx.font = "11px system-ui, sans-serif";
  ctx.fillStyle = "#3e7cb1";
  ctx.fillText("■ Spent", width - 128, 12);
  ctx.fillStyle = "#2f6f5e";
  ctx.fillText("■ Saved", width - 66, 12);
}
