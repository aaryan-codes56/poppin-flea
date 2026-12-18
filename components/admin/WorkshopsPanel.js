// Poppin × Brew & Brush workshop registrations: check each UPI payment
// (match the UTR in the payee's UPI app), then confirm or flag it.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Icon from '../ui/Icon';
import { api, fmtDate } from './api';
import { PARTNER, WORKSHOPS, REG_STATUS, REG_STATUSES, workshopBySlug } from '@/lib/config/workshops';
import { imgUrl } from '@/lib/images';
import a from './admin.module.css';

const TONE = {
  [REG_STATUS.pending]: 'warn',
  [REG_STATUS.confirmed]: 'good',
  [REG_STATUS.notFound]: 'bad',
  [REG_STATUS.cancelled]: '',
};

function Badge({ status }) {
  return <span className={`${a.badge} ${TONE[status] ? a[`tone_${TONE[status]}`] : ''}`}>{status}</span>;
}

const shortName = (slug, fallback) => (workshopBySlug(slug)?.name || fallback || '').replace(' Workshop', '');

function waLink(phone, text) {
  return `https://wa.me/91${phone}?text=${encodeURIComponent(text)}`;
}

function waMessage(r) {
  const first = (r.name || '').split(' ')[0] || 'there';
  const w = workshopBySlug(r.workshopSlug);
  const when = w ? `${w.dateLabel}, ${w.time} at ${w.venue.name}` : r.workshopDate;
  if (r.status === REG_STATUS.confirmed) {
    return `Hi ${first}! Poppin × ${PARTNER.name} here 🎨 Your payment of ₹${r.amount} is verified and your ${r.seats} seat${Number(r.seats) > 1 ? 's are' : ' is'} confirmed for the ${r.workshop} on ${when}. Reference: ${r.ref}. See you there!`;
  }
  if (r.status === REG_STATUS.notFound) {
    return `Hi ${first}! Poppin × ${PARTNER.name} here. We couldn't find a payment of ₹${r.amount} with UPI transaction ID ${r.utr} for your ${r.workshop} registration (${r.ref}). Could you send us a screenshot of the payment?`;
  }
  return `Hi ${first}! Poppin × ${PARTNER.name} here about your ${r.workshop} registration (${r.ref}).`;
}

function RegDrawer({ reg, dupes, onClose, onChanged }) {
  const [busy, setBusy] = useState('');
  const [note, setNote] = useState('');
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const closeRef = useRef(null);

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  async function act(action, label) {
    if (label && !confirm(label)) return;
    setBusy(action || 'note');
    setError('');
    setMsg('');
    try {
      const { emailed } = await api(`/api/admin/workshops/${reg.ref}`, { method: 'PATCH', body: { action, note } });
      setNote('');
      setMsg(
        action === 'confirm'
          ? `Confirmed.${reg.email ? (emailed ? ' Confirmation emailed.' : ' The email could not be sent: use WhatsApp.') : ' No email given: send the WhatsApp message.'}`
          : action === 'notFound'
            ? `Marked as payment not found.${reg.email && emailed ? ' They have been emailed.' : ' Message them on WhatsApp.'}`
            : action === 'cancel'
              ? 'Cancelled.'
              : action === 'reopen'
                ? 'Moved back to pending verification.'
                : 'Note saved.'
      );
      await onChanged();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy('');
    }
  }

  const pending = reg.status === REG_STATUS.pending || reg.status === REG_STATUS.notFound;

  return (
    <div className={a.drawerWrap} onClick={onClose}>
      <aside className={a.drawer} role="dialog" aria-modal="true" aria-labelledby="ws-title" onClick={(e) => e.stopPropagation()}>
        <div className={a.drawerHead}>
          <div>
            <p className={a.mono}>{reg.ref}</p>
            <h2 id="ws-title">{reg.name}</h2>
            <Badge status={reg.status} />
          </div>
          <button ref={closeRef} className={a.iconBtn} onClick={onClose} aria-label="Close registration">
            <Icon name="close" />
          </button>
        </div>

        <div className={a.quick}>
          {reg.phone && (
            <a href={waLink(reg.phone, waMessage(reg))} target="_blank" rel="noopener noreferrer" className="btn btn-whatsapp btn-sm">
              <Icon name="whatsapp" /> WhatsApp
            </a>
          )}
          {reg.phone && (
            <a href={`tel:+91${reg.phone}`} className="btn btn-outline btn-sm">
              <Icon name="phone" /> Call
            </a>
          )}
        </div>

        {msg && <p className={a.okMsg} role="status">{msg}</p>}
        {error && <p className={a.error} role="alert">{error}</p>}
        {dupes.length > 0 && (
          <p className={a.warn}>
            This UTR also appears on {dupes.map((d) => d.ref).join(', ')}. Check it isn’t the same payment used twice.
          </p>
        )}

        <div className={a.editBox}>
          <h3>Payment</h3>
          <dl className={a.details}>
            <div>
              <dt>Amount due</dt>
              <dd>
                <strong>₹{reg.amount}</strong> for {reg.seats} seat{Number(reg.seats) > 1 ? 's' : ''}
              </dd>
            </div>
            <div>
              <dt>UPI transaction ID</dt>
              <dd className={a.mono}>{reg.utr}</dd>
            </div>
          </dl>
          <p className={a.muted}>Find this UTR in the UPI app that received the money and check the amount before confirming.</p>
          <div className={a.quick}>
            {pending && (
              <button type="button" className="btn btn-primary btn-sm" disabled={Boolean(busy)} onClick={() => act('confirm', `Confirm ${reg.name}'s payment of ₹${reg.amount} (UTR ${reg.utr})?${reg.email ? ' They will be emailed.' : ''}`)}>
                <Icon name="check" /> {busy === 'confirm' ? 'Confirming…' : 'Payment received: confirm'}
              </button>
            )}
            {reg.status === REG_STATUS.pending && (
              <button type="button" className="btn btn-outline btn-sm" disabled={Boolean(busy)} onClick={() => act('notFound', `Mark payment as not found for ${reg.ref}?${reg.email ? ' They will be emailed.' : ''}`)}>
                {busy === 'notFound' ? 'Saving…' : 'Payment not found'}
              </button>
            )}
            {reg.status !== REG_STATUS.cancelled && (
              <button type="button" className="btn btn-ghost btn-sm" disabled={Boolean(busy)} onClick={() => act('cancel', `Cancel registration ${reg.ref}? (No email is sent.)`)}>
                {busy === 'cancel' ? 'Cancelling…' : 'Cancel registration'}
              </button>
            )}
            {(reg.status === REG_STATUS.cancelled || reg.status === REG_STATUS.confirmed) && (
              <button type="button" className="btn btn-ghost btn-sm" disabled={Boolean(busy)} onClick={() => act('reopen', `Move ${reg.ref} back to pending verification?`)}>
                {busy === 'reopen' ? 'Saving…' : 'Back to pending'}
              </button>
            )}
          </div>
        </div>

        <dl className={a.details}>
          {[
            ['Workshop', `${reg.workshop} · ${reg.workshopDate}`],
            ['Attendees', reg.attendees],
            ['Age groups', reg.ageGroups || '—'],
            ['Phone', reg.phone],
            ['Email', reg.email || '—'],
            ['Instagram', reg.instagram ? `@${reg.instagram}` : '—'],
            ['Registered', fmtDate(reg.createdAt)],
            ['Last updated', reg.updatedAt ? `${fmtDate(reg.updatedAt)}${reg.updatedBy ? ` · ${reg.updatedBy}` : ''}` : '—'],
          ].map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd style={{ whiteSpace: 'pre-wrap' }}>
                {k === 'Instagram' && reg.instagram ? (
                  <a className="link" href={`https://www.instagram.com/${reg.instagram}/`} target="_blank" rel="noopener noreferrer">
                    {v}
                  </a>
                ) : (
                  v
                )}
              </dd>
            </div>
          ))}
        </dl>

        {reg.photos.length > 0 && (
          <div className={a.kitPreview}>
            <h3>Vision board pictures ({reg.photos.length})</h3>
            <ul className={a.kitPhotos}>
              {reg.photos.map((p, i) => (
                <li key={p}>
                  <a href={p} target="_blank" rel="noopener noreferrer" aria-label={`Open picture ${i + 1} full size`}>
                    <img src={imgUrl(p, 400)} alt="" loading="lazy" />
                  </a>
                </li>
              ))}
            </ul>
            {reg.hasZip && (
              <div className={a.quick}>
                <a href={`/api/admin/workshops/${reg.ref}/zip`} className="btn btn-outline btn-sm">
                  <Icon name="download" /> Download all ({reg.photos.length})
                </a>
              </div>
            )}
          </div>
        )}

        <div className={a.editBox}>
          <h3>Notes</h3>
          <label className={a.label}>
            Add a note (only the team sees this)
            <textarea className={a.input} rows={2} maxLength={800} value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Paid ₹499 in two parts, both found." />
          </label>
          <button type="button" className="btn btn-outline btn-sm" onClick={() => act(undefined)} disabled={Boolean(busy) || note.trim().length < 2}>
            {busy === 'note' ? 'Saving…' : 'Save note'}
          </button>
          {reg.notes && <pre className={a.small} style={{ whiteSpace: 'pre-wrap', fontFamily: 'inherit', marginTop: '0.75rem' }}>{reg.notes}</pre>}
        </div>
      </aside>
    </div>
  );
}

export default function WorkshopsPanel({ registrations, sheet, loading, error, reload }) {
  const [ws, setWs] = useState('all');
  const [status, setStatus] = useState('All');
  const [q, setQ] = useState('');
  const [selectedRef, setSelectedRef] = useState(null);
  const closeDrawer = useCallback(() => setSelectedRef(null), []);

  const inWorkshop = useMemo(() => registrations.filter((r) => ws === 'all' || r.workshopSlug === ws), [registrations, ws]);
  const counts = useMemo(() => {
    const c = { All: inWorkshop.length };
    REG_STATUSES.forEach((s) => (c[s] = inWorkshop.filter((r) => r.status === s).length));
    return c;
  }, [inWorkshop]);
  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return inWorkshop
      .filter((r) => status === 'All' || r.status === status)
      .filter((r) => !needle || [r.ref, r.name, r.attendees, r.phone, r.email, r.instagram, r.utr].some((v) => String(v || '').toLowerCase().includes(needle)));
  }, [inWorkshop, status, q]);

  const confirmed = inWorkshop.filter((r) => r.status === REG_STATUS.confirmed);
  const seats = confirmed.reduce((t, r) => t + (Number(r.seats) || 0), 0);
  const money = confirmed.reduce((t, r) => t + (Number(r.amount) || 0), 0);
  const pendingSeats = inWorkshop.filter((r) => r.status === REG_STATUS.pending).reduce((t, r) => t + (Number(r.seats) || 0), 0);

  const utrCount = useMemo(() => {
    const m = new Map();
    registrations.filter((r) => r.status !== REG_STATUS.cancelled).forEach((r) => m.set(r.utr, [...(m.get(r.utr) || []), r]));
    return m;
  }, [registrations]);
  const selected = selectedRef ? registrations.find((r) => r.ref === selectedRef) : null;

  return (
    <section aria-labelledby="ws-panel-title">
      <div className={a.panelHead}>
        <div>
          <h2 id="ws-panel-title">Workshops</h2>
          <p className={a.muted}>
            Poppin × {PARTNER.name} · {WORKSHOPS.map((w) => `${w.dayNum} Dec ${w.name.replace(' Workshop', '')}`).join(' · ')}
          </p>
        </div>
        <div className="btn-row">
          <button className="btn btn-outline btn-sm" onClick={reload}>
            <Icon name="refresh" /> Refresh
          </button>
          <a className="btn btn-outline btn-sm" href="/api/admin/workshops?format=csv">
            <Icon name="download" /> CSV
          </a>
          {sheet?.url && (
            <a className="btn btn-outline btn-sm" href={sheet.url} target="_blank" rel="noopener noreferrer">
              <Icon name="external" /> {sheet.separate ? 'Workshops sheet' : 'Google Sheet'}
            </a>
          )}
        </div>
      </div>

      {sheet?.live && sheet.sameAsMain && (
        <p className={a.error} role="alert">
          WORKSHOPS_SHEET_ID in Vercel is the same as the main Poppin sheet. Do not share that sheet with {PARTNER.name}: it also holds vendor
          enquiries, brand kits and bookings. Set WORKSHOPS_SHEET_ID to the separate workshops sheet and redeploy.
        </p>
      )}
      {sheet?.live && !sheet.separate && !sheet.sameAsMain && (
        <p className={a.warn} role="status" style={{ marginBottom: '1rem' }}>
          Workshop registrations are being saved in the main Poppin sheet (tab “Workshop Registrations”), not the separate {PARTNER.name} sheet.
          Add WORKSHOPS_SHEET_ID in Vercel and redeploy to use the shared sheet.
        </p>
      )}

      <div className={a.statGrid}>
        <div className={`${a.stat} ${a.statAccent}`}>
          <span className={a.statLabel}>To verify</span>
          <span className={a.statValue}>{loading ? '…' : counts[REG_STATUS.pending]}</span>
          <span className={a.statHint}>{pendingSeats} seats waiting</span>
        </div>
        <div className={a.stat}>
          <span className={a.statLabel}>Seats confirmed</span>
          <span className={a.statValue}>{loading ? '…' : seats}</span>
          <span className={a.statHint}>{confirmed.length} registrations</span>
        </div>
        <div className={a.stat}>
          <span className={a.statLabel}>Payments confirmed</span>
          <span className={a.statValue}>{loading ? '…' : `₹${money.toLocaleString('en-IN')}`}</span>
        </div>
        <div className={a.stat}>
          <span className={a.statLabel}>Payment not found</span>
          <span className={a.statValue}>{loading ? '…' : counts[REG_STATUS.notFound]}</span>
        </div>
      </div>

      <div className={a.toolbar} style={{ gridTemplateColumns: 'minmax(220px, 2fr) auto' }}>
        <label className={a.search}>
          <Icon name="search" size={18} />
          <span className="visually-hidden">Search workshop registrations</span>
          <input className={a.input} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, phone, UTR, ref…" />
        </label>
        <div className={a.quickStatus} role="group" aria-label="Filter by workshop">
          {[{ slug: 'all', label: 'Both workshops' }, ...WORKSHOPS.map((w) => ({ slug: w.slug, label: `${w.dayNum} Dec · ${w.name.replace(' Workshop', '')}` }))].map((w) => (
            <button key={w.slug} type="button" className={`${a.statusChip} ${ws === w.slug ? a.statusChipOn : ''}`} aria-pressed={ws === w.slug} onClick={() => setWs(w.slug)}>
              {w.label}
            </button>
          ))}
        </div>
      </div>
      <div className={a.quickStatus} role="group" aria-label="Filter by status" style={{ marginBottom: '1rem' }}>
        {['All', ...REG_STATUSES].map((s) => (
          <button key={s} type="button" className={`${a.statusChip} ${status === s ? a.statusChipOn : ''}`} aria-pressed={status === s} onClick={() => setStatus(s)}>
            {s} <span className={a.chipCount}>{counts[s] || 0}</span>
          </button>
        ))}
      </div>

      {error && <p className={a.error}>{error}</p>}
      <div className={a.tableWrap}>
        <table className={a.table}>
          <thead>
            <tr>
              <th>Ref</th>
              <th>Name</th>
              <th>Workshop</th>
              <th>Seats · Amount</th>
              <th>UTR</th>
              <th>Status</th>
              <th>Registered</th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr>
                <td colSpan={7}>
                  <div className="skeleton" style={{ height: 20 }} />
                </td>
              </tr>
            )}
            {!loading &&
              list.map((r) => {
                const dup = (utrCount.get(r.utr) || []).length > 1 && r.status !== REG_STATUS.cancelled;
                return (
                  <tr key={r.ref} onClick={() => setSelectedRef(r.ref)} style={{ cursor: 'pointer' }}>
                    <td data-label="Ref">
                      <button type="button" className={`${a.mono} link`} onClick={(e) => { e.stopPropagation(); setSelectedRef(r.ref); }}>
                        {r.ref}
                      </button>
                    </td>
                    <td data-label="Name">
                      <strong>{r.name}</strong>
                      <div className={a.muted}>{r.phone}</div>
                    </td>
                    <td data-label="Workshop">
                      {shortName(r.workshopSlug, r.workshop)}
                      <div className={a.muted}>{r.workshopDate}</div>
                    </td>
                    <td data-label="Seats · Amount">
                      {r.seats} · ₹{r.amount}
                      {Number(r.photoCount) > 0 && <div className={a.muted}>{r.photoCount} pictures</div>}
                    </td>
                    <td data-label="UTR" className={a.mono}>
                      {r.utr}
                      {dup && <div className={a.warn} style={{ margin: 0, padding: '0.1rem 0.4rem' }}>Used twice</div>}
                    </td>
                    <td data-label="Status">
                      <Badge status={r.status} />
                    </td>
                    <td data-label="Registered" className={a.small}>
                      {fmtDate(r.createdAt)}
                    </td>
                  </tr>
                );
              })}
            {!loading && !list.length && (
              <tr>
                <td colSpan={7} className={a.empty}>
                  No workshop registrations {registrations.length ? 'match these filters' : 'yet'}.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {selected && (
        <RegDrawer
          reg={selected}
          dupes={(utrCount.get(selected.utr) || []).filter((d) => d.ref !== selected.ref)}
          onClose={closeDrawer}
          onChanged={reload}
        />
      )}
    </section>
  );
}
