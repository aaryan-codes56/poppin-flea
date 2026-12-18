// Builds the 1080×1920 (9:16) Instagram Story image of a finished tree, in the
// browser, with a canvas. Returns a JPEG Blob.

export const STORY = { width: 1080, height: 1920 };
const TREE_BOX = { x: 170, y: 430, w: 740, h: 987 }; // 3:4, the scene's ratio

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Could not load ${src.slice(0, 40)}`));
    img.src = src;
  });
}

function cssFont(varName, fallback) {
  const v = getComputedStyle(document.documentElement).getPropertyValue(varName).trim();
  return v || fallback;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// Shrinks the font until the text fits the width.
function fitText(ctx, text, maxWidth, size, build) {
  let s = size;
  ctx.font = build(s);
  while (ctx.measureText(text).width > maxWidth && s > 18) {
    s -= 2;
    ctx.font = build(s);
  }
  return s;
}

// Fixed confetti/snow so every card looks the same for the same tree.
const SPARKS = [
  [80, 260, 6, '#f4d92f'], [1000, 300, 7, '#4fc3c5'], [60, 760, 5, '#fbf6ec'], [1020, 820, 6, '#f4d92f'],
  [110, 1180, 7, '#4fc3c5'], [990, 1260, 5, '#fbf6ec'], [150, 1520, 6, '#f4d92f'], [940, 1580, 7, '#4fc3c5'],
  [70, 1820, 5, '#fbf6ec'], [1010, 1800, 6, '#f4d92f'], [520, 60, 4, '#fbf6ec'], [300, 120, 5, '#4fc3c5'],
  [800, 110, 5, '#f4d92f'], [40, 520, 4, '#fbf6ec'], [1045, 560, 4, '#fbf6ec'], [40, 1400, 4, '#f4d92f'],
];

export async function buildStoryCard({ sceneSvg, handle, score, title }) {
  const display = cssFont('--font-fraunces', 'Georgia, serif');
  const body = cssFont('--font-manrope', 'system-ui, sans-serif');
  await Promise.all([
    document.fonts?.load(`700 64px ${display}`),
    document.fonts?.load(`italic 600 56px ${display}`),
    document.fonts?.load(`800 48px ${body}`),
  ]).catch(() => {});

  const [logo, tree] = await Promise.all([
    loadImage('/brand/poppin-logo.png'),
    loadImage(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(sceneSvg)}`),
  ]);

  const canvas = document.createElement('canvas');
  canvas.width = STORY.width;
  canvas.height = STORY.height;
  const ctx = canvas.getContext('2d');
  const W = STORY.width;

  // Background
  const bg = ctx.createRadialGradient(W / 2, 760, 80, W / 2, 900, 1300);
  bg.addColorStop(0, '#6b1526');
  bg.addColorStop(0.55, '#3f0b18');
  bg.addColorStop(1, '#1a040a');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, STORY.height);
  for (const [x, y, r, c] of SPARKS) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = c;
    ctx.globalAlpha = 0.75;
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Logo
  const logoW = 300;
  const logoH = (logo.height / logo.width) * logoW;
  ctx.drawImage(logo, (W - logoW) / 2, 64, logoW, logoH);

  // Headline
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#fbf6ec';
  fitText(ctx, 'I MADE MY OWN', 900, 60, (s) => `700 ${s}px ${display}`);
  ctx.fillText('I MADE MY OWN', W / 2, 300);
  ctx.fillStyle = '#f4d92f';
  const line2 = 'POPPIN CHRISTMAS TREE! 🎄✨';
  fitText(ctx, line2, 960, 60, (s) => `700 ${s}px ${display}`);
  ctx.fillText(line2, W / 2, 378);

  // Tree, in a white frame with an offset "sticker" shadow
  const { x, y, w, h } = TREE_BOX;
  roundRect(ctx, x + 18, y + 18, w, h, 40);
  ctx.fillStyle = '#4fc3c5';
  ctx.fill();
  roundRect(ctx, x - 14, y - 14, w + 28, h + 28, 46);
  ctx.fillStyle = '#fbf6ec';
  ctx.fill();
  ctx.save();
  roundRect(ctx, x, y, w, h, 34);
  ctx.clip();
  ctx.drawImage(tree, x, y, w, h);
  ctx.restore();

  // Score sticker on the frame's right edge, over the night sky
  const sx = x + w - 24;
  const sy = y + 150;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(0.14);
  ctx.beginPath();
  ctx.arc(8, 8, 118, 0, Math.PI * 2);
  ctx.fillStyle = '#1e1416';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 0, 118, 0, Math.PI * 2);
  ctx.fillStyle = '#f4d92f';
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#1e1416';
  ctx.stroke();
  ctx.fillStyle = '#2b0710';
  ctx.font = `800 26px ${body}`;
  ctx.fillText('SCORE', 0, -40);
  fitText(ctx, String(score), 190, 92, (s) => `700 ${s}px ${display}`);
  ctx.fillText(String(score), 0, 44);
  ctx.font = `700 24px ${body}`;
  ctx.fillText('POINTS', 0, 80);
  ctx.restore();

  // Handle and title
  const by = y + h + 110;
  ctx.fillStyle = '#f4d92f';
  fitText(ctx, `@${handle}`, 900, 60, (s) => `800 ${s}px ${body}`);
  ctx.fillText(`@${handle}`, W / 2, by);

  const label = title.toUpperCase();
  ctx.font = `800 36px ${body}`;
  const tw = ctx.measureText(label).width + 80;
  roundRect(ctx, (W - tw) / 2 + 6, by + 36 + 6, tw, 76, 38);
  ctx.fillStyle = '#1e1416';
  ctx.fill();
  roundRect(ctx, (W - tw) / 2, by + 36, tw, 76, 38);
  ctx.fillStyle = '#4fc3c5';
  ctx.fill();
  ctx.fillStyle = '#1e1416';
  ctx.fillText(label, W / 2, by + 87);

  ctx.fillStyle = '#fbf6ec';
  ctx.font = `italic 600 52px ${display}`;
  ctx.fillText('Can you make one better?', W / 2, by + 210);

  ctx.globalAlpha = 0.75;
  ctx.font = `700 32px ${body}`;
  ctx.fillText('poppinflea.in  ·  @poppinflea', W / 2, STORY.height - 56);
  ctx.globalAlpha = 1;

  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not create the image'))), 'image/jpeg', 0.92)
  );
}
