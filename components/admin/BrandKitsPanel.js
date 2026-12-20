// Brand kits: ask confirmed vendors for their logo, tagline, description,
// photos and owner photo, review what they send, and publish it to /lineup.
import { useEffect, useMemo, useRef, useState } from 'react';
import Icon from '../ui/Icon';
import { api, fmtDate } from './api';
import { KIT_STATUSES } from '@/lib/config/brandKit';
import { imgUrl } from '@/lib/images';
import a from './admin.module.css';

export function KitBadge({ status }) {
  const tone = KIT_STATUSES.find((s) => s.key === status)?.tone || 'neutral';
  return <span className={`${a.badge} ${a[`tone_${tone}`]}`}>{status}</span>;
}

function waLink(phone, text) {
  return `https://wa.me/91${phone}?text=${encodeURIComponent(text)}`;
}

function kitWhatsApp(kit, deadlineLabel) {
  const name = kit.contactName ? kit.contactName.split(' ')[0] : 'there';
  return `Hi ${name}! Poppin team here 🎄 We'd love to feature ${kit.brandName} on the Poppin Winter Carnival website line-up. Please add your logo, tagline, brand story, 3–5 photos and an owner photo here (takes 5 minutes): ${kit.link}${deadlineLabel ? `\nPlease send it by ${deadlineLabel}.` : '\nPlease send it as soon as possible 🙏'}`;
}

function CopyButton({ text, label = 'Copy link' }) {
  const [done, setDone] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      window.prompt('Copy this link:', text);
    }
    setDone(true);
    setTimeout(() => setDone(false), 1800);
  }
  return (
    <button type="button" className="btn btn-outline btn-sm" onClick={copy}>
      <Icon name={done ? 'check' : 'link'} /> {done ? 'Copied' : label}
    </button>
  );
}

function KitDrawer({ kit, deadlineLabel, onClose, onChanged }) {
  const [note, setNote] = useState(kit.reviewNote || '');
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const closeRef = useRef(null);
  const submitted = Boolean(kit.submittedAt);

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  async function act(action, extra = {}) {
    if (action === 'publish' && !confirm(`Publish ${kit.brandName} on the website line-up?`)) return;
    if (action === 'unpublish' && !confirm(`Take ${kit.brandName} off the website line-up?`)) return;
    setBusy(action);
    setError('');
    setMsg('');
    try {
      await api(`/api/admin/brand-kits/${kit.ref}`, { method: 'PATCH', body: { action, ...extra } });
      setMsg(action === 'publish' ? 'Published — it’s on the line-up now and the vendor has been emailed.' : action === 'changes' ? 'Sent back to the vendor with your note.' : 'Taken off the line-up.');
      await onChanged();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy('');
    }
  }

  async function remind() {
    setBusy('remind');
    setError('');
    setMsg('');
    try {
      const { results } = await api('/api/admin/brand-kits', { method: 'POST', body: { refs: [kit.ref] } });
      const r = results[0];
      if (!r.ok) throw new Error(r.reason);
      setMsg(r.emailed ? 'Reminder emailed.' : 'Reminder saved, but the email could not be sent — share the link on WhatsApp instead.');
      await onChanged();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy('');
    }
  }

  const images = [kit.logoUrl, ...kit.photos, kit.ownerPhotoUrl].filter(Boolean);

  return (
    <div className={a.drawerWrap} onClick={onClose}>
      <aside className={a.drawer} role="dialog" aria-modal="true" aria-labelledby="kit-title" onClick={(e) => e.stopPropagation()}>
        <div className={a.drawerHead}>
          <div>
            <p className={a.mono}>{kit.ref}</p>
            <h2 id="kit-title">{kit.brandName}</h2>
            <KitBadge status={kit.status} />
          </div>
          <button ref={closeRef} className={a.iconBtn} onClick={onClose} aria-label="Close brand kit">
            <Icon name="close" />
          </button>
        </div>

        <div className={a.quick}>
          {kit.phone && (
            <a href={waLink(kit.phone, kitWhatsApp(kit, deadlineLabel))} target="_blank" rel="noopener noreferrer" className="btn btn-whatsapp btn-sm">
              <Icon name="whatsapp" /> Send link on WhatsApp
            </a>
          )}
          <CopyButton text={kit.link} label="Copy vendor link" />
          {kit.status === 'Live' && (
            <a href={`/lineup/${kit.slug}`} target="_blank" rel="noopener noreferrer" className="btn btn-outline btn-sm">
              <Icon name="external" /> View on site
            </a>
          )}
        </div>

        {msg && <p className={a.okMsg} role="status">{msg}</p>}
        {error && <p className={a.error} role="alert">{error}</p>}

        <dl className={a.details}>
          {[
            ['Contact', kit.contactName || '—'],
            ['Phone', kit.phone || '—'],
            ['Email', kit.email || '—'],
            ['Request sent', `${fmtDate(kit.lastSentAt)}${Number(kit.sentCount) > 1 ? ` · sent ${kit.sentCount} times` : ''}`],
            ['Submitted', submitted ? fmtDate(kit.submittedAt) : 'Not yet'],
            ['Published', kit.publishedAt && kit.status === 'Live' ? fmtDate(kit.publishedAt) : '—'],
          ].map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>

        {!submitted ? (
          <div className={a.editBox}>
            <h3>Waiting for {kit.contactName || 'the vendor'}</h3>
            <p className={a.muted}>
              They haven’t submitted yet. Send a reminder email, or share the link on WhatsApp — it’s usually quicker.
              {deadlineLabel && ` Deadline: ${deadlineLabel}.`}
            </p>
            <button type="button" className="btn btn-primary btn-sm" onClick={remind} disabled={Boolean(busy)}>
              <Icon name="mail" /> {busy === 'remind' ? 'Sending…' : 'Email a reminder'}
            </button>
          </div>
        ) : (
          <>
            <div className={a.kitPreview}>
              <div className={a.kitHead}>
                <span className={a.kitLogo}>{kit.logoUrl ? <img src={imgUrl(kit.logoUrl, 200)} alt="Logo" /> : <span>No logo</span>}</span>
                <div>
                  <strong>{kit.brandName}</strong>
                  {kit.tagline && <p className={a.kitTagline}>“{kit.tagline}”</p>}
                  {kit.instagram && (
                    <a href={`https://www.instagram.com/${kit.instagram}/`} target="_blank" rel="noopener noreferrer" className="link">
                      @{kit.instagram}
                    </a>
                  )}
                </div>
              </div>
              <p className={a.kitDesc}>{kit.description}</p>
              <h3>Photos ({kit.photos.length})</h3>
              <ul className={a.kitPhotos}>
                {kit.photos.map((p, i) => (
                  <li key={p}>
                    <a href={p} target="_blank" rel="noopener noreferrer" aria-label={`Open photo ${i + 1} full size`}>
                      <img src={imgUrl(p, 400)} alt="" loading="lazy" />
                    </a>
                  </li>
                ))}
              </ul>
              <h3>Owner</h3>
              <div className={a.kitOwner}>
                {kit.ownerPhotoUrl && (
                  <a href={kit.ownerPhotoUrl} target="_blank" rel="noopener noreferrer">
                    <img src={imgUrl(kit.ownerPhotoUrl, 200)} alt={kit.ownerName} />
                  </a>
                )}
                <strong>{kit.ownerName}</strong>
              </div>
              <div className={a.quick}>
                <a href={`/api/admin/brand-kits/${kit.ref}/zip`} className="btn btn-outline btn-sm">
                  <Icon name="download" /> Download all ({images.length})
                </a>
              </div>
            </div>

            <div className={a.editBox}>
              <h3>Review</h3>
              {kit.status !== 'Live' ? (
                <button type="button" className="btn btn-primary" onClick={() => act('publish')} disabled={Boolean(busy)}>
                  <Icon name="check" /> {busy === 'publish' ? 'Publishing…' : 'Approve & publish to line-up'}
                </button>
              ) : (
                <button type="button" className="btn btn-outline" onClick={() => act('unpublish')} disabled={Boolean(busy)}>
                  {busy === 'unpublish' ? 'Removing…' : 'Unpublish from line-up'}
                </button>
              )}
              <label className={a.label}>
                Ask for changes (the vendor sees this note and gets an email)
                <textarea className={a.input} rows={3} maxLength={800} value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Please send a clearer logo and one more product photo." />
              </label>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => act('changes', { note })} disabled={Boolean(busy) || note.trim().length < 5}>
                {busy === 'changes' ? 'Sending…' : 'Request changes'}
              </button>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}

const FILTERS = ['All', 'Not requested', ...KIT_STATUSES.map((s) => s.key)];

export default function BrandKitsPanel({ enquiries, kits, deadlineLabel, loading, error, reload }) {
  const [filter, setFilter] = useState('All');
  const [selected, setSelected] = useState(null);
  const [sending, setSending] = useState('');
  const [result, setResult] = useState('');

  const kitByRef = useMemo(() => new Map(kits.map((k) => [k.ref, k])), [kits]);
  const notRequested = useMemo(() => enquiries.filter((e) => e.status === 'Confirmed' && !kitByRef.has(e.ref)), [enquiries, kitByRef]);
  const counts = useMemo(() => {
    const c = { All: kits.length + notRequested.length, 'Not requested': notRequested.length };
    KIT_STATUSES.forEach((s) => (c[s.key] = kits.filter((k) => k.status === s.key).length));
    return c;
  }, [kits, notRequested]);

  const rows = useMemo(() => {
    const pending = notRequested.map((e) => ({ pending: true, ref: e.ref, brandName: e.brandName, contactName: e.contactName, phone: e.phone, category: e.category }));
    if (filter === 'Not requested') return pending;
    const list = filter === 'All' ? kits : kits.filter((k) => k.status === filter);
    return filter === 'All' ? [...pending, ...list] : list;
  }, [filter, kits, notRequested]);

  async function send(refs, label) {
    if (refs.length > 1 && !confirm(`Email the brand kit request to ${refs.length} confirmed vendors?`)) return;
    setSending(label);
    setResult('');
    try {
      const { results } = await api('/api/admin/brand-kits', { method: 'POST', body: { refs } });
      const ok = results.filter((r) => r.ok);
      const failed = results.filter((r) => !r.ok);
      const unsent = ok.filter((r) => !r.emailed).length;
      setResult(
        [
          ok.length && `Request sent to ${ok.length} vendor${ok.length > 1 ? 's' : ''}.`,
          unsent && `${unsent} email${unsent > 1 ? 's' : ''} could not be delivered — share the link on WhatsApp.`,
          failed.length && `Skipped ${failed.length}: ${failed.map((f) => `${f.ref} (${f.reason})`).join(', ')}.`,
        ]
          .filter(Boolean)
          .join(' ')
      );
      await reload();
    } catch (e) {
      setResult(e.message);
    } finally {
      setSending('');
    }
  }

  const current = selected ? kitByRef.get(selected) : null;

  return (
    <section aria-labelledby="kits-title">
      <div className={a.panelHead}>
        <div>
          <h2 id="kits-title">Brand kits</h2>
          <p className={a.muted}>
            Confirmed vendors send their logo, tagline, story, photos and owner photo through a private link. You approve, it goes live on the website line-up.
            {deadlineLabel && ` Deadline: ${deadlineLabel}.`}
          </p>
        </div>
        {notRequested.length > 0 && (
          <button type="button" className="btn btn-primary btn-sm" onClick={() => send(notRequested.map((e) => e.ref), 'all')} disabled={Boolean(sending)}>
            <Icon name="mail" /> {sending === 'all' ? 'Sending…' : `Request from ${notRequested.length} confirmed`}
          </button>
        )}
      </div>

      {error && <p className={a.error}>{error}</p>}
      {result && (
        <p className={a.okMsg} role="status">
          {result}
        </p>
      )}

      <div className={a.quickStatus} role="group" aria-label="Filter brand kits">
        {FILTERS.map((f) => (
          <button key={f} type="button" className={`${a.statusChip} ${filter === f ? a.statusChipOn : ''}`} aria-pressed={filter === f} onClick={() => setFilter(f)}>
            {f} <span className={a.chipCount}>{counts[f] || 0}</span>
          </button>
        ))}
      </div>

      <div className={a.tableWrap}>
        <table className={a.table}>
          <thead>
            <tr>
              <th>Brand</th>
              <th>Contact</th>
              <th>Status</th>
              <th>Photos</th>
              <th>Updated</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {loading &&
              [0, 1].map((i) => (
                <tr key={i}>
                  <td colSpan={6}>
                    <div className="skeleton" style={{ height: 20 }} />
                  </td>
                </tr>
              ))}
            {!loading &&
              rows.map((k) => (
                <tr key={k.ref}>
                  <td data-label="Brand">
                    <strong>{k.brandName}</strong>
                    <div className={`${a.muted} ${a.mono}`}>{k.ref}</div>
                  </td>
                  <td data-label="Contact">
                    {k.contactName || '—'}
                    {k.phone && <div className={a.muted}>{k.phone}</div>}
                  </td>
                  <td data-label="Status">{k.pending ? <span className={a.badge}>Not requested</span> : <KitBadge status={k.status} />}</td>
                  <td data-label="Photos">{k.pending ? '—' : k.submittedAt ? k.photos.length : '—'}</td>
                  <td data-label="Updated">{k.pending ? 'Confirmed stall' : fmtDate(k.updatedAt)}</td>
                  <td data-label="Action">
                    {k.pending ? (
                      <button type="button" className="btn btn-outline btn-sm" onClick={() => send([k.ref], k.ref)} disabled={Boolean(sending)}>
                        {sending === k.ref ? 'Sending…' : 'Send request'}
                      </button>
                    ) : (
                      <button type="button" className={`btn btn-sm ${k.status === 'Submitted' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setSelected(k.ref)}>
                        {k.status === 'Submitted' ? 'Review' : 'Open'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            {!loading && !rows.length && (
              <tr>
                <td colSpan={6} className={a.empty}>
                  {filter === 'All' ? 'No confirmed vendors yet. Mark a vendor enquiry as Confirmed to request their brand kit.' : 'Nothing here.'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {current && <KitDrawer key={current.ref} kit={current} deadlineLabel={deadlineLabel} onClose={() => setSelected(null)} onChanged={reload} />}
    </section>
  );
}
