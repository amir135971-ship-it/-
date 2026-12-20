import * as THREE from 'three';
import { BAY_LABELS, BAY_POSITIONS } from './solver';
import { BayIndex } from './types';

export function createTrainerBoardTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 2048;
  const h = 934; // matches 13.6 x 6.2 aspect ratio
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Base dark anodized slate / phenolic board
  ctx.fillStyle = '#1e252d';
  ctx.fillRect(0, 0, w, h);

  // Subtle horizontal brushed grain
  for (let i = 0; i < 650; i++) {
    const y = Math.random() * h;
    const alpha = Math.random() * 0.032;
    ctx.fillStyle = Math.random() > 0.5 ? `rgba(255,255,255,${alpha})` : `rgba(0,0,0,${alpha * 1.4})`;
    ctx.fillRect(0, y, w, 1 + Math.random() * 1.5);
  }

  // Fine technical coordinate grid
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
  ctx.lineWidth = 1;
  const step = 48;
  for (let x = step; x < w; x += step) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = step; y < h; y += step) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  // Outer engraved double border
  ctx.strokeStyle = 'rgba(203, 213, 225, 0.24)';
  ctx.lineWidth = 3;
  ctx.strokeRect(26, 26, w - 52, h - 52);
  ctx.strokeStyle = 'rgba(203, 213, 225, 0.09)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(38, 38, w - 76, h - 76);

  // Mapping helper from 3D board coords (x: -6.8..6.8, z: -3.1..3.1) to canvas px
  const toPx = (x3: number, z3: number): [number, number] => [
    ((x3 + 6.8) / 13.6) * w,
    ((z3 + 3.1) / 6.2) * h,
  ];

  // Subtle bay silkscreen footprints
  (Object.keys(BAY_POSITIONS) as unknown as BayIndex[]).forEach((idx) => {
    const bayIdx = Number(idx) as BayIndex;
    const [bx, , bz] = BAY_POSITIONS[bayIdx];
    const [cx, cy] = toPx(bx, bz);
    const bw = (2.38 / 13.6) * w;
    const bh = (2.56 / 6.2) * h;

    // Slight recessed darker bay pad
    ctx.fillStyle = 'rgba(15, 23, 32, 0.45)';
    roundRectPath(ctx, cx - bw / 2, cy - bh / 2, bw, bh, 18);
    ctx.fill();

    // Dashed silkscreen outline
    ctx.save();
    ctx.setLineDash([12, 8]);
    ctx.strokeStyle = 'rgba(203, 213, 225, 0.26)';
    ctx.lineWidth = 2.5;
    roundRectPath(ctx, cx - bw / 2, cy - bh / 2, bw, bh, 18);
    ctx.stroke();
    ctx.restore();

    // Corner mounting crosshairs
    const pad = 16;
    const corners = [
      [cx - bw / 2 + pad, cy - bh / 2 + pad],
      [cx + bw / 2 - pad, cy - bh / 2 + pad],
      [cx - bw / 2 + pad, cy + bh / 2 - pad],
      [cx + bw / 2 - pad, cy + bh / 2 - pad],
    ];
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.35)';
    ctx.lineWidth = 2;
    for (const [qx, qy] of corners) {
      ctx.beginPath();
      ctx.arc(qx, qy, 6, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Engraved Bay code above each bay
    ctx.fillStyle = 'rgba(226, 232, 240, 0.62)';
    ctx.font = '600 26px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`BAY ${BAY_LABELS[bayIdx]}`, cx, cy - bh / 2 - 28);
  });

  // Top edge technical title silkscreen (subtle)
  ctx.fillStyle = 'rgba(226, 232, 240, 0.5)';
  ctx.font = '600 22px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ctx.fillText('LIGHTING SWITCH TRAINER  ·  220V ~ 50Hz', 68, 72);

  // Instructor credit silkscreen on top-right corner of board
  ctx.save();
  ctx.direction = 'rtl';
  ctx.fillStyle = 'rgba(226, 232, 240, 0.78)';
  ctx.font = '600 28px "Vazirmatn", sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('مدرس امیر حسینی زاد', w - 68, 72);
  ctx.restore();

  // Subtle wire lane color ticks along bottom edge
  const legend = [
    { color: '#dc2626', text: 'L' },
    { color: '#d97706', text: 'L1' },
    { color: '#7c3aed', text: 'L2' },
    { color: '#2563eb', text: 'N' },
  ];
  let lx = w - 82;
  for (const item of legend.reverse()) {
    ctx.fillStyle = 'rgba(226, 232, 240, 0.68)';
    ctx.font = '600 20px "JetBrains Mono", monospace';
    ctx.textAlign = 'right';
    ctx.fillText(item.text, lx, h - 68);
    const tw = ctx.measureText(item.text).width;
    ctx.fillStyle = item.color;
    ctx.fillRect(lx - tw - 28, h - 75, 18, 14);
    lx -= tw + 64;
  }

  // Subtle mounting cable channel guides (horizontal dashed hairlines)
  ctx.save();
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 10]);
  const [, channelTopY] = toPx(0, -1.62);
  const [, channelBotY] = toPx(0, 2.08);
  ctx.beginPath();
  ctx.moveTo(150, channelTopY);
  ctx.lineTo(w - 150, channelTopY);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(150, channelBotY);
  ctx.lineTo(w - 150, channelBotY);
  ctx.stroke();
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createBenchSurfaceTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Cool architectural light concrete/matte laminate table
  ctx.fillStyle = '#dde3ea';
  ctx.fillRect(0, 0, size, size);

  // Delicate stone/laminate speckle
  for (let i = 0; i < 4500; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = Math.random() * 1.4;
    ctx.fillStyle =
      Math.random() > 0.5 ? 'rgba(255,255,255,0.22)' : 'rgba(100,116,139,0.06)';
    ctx.fillRect(x, y, r, r);
  }

  // Soft drafting mat lines
  ctx.strokeStyle = 'rgba(100, 116, 139, 0.08)';
  ctx.lineWidth = 1;
  for (let i = 0; i < size; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createLabelBadgeTexture(
  text: string,
  bgColor = '#111827',
  fgColor = '#f8fafc',
  borderColor = 'rgba(255,255,255,0.2)',
  maxAnisotropy = 4,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 96;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = bgColor;
  roundRectPath(ctx, 6, 6, canvas.width - 12, canvas.height - 12, 16);
  ctx.fill();

  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 4;
  roundRectPath(ctx, 6, 6, canvas.width - 12, canvas.height - 12, 16);
  ctx.stroke();

  ctx.fillStyle = fgColor;
  ctx.font = '700 44px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 2);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createGlowSpriteTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(255, 248, 214, 1)');
  grad.addColorStop(0.2, 'rgba(255, 214, 112, 0.78)');
  grad.addColorStop(0.48, 'rgba(245, 158, 11, 0.28)');
  grad.addColorStop(1, 'rgba(245, 158, 11, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const w = 512;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, w, h);

  const grad = ctx.createRadialGradient(w / 2, h / 2, w * 0.14, w / 2, h / 2, w * 0.49);
  grad.addColorStop(0, 'rgba(15, 23, 42, 0.55)');
  grad.addColorStop(0.55, 'rgba(15, 23, 42, 0.24)');
  grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.scale(1, 0.56);
  ctx.translate(-w / 2, -h / 2);
  ctx.fillStyle = grad;
  ctx.fillRect(0, -100, w, h + 200);
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}
