// Analizador de Luz – EL Zone + Waveform
// Versión: un único canvas de análisis, mismo tamaño para EL Zone y Waveform.

const EL_ZONES = [
  { name: "Zona -5",   min: 0.0,  max: 0.03, color: "#000000" },
  { name: "Zona -4",   min: 0.03, max: 0.06, color: "#2E1A47" },
  { name: "Zona -3",   min: 0.06, max: 0.10, color: "#0056A6" },
  { name: "Zona -2",   min: 0.10, max: 0.18, color: "#0096C7" },
  { name: "Zona -1",   min: 0.18, max: 0.30, color: "#00D6D9" },
  { name: "Zona -1/2", min: 0.30, max: 0.36, color: "#78DCA0" },
  { name: "Zona 0",    min: 0.36, max: 0.46, color: "#BEBEBE" },
  { name: "Zona +1/2", min: 0.46, max: 0.56, color: "#FFE8A1" },
  { name: "Zona +1",   min: 0.56, max: 0.70, color: "#FFD74D" },
  { name: "Zona +2",   min: 0.70, max: 0.82, color: "#FF9C39" },
  { name: "Zona +3",   min: 0.82, max: 0.92, color: "#F2453D" },
  { name: "Zona +4",   min: 0.92, max: 0.97, color: "#F78EA5" },
  { name: "Zona +5",   min: 0.97, max: 1.00, color: "#FBD8E5" }
];

const RAW_EXTENSIONS = ["arw", "cr2", "cr3", "nef", "raf", "dng"];

const state = {
  img: null,
  imageData: null,
  width: 0,
  height: 0,
  mode: "elzone",
  waveformMode: "luma"
};

document.addEventListener("DOMContentLoaded", () => {
  const imageInput       = document.getElementById("imageInput");
  const fileNameSpan     = document.getElementById("fileName");
  const calibrationBtn   = document.getElementById("calibrationBtn");
  const originalCanvas   = document.getElementById("originalCanvas");
  const analysisCanvas   = document.getElementById("analysisCanvas");
  const zoneScale        = document.getElementById("zoneScale");
  const modeElZoneBtn    = document.getElementById("modeElZone");
  const modeWaveformBtn  = document.getElementById("modeWaveform");
  const waveformControls = document.getElementById("waveformControls");
  const waveformModeSel  = document.getElementById("waveformMode");

  const originalCtx = originalCanvas.getContext("2d");
  const analysisCtx = analysisCanvas.getContext("2d");

  renderZoneScale(zoneScale);

  calibrationBtn.addEventListener("click", () => {
    const img = createCalibrationImage();
    fileNameSpan.textContent = "Escala 0–100 IRE";
    handleLoadedImage(img, originalCanvas, originalCtx, analysisCanvas, analysisCtx);
  });

  imageInput.addEventListener("change", (event) => {
    const file = event.target.files[0];
    if (!file) return;

    fileNameSpan.textContent = file.name;
    const ext = (file.name.split(".").pop() || "").toLowerCase();

    if (RAW_EXTENSIONS.includes(ext)) {
      alert("Por ahora la app trabaja solo con JPG / PNG. Convertí el RAW antes.");
      event.target.value = "";
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        handleLoadedImage(img, originalCanvas, originalCtx, analysisCanvas, analysisCtx);
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });

  modeElZoneBtn.addEventListener("click", () => {
    if (state.mode === "elzone") return;
    state.mode = "elzone";
    modeElZoneBtn.classList.add("active");
    modeWaveformBtn.classList.remove("active");
    waveformControls.style.display = "none";
    zoneScale.style.display = "flex";
    rerenderAnalysis(analysisCanvas, analysisCtx);
  });

  modeWaveformBtn.addEventListener("click", () => {
    if (state.mode === "waveform") return;
    state.mode = "waveform";
    modeWaveformBtn.classList.add("active");
    modeElZoneBtn.classList.remove("active");
    waveformControls.style.display = "flex";
    zoneScale.style.display = "none";
    rerenderAnalysis(analysisCanvas, analysisCtx);
  });

  waveformModeSel.addEventListener("change", (e) => {
    state.waveformMode = e.target.value;
    if (state.mode === "waveform") {
      rerenderAnalysis(analysisCanvas, analysisCtx);
    }
  });

  waveformControls.style.display = "none";
  zoneScale.style.display = "flex";
});

function handleLoadedImage(img, originalCanvas, originalCtx, analysisCanvas, analysisCtx) {
  const maxDimension = window.innerWidth < 700 ? 650 : 900;

  const imgW = img.width;
  const imgH = img.height;
  const scale = Math.min(1, maxDimension / Math.max(imgW, imgH));

  const targetW = Math.round(imgW * scale);
  const targetH = Math.round(imgH * scale);

  const workCanvas = document.createElement("canvas");
  workCanvas.width = targetW;
  workCanvas.height = targetH;
  const workCtx = workCanvas.getContext("2d");
  workCtx.drawImage(img, 0, 0, targetW, targetH);

  const imageData = workCtx.getImageData(0, 0, targetW, targetH);

  state.img = img;
  state.imageData = imageData;
  state.width = targetW;
  state.height = targetH;

  originalCanvas.width = targetW;
  originalCanvas.height = targetH;
  originalCtx.putImageData(imageData, 0, 0);

  analysisCanvas.width = targetW;
  analysisCanvas.height = targetH;

  rerenderAnalysis(analysisCanvas, analysisCtx);
}

function rerenderAnalysis(canvas, ctx) {
  if (!state.imageData) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    return;
  }

  canvas.width = state.width;
  canvas.height = state.height;

  if (state.mode === "elzone") {
    drawElZone(state.imageData, canvas, ctx);
  } else {
    drawWaveform(state.imageData, canvas, ctx, state.waveformMode);
  }
}

function createCalibrationImage() {
  const steps = 11;
  const width = 1100;
  const height = 400;

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");

  const barWidth = width / steps;

  for (let i = 0; i < steps; i++) {
    const ire = i * 10;
    const norm = ire / 100;
    const gray = Math.round(norm * 255);

    ctx.fillStyle = `rgb(${gray},${gray},${gray})`;
    ctx.fillRect(i * barWidth, 0, barWidth, height);
  }

  const img = new Image();
  img.src = canvas.toDataURL("image/png");
  return img;
}

function drawElZone(imageData, canvas, ctx) {
  const { width, height, data } = imageData;

  const falseData = ctx.createImageData(width, height);
  const fd = falseData.data;

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const a = data[i + 3];

    const Y = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    const n = Y / 255;

    const zone = getZoneForLuma(n);
    const c = hexToRgb(zone.color);

    fd[i] = c.r;
    fd[i + 1] = c.g;
    fd[i + 2] = c.b;
    fd[i + 3] = a;
  }

  ctx.putImageData(falseData, 0, 0);
}

function getZoneForLuma(l) {
  const v = Math.max(0, Math.min(1, l));
  for (let i = 0; i < EL_ZONES.length; i++) {
    const z = EL_ZONES[i];
    const last = i === EL_ZONES.length - 1;
    if (last) {
      if (v >= z.min && v <= z.max) return z;
    } else {
      if (v >= z.min && v < z.max) return z;
    }
  }
  return EL_ZONES[0];
}

function drawWaveform(imageData, canvas, ctx, mode) {
  const { width, height, data } = imageData;
  const W = canvas.width;
  const H = canvas.height;

  ctx.fillStyle = "#020617";
  ctx.fillRect(0, 0, W, H);

  ctx.font = "10px system-ui, sans-serif";

  for (let ire = 0; ire <= 100; ire += 10) {
    const y = H - (ire / 100) * H;

    ctx.strokeStyle = ire % 20 === 0 ? "#4b5563" : "#1f2937";
    ctx.lineWidth = ire % 20 === 0 ? 1.2 : 0.7;

    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();

    if (ire % 20 === 0) {
      ctx.fillStyle = "#ffffff";
      ctx.fillText(`${ire} IRE`, 4, y - 2);
    }
  }

  const xScale = W / width;
  const yScale = H;
  const stepX = 1;
  const stepY = 2;

  if (mode === "rgb") {
    const bandWidth = W / 3;

    for (let sx = 0; sx < width; sx += stepX) {
      for (let sy = 0; sy < height; sy += stepY) {
        const idx = (sy * width + sx) * 4;

        const nr = data[idx]     / 255;
        const ng = data[idx + 1] / 255;
        const nb = data[idx + 2] / 255;

        const nx = sx / width;

        ctx.fillStyle = "rgba(255,60,60,0.7)";
        ctx.fillRect(nx * bandWidth + 0 * bandWidth, H - nr * H, 1, 1);

        ctx.fillStyle = "rgba(60,255,120,0.7)";
        ctx.fillRect(nx * bandWidth + 1 * bandWidth, H - ng * H, 1, 1);

        ctx.fillStyle = "rgba(80,160,255,0.7)";
        ctx.fillRect(nx * bandWidth + 2 * bandWidth, H - nb * H, 1, 1);
      }
    }

  } else {
    ctx.fillStyle = "rgba(0,255,102,0.9)";

    for (let sx = 0; sx < width; sx += stepX) {
      for (let sy = 0; sy < height; sy += stepY) {
        const idx = (sy * width + sx) * 4;

        const r = data[idx];
        const g = data[idx + 1];
        const b = data[idx + 2];

        const Y = 0.2126 * r + 0.7152 * g + 0.0722 * b;
        const n = Y / 255;

        const x = sx * xScale;
        const y = H - n * yScale;

        ctx.fillRect(x, y, 1, 1);
      }
    }
  }
}

function renderZoneScale(container) {
  container.innerHTML = "";
  const zones = [...EL_ZONES]; // sombras a la izquierda, altas luces a la derecha

  zones.forEach((zone) => {
    const block = document.createElement("div");
    block.className = "zone-block";

    const swatch = document.createElement("div");
    swatch.className = "zone-swatch";
    swatch.style.backgroundColor = zone.color;

    const label = document.createElement("div");
    label.className = "zone-label";
    label.textContent = zone.name;

    block.appendChild(swatch);
    block.appendChild(label);
    container.appendChild(block);
  });
}

function hexToRgb(hex) {
  const c = hex.replace("#", "");
  let r, g, b;
  if (c.length === 3) {
    r = parseInt(c[0] + c[0], 16);
    g = parseInt(c[1] + c[1], 16);
    b = parseInt(c[2] + c[2], 16);
  } else {
    r = parseInt(c.slice(0, 2), 16);
    g = parseInt(c.slice(2, 4), 16);
    b = parseInt(c.slice(4, 6), 16);
  }
  return { r, g, b };
}
