// Christmas game: the one universal QR code for every influencer, and what
// players did, grouped by the Instagram handle they typed in (self-reported).
import { useCallback, useEffect, useMemo, useState } from 'react';
import Icon from '../ui/Icon';
import { api, fmtDate } from './api';
import a from './admin.module.css';

const QR = '/api/admin/christmas-game/qr';

function Stat({ label, value, hint, accent }) {
  return (
    <div className={`${a.stat} ${accent ? a.statAccent : ''}`}>
      <span className={a.statLabel}>{label}</span>
      <span className={a.statValue}>{value}</span>
      {hint && <span className={a.statHint}>{hint}</span>}
    </div>
  );
}

export default function ChristmasGamePanel() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [copied, setCopied] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setData(await api('/api/admin/christmas-game'));
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const t = data?.totals;
  const n = (v) => (loading && !data ? '…' : (v ?? 0).toLocaleString('en-IN'));
  const rows = useMemo(() => {
    const term = q.trim().toLowerCase().replace(/^@/, '');
    return (data?.handles || []).filter((h) => !term || h.handle.includes(term));
  }, [data, q]);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(data.url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  return (
    <section aria-labelledby="xmas-title">
      <div className={a.panelHead}>
        <div>
          <h2 id="xmas-title">Christmas game</h2>
          <p className={a.muted}>Hidden page · one QR code for every influencer · handles are self-reported</p>
        </div>
        <div className="btn-row">
          <button className="btn btn-outline btn-sm" onClick={load} disabled={loading}>
            <Icon name="refresh" /> {loading ? 'Loading…' : 'Refresh'}
          </button>
          <a className="btn btn-outline btn-sm" href="/api/admin/christmas-game?format=csv">
            <Icon name="download" /> CSV by handle
          </a>
          <a className="btn btn-outline btn-sm" href="/api/admin/christmas-game?format=csv&kind=events">
            <Icon name="download" /> CSV of all events
          </a>
        </div>
      </div>
      {error && <p className={a.error}>{error}</p>}

      <div className={`${a.card} ${a.qrCard}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className={a.qrImg} src={`${QR}?format=svg`} alt="Universal QR code for the Poppin Christmas game" width="200" height="200" />
        <div>
          <h3>Universal QR code</h3>
          <p className={a.muted}>
            Give every influencer this same code. Scanning it opens the game directly. The page is hidden from the website menus and search engines,
            but it isn’t password-protected: anyone with the link can play.
          </p>
          <span className={a.qrUrl}>{data?.url || 'https://www.poppinflea.in/christmas-game'}</span>
          <div className="btn-row">
            <a className="btn btn-burgundy btn-sm" href={`${QR}?format=png&download=1`}>
              <Icon name="download" /> Download PNG
            </a>
            <a className="btn btn-outline btn-sm" href={`${QR}?format=svg&download=1`}>
              <Icon name="download" /> Download SVG
            </a>
            <button type="button" className="btn btn-outline btn-sm" onClick={copyLink} disabled={!data}>
              <Icon name="link" /> {copied ? 'Copied!' : 'Copy link'}
            </button>
            <a className="btn btn-outline btn-sm" href="/christmas-game" target="_blank" rel="noopener noreferrer">
              <Icon name="external" /> Open game
            </a>
          </div>
        </div>
      </div>

      <div className={a.statGrid}>
        <Stat accent label="Scans / visits" value={n(t?.visits)} hint="Refreshes within 30 min not counted" />
        <Stat label="Unique visitors" value={n(t?.uniqueVisitors)} hint={t ? `${t.visitsWithoutHandle} visit${t.visitsWithoutHandle === 1 ? '' : 's'} with no handle entered yet` : ''} />
        <Stat label="Games started" value={n(t?.starts)} hint={t ? `${t.handles} handle${t.handles === 1 ? '' : 's'}` : ''} />
        <Stat label="Games completed" value={n(t?.completions)} hint={t ? `${t.completionRate}% of started` : ''} />
        <Stat label="Story shares" value={n(t?.shares)} hint={t ? `${t.shareRate}% of completed` : ''} />
        <Stat label="Saved to phone" value={n(t?.saves)} />
        <Stat label="Replays" value={n(t?.replays)} />
        <Stat label="Average score" value={n(t?.averageScore)} hint={t ? `Top score ${t.topScore}` : ''} />
      </div>

      <div className={a.gameCols}>
        <div className={a.card}>
          <h3>Top-performing handles</h3>
          {data?.top?.length ? (
            <ol className={a.topList}>
              {data.top.map((h) => (
                <li key={h.handle}>
                  <a href={`https://www.instagram.com/${h.handle}/`} target="_blank" rel="noopener noreferrer">
                    @{h.handle}
                  </a>
                  <span className={a.muted}>
                    {h.shares} shares · {h.completions} games · best {h.bestScore}
                  </span>
                </li>
              ))}
            </ol>
          ) : (
            <p className={a.muted}>No games played yet.</p>
          )}
          <p className={a.muted} style={{ marginTop: '0.8rem' }}>
            Ranked by engagement: Story shares ×3, saves ×2, games completed and replays ×1.
          </p>
        </div>
        <div className={a.card}>
          <h3>Festive titles earned</h3>
          {data && Object.keys(data.titles).length ? (
            <ul style={{ listStyle: 'none', display: 'grid', gap: '0.5rem' }}>
              {['Poppin Superstar', 'Ornament Master', 'Festive Artist', 'Christmas Rookie'].map((title) => (
                <li key={title}>
                  <strong>{data.titles[title] || 0}</strong> {title}
                </li>
              ))}
            </ul>
          ) : (
            <p className={a.muted}>Titles appear after the first finished game.</p>
          )}
        </div>
      </div>

      <div className={a.toolbar} style={{ gridTemplateColumns: 'minmax(220px, 1fr)' }}>
        <label className={a.search}>
          <Icon name="search" size={18} />
          <span className="visually-hidden">Search handles</span>
          <input className={a.input} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search Instagram handle…" />
        </label>
      </div>
      <div className={a.tableWrap}>
        <table className={a.table}>
          <thead>
            <tr>
              <th>Instagram handle</th>
              <th>Visits</th>
              <th>Started</th>
              <th>Completed</th>
              <th>Replays</th>
              <th>Shares</th>
              <th>Saves</th>
              <th>Best score</th>
              <th>Last active</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((h) => (
              <tr key={h.handle}>
                <td data-label="Handle">
                  <a href={`https://www.instagram.com/${h.handle}/`} target="_blank" rel="noopener noreferrer">
                    @{h.handle}
                  </a>
                </td>
                <td data-label="Visits">{h.visits}</td>
                <td data-label="Started">{h.starts}</td>
                <td data-label="Completed">{h.completions}</td>
                <td data-label="Replays">{h.replays}</td>
                <td data-label="Shares">{h.shares}</td>
                <td data-label="Saves">{h.saves}</td>
                <td data-label="Best score">
                  {h.bestScore}
                  {h.bestTitle ? <span className={a.muted}> · {h.bestTitle}</span> : null}
                </td>
                <td data-label="Last active">{fmtDate(h.lastSeen)}</td>
              </tr>
            ))}
            {data && !rows.length && (
              <tr>
                <td colSpan={9} className={a.empty}>
                  {q ? 'No handle matches that search.' : 'No players yet. Share the QR code to get started!'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
