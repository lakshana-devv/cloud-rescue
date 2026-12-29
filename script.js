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
  context.fillStyle = "rgba(255, 255, 255, 0.88)";
  context.beginPath();
  context.arc(-35, 7, 24, 0, Math.PI * 2);
  context.arc(-8, -8, 34, 0, Math.PI * 2);
  context.arc(24, 5, 25, 0, Math.PI * 2);
  context.roundRect(-58, 4, 108, 27, 14);
  context.fill();
  context.restore();
}

function drawScene(width, height) {
  const sky = context.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, "#b9dcf4");
  sky.addColorStop(1, "#e5f3fc");
  context.fillStyle = sky;
  context.fillRect(0, 0, width, height);

  context.fillStyle = "rgba(255, 255, 255, 0.42)";
  context.beginPath();
  context.arc(width * 0.78, height * 0.26, Math.min(width, height) * 0.09, 0, Math.PI * 2);
  context.fill();

  drawCloud(width * 0.27, height * 0.35, 1);
  drawCloud(width * 0.7, height * 0.62, 0.72);

  const markerX = width * 0.5;
  const markerY = height * 0.48;
  context.strokeStyle = "rgba(255, 255, 255, 0.7)";
  context.lineWidth = 2;
  context.setLineDash([5, 7]);
  context.beginPath();
  context.moveTo(markerX, markerY + 18);
  context.lineTo(markerX, height * 0.82);
  context.stroke();
  context.setLineDash([]);

  context.fillStyle = "#f26e5b";
  context.beginPath();
  context.arc(markerX, markerY, 20, 0, Math.PI * 2);
  context.fill();

  context.fillStyle = "#ffffff";
  context.fillRect(markerX - 3, markerY - 11, 6, 22);
  context.fillRect(markerX - 11, markerY - 3, 22, 6);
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
