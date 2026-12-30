/*
 * First-visit loading screen.
 *
 * Rendered from _document (outside the React tree) with inline CSS and a tiny
 * inline script, so it paints with the very first HTML bytes, before any JS
 * bundle or font has loaded. It animates only transform and opacity (GPU
 * friendly), shows once per browser session, never on /admin or /brand-kit,
 * and always gets out of the way: it hides when the page has loaded (but not
 * before MIN_MS, so the whole animation plays, ~3.6 s) and no later than
 * MAX_MS.
 */

import { CHRISTMAS_GAME_PATH } from '@/lib/christmasGame';

const MIN_MS = 3600;
const MAX_MS = 4800;
const KEY = 'pp_splash_seen';

// Hidden pages that skip the splash are matched by a hash of their path, so
// this script (sent with every page) never spells out their address.
const pathHash = (p) => {
  let h = 0;
  for (let i = 0; i < p.length; i++) h = (h * 31 + p.charCodeAt(i)) | 0;
  return h;
};
const HIDDEN = [CHRISTMAS_GAME_PATH, `${CHRISTMAS_GAME_PATH}/`].map(pathHash);

// Runs in <head>, before the splash is painted: decide whether to skip it.
export const splashHeadScript = `try{var p=location.pathname,x=0;for(var i=0;i<p.length;i++)x=(x*31+p.charCodeAt(i))|0;if(sessionStorage.getItem('${KEY}')||/^\\/(admin|brand-kit)(\\/|$)/.test(p)||${JSON.stringify(HIDDEN)}.indexOf(x)>-1||/[?&]nosplash\\b/.test(location.search))document.documentElement.classList.add('pp-nosplash')}catch(e){}`;

// Runs right after the splash markup: schedule its exit.
const bodyScript = `(function(){var d=document,h=d.documentElement,s=d.getElementById('pp-splash');if(!s)return;if(h.classList.contains('pp-nosplash')){s.remove();return}
try{sessionStorage.setItem('${KEY}','1')}catch(e){}
var t0=Date.now(),done=false;function hide(){if(done)return;done=true;s.classList.add('pp-out');setTimeout(function(){s.remove()},520)}
function ready(){setTimeout(hide,Math.max(0,${MIN_MS}-(Date.now()-t0)))}
if(d.readyState==='complete')ready();else window.addEventListener('load',ready);setTimeout(hide,${MAX_MS});
s.addEventListener('click',hide)})();`;

// Confetti pieces burst out of the logo: [x, y, rotate, colour, shape]
const PIECES = [
  [-150, -95, 200, 'y', 'dot'],
  [-175, 10, -120, 't', 'bar'],
  [-130, 105, 90, 'r', 'dot'],
  [-60, -135, 160, 't', 'bar'],
  [45, -140, -150, 'c', 'dot'],
  [130, -105, 140, 'r', 'bar'],
  [180, -15, -200, 'y', 'dot'],
  [150, 95, 110, 't', 'bar'],
  [70, 140, -90, 'y', 'dot'],
  [-30, 150, 180, 'c', 'bar'],
];

const SNOW = [8, 22, 37, 54, 68, 83, 93];

// The logo in 10 pieces, all in one sprite (public/brand/poppin-logo-pieces.webp,
// one 560×256 frame per piece, stacked). Stacked in place they make the exact
// logo. [animation, transform origin, start delay in s]
const LOGO_SPRITE = '/brand/poppin-logo-pieces.webp';
const LOGO_PIECES = [
  ['pop', '10% 79%', 0.15], // P
  ['pop', '25% 76%', 0.27], // O
  ['pop', '41% 74%', 0.39], // P
  ['pop', '57% 72%', 0.51], // P
  ['pop', '69% 70%', 0.63], // i
  ['pop', '84% 66%', 0.75], // N
  ['flick', '95% 20%', 0.92], // ’
  ['slide', '52% 90%', 1.08], // FUN
  ['spin', '68% 77%', 1.2], // &
  ['slide', '86% 86%', 1.32], // FLEA
];

export const splashCss = `
#pp-splash{position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;overflow:hidden;
background:radial-gradient(120% 90% at 50% 42%,#5a1121 0%,#2b0710 52%,#1a0409 100%);
transition:opacity .45s ease,visibility .45s;-webkit-tap-highlight-color:transparent;contain:strict}
.pp-nosplash #pp-splash{display:none}
#pp-splash.pp-out{opacity:0;visibility:hidden;pointer-events:none}
#pp-splash .pp-stage{position:relative;display:grid;justify-items:center;gap:1.6rem;transform:translateY(-2vh)}
#pp-splash.pp-out .pp-stage{transform:translateY(-2vh) scale(1.06);transition:transform .45s ease}
#pp-splash .pp-logo-wrap{position:relative;width:min(70vw,400px);aspect-ratio:560/256;display:grid;place-items:center}
#pp-splash .pp-logo{position:relative;width:100%;aspect-ratio:560/256;animation:pp-float 2.6s ease-in-out 2.1s infinite;will-change:transform}
#pp-splash .pp-pc{position:absolute;inset:0;overflow:hidden;opacity:0;transform-origin:var(--o);will-change:transform,opacity;
animation:pp-letter .7s cubic-bezier(.25,1.4,.5,1) var(--d) forwards,pp-wave 2.4s ease-in-out calc(var(--d) + 1.15s) infinite}
#pp-splash .pp-pc img{position:absolute;left:0;top:calc(var(--k) * -100%);width:100%;height:1000%;max-width:none;display:block}
#pp-splash .pp-flick{animation:pp-flick .55s cubic-bezier(.2,1.5,.45,1) var(--d) forwards,pp-wiggle 2.4s ease-in-out calc(var(--d) + 1.1s) infinite}
#pp-splash .pp-slide{animation:pp-slide .55s cubic-bezier(.2,1.3,.4,1) var(--d) forwards}
#pp-splash .pp-spin{animation:pp-spin .6s cubic-bezier(.2,1.3,.4,1) var(--d) forwards}
#pp-splash .pp-glow{position:absolute;inset:-35% -20%;border-radius:50%;
background:radial-gradient(closest-side,rgba(244,217,47,.28),rgba(244,217,47,0));opacity:0;animation:pp-glow 2.4s ease-in-out .2s infinite;will-change:transform,opacity}
#pp-splash .pp-ring{position:absolute;left:50%;top:50%;width:150px;height:150px;margin:-75px 0 0 -75px;border-radius:50%;
border:3px solid #f4d92f;opacity:0;transform:scale(.3);animation:pp-ring 1.2s ease-out 1.45s forwards}
#pp-splash .pp-ring.pp-r2{border-color:#4fc3c5;animation-delay:1.57s}
#pp-splash .pp-bit{position:absolute;left:50%;top:50%;width:10px;height:10px;margin:-5px 0 0 -5px;border-radius:50%;opacity:0;
transform:translate(0,0) scale(.2);animation:pp-burst 1.3s cubic-bezier(.15,.8,.3,1) 1.47s forwards}
#pp-splash .pp-bit.bar{width:5px;height:14px;margin:-7px 0 0 -2.5px;border-radius:3px}
#pp-splash .y{background:#f4d92f}#pp-splash .t{background:#4fc3c5}#pp-splash .r{background:#e8475a}#pp-splash .c{background:#fbf6ec}
#pp-splash .pp-snow{position:absolute;top:-12px;width:6px;height:6px;border-radius:50%;background:rgba(251,246,236,.55);
animation:pp-fall 5.5s linear infinite}
#pp-splash .pp-dots{display:flex;gap:.55rem;opacity:0;animation:pp-in .35s ease 1.5s forwards}
#pp-splash .pp-dots i{width:11px;height:11px;border-radius:50%;animation:pp-bounce .9s cubic-bezier(.4,0,.2,1) infinite}
#pp-splash .pp-dots i:nth-child(2){animation-delay:.15s}#pp-splash .pp-dots i:nth-child(3){animation-delay:.3s}
#pp-splash .pp-tag{margin:0;font:600 clamp(.72rem,.66rem + .3vw,.85rem)/1.4 system-ui,-apple-system,'Segoe UI',sans-serif;letter-spacing:.22em;text-transform:uppercase;
color:#e3c987;text-align:center;opacity:0;animation:pp-in .4s ease 1.6s forwards}
#pp-splash .pp-tag b{color:#fbf6ec;font-weight:700}
#pp-splash .pp-tag span{display:inline-block;white-space:nowrap}
@media (max-width:420px){#pp-splash .pp-tag{letter-spacing:.16em;padding:0 1rem}}
@keyframes pp-letter{0%{opacity:0;transform:translateY(38%) scale(.25,.2)}40%{opacity:1;transform:translateY(-12%) scale(.88,1.2)}68%{transform:translateY(2%) scale(1.14,.86)}86%{transform:translateY(-1%) scale(.97,1.04)}100%{opacity:1;transform:none}}
@keyframes pp-wave{0%,64%,100%{transform:none}74%{transform:translateY(-5%) scale(.97,1.05)}84%{transform:translateY(1%) scale(1.03,.97)}}
@keyframes pp-flick{0%{opacity:0;transform:rotate(-220deg) scale(.2)}70%{opacity:1;transform:rotate(18deg) scale(1.25)}100%{opacity:1;transform:none}}
@keyframes pp-wiggle{0%,66%,100%{transform:none}74%{transform:rotate(14deg)}82%{transform:rotate(-8deg)}90%{transform:rotate(3deg)}}
@keyframes pp-slide{0%{opacity:0;transform:translateX(-14%) rotate(-7deg)}60%{opacity:1;transform:translateX(1.5%) rotate(2deg)}100%{opacity:1;transform:none}}
@keyframes pp-spin{0%{opacity:0;transform:rotate(-360deg) scale(.2)}70%{opacity:1;transform:rotate(12deg) scale(1.15)}100%{opacity:1;transform:none}}
@keyframes pp-float{0%,100%{transform:translateY(0) rotate(0)}50%{transform:translateY(-6px) rotate(-1deg)}}
@keyframes pp-glow{0%,100%{opacity:.55;transform:scale(.92)}50%{opacity:1;transform:scale(1.04)}}
@keyframes pp-ring{0%{opacity:.9;transform:scale(.3)}62%,100%{opacity:0;transform:scale(2.3)}}
@keyframes pp-burst{0%{opacity:1;transform:translate(0,0) scale(.2) rotate(0)}48%{opacity:1}
70%,100%{opacity:0;transform:translate(var(--x),var(--y)) scale(1) rotate(var(--r))}}
@keyframes pp-fall{0%{transform:translate3d(0,0,0)}100%{transform:translate3d(18px,110vh,0)}}
@keyframes pp-bounce{0%,100%{transform:translateY(0)}40%{transform:translateY(-10px)}}
@keyframes pp-in{to{opacity:1}}
@media (prefers-reduced-motion:reduce){
#pp-splash .pp-logo{animation:none}#pp-splash .pp-pc{animation:pp-in .3s ease forwards;transform:none}
#pp-splash .pp-glow,#pp-splash .pp-ring,#pp-splash .pp-bit,#pp-splash .pp-snow{display:none}
#pp-splash .pp-dots i{animation:none}#pp-splash.pp-out .pp-stage{transform:translateY(-2vh)}}
`;

export default function Splash({ tagline }) {
  return (
    <>
      <div id="pp-splash" aria-hidden="true">
        {SNOW.map((left, i) => (
          <span
            key={left}
            className="pp-snow"
            style={{ left: `${left}%`, animationDelay: `${-i * 0.8}s`, animationDuration: `${4.5 + (i % 3)}s` }}
          />
        ))}
        <div className="pp-stage">
          <div className="pp-logo-wrap">
            <span className="pp-glow" />
            <span className="pp-ring" />
            <span className="pp-ring pp-r2" />
            {PIECES.map(([x, y, r, colour, shape], i) => (
              <span
                key={i}
                className={`pp-bit ${colour}${shape === 'bar' ? ' bar' : ''}`}
                style={{ '--x': `${x}px`, '--y': `${y}px`, '--r': `${r}deg` }}
              />
            ))}
            <span className="pp-logo">
              {LOGO_PIECES.map(([kind, origin, delay], k) => (
                <span key={k} className={`pp-pc${kind === 'pop' ? '' : ` pp-${kind}`}`} style={{ '--k': k, '--o': origin, '--d': `${delay}s` }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={LOGO_SPRITE} alt="" width={560} height={2560} fetchPriority={k === 0 ? 'high' : undefined} />
                </span>
              ))}
            </span>
          </div>
          <div className="pp-dots">
            <i className="y" />
            <i className="t" />
            <i className="r" />
          </div>
          <p className="pp-tag" dangerouslySetInnerHTML={{ __html: tagline }} />
        </div>
      </div>
      <script dangerouslySetInnerHTML={{ __html: bodyScript }} />
    </>
  );
}
