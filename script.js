const canvas = document.querySelector("#rescue-canvas");

if (!(canvas instanceof HTMLCanvasElement)) {
  throw new Error("Cloud Rescue could not find its canvas element.");
}

const context = canvas.getContext("2d");

if (!context) {
  throw new Error("Cloud Rescue could not initialize a 2D canvas context.");
}

function drawCloud(x, y, scale) {
  context.save();
  context.translate(x, y);
  context.scale(scale, scale);
  context.beginPath();
  context.arc(-35, 6, 22, Math.PI * 0.8, Math.PI * 1.95);
  context.arc(-8, -8, 30, Math.PI, Math.PI * 2);
  context.arc(22, 3, 23, Math.PI * 1.12, Math.PI * 0.1);
  context.lineTo(45, 22);
  context.lineTo(-56, 22);
  context.closePath();
  context.fillStyle = "rgba(11, 23, 42, 0.94)";
  context.shadowColor = "#4ea8ff";
  context.shadowBlur = 22;
  context.fill();
  context.shadowBlur = 0;
  context.strokeStyle = "rgba(85, 243, 229, 0.82)";
  context.lineWidth = 1.4;
  context.stroke();

  context.beginPath();
  context.moveTo(-31, 8);
  context.quadraticCurveTo(-10, -5, 12, 8);
  context.strokeStyle = "rgba(85, 243, 229, 0.34)";
  context.lineWidth = 1;
  context.stroke();
  context.restore();
}

function drawGrid(width, height) {
  const horizon = height * 0.5;
  context.save();
  context.beginPath();
  context.rect(0, horizon, width, height - horizon);
  context.clip();

  context.strokeStyle = "rgba(78, 168, 255, 0.15)";
  context.lineWidth = 1;
  for (let index = -12; index <= 12; index += 1) {
    context.beginPath();
    context.moveTo(width / 2 + index * width * 0.055, horizon);
    context.lineTo(width / 2 + index * width * 0.22, height);
    context.stroke();
  }

  for (let step = 1; step <= 9; step += 1) {
    const progress = step / 9;
    const y = horizon + Math.pow(progress, 1.65) * (height - horizon);
    context.globalAlpha = 0.2 + progress * 0.42;
    context.beginPath();
    context.moveTo(0, y);
    context.lineTo(width, y);
    context.stroke();
  }
  context.restore();
}

function drawScene(width, height) {
  const sky = context.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, "#0b1425");
  sky.addColorStop(0.55, "#101b31");
  sky.addColorStop(1, "#0a1020");
  context.fillStyle = sky;
  context.fillRect(0, 0, width, height);

  const glow = context.createRadialGradient(
    width * 0.5,
    height * 0.47,
    2,
    width * 0.5,
    height * 0.47,
    Math.min(width, height) * 0.43,
  );
  glow.addColorStop(0, "rgba(43, 112, 162, 0.24)");
  glow.addColorStop(1, "rgba(43, 112, 162, 0)");
  context.fillStyle = glow;
  context.fillRect(0, 0, width, height);

  drawGrid(width, height);

  context.strokeStyle = "rgba(167, 118, 255, 0.4)";
  context.lineWidth = 1;
  context.setLineDash([5, 9]);
  context.beginPath();
  context.moveTo(width * 0.5, height * 0.2);
  context.bezierCurveTo(width * 0.38, height * 0.38, width * 0.63, height * 0.52, width * 0.5, height * 0.75);
  context.stroke();
  context.setLineDash([]);

  drawCloud(width * 0.5, height * 0.31, Math.min(1, width / 650));

  const beaconX = width * 0.5;
  const beaconY = height * 0.75;
  const beaconGlow = context.createRadialGradient(beaconX, beaconY, 1, beaconX, beaconY, 42);
  beaconGlow.addColorStop(0, "rgba(85, 243, 229, 0.4)");
  beaconGlow.addColorStop(1, "rgba(85, 243, 229, 0)");
  context.fillStyle = beaconGlow;
  context.beginPath();
  context.arc(beaconX, beaconY, 42, 0, Math.PI * 2);
  context.fill();

  context.strokeStyle = "rgba(85, 243, 229, 0.86)";
  context.lineWidth = 1.5;
  context.beginPath();
  context.arc(beaconX, beaconY, 12, 0, Math.PI * 2);
  context.stroke();
  context.fillStyle = "#dffffb";
  context.shadowColor = "#55f3e5";
  context.shadowBlur = 14;
  context.beginPath();
  context.arc(beaconX, beaconY, 3, 0, Math.PI * 2);
  context.fill();
  context.shadowBlur = 0;
}

function resizeCanvas() {
  const bounds = canvas.getBoundingClientRect();
  const pixelRatio = window.devicePixelRatio || 1;
  canvas.width = Math.round(bounds.width * pixelRatio);
  canvas.height = Math.round(bounds.height * pixelRatio);
  context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  drawScene(bounds.width, bounds.height);
}

const resizeObserver = new ResizeObserver(resizeCanvas);
resizeObserver.observe(canvas);
resizeCanvas();
