// Poppin Christmas tree game: enter an Instagram handle, decorate a tree in
// 60 seconds, get a score and title, then save or share a Story image.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import Icon from '@/components/ui/Icon';
import TreeScene, { DecorationIcon, clampSwagY, sceneMarkup } from './TreeScene';
import { buildStoryCard } from './storyCard';
import { normaliseInstagram } from '@/lib/server/validate';
import { track } from '@/lib/analytics';
import { CONTACT } from '@/lib/config/site';
import {
  DECORATIONS, DECORATION_BY_ID, GAME_SECONDS, MAX_DECORATIONS, MAX_SWAGS_PER_KIND, SCENE, TREE,
  TREE_STYLES, GROUND_Y, scoreTree, treeHalfWidth,
} from '@/lib/christmasGame';
import s from './christmas.module.css';

const HANDLE_KEY = 'pp_xmas_handle';
const MIN_FINISH_MS = 4000;

async function post(path, payload) {
  const res = await fetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload || {}),
    credentials: 'same-origin',
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(json.message || json.errors?.handle || 'Something went wrong. Please try again.');
    err.errors = json.errors;
    throw err;
  }
  return json;
}

const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), hi);

function isIOS() {
  if (typeof navigator === 'undefined') return false;
  return /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}

// Where a decoration lands when added with the keyboard ("Add" without a tap).
function randomSpot(kind) {
  const def = DECORATION_BY_ID[kind];
  if (kind === 'star') return { x: TREE.apexX, y: TREE.apexY };
  if (kind === 'gift') return { x: 70 + Math.random() * 220, y: GROUND_Y + 30 + Math.random() * 40 };
  const y = TREE.apexY + 40 + Math.random() * (TREE.baseY - TREE.apexY - 55);
  if (def?.swag) return { x: TREE.apexX, y };
  const hw = treeHalfWidth(y) * 0.8;
  return { x: TREE.apexX - hw + Math.random() * hw * 2, y };
}

// A finished sample tree for the intro screen.
const SAMPLE = [
  { k: 'lights', x: 180, y: 150 }, { k: 'ribbon', x: 180, y: 240 }, { k: 'lights', x: 180, y: 320 },
  { k: 'star', x: 180, y: 52 }, { k: 'baubleRed', x: 160, y: 120 }, { k: 'baubleGold', x: 205, y: 190 },
  { k: 'baubleTeal', x: 140, y: 210 }, { k: 'baubleYellow', x: 230, y: 280 }, { k: 'candy', x: 120, y: 300 },
  { k: 'bell', x: 255, y: 335 }, { k: 'bow', x: 180, y: 275 }, { k: 'snowflake', x: 105, y: 345 },
  { k: 'baubleRed', x: 210, y: 345 }, { k: 'gift', x: 110, y: 420 }, { k: 'gift', x: 245, y: 425 }, { k: 'gift', x: 280, y: 440 },
];

const SNOW = (
  <div className={s.snow} aria-hidden="true">
    <span />
    <span />
  </div>
);

export default function ChristmasGame() {
  const [phase, setPhase] = useState('intro'); // intro | ready | play | scoring | result | error
  const [handleInput, setHandleInput] = useState('');
  const [handle, setHandle] = useState('');
  const [handleError, setHandleError] = useState('');
  const [treeStyle, setTreeStyle] = useState('classic');
  const [decorations, setDecorations] = useState([]);
  const [selected, setSelected] = useState('baubleRed');
  const [remaining, setRemaining] = useState(GAME_SECONDS * 1000);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [result, setResult] = useState(null);
  const [card, setCard] = useState(null); // { url, file }
  const [cardError, setCardError] = useState('');
  const [shareMsg, setShareMsg] = useState('');
  const [dragIndex, setDragIndex] = useState(-1);
  const [ghost, setGhost] = useState(null); // palette drag preview
  const [ios, setIos] = useState(false);

  const svgRef = useRef(null);
  const game = useRef({ token: '', startedAt: 0, previous: '', finishing: false });
  const drag = useRef(null);
  const paletteDrag = useRef(null);
  const toastTimer = useRef(null);
  const handleRef = useRef(null);

  const live = useMemo(() => scoreTree(decorations), [decorations]);

  // Count the page open (QR scan or direct visit) and prefill a known handle.
  useEffect(() => {
    setIos(isIOS());
    post('/api/christmas-game/visit').catch(() => {});
    try {
      const saved = localStorage.getItem(HANDLE_KEY);
      if (saved) setHandleInput(`@${saved}`);
    } catch {
      /* storage blocked */
    }
  }, []);

  useEffect(() => () => card?.url && URL.revokeObjectURL(card.url), [card]);

  const say = useCallback((text) => {
    setToast(text);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(''), 2200);
  }, []);

  // ---------- Handle gate ----------
  function unlock(e) {
    e.preventDefault();
    const h = normaliseInstagram(handleInput);
    if (!h) {
      setHandleError(h === null ? 'That doesn’t look like an Instagram handle. Use letters, numbers, dots or underscores.' : 'Please enter your Instagram handle to play.');
      handleRef.current?.focus();
      return;
    }
    setHandleError('');
    setHandle(h);
    try {
      localStorage.setItem(HANDLE_KEY, h);
    } catch {
      /* storage blocked */
    }
    setPhase('ready');
    window.scrollTo({ top: 0 });
  }

  // ---------- Round ----------
  async function startGame() {
    setBusy(true);
    setError('');
    try {
      const r = await post('/api/christmas-game/start', { handle, previous: game.current.previous });
      game.current = { token: r.token, startedAt: Date.now(), previous: '', finishing: false };
      setHandle(r.handle);
      setDecorations([]);
      setSelected('baubleRed');
      setRemaining(GAME_SECONDS * 1000);
      setResult(null);
      setCard(null);
      setCardError('');
      setShareMsg('');
      setPhase('play');
      track('xmas_game_start');
      window.scrollTo({ top: 0 });
    } catch (err) {
      if (err.errors?.handle) {
        setHandleError(err.errors.handle);
        setPhase('intro');
      } else setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const finish = useCallback(async () => {
    if (game.current.finishing) return;
    game.current.finishing = true;
    const svg = svgRef.current;
    const sceneSvg = svg ? sceneMarkup(svg, 740, 987) : '';
    const list = decorations;
    setDragIndex(-1);
    drag.current = null;
    setPhase('scoring');
    try {
      const r = await post('/api/christmas-game/complete', { token: game.current.token, decorations: list });
      game.current.previous = r.resultToken;
      setResult(r);
      track('xmas_game_complete', { title: r.title });
      try {
        const blob = await buildStoryCard({ sceneSvg, handle: r.handle, score: r.score, title: r.title });
        const file = new File([blob], `poppin-christmas-tree-${r.handle}.jpg`, { type: 'image/jpeg' });
        setCard({ url: URL.createObjectURL(blob), file });
      } catch (e) {
        console.error(e);
        setCardError('We couldn’t create your picture on this browser. Take a screenshot of your score instead!');
      }
      setPhase('result');
      window.scrollTo({ top: 0 });
    } catch (err) {
      setError(err.message);
      setPhase('error');
    }
  }, [decorations]);

  const finishRef = useRef(finish);
  finishRef.current = finish;

  useEffect(() => {
    if (phase !== 'play') return undefined;
    const tick = () => {
      const left = GAME_SECONDS * 1000 - (Date.now() - game.current.startedAt);
      setRemaining(Math.max(0, left));
      if (left <= 0) finishRef.current();
    };
    tick();
    const id = setInterval(tick, 200);
    return () => clearInterval(id);
  }, [phase]);

  // ---------- Placing and moving decorations ----------
  const place = useCallback(
    (kind, x, y) => {
      const def = DECORATION_BY_ID[kind];
      if (!def) return;
      setDecorations((list) => {
        if (list.length >= MAX_DECORATIONS) {
          say('Your tree is full! Tap “I’m done” to see your score.');
          return list;
        }
        if (def.swag && list.filter((d) => d.k === kind).length >= MAX_SWAGS_PER_KIND) {
          say(`That’s plenty of ${def.label.toLowerCase()}! Try something else.`);
          return list;
        }
        const d = def.swag
          ? { k: kind, x: TREE.apexX, y: clampSwagY(y) }
          : { k: kind, x: clamp(Math.round(x * 10) / 10, 8, SCENE.width - 8), y: clamp(Math.round(y * 10) / 10, 8, SCENE.height - 8) };
        return [...list, d];
      });
    },
    [say]
  );

  function toScene(clientX, clientY) {
    const svg = svgRef.current;
    const m = svg?.getScreenCTM();
    if (!m) return null;
    const p = new DOMPoint(clientX, clientY).matrixTransform(m.inverse());
    return { x: p.x, y: p.y };
  }

  function onScenePointerDown(e) {
    if (phase !== 'play' || (e.pointerType === 'mouse' && e.button !== 0)) return;
    const p = toScene(e.clientX, e.clientY);
    if (!p) return;
    const target = e.target.closest?.('[data-index]');
    if (target) {
      const index = Number(target.getAttribute('data-index'));
      drag.current = { index, start: p, moved: false };
      e.currentTarget.setPointerCapture?.(e.pointerId);
      setDragIndex(index);
      return;
    }
    place(selected, p.x, p.y);
  }

  function onScenePointerMove(e) {
    const d = drag.current;
    if (!d) return;
    const p = toScene(e.clientX, e.clientY);
    if (!p) return;
    if (!d.moved && Math.hypot(p.x - d.start.x, p.y - d.start.y) < 6) return;
    if (!d.moved) say('Drag it off the picture to remove it');
    d.moved = true;
    d.last = p;
    setDecorations((list) =>
      list.map((item, i) => {
        if (i !== d.index) return item;
        if (DECORATION_BY_ID[item.k]?.swag) return { ...item, y: clampSwagY(p.y) };
        return { ...item, x: clamp(p.x, 8, SCENE.width - 8), y: clamp(p.y, 8, SCENE.height - 8) };
      })
    );
  }

  function onScenePointerUp(e) {
    const d = drag.current;
    if (!d) return;
    drag.current = null;
    setDragIndex(-1);
    const p = toScene(e.clientX, e.clientY) || d.last;
    if (!d.moved) {
      // A tap on an existing decoration still adds the selected one there.
      if (p) place(selected, p.x, p.y);
      return;
    }
    if (p && (p.x < -4 || p.x > SCENE.width + 4 || p.y < -4 || p.y > SCENE.height + 4)) {
      setDecorations((list) => list.filter((_, i) => i !== d.index));
      say('Removed');
    }
  }

  function onScenePointerCancel() {
    drag.current = null;
    setDragIndex(-1);
  }

  // Palette: tap to choose, drag onto the tree to place, Enter/Space adds one.
  function onPalettePointerDown(e, kind) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    paletteDrag.current = { kind, x0: e.clientX, y0: e.clientY, active: false };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  }
  function onPalettePointerMove(e) {
    const pd = paletteDrag.current;
    if (!pd) return;
    if (!pd.active && Math.hypot(e.clientX - pd.x0, e.clientY - pd.y0) > 10) {
      // On touch, sideways movement scrolls the palette instead.
      if (e.pointerType !== 'mouse' && Math.abs(e.clientY - pd.y0) < Math.abs(e.clientX - pd.x0)) {
        paletteDrag.current = null;
        return;
      }
      pd.active = true;
      setSelected(pd.kind);
    }
    if (pd.active) setGhost({ kind: pd.kind, x: e.clientX, y: e.clientY });
  }
  function onPalettePointerUp(e) {
    const pd = paletteDrag.current;
    paletteDrag.current = null;
    if (!pd) return;
    setSelected(pd.kind);
    if (!pd.active) return;
    setGhost(null);
    const rect = svgRef.current?.getBoundingClientRect();
    if (rect && e.clientX >= rect.left && e.clientX <= rect.right && e.clientY >= rect.top && e.clientY <= rect.bottom) {
      const p = toScene(e.clientX, e.clientY);
      if (p) place(pd.kind, p.x, p.y);
    }
  }
  function onPaletteKey(e, kind) {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    setSelected(kind);
    const spot = randomSpot(kind);
    place(kind, spot.x, spot.y);
  }

  function undo() {
    setDecorations((list) => list.slice(0, -1));
  }

  // ---------- Save and share ----------
  function logShare(type, method) {
    if (!result?.resultToken) return;
    post('/api/christmas-game/share', { token: result.resultToken, type, method }).catch(() => {});
    track(type === 'share' ? 'xmas_game_share' : 'xmas_game_save', { method });
  }

  function download() {
    const a = document.createElement('a');
    a.href = card.url;
    a.download = card.file.name;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  const canShareFile = () => {
    try {
      return Boolean(card && navigator.canShare && navigator.share && navigator.canShare({ files: [card.file] }));
    } catch {
      return false;
    }
  };

  async function saveToPhone() {
    if (!card) return;
    setShareMsg('');
    // iPhone: the share sheet's "Save Image" puts it straight into Photos.
    if (ios && canShareFile()) {
      try {
        await navigator.share({ files: [card.file] });
        logShare('save', 'share-sheet');
        setShareMsg('Saved! Find it in your Photos.');
        return;
      } catch (err) {
        if (err?.name === 'AbortError') return;
      }
    }
    download();
    logShare('save', 'download');
    setShareMsg(
      ios
        ? 'Your picture is in Files → Downloads. To put it in Photos, press and hold the picture above and choose “Save to Photos”.'
        : 'Saved! Your picture is in your Downloads and gallery. If you can’t find it, press and hold the picture above to save it.'
    );
  }

  async function shareToStory() {
    if (!card) return;
    setShareMsg('');
    if (canShareFile()) {
      try {
        await navigator.share({ files: [card.file] });
        logShare('share', 'share-sheet');
        setShareMsg('Shared! Tag @poppinflea so we can see your tree 🎄');
        return;
      } catch (err) {
        if (err?.name === 'AbortError') return; // closed the share sheet
      }
    }
    download();
    logShare('share', 'download');
    setShareMsg(
      'Your picture is downloading. Open Instagram, tap + → Story, and pick it from your gallery. Tag @poppinflea! If it didn’t download, press and hold the picture above to save it.'
    );
  }

  function playAgain() {
    setPhase('ready');
    setShareMsg('');
    window.scrollTo({ top: 0 });
  }

  // ---------- Screens ----------
  const seconds = Math.ceil(remaining / 1000);
  const elapsed = GAME_SECONDS * 1000 - remaining;
  const starOnTop = live.stats.starOnTop;

  const logo = (
    <Image src="/brand/poppin-logo.png" alt="Poppin" width={640} height={292} priority className={s.logo} sizes="160px" />
  );

  if (phase === 'intro' || phase === 'ready') {
    return (
      <main className={s.page}>
        {SNOW}
        <div className={s.introWrap}>
          <div className={s.introCopy}>
            {logo}
            <p className={s.kicker}>
              <Icon name="sparkle" size={16} /> Exclusive Christmas challenge
            </p>
            <h1 className={s.title}>
              Decorate your <em>Poppin Christmas tree</em>
            </h1>
            <p className={s.lead}>60 seconds. Unlimited sparkle. Build your tree, earn your festive title and share it to your Story.</p>

            {phase === 'intro' ? (
              <form className={s.gate} onSubmit={unlock} noValidate>
                <label htmlFor="xmas-handle" className={s.gateLabel}>
                  Enter your Instagram handle to unlock your Poppin experience!
                </label>
                <div className={`${s.handleField} ${handleError ? s.handleBad : ''}`}>
                  <span aria-hidden="true">
                    <Icon name="instagram" size={20} />
                  </span>
                  <input
                    ref={handleRef}
                    id="xmas-handle"
                    name="handle"
                    value={handleInput}
                    onChange={(e) => setHandleInput(e.target.value)}
                    placeholder="@yourhandle"
                    autoComplete="off"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    maxLength={60}
                    required
                    aria-invalid={handleError ? 'true' : undefined}
                    aria-describedby={handleError ? 'xmas-handle-error' : 'xmas-handle-hint'}
                  />
                </div>
                {handleError ? (
                  <p id="xmas-handle-error" className={s.fieldError} role="alert">
                    {handleError}
                  </p>
                ) : (
                  <p id="xmas-handle-hint" className={s.fieldHint}>
                    Your handle goes on your result card. We keep it with your score for Poppin’s Christmas campaign.
                  </p>
                )}
                <button type="submit" className={`btn btn-primary ${s.bigBtn}`}>
                  Unlock the game <Icon name="arrowRight" />
                </button>
              </form>
            ) : (
              <div className={s.gate}>
                <p className={s.hello}>
                  Hi <strong>@{handle}</strong>! Ready?
                </p>
                <ul className={s.rules}>
                  <li>
                    <b>Tap</b> a decoration, then <b>tap the tree</b> to place it. Or drag it on.
                  </li>
                  <li>
                    <b>Drag</b> decorations to move them; drag one off the picture to remove it.
                  </li>
                  <li>
                    More <b>variety</b>, more <b>colours</b>, a <b>star on top</b> and <b>gifts underneath</b> score higher.
                  </li>
                </ul>
                <fieldset className={s.styles}>
                  <legend>Pick your tree</legend>
                  {TREE_STYLES.map((t) => (
                    <button
                      type="button"
                      key={t.id}
                      className={s.styleChip}
                      aria-pressed={treeStyle === t.id}
                      onClick={() => setTreeStyle(t.id)}
                    >
                      <span className={`${s.swatch} ${s[`sw_${t.id}`]}`} aria-hidden="true" />
                      {t.label}
                    </button>
                  ))}
                </fieldset>
                {error && (
                  <p className={s.fieldError} role="alert">
                    {error}
                  </p>
                )}
                <button type="button" className={`btn btn-primary ${s.bigBtn}`} onClick={startGame} disabled={busy}>
                  {busy ? 'Getting your tree ready…' : `Start the ${GAME_SECONDS}-second challenge`} <Icon name="clock" />
                </button>
                <button type="button" className={s.linkBtn} onClick={() => setPhase('intro')}>
                  Not @{handle}? Change handle
                </button>
              </div>
            )}
          </div>
          <div className={s.introArt} aria-hidden="true">
            <TreeScene decorations={SAMPLE} treeStyle={phase === 'ready' ? treeStyle : 'classic'} className={s.introScene} />
            <span className={`${s.sticker} ${s.stickerA}`}>Poppin Superstar?</span>
            <span className={`${s.sticker} ${s.stickerB}`}>60s</span>
          </div>
        </div>
        <footer className={s.foot}>
          <a href="/">poppinflea.in</a> · <a href={CONTACT.instagramUrl} target="_blank" rel="noopener noreferrer">@poppinflea</a> ·{' '}
          <a href="/privacy">Privacy</a>
        </footer>
      </main>
    );
  }

  if (phase === 'play' || phase === 'scoring') {
    return (
      <main className={`${s.page} ${s.playPage}`}>
        <div className={s.playWrap}>
          <header className={s.hud}>
            <span className={s.hudHandle}>@{handle}</span>
            <span className={s.hudScore} aria-live="off">
              <b>{live.total}</b> pts · {live.title}
            </span>
            <span className={`${s.hudTime} ${seconds <= 10 ? s.hurry : ''}`} role="timer" aria-label={`${seconds} seconds left`}>
              <Icon name="clock" size={16} /> {seconds}s
            </span>
            <span className={s.bar} aria-hidden="true">
              <span style={{ transform: `scaleX(${remaining / (GAME_SECONDS * 1000)})` }} />
            </span>
          </header>

          <div className={s.board}>
            <div className={s.sceneBox}>
              <TreeScene
                ref={svgRef}
                decorations={decorations}
                treeStyle={treeStyle}
                dragging={dragIndex}
                showStarHint={!starOnTop && phase === 'play'}
                className={s.scene}
                label={`Your Christmas tree with ${decorations.length} decorations`}
                onPointerDown={onScenePointerDown}
                onPointerMove={onScenePointerMove}
                onPointerUp={onScenePointerUp}
                onPointerCancel={onScenePointerCancel}
              />
              {toast && (
                <p className={s.toast} role="status">
                  {toast}
                </p>
              )}
              {phase === 'scoring' && (
                <div className={s.scoring} role="status">
                  <strong>{remaining <= 0 ? 'Time’s up!' : 'Nice work!'}</strong>
                  <span>Judging your tree…</span>
                </div>
              )}
            </div>

            <div className={s.side}>
              <p className={s.paletteLabel} id="palette-label">
                {DECORATION_BY_ID[selected]?.label}
                {DECORATION_BY_ID[selected]?.hint ? <em> · {DECORATION_BY_ID[selected].hint}</em> : null}
              </p>
              <div className={s.palette} role="toolbar" aria-labelledby="palette-label">
                {DECORATIONS.map((d) => (
                  <button
                    type="button"
                    key={d.id}
                    className={s.item}
                    aria-pressed={selected === d.id}
                    aria-label={`${d.label}. Press Enter to add one`}
                    title={d.label}
                    onPointerDown={(e) => onPalettePointerDown(e, d.id)}
                    onPointerMove={onPalettePointerMove}
                    onPointerUp={onPalettePointerUp}
                    onPointerCancel={() => {
                      paletteDrag.current = null;
                      setGhost(null);
                    }}
                    onKeyDown={(e) => onPaletteKey(e, d.id)}
                    disabled={phase !== 'play'}
                  >
                    <DecorationIcon kind={d.id} />
                    <span>{d.label.replace(' bauble', '')}</span>
                  </button>
                ))}
              </div>
              <div className={s.actions}>
                <button type="button" className={`btn btn-sm ${s.lightBtn}`} onClick={undo} disabled={!decorations.length || phase !== 'play'}>
                  Undo
                </button>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => finish()}
                  disabled={!decorations.length || elapsed < MIN_FINISH_MS || phase !== 'play'}
                >
                  I’m done <Icon name="check" size={16} />
                </button>
              </div>
            </div>
          </div>
        </div>
        {ghost && (
          <div className={s.ghost} style={{ transform: `translate(${ghost.x}px, ${ghost.y}px)` }} aria-hidden="true">
            <DecorationIcon kind={ghost.kind} />
          </div>
        )}
      </main>
    );
  }

  if (phase === 'error') {
    return (
      <main className={s.page}>
        {SNOW}
        <div className={s.center}>
          {logo}
          <h1 className={s.title}>Oops!</h1>
          <p className={s.lead}>{error}</p>
          <button type="button" className={`btn btn-primary ${s.bigBtn}`} onClick={playAgain}>
            Play again <Icon name="refresh" />
          </button>
        </div>
      </main>
    );
  }

  // Result
  return (
    <main className={s.page}>
      {SNOW}
      <div className={s.resultWrap}>
        <div className={s.resultCard}>
          {card ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={card.url} alt={`Your Poppin Christmas tree, ${result.score} points, ${result.title}`} className={s.storyImg} />
          ) : (
            <div className={s.storyFallback}>{cardError || 'Creating your picture…'}</div>
          )}
        </div>
        <div className={s.resultCopy}>
          <p className={s.kicker}>
            <Icon name="star" size={16} /> Your festive title
          </p>
          <h1 className={s.resultTitle}>{result.title}</h1>
          <p className={s.resultScore}>
            <b>{result.score}</b> points · @{result.handle}
          </p>
          <p className={s.lead}>{result.line}</p>
          <ul className={s.breakdown}>
            <li>
              {result.stats.categories}/{result.stats.totalCategories} kinds of decoration
            </li>
            <li>{result.stats.colours} bauble colours</li>
            <li>{result.stats.starOnTop ? 'Star on top ✓' : 'No star on top'}</li>
            <li>{result.stats.giftsUnder} gifts under the tree</li>
          </ul>
          {result.tips?.length > 0 && <p className={s.tips}>To score higher: {result.tips.join(' · ')}.</p>}

          <div className={s.shareBtns}>
            <button type="button" className={`btn btn-primary ${s.bigBtn}`} onClick={saveToPhone} disabled={!card}>
              <Icon name="download" /> Save to phone
            </button>
            <button type="button" className={`btn ${s.igBtn} ${s.bigBtn}`} onClick={shareToStory} disabled={!card}>
              <Icon name="instagram" /> Share to Instagram Story
            </button>
          </div>
          {ios && card && !shareMsg && <p className={s.fieldHint}>On iPhone, choose “Save Image” to put it in Photos.</p>}
          <p className={s.shareMsg} role="status" aria-live="polite">
            {shareMsg}
          </p>
          <div className={s.again}>
            <button type="button" className={`btn ${s.lightBtn}`} onClick={playAgain}>
              <Icon name="refresh" /> Play again
            </button>
            <a className={`btn ${s.lightBtn}`} href={CONTACT.instagramUrl} target="_blank" rel="noopener noreferrer">
              Follow @poppinflea <Icon name="arrowUpRight" />
            </a>
          </div>
        </div>
      </div>
    </main>
  );
}
