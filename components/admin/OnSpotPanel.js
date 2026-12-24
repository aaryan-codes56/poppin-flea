// On-spot registrations taken at the Poppin × Brew & Brush desk. Payment is
// taken live (cash or UPI), so there is nothing to verify: the team can
// download a receipt, cancel an entry made by mistake, and add notes.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Icon from '../ui/Icon';
import { api, fmtDate } from './api';
import { PARTNER, ON_SPOT, ONSPOT_STATUS, PAYMENT_METHODS } from '@/lib/config/workshops';
import a from './admin.module.css';

const receiptUrl = (ref, view = false) => `/api/admin/on-spot/${ref}/receipt${view ? '?view=1' : ''}`;

function Badge({ status }) {
  return <span className={`${a.badge} ${status === ONSPOT_STATUS.paid ? a.tone_good : ''}`}>{status}</span>;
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

const money = (n) => `₹${n.toLocaleString('en-IN')}`;

function Drawer({ reg, onClose, onChanged }) {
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
      await api(`/api/admin/on-spot/${reg.ref}`, { method: 'PATCH', body: { action, note } });
      setNote('');
      setMsg(action === 'cancel' ? 'Cancelled.' : action === 'restore' ? 'Restored as paid.' : 'Note saved.');
      await onChanged();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy('');
    }
  }

  return (
    <div className={a.drawerWrap} onClick={onClose}>
      <aside className={a.drawer} role="dialog" aria-modal="true" aria-labelledby="os-title" onClick={(e) => e.stopPropagation()}>
        <div className={a.drawerHead}>
          <div>
            <p className={a.mono}>{reg.ref}</p>
            <h2 id="os-title">{reg.name}</h2>
            <Badge status={reg.status} />
          </div>
          <button ref={closeRef} className={a.iconBtn} onClick={onClose} aria-label="Close registration">
            <Icon name="close" />
          </button>
        </div>

        <div className={a.quick}>
          <a href={receiptUrl(reg.ref)} className="btn btn-primary btn-sm">
            <Icon name="download" /> Download receipt
          </a>
          <a href={receiptUrl(reg.ref, true)} target="_blank" rel="noopener noreferrer" className="btn btn-outline btn-sm">
            <Icon name="external" /> View
          </a>
          {reg.phone && (
            <a href={`tel:+91${reg.phone}`} className="btn btn-outline btn-sm">
              <Icon name="phone" /> Call
            </a>
          )}
        </div>

        {msg && <p className={a.okMsg} role="status">{msg}</p>}
        {error && <p className={a.error} role="alert">{error}</p>}

        <dl className={a.details}>
          {[
            ['Activity', `${reg.event} · ${reg.eventDate}`],
            ['Seats', `${reg.seats} × ₹${reg.pricePerPerson}`],
            ['Amount paid', `₹${reg.amount}`],
            ['Paid by', reg.paymentMethod],
            ...(reg.paymentMethod === 'UPI' ? [['UPI transaction ID', reg.utr]] : []),
            ['Attendees', reg.attendees],
            ['Phone', reg.phone],
            ['Email', reg.email || '—'],
            ['Registered', fmtDate(reg.createdAt)],
            ['Last updated', reg.updatedBy ? `${fmtDate(reg.updatedAt)} · ${reg.updatedBy}` : '—'],
          ].map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd className={k === 'UPI transaction ID' ? a.mono : undefined} style={{ whiteSpace: 'pre-wrap' }}>
                {v}
              </dd>
            </div>
          ))}
        </dl>

        <div className={a.editBox}>
          <h3>Entered by mistake?</h3>
          <div className={a.quick}>
            {reg.status === ONSPOT_STATUS.paid ? (
              <button type="button" className="btn btn-ghost btn-sm" disabled={Boolean(busy)} onClick={() => act('cancel', `Cancel ${reg.ref} (${reg.name})? It will no longer count in the totals.`)}>
                {busy === 'cancel' ? 'Cancelling…' : 'Cancel this entry'}
              </button>
            ) : (
              <button type="button" className="btn btn-outline btn-sm" disabled={Boolean(busy)} onClick={() => act('restore', `Restore ${reg.ref} as paid?`)}>
                {busy === 'restore' ? 'Saving…' : 'Restore as paid'}
              </button>
            )}
          </div>
        </div>

        <div className={a.editBox}>
          <h3>Notes</h3>
          <label className={a.label}>
            Add a note (only the team sees this)
            <textarea className={a.input} rows={2} maxLength={800} value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Two kids, paid together." />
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

export default function OnSpotPanel() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [ev, setEv] = useState('all');
  const [method, setMethod] = useState('All');
  const [q, setQ] = useState('');
  const [selectedRef, setSelectedRef] = useState(null);
  const closeDrawer = useCallback(() => setSelectedRef(null), []);

  const load = useCallback(async () => {
    setError('');
    try {
      setRows((await api('/api/admin/on-spot')).registrations);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  const inEvent = useMemo(() => rows.filter((r) => ev === 'all' || r.eventSlug === ev), [rows, ev]);
  const paid = inEvent.filter((r) => r.status === ONSPOT_STATUS.paid);
  const sum = (list) => list.reduce((t, r) => t + (Number(r.amount) || 0), 0);
  const people = paid.reduce((t, r) => t + (Number(r.seats) || 0), 0);
  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return inEvent
      .filter((r) => method === 'All' || r.paymentMethod === method)
      .filter((r) => !needle || [r.ref, r.name, r.attendees, r.phone, r.email, r.utr].some((v) => String(v || '').toLowerCase().includes(needle)));
  }, [inEvent, method, q]);
  const selected = selectedRef ? rows.find((r) => r.ref === selectedRef) : null;
  const n = (v) => (loading ? '…' : v);

  return (
    <section aria-labelledby="os-panel-title">
      <div className={a.panelHead}>
        <div>
          <h2 id="os-panel-title">On-spot registrations</h2>
          <p className={a.muted}>
            Poppin × {PARTNER.name} desk · {ON_SPOT.events.map((e) => `${e.name} ₹${e.price}/person`).join(' · ')} · paid live, no verification needed
          </p>
        </div>
        <div className="btn-row">
          <button className="btn btn-outline btn-sm" onClick={load}>
            <Icon name="refresh" /> Refresh
          </button>
          <a className="btn btn-outline btn-sm" href="/api/admin/on-spot?format=csv">
            <Icon name="download" /> CSV
          </a>
        </div>
      </div>

      <div className={a.statGrid}>
        <Stat accent label="Collected" value={n(money(sum(paid)))} hint={`${paid.length} registrations`} />
        <Stat label="People" value={n(people)} />
        <Stat label="Cash" value={n(money(sum(paid.filter((r) => r.paymentMethod === 'Cash'))))} />
        <Stat label="UPI" value={n(money(sum(paid.filter((r) => r.paymentMethod === 'UPI'))))} />
      </div>

      <div className={a.toolbar} style={{ gridTemplateColumns: 'minmax(220px, 2fr) auto' }}>
        <label className={a.search}>
          <Icon name="search" size={18} />
          <span className="visually-hidden">Search on-spot registrations</span>
          <input className={a.input} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, phone, UTR, ref…" />
        </label>
        <div className={a.quickStatus} role="group" aria-label="Filter by activity">
          {[{ slug: 'all', name: 'Both' }, ...ON_SPOT.events].map((e) => (
            <button key={e.slug} type="button" className={`${a.statusChip} ${ev === e.slug ? a.statusChipOn : ''}`} aria-pressed={ev === e.slug} onClick={() => setEv(e.slug)}>
              {e.name}
            </button>
          ))}
        </div>
      </div>
      <div className={a.quickStatus} role="group" aria-label="Filter by payment method" style={{ marginBottom: '1rem' }}>
        {['All', ...PAYMENT_METHODS].map((m) => (
          <button key={m} type="button" className={`${a.statusChip} ${method === m ? a.statusChipOn : ''}`} aria-pressed={method === m} onClick={() => setMethod(m)}>
            {m} <span className={a.chipCount}>{m === 'All' ? inEvent.length : inEvent.filter((r) => r.paymentMethod === m).length}</span>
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
              <th>Activity</th>
              <th>Seats · Amount</th>
              <th>Paid by</th>
              <th>Status</th>
              <th>Receipt</th>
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
              list.map((r) => (
                <tr key={r.ref} onClick={() => setSelectedRef(r.ref)} style={{ cursor: 'pointer' }}>
                  <td data-label="Ref">
                    <button type="button" className={`${a.mono} link`} onClick={(e) => { e.stopPropagation(); setSelectedRef(r.ref); }}>
                      {r.ref}
                    </button>
                    <div className={a.small}>{fmtDate(r.createdAt)}</div>
                  </td>
                  <td data-label="Name">
                    <strong>{r.name}</strong>
                    <div className={a.muted}>{r.phone}</div>
                  </td>
                  <td data-label="Activity">
                    {r.event}
                    <div className={a.muted}>{r.eventDate}</div>
                  </td>
                  <td data-label="Seats · Amount">
                    {r.seats} × ₹{r.pricePerPerson} = <strong>₹{r.amount}</strong>
                  </td>
                  <td data-label="Paid by">
                    {r.paymentMethod}
                    {r.utr && <div className={`${a.mono} ${a.small}`}>{r.utr}</div>}
                  </td>
                  <td data-label="Status">
                    <Badge status={r.status} />
                  </td>
                  <td data-label="Receipt">
                    <a href={receiptUrl(r.ref)} className="btn btn-outline btn-sm" onClick={(e) => e.stopPropagation()} aria-label={`Download receipt ${r.ref}`}>
                      <Icon name="download" size={16} /> PDF
                    </a>
                  </td>
                </tr>
              ))}
            {!loading && !list.length && (
              <tr>
                <td colSpan={7} className={a.empty}>
                  No on-spot registrations {rows.length ? 'match these filters' : 'yet'}.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {selected && <Drawer reg={selected} onClose={closeDrawer} onChanged={load} />}
    </section>
  );
}
