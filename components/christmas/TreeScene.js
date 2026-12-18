// The Christmas tree scene (SVG). Colours are plain attributes, not CSS, so a
// copy of this SVG can be drawn straight into the Story image. Anything marked
// data-ui (hints, drag highlights) is left out of that copy.
import { forwardRef } from 'react';
import { SCENE, TREE, treeHalfWidth, DECORATION_BY_ID } from '@/lib/christmasGame';

const CX = TREE.apexX;

const BAUBLES = {
  red: ['#ff8a96', '#d0283b', '#7a0f1d'],
  gold: ['#fff0b8', '#d4a843', '#7d5c14'],
  teal: ['#c4f3f4', '#4fc3c5', '#1d7072'],
  yellow: ['#fff7b8', '#f4d92f', '#a8862a'],
};
const TREE_COLOURS = {
  classic: ['#46a066', '#256e43', '#12452a'],
  frosted: ['#62ad80', '#2f7d52', '#1b5a3a'],
  poppin: ['#9be6e7', '#4fc3c5', '#1f8487'],
};
const GIFTS = [
  { box: '#d0283b', ribbon: '#f4d92f' },
  { box: '#4fc3c5', ribbon: '#fbf6ec' },
  { box: '#f4d92f', ribbon: '#d0283b' },
];
const LIGHT_COLOURS = ['#ffe14a', '#4fc3c5', '#ff6b7a', '#fbf6ec', '#f6a93b'];
const SKY_STARS = [
  [24, 30, 1.4], [70, 74, 1], [118, 22, 1.2], [262, 28, 1.3], [312, 70, 1], [338, 20, 1.5], [40, 140, 1],
  [326, 150, 1.2], [20, 230, 1], [344, 250, 1.1], [92, 120, 0.8], [282, 112, 0.9], [210, 16, 1],
];

function starPath(outer, inner) {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? inner : outer;
    const a = (Math.PI / 5) * i - Math.PI / 2;
    pts.push(`${(r * Math.cos(a)).toFixed(2)} ${(r * Math.sin(a)).toFixed(2)}`);
  }
  return `M${pts.join(' L')} Z`;
}
const STAR = starPath(19, 8);

// Tiers of the tree: [top, bottom, half width at the bottom, scallops]
const TIERS = [
  [205, 372, 158, 7],
  [112, 270, 116, 5],
  [TREE.apexY, 165, 67, 4],
];

function tierPath(top, bottom, half, scallops) {
  const h = bottom - top;
  const left = CX - half;
  const right = CX + half;
  let d = `M${CX} ${top} C${CX + half * 0.25} ${top + h * 0.35} ${right - half * 0.1} ${bottom - h * 0.2} ${right} ${bottom}`;
  const w = (2 * half) / scallops;
  for (let i = 0; i < scallops; i++) d += ` Q${right - w * (i + 0.5)} ${bottom + 11} ${right - w * (i + 1)} ${bottom}`;
  d += ` C${left + half * 0.1} ${bottom - h * 0.2} ${CX - half * 0.25} ${top + h * 0.35} ${CX} ${top} Z`;
  return d;
}

function snowCapPath(bottom, half, scallops) {
  const right = CX + half;
  const w = (2 * half) / scallops;
  let d = `M${right} ${bottom}`;
  for (let i = 0; i < scallops; i++) d += ` Q${right - w * (i + 0.5)} ${bottom + 11} ${right - w * (i + 1)} ${bottom}`;
  return d;
}

// Garlands (fairy lights, ribbon) hang across the tree at a height.
export function clampSwagY(y) {
  return Math.min(Math.max(y, TREE.apexY + 34), TREE.baseY - 6);
}
function swagGeometry(y) {
  const hw = Math.max(20, treeHalfWidth(y) + 4);
  const p0 = [CX - hw, y - 7];
  const p1 = [CX, y + 18];
  const p2 = [CX + hw, y - 7];
  const at = (t) => [
    (1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * p1[0] + t * t * p2[0],
    (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * p1[1] + t * t * p2[1],
  ];
  return { d: `M${p0[0]} ${p0[1]} Q${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`, at, n: Math.max(4, Math.round((hw * 2) / 24)) };
}

export function Swag({ kind, y }) {
  const g = swagGeometry(y);
  if (kind === 'ribbon') {
    return (
      <g>
        <path d={g.d} fill="none" stroke="#8c0f24" strokeWidth="8" strokeLinecap="round" />
        <path d={g.d} fill="none" stroke="#d0283b" strokeWidth="6" strokeLinecap="round" />
        <path d={g.d} fill="none" stroke="#ff8a96" strokeWidth="1.6" strokeLinecap="round" opacity="0.8" transform="translate(0 -1.6)" />
      </g>
    );
  }
  const bulbs = [];
  for (let i = 0; i < g.n; i++) {
    const [x, by] = g.at((i + 0.5) / g.n);
    const c = LIGHT_COLOURS[i % LIGHT_COLOURS.length];
    bulbs.push(
      <g key={i} transform={`translate(${x.toFixed(1)} ${(by + 3).toFixed(1)})`}>
        <circle r="7" fill={c} opacity="0.28" />
        <circle r="3.4" fill={c} />
        <circle r="1.2" cx="-1" cy="-1" fill="#ffffff" opacity="0.85" />
      </g>
    );
  }
  return (
    <g>
      <path d={g.d} fill="none" stroke="#0f2219" strokeWidth="1.4" />
      {bulbs}
    </g>
  );
}

// One decoration, drawn around (0, 0). `i` varies gift colours.
export function Ornament({ kind, i = 0 }) {
  const def = DECORATION_BY_ID[kind];
  if (!def) return null;
  if (def.cat === 'bauble') {
    const glossy = def.color === 'yellow';
    return (
      <g>
        <path d="M0 -15 C-3 -19 3 -19 0 -15" fill="none" stroke="#c9a24a" strokeWidth="1.2" />
        <rect x="-3" y="-15" width="6" height="4.5" rx="1.2" fill="#c9a24a" />
        <circle r="11.5" fill={`url(#pg-b-${def.color})`} />
        {glossy && <path d="M-11 1 Q0 6 11 1" fill="none" stroke="#4fc3c5" strokeWidth="3" />}
        <ellipse cx="-4.2" cy="-4.5" rx="3.4" ry="2.2" fill="#ffffff" opacity="0.7" transform="rotate(-35 -4.2 -4.5)" />
      </g>
    );
  }
  switch (kind) {
    case 'star':
      return (
        <g>
          <circle r="30" fill="url(#pg-glow)" />
          <path d={STAR} fill="#f4d92f" stroke="#a8822f" strokeWidth="1.6" strokeLinejoin="round" />
          <path d={starPath(8, 3.4)} fill="#fff7b8" opacity="0.9" />
        </g>
      );
    case 'candy':
      return (
        <g transform="rotate(12)">
          <path d="M4 14 L4 -5 A6.5 6.5 0 0 0 -9 -5" fill="none" stroke="#ffffff" strokeWidth="5.4" strokeLinecap="round" />
          <path d="M4 14 L4 -5 A6.5 6.5 0 0 0 -9 -5" fill="none" stroke="#d0283b" strokeWidth="5.4" strokeDasharray="3 3.6" />
        </g>
      );
    case 'bell':
      return (
        <g>
          <path d="M-10 7 C-10 -2 -7 -12 0 -12 C7 -12 10 -2 10 7 L12.5 10 L-12.5 10 Z" fill="url(#pg-b-gold)" stroke="#7d5c14" strokeWidth="0.8" />
          <circle cy="12" r="3" fill="#7d5c14" />
          <path d="M-5 -13 Q0 -18 5 -13" fill="none" stroke="#d0283b" strokeWidth="2.6" strokeLinecap="round" />
        </g>
      );
    case 'bow':
      return (
        <g>
          <path d="M-2 2 L-8 15 L-3 13 L0 17 Z M2 2 L8 15 L3 13 L0 17 Z" fill="#b3122e" />
          <ellipse cx="-7.5" cy="-2" rx="8.5" ry="5.6" fill="#d0283b" transform="rotate(-22 -7.5 -2)" />
          <ellipse cx="7.5" cy="-2" rx="8.5" ry="5.6" fill="#d0283b" transform="rotate(22 7.5 -2)" />
          <circle r="4" cy="-1" fill="#8c0f24" />
        </g>
      );
    case 'snowflake':
      return (
        <g stroke="#ffffff" strokeWidth="2" strokeLinecap="round" fill="none">
          {[0, 60, 120].map((a) => (
            <g key={a} transform={`rotate(${a})`}>
              <path d="M-12 0 L12 0 M7 0 L10 -3.5 M7 0 L10 3.5 M-7 0 L-10 -3.5 M-7 0 L-10 3.5" />
            </g>
          ))}
          <circle r="2" fill="#ffffff" stroke="none" />
        </g>
      );
    case 'gift': {
      const c = GIFTS[i % GIFTS.length];
      return (
        <g>
          <ellipse cy="13" rx="16" ry="3.4" fill="#000000" opacity="0.18" />
          <rect x="-14" y="-8" width="28" height="21" rx="2" fill={c.box} />
          <rect x="-14" y="-8" width="28" height="21" rx="2" fill="#000000" opacity="0.08" />
          <rect x="-16" y="-13" width="32" height="7" rx="2" fill={c.box} />
          <rect x="-3" y="-13" width="6" height="26" fill={c.ribbon} />
          <ellipse cx="-5" cy="-15" rx="5" ry="3" fill="none" stroke={c.ribbon} strokeWidth="2.4" />
          <ellipse cx="5" cy="-15" rx="5" ry="3" fill="none" stroke={c.ribbon} strokeWidth="2.4" />
        </g>
      );
    }
    default:
      return null;
  }
}

// Small icon for the decoration palette.
export function DecorationIcon({ kind }) {
  const def = DECORATION_BY_ID[kind];
  return (
    <svg viewBox="-24 -24 48 48" width="40" height="40" aria-hidden="true" focusable="false">
      {def?.swag ? (
        <g transform="translate(0 -6)">
          {kind === 'ribbon' ? (
            <>
              <path d="M-19 -4 Q0 16 19 -4" fill="none" stroke="#d0283b" strokeWidth="6" strokeLinecap="round" />
              <path d="M-19 -5.5 Q0 14.5 19 -5.5" fill="none" stroke="#ff8a96" strokeWidth="1.4" />
            </>
          ) : (
            <>
              <path d="M-19 -4 Q0 16 19 -4" fill="none" stroke="#cfe7da" strokeWidth="1.2" />
              {[[-13, 3, '#ffe14a'], [-4, 7, '#4fc3c5'], [5, 7, '#ff6b7a'], [14, 2, '#f6a93b']].map(([x, y, c]) => (
                <g key={x} transform={`translate(${x} ${y + 3})`}>
                  <circle r="6" fill={c} opacity="0.3" />
                  <circle r="3.3" fill={c} />
                </g>
              ))}
            </>
          )}
        </g>
      ) : (
        <g transform={kind === 'star' ? 'scale(0.8)' : 'scale(1.05)'}>
          <Ornament kind={kind} />
        </g>
      )}
    </svg>
  );
}

function Defs() {
  return (
    <defs>
      {Object.entries(BAUBLES).map(([name, [hi, mid, lo]]) => (
        <radialGradient key={name} id={`pg-b-${name}`} cx="0.35" cy="0.3" r="0.75">
          <stop offset="0" stopColor={hi} />
          <stop offset="0.5" stopColor={mid} />
          <stop offset="1" stopColor={lo} />
        </radialGradient>
      ))}
      {Object.entries(TREE_COLOURS).map(([name, [light, mid, dark]]) => (
        <linearGradient key={name} id={`pg-tree-${name}`} x1="0" y1="0" x2="1" y2="0.25">
          <stop offset="0" stopColor={light} />
          <stop offset="0.5" stopColor={mid} />
          <stop offset="1" stopColor={dark} />
        </linearGradient>
      ))}
      <radialGradient id="pg-glow" cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor="#ffe14a" stopOpacity="0.75" />
        <stop offset="1" stopColor="#ffe14a" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="pg-halo" cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor="#f4d92f" stopOpacity="0.22" />
        <stop offset="1" stopColor="#f4d92f" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="pg-sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#22050c" />
        <stop offset="1" stopColor="#5a1121" />
      </linearGradient>
      <linearGradient id="pg-snow" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#fbf6ec" />
        <stop offset="1" stopColor="#e4d5b9" />
      </linearGradient>
    </defs>
  );
}

const TreeScene = forwardRef(function TreeScene(
  { decorations, treeStyle = 'classic', dragging = -1, showStarHint = false, className, label, ...rest },
  ref
) {
  const colours = TREE_COLOURS[treeStyle] ? treeStyle : 'classic';
  const order = decorations
    .map((d, index) => ({ ...d, index }))
    .sort((a, b) => Number(Boolean(DECORATION_BY_ID[b.k]?.swag)) - Number(Boolean(DECORATION_BY_ID[a.k]?.swag)));
  let giftNo = 0;

  return (
    <svg
      ref={ref}
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label={label}
      {...rest}
    >
      <Defs />
      <rect width={SCENE.width} height={SCENE.height} fill="url(#pg-sky)" />
      {SKY_STARS.map(([x, y, r]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r={r} fill="#fbf6ec" opacity="0.65" />
      ))}
      <ellipse cx={CX} cy="230" rx="190" ry="210" fill="url(#pg-halo)" />
      <rect x="167" y="360" width="26" height="40" rx="3" fill="#5a3a22" />
      <rect x="180" y="360" width="13" height="40" fill="#000000" opacity="0.18" />
      {TIERS.map(([top, bottom, half, n]) => (
        <g key={top}>
          <path d={tierPath(top, bottom, half, n)} fill={`url(#pg-tree-${colours})`} />
          {colours === 'frosted' && (
            <path d={snowCapPath(bottom, half, n)} fill="none" stroke="#ffffff" strokeWidth="5" strokeLinecap="round" opacity="0.92" />
          )}
        </g>
      ))}
      <path d="M0 404 Q90 376 180 388 T360 398 L360 480 L0 480 Z" fill="url(#pg-snow)" />
      <path d="M0 404 Q90 376 180 388 T360 398" fill="none" stroke="#ffffff" strokeWidth="2" opacity="0.8" />

      {showStarHint && (
        <g data-ui="true" transform={`translate(${TREE.apexX} ${TREE.apexY})`} pointerEvents="none">
          <circle r="22" fill="none" stroke="#f4d92f" strokeWidth="2" strokeDasharray="4 5" opacity="0.85" />
        </g>
      )}

      {order.map((d) => {
        const def = DECORATION_BY_ID[d.k];
        if (!def) return null;
        const isDragged = d.index === dragging;
        const gi = def.id === 'gift' ? giftNo++ : 0;
        if (def.swag) {
          return (
            <g key={d.index} data-index={d.index} style={{ cursor: 'grab' }} opacity={isDragged ? 0.75 : 1}>
              <Swag kind={def.id} y={d.y} />
              <rect data-ui="true" x={CX - treeHalfWidth(d.y) - 4} y={d.y - 12} width={2 * treeHalfWidth(d.y) + 8} height="32" fill="transparent" />
            </g>
          );
        }
        return (
          <g key={d.index} data-index={d.index} transform={`translate(${d.x} ${d.y})${isDragged ? ' scale(1.2)' : ''}`} style={{ cursor: 'grab' }}>
            <circle data-ui="true" r="17" fill="transparent" />
            <Ornament kind={def.id} i={gi} />
          </g>
        );
      })}
    </svg>
  );
});

export default TreeScene;

// A copy of the scene as standalone SVG markup (for the Story image).
export function sceneMarkup(svg, width, height) {
  const clone = svg.cloneNode(true);
  clone.querySelectorAll('[data-ui]').forEach((n) => n.remove());
  clone.removeAttribute('class');
  clone.removeAttribute('style');
  clone.setAttribute('width', String(width));
  clone.setAttribute('height', String(height));
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  clone.querySelectorAll('[style]').forEach((n) => n.removeAttribute('style'));
  return new XMLSerializer().serializeToString(clone);
}
