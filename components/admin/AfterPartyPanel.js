// Poppin After Party bookings: check each UPI payment (match the UTR in the
// payee's UPI app), then confirm (the person is emailed) or flag it.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Icon from '../ui/Icon';
import { api, fmtDate } from './api';
import { imgUrl } from '@/lib/images';
import { AFTER_PARTY, AFTER_PARTY_PAYMENT, PARTY_STATUS, PARTY_STATUSES, nightBySlug } from '@/lib/config/afterParty';
import a from './admin.module.css';

const TONE = {
  [PARTY_STATUS.pending]: 'warn',
  [PARTY_STATUS.confirmed]: 'good',
  [PARTY_STATUS.notFound]: 'bad',
  [PARTY_STATUS.cancelled]: '',
};

function Badge({ status }) {
  return <span className={`${a.badge} ${TONE[status] ? a[`tone_${TONE[status]}`] : ''}`}>{status}</span>;
}

function Stat({ label, value, hint, accent }) {
  return (
    <div className={`${a.stat} ${accent ? a.statAccent : ''}`}>
      <span className={a.statLabel}>{label}</span>
      <span className={a.statValue}>{value}</span>
      {hint && <span className={a.statHint}>{hint}</span>}
    </div>
  );
}

const waLink = (phone, text) => `https://wa.me/91${phone}?text=${encodeURIComponent(text)}`;

function waMessage(b) {
  const first = (b.name || '').split(' ')[0] || 'there';
  const n = nightBySlug(b.nightSlug);
  const when = n ? `${n.dateLabel} (${n.time}) at ${AFTER_PARTY.venue.name}` : b.nightDate;
  if (b.status === PARTY_STATUS.confirmed) {
    return `Hi ${first}! Poppin here 🪩 Your payment of ₹${b.amount} is verified and your booking for ${b.people} ${Number(b.people) > 1 ? 'people' : 'person'} is confirmed for the ${b.night} on ${when}. Reference: ${b.ref}. See you there!`;
  }
  if (b.status === PARTY_STATUS.notFound) {
    return `Hi ${first}! Poppin here. We couldn't find a payment of ₹${b.amount} with UPI transaction ID ${b.utr} for your ${b.night} booking (${b.ref}). Could you send us a screenshot of the payment?`;
  }
  return `Hi ${first}! Poppin here about your ${b.night} booking (${b.ref}).`;
}

function Drawer({ booking: b, dupes, onClose, onChanged }) {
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
      const { emailed } = await api(`/api/admin/after-party/${b.ref}`, { method: 'PATCH', body: { action, note } });
      setNote('');
      setMsg(
        action === 'confirm'
          ? `Confirmed.${emailed ? ' Confirmation emailed.' : ' The email could not be sent: use WhatsApp.'}`
          : action === 'notFound'
            ? `Marked as payment not found.${emailed ? ' They have been emailed.' : ' Message them on WhatsApp.'}`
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

  const pending = b.status === PARTY_STATUS.pending || b.status === PARTY_STATUS.notFound;

  return (
    <div className={a.drawerWrap} onClick={onClose}>
      <aside className={a.drawer} role="dialog" aria-modal="true" aria-labelledby="ap-title" onClick={(e) => e.stopPropagation()}>
        <div className={a.drawerHead}>
          <div>
            <p className={a.mono}>{b.ref}</p>
            <h2 id="ap-title">{b.name}</h2>
            <Badge status={b.status} />
          </div>
          <button ref={closeRef} className={a.iconBtn} onClick={onClose} aria-label="Close booking">
            <Icon name="close" />
          </button>
        </div>

        <div className={a.quick}>
          {b.phone && (
            <a href={waLink(b.phone, waMessage(b))} target="_blank" rel="noopener noreferrer" className="btn btn-whatsapp btn-sm">
              <Icon name="whatsapp" /> WhatsApp
            </a>
          )}
          {b.phone && (
            <a href={`tel:+91${b.phone}`} className="btn btn-outline btn-sm">
              <Icon name="phone" /> Call
            </a>
          )}
        </div>

        {msg && <p className={a.okMsg} role="status">{msg}</p>}
        {error && <p className={a.error} role="alert">{error}</p>}
        {dupes.length > 0 && <p className={a.warn}>This UTR also appears on {dupes.map((d) => d.ref).join(', ')}. Check it isn’t the same payment used twice.</p>}

        <div className={a.editBox}>
          <h3>Payment</h3>
          <dl className={a.details}>
            <div>
              <dt>Amount due</dt>
              <dd>
                <strong>₹{b.amount}</strong> for {b.people} × ₹{b.pricePerPerson}
              </dd>
            </div>
            <div>
              <dt>UPI transaction ID</dt>
              <dd className={a.mono}>{b.utr}</dd>
            </div>
            <div>
              <dt>Screenshot</dt>
              <dd>
                {b.screenshot ? (
                  <a href={b.screenshot} target="_blank" rel="noopener noreferrer" title="Open the payment screenshot full size">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={imgUrl(b.screenshot, 480)} alt={`Payment screenshot for ${b.ref}`} style={{ display: 'block', width: 160, maxHeight: 280, objectFit: 'contain', borderRadius: 8, border: '1px solid rgba(0,0,0,0.12)', background: '#fff' }} />
                    <span className="link" style={{ fontSize: '0.85rem' }}>Open full size ↗</span>
                  </a>
                ) : (
                  <span className={a.muted}>None (booked before screenshots were added)</span>
                )}
              </dd>
            </div>
          </dl>
          <p className={a.muted}>
            Find this UTR in the UPI app that received the money ({AFTER_PARTY_PAYMENT.upiId}) and check the amount before confirming.
          </p>
          <div className={a.quick}>
            {pending && (
              <button type="button" className="btn btn-primary btn-sm" disabled={Boolean(busy)} onClick={() => act('confirm', `Confirm ${b.name}'s payment of ₹${b.amount} (UTR ${b.utr})? They will be emailed that their booking is confirmed.`)}>
                <Icon name="check" /> {busy === 'confirm' ? 'Confirming…' : 'Payment received: confirm'}
              </button>
            )}
            {b.status === PARTY_STATUS.pending && (
              <button type="button" className="btn btn-outline btn-sm" disabled={Boolean(busy)} onClick={() => act('notFound', `Mark payment as not found for ${b.ref}? They will be emailed.`)}>
                {busy === 'notFound' ? 'Saving…' : 'Payment not found'}
              </button>
            )}
            {b.status !== PARTY_STATUS.cancelled && (
              <button type="button" className="btn btn-ghost btn-sm" disabled={Boolean(busy)} onClick={() => act('cancel', `Cancel booking ${b.ref}? (No email is sent.)`)}>
                {busy === 'cancel' ? 'Cancelling…' : 'Cancel booking'}
              </button>
            )}
            {(b.status === PARTY_STATUS.cancelled || b.status === PARTY_STATUS.confirmed) && (
              <button type="button" className="btn btn-ghost btn-sm" disabled={Boolean(busy)} onClick={() => act('reopen', `Move ${b.ref} back to pending verification?`)}>
                {busy === 'reopen' ? 'Saving…' : 'Back to pending'}
              </button>
            )}
          </div>
        </div>

        <dl className={a.details}>
          {[
            ['Night', `${b.night} · ${b.nightDate}`],
            ['Attendees', b.attendees],
            ['Phone', b.phone],
            ['Email', b.email || '—'],
            ['Booked', fmtDate(b.createdAt)],
            ['Source', b.source || '—'],
            ['Last updated', b.updatedBy ? `${fmtDate(b.updatedAt)} · ${b.updatedBy}` : '—'],
          ].map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd style={{ whiteSpace: 'pre-wrap' }}>{v}</dd>
            </div>
          ))}
        </dl>

        <div className={a.editBox}>
          <h3>Notes</h3>
          <label className={a.label}>
            Add a note (only the team sees this)
            <textarea className={a.input} rows={2} maxLength={800} value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Paid in two parts, both found." />
          </label>
          <button type="button" className="btn btn-outline btn-sm" onClick={() => act(undefined)} disabled={Boolean(busy) || note.trim().length < 2}>
            {busy === 'note' ? 'Saving…' : 'Save note'}
          </button>
          {b.notes && <pre className={a.small} style={{ whiteSpace: 'pre-wrap', fontFamily: 'inherit', marginTop: '0.75rem' }}>{b.notes}</pre>}
        </div>
      </aside>
    </div>
  );
}

export default function AfterPartyPanel() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [night, setNight] = useState('all');
  const [status, setStatus] = useState('All');
  const [q, setQ] = useState('');
  const [selectedRef, setSelectedRef] = useState(null);
  const closeDrawer = useCallback(() => setSelectedRef(null), []);

  const load = useCallback(async () => {
    setError('');
    try {
      setRows((await api('/api/admin/after-party')).bookings);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  const inNight = useMemo(() => rows.filter((r) => night === 'all' || r.nightSlug === night), [rows, night]);
  const counts = useMemo(() => {
    const c = { All: inNight.length };
    PARTY_STATUSES.forEach((s) => (c[s] = inNight.filter((r) => r.status === s).length));
    return c;
  }, [inNight]);
  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return inNight
      .filter((r) => status === 'All' || r.status === status)
      .filter((r) => !needle || [r.ref, r.name, r.attendees, r.phone, r.email, r.utr].some((v) => String(v || '').toLowerCase().includes(needle)));
  }, [inNight, status, q]);

  const confirmed = inNight.filter((r) => r.status === PARTY_STATUS.confirmed);
  const people = confirmed.reduce((t, r) => t + (Number(r.people) || 0), 0);
  const money = confirmed.reduce((t, r) => t + (Number(r.amount) || 0), 0);
  const pendingPeople = inNight.filter((r) => r.status === PARTY_STATUS.pending).reduce((t, r) => t + (Number(r.people) || 0), 0);
  const utrCount = useMemo(() => {
    const m = new Map();
    rows.filter((r) => r.status !== PARTY_STATUS.cancelled).forEach((r) => m.set(r.utr, [...(m.get(r.utr) || []), r]));
    return m;
  }, [rows]);
  const selected = selectedRef ? rows.find((r) => r.ref === selectedRef) : null;
  const n = (v) => (loading ? '…' : v);

  return (
    <section aria-labelledby="ap-panel-title">
      <div className={a.panelHead}>
        <div>
          <h2 id="ap-panel-title">After party</h2>
          <p className={a.muted}>
            House music by {AFTER_PARTY.dj} · {AFTER_PARTY.nights.map((x) => `${x.dayNum} Dec ${x.name}`).join(' · ')} · UPI {AFTER_PARTY_PAYMENT.upiId}
          </p>
        </div>
        <div className="btn-row">
          <button className="btn btn-outline btn-sm" onClick={load}>
            <Icon name="refresh" /> Refresh
          </button>
          <a className="btn btn-outline btn-sm" href="/api/admin/after-party?format=csv">
            <Icon name="download" /> CSV
          </a>
        </div>
      </div>

      <div className={a.statGrid}>
        <Stat accent label="To verify" value={n(counts[PARTY_STATUS.pending])} hint={`${pendingPeople} ${pendingPeople === 1 ? 'person' : 'people'} waiting`} />
        <Stat label="People confirmed" value={n(people)} hint={`${confirmed.length} ${confirmed.length === 1 ? 'booking' : 'bookings'}`} />
        <Stat label="Payments confirmed" value={n(`₹${money.toLocaleString('en-IN')}`)} />
        <Stat label="Payment not found" value={n(counts[PARTY_STATUS.notFound])} />
      </div>

      <div className={a.toolbar} style={{ gridTemplateColumns: 'minmax(220px, 2fr) auto' }}>
        <label className={a.search}>
          <Icon name="search" size={18} />
          <span className="visually-hidden">Search after-party bookings</span>
          <input className={a.input} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, phone, UTR, ref…" />
        </label>
        <div className={a.quickStatus} role="group" aria-label="Filter by night">
          {[{ slug: 'all', label: 'Both nights' }, ...AFTER_PARTY.nights.map((x) => ({ slug: x.slug, label: `${x.dayNum} Dec · ${x.name}` }))].map((x) => (
            <button key={x.slug} type="button" className={`${a.statusChip} ${night === x.slug ? a.statusChipOn : ''}`} aria-pressed={night === x.slug} onClick={() => setNight(x.slug)}>
              {x.label}
            </button>
          ))}
        </div>
      </div>
      <div className={a.quickStatus} role="group" aria-label="Filter by status" style={{ marginBottom: '1rem' }}>
        {['All', ...PARTY_STATUSES].map((x) => (
          <button key={x} type="button" className={`${a.statusChip} ${status === x ? a.statusChipOn : ''}`} aria-pressed={status === x} onClick={() => setStatus(x)}>
            {x} <span className={a.chipCount}>{counts[x] || 0}</span>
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
              <th>Night</th>
              <th>People · Amount</th>
              <th>UTR</th>
              <th>Status</th>
              <th>Booked</th>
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
                const dup = (utrCount.get(r.utr) || []).length > 1 && r.status !== PARTY_STATUS.cancelled;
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
                    <td data-label="Night">
                      {r.night}
                      <div className={a.muted}>{r.nightDate}</div>
                    </td>
                    <td data-label="People · Amount">
                      {r.people} × ₹{r.pricePerPerson} = <strong>₹{r.amount}</strong>
                    </td>
                    <td data-label="UTR" className={a.mono}>
                      {r.utr}
                      {r.screenshot && <div className={a.muted}>📎 Screenshot</div>}
                      {dup && <div className={a.warn} style={{ margin: 0, padding: '0.1rem 0.4rem' }}>Used twice</div>}
                    </td>
                    <td data-label="Status">
                      <Badge status={r.status} />
                    </td>
                    <td data-label="Booked" className={a.small}>
                      {fmtDate(r.createdAt)}
                    </td>
                  </tr>
                );
              })}
            {!loading && !list.length && (
              <tr>
                <td colSpan={7} className={a.empty}>
                  No after-party bookings {rows.length ? 'match these filters' : 'yet'}.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {selected && <Drawer booking={selected} dupes={(utrCount.get(selected.utr) || []).filter((d) => d.ref !== selected.ref)} onClose={closeDrawer} onChanged={load} />}
    </section>
  );
}
