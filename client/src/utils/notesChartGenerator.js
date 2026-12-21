import { getCategoryLabel, getIngredientPhotoForNote, parseOccasions } from './format';
import { resolveProductTheme } from './productTheme';

function loadCanvasImage(src) {
  return new Promise((resolve) => {
    if (!src) {
      resolve(null);
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function wrapTextLines(ctx, text, maxWidth, maxLines = 2) {
  const words = String(text || '')
    .replace(/\s+/g, ' ')
    .trim()
    .split(' ')
    .filter(Boolean);
  if (!words.length) return ['Curated studio accord'];
  const lines = [];
  let line = '';
  for (const w of words) {
    const candidate = line ? `${line} ${w}` : w;
    if (ctx.measureText(candidate).width <= maxWidth) {
      line = candidate;
    } else {
      if (line) lines.push(line);
      line = w;
      if (lines.length >= maxLines) break;
    }
  }
  if (line && lines.length < maxLines) lines.push(line);
  if (lines.length === maxLines) {
    const joined = lines.join(' ');
    if (joined.length < words.join(' ').length) {
      lines[maxLines - 1] = `${lines[maxLines - 1].replace(/[.,;:·-]+$/, '')}…`;
    }
  }
  return lines;
}

function drawCoverImage(ctx, img, x, y, w, h, radius) {
  ctx.save();
  drawRoundedRect(ctx, x, y, w, h, radius);
  ctx.clip();
  if (img && img.naturalWidth && img.naturalHeight) {
    const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
    const dw = img.naturalWidth * scale;
    const dh = img.naturalHeight * scale;
    ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
  } else {
    ctx.fillStyle = '#E7EDE0';
    ctx.fillRect(x, y, w, h);
  }
  ctx.restore();
}

/**
 * Render a 3:4 (900x1200) high-resolution PNG Olfactive Notes Chart for the 5th gallery slot.
 */
export async function generateNotesChartCanvas(product, explicitTheme = null) {
  if (typeof document === 'undefined') {
    throw new Error('Notes Chart generator requires a browser environment.');
  }

  const theme = explicitTheme || resolveProductTheme(product || {});
  const W = 900;
  const H = 1200;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable.');

  // Ensure display fonts are ready if loaded
  if (document.fonts?.ready) {
    try {
      await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 400))]);
    } catch {
      // Safe fallback to Georgia / sans-serif
    }
  }

  // Background gradient synced with product theme
  const bgGrad = ctx.createLinearGradient(0, 0, W * 0.4, H);
  bgGrad.addColorStop(0, theme.bgTop || '#FFFFFF');
  bgGrad.addColorStop(0.55, theme.bgMid || '#FAF6F0');
  bgGrad.addColorStop(1, theme.bgBottom || '#F2E7D7');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  // Ambient halo accents
  const radialTop = ctx.createRadialGradient(W * 0.85, H * 0.1, 20, W * 0.85, H * 0.1, 420);
  radialTop.addColorStop(0, theme.glow || 'rgba(156,175,136,0.22)');
  radialTop.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = radialTop;
  ctx.fillRect(0, 0, W, H);

  const radialBottom = ctx.createRadialGradient(W * 0.15, H * 0.88, 20, W * 0.15, H * 0.88, 380);
  radialBottom.addColorStop(0, theme.glow || 'rgba(232,65,44,0.12)');
  radialBottom.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = radialBottom;
  ctx.fillRect(0, 0, W, H);

  // Outer fine studio frame
  drawRoundedRect(ctx, 28, 28, W - 56, H - 56, 40);
  ctx.strokeStyle = theme.border || '#D5DEC9';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Header section
  const padX = 68;
  ctx.fillStyle = theme.accent || '#E8412C';
  ctx.font = '800 18px Manrope, system-ui, sans-serif';
  ctx.fillText('UNIVERSAL FRAGRANCE  •  OLFACTIVE NOTES MAP', padX, 94);

  // Format/Category badge on top right
  const formatText = String(
    product?.format_label || getCategoryLabel(product?.category) || 'Perfume Craft'
  ).toUpperCase();
  ctx.font = '800 15px Manrope, system-ui, sans-serif';
  const badgeW = Math.min(270, ctx.measureText(formatText).width + 36);
  drawRoundedRect(ctx, W - padX - badgeW, 68, badgeW, 38, 19);
  ctx.fillStyle = theme.chipBg || '#E7EDE0';
  ctx.fill();
  ctx.fillStyle = theme.chipText || theme.accent || '#1E261B';
  ctx.textAlign = 'center';
  ctx.fillText(formatText, W - padX - badgeW / 2, 92, badgeW - 24);
  ctx.textAlign = 'left';

  // Product Name (large luxury heading)
  ctx.fillStyle = theme.ink || '#1E261B';
  ctx.font = '700 58px "Cormorant Garamond", Georgia, serif';
  const nameLines = wrapTextLines(ctx, product?.name || 'Signature Blend', W - padX * 2, 2);
  let cursorY = 166;
  for (const nl of nameLines) {
    ctx.fillText(nl, padX, cursorY);
    cursorY += 62;
  }

  // Short Notes tagline
  const shortLine = String(
    product?.short_notes || 'Crafted botanical & aromatic notes'
  ).trim();
  ctx.fillStyle = theme.muted || '#53604E';
  ctx.font = '600 22px Manrope, system-ui, sans-serif';
  ctx.fillText(shortLine, padX, cursorY + 4, W - padX * 2);

  // Accent divider
  const divY = cursorY + 32;
  ctx.fillStyle = theme.border || '#D5DEC9';
  ctx.fillRect(padX, divY, W - padX * 2, 2);
  ctx.fillStyle = theme.accent || '#E8412C';
  ctx.fillRect(padX, divY, 120, 3);

  // Three Tier Rows
  const topText = product?.top_notes || product?.short_notes || 'Bergamot peel · Fresh spices';
  const heartText = product?.heart_notes || product?.short_notes || 'Floral botanicals · Warm heart';
  const baseText = product?.base_notes || 'Sandalwood · Skin musk · Amber';

  const topAsset = getIngredientPhotoForNote(topText, 'top');
  const heartAsset = getIngredientPhotoForNote(heartText, 'heart');
  const baseAsset = getIngredientPhotoForNote(baseText, 'base');

  const [topImg, heartImg, baseImg] = await Promise.all([
    loadCanvasImage(topAsset.photo),
    loadCanvasImage(heartAsset.photo),
    loadCanvasImage(baseAsset.photo)
  ]);

  const tiers = [
    {
      eyebrow: '01  •  TOP NOTES  (FIRST IMPRESSION)',
      timing: '0 – 30 mins',
      text: topText,
      img: topImg,
      tag: topAsset.tag
    },
    {
      eyebrow: '02  •  HEART / MID NOTES  (THE CORE)',
      timing: '1 – 4 hours',
      text: heartText,
      img: heartImg,
      tag: heartAsset.tag
    },
    {
      eyebrow: '03  •  BASE NOTES  (LASTING TRAIL)',
      timing: '4 – 12+ hours',
      text: baseText,
      img: baseImg,
      tag: baseAsset.tag
    }
  ];

  const cardsTop = divY + 32;
  const bottomReserved = 185;
  const availH = H - cardsTop - bottomReserved;
  const gapY = 22;
  const cardH = Math.floor((availH - gapY * 2) / 3);
  const cardW = W - padX * 2;

  tiers.forEach((tier, i) => {
    const cy = cardsTop + i * (cardH + gapY);

    // Card surface
    ctx.save();
    ctx.shadowColor = 'rgba(20, 27, 19, 0.08)';
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 10;
    drawRoundedRect(ctx, padX, cy, cardW, cardH, 28);
    ctx.fillStyle = theme.cardBg || '#FFFFFF';
    ctx.fill();
    ctx.restore();

    drawRoundedRect(ctx, padX, cy, cardW, cardH, 28);
    ctx.strokeStyle = theme.border || '#D5DEC9';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Left photo square
    const imgSize = cardH - 36;
    const imgX = padX + 18;
    const imgY = cy + 18;
    drawCoverImage(ctx, tier.img, imgX, imgY, imgSize, imgSize, 20);
    drawRoundedRect(ctx, imgX, imgY, imgSize, imgSize, 20);
    ctx.strokeStyle = theme.borderSoft || '#E2E8DA';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Right text content
    const tx = imgX + imgSize + 28;
    const maxTw = padX + cardW - tx - 26;

    ctx.fillStyle = theme.accent || '#E8412C';
    ctx.font = '800 15px Manrope, system-ui, sans-serif';
    ctx.fillText(tier.eyebrow, tx, cy + 44, maxTw);

    // Timing badge top-right of card
    ctx.fillStyle = theme.surfaceBg || '#F7F5EF';
    ctx.font = '700 13px Manrope, system-ui, sans-serif';
    const timeW = ctx.measureText(tier.timing).width + 24;
    drawRoundedRect(ctx, padX + cardW - timeW - 22, cy + 24, timeW, 28, 14);
    ctx.fill();
    ctx.fillStyle = theme.muted || '#53604E';
    ctx.textAlign = 'center';
    ctx.fillText(tier.timing, padX + cardW - timeW / 2 - 22, cy + 42);
    ctx.textAlign = 'left';

    // Notes body
    ctx.fillStyle = theme.ink || '#1E261B';
    ctx.font = '700 26px Manrope, system-ui, sans-serif';
    const lines = wrapTextLines(ctx, tier.text, maxTw, 2);
    let ly = cy + 90;
    for (const l of lines) {
      ctx.fillText(l, tx, ly);
      ly += 34;
    }

    // Accord tag
    ctx.fillStyle = theme.muted || '#53604E';
    ctx.font = '600 15px Manrope, system-ui, sans-serif';
    ctx.fillText(`Accord: ${tier.tag}`, tx, cy + cardH - 24, maxTw);
  });

  // Footer Mood & Occasion strip
  const footerY = H - 148;
  drawRoundedRect(ctx, padX, footerY, cardW, 84, 24);
  ctx.fillStyle = theme.surfaceBg || '#F7F5EF';
  ctx.fill();
  ctx.strokeStyle = theme.border || '#D5DEC9';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const feelingText = String(product?.feeling || 'Warm, refined & skin-close').trim();
  const occasionsList = parseOccasions(product?.occasions);
  const occasionsText = occasionsList.length ? occasionsList.slice(0, 3).join(' • ') : 'Daily & Evening Wear';

  ctx.fillStyle = theme.accent || '#E8412C';
  ctx.font = '800 13px Manrope, system-ui, sans-serif';
  ctx.fillText('MOOD & FEELING', padX + 24, footerY + 30);
  ctx.fillStyle = theme.ink || '#1E261B';
  ctx.font = '700 20px Manrope, system-ui, sans-serif';
  ctx.fillText(feelingText, padX + 24, footerY + 60, cardW * 0.45);

  ctx.fillStyle = theme.accent || '#E8412C';
  ctx.font = '800 13px Manrope, system-ui, sans-serif';
  ctx.fillText('IDEAL FOR', padX + cardW * 0.52, footerY + 30);
  ctx.fillStyle = theme.ink || '#1E261B';
  ctx.font = '700 20px Manrope, system-ui, sans-serif';
  ctx.fillText(occasionsText, padX + cardW * 0.52, footerY + 60, cardW * 0.44);

  return canvas;
}

export async function generateNotesChartBlob(product, explicitTheme = null) {
  const canvas = await generateNotesChartCanvas(product, explicitTheme);
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('Could not export Notes Chart PNG.'));
          return;
        }
        resolve(blob);
      },
      'image/png',
      0.94
    );
  });
}

export async function generateNotesChartDataUrl(product, explicitTheme = null) {
  const canvas = await generateNotesChartCanvas(product, explicitTheme);
  return canvas.toDataURL('image/png', 0.92);
}

export async function uploadGeneratedNotesChart({ product, theme = null, token }) {
  const blob = await generateNotesChartBlob(product, theme);
  const safeName =
    String(product?.name || 'fragrance')
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'fragrance';
  const file = new File([blob], `${safeName}-notes-chart.png`, { type: 'image/png' });
  const fd = new FormData();
  fd.append('image', file);
  const res = await fetch('/api/admin/upload', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: fd
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Failed to upload auto-generated Notes Chart');
  }
  return data.image_url;
}
