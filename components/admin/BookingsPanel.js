import { useMemo, useState } from 'react';
import Icon from '../ui/Icon';
import { api } from './api';
import { TABLE_BOOKING, PAYMENT_REQUIRED, slotLabel } from '@/lib/config/tableBooking';
import a from './admin.module.css';

const EMPTY = {
  name: '', phone: '', email: '', area: TABLE_BOOKING.areas[0].name, date: TABLE_BOOKING.dates[0].value,
  timeSlot: TABLE_BOOKING.timeSlots[0], adults: 1, children: 0, transactionId: '', comments: '',
};

// Customer table bookings (the original admin features, kept separate from vendor enquiries).
export default function BookingsPanel({ bookings, reload, loading, error }) {
  const [busy, setBusy] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [submitting, setSubmitting] = useState(false);
  const [day, setDay] = useState('all');
  const [q, setQ] = useState('');

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return bookings
      .filter((b) => (day === 'all' ? true : b.date === day))
      .filter((b) => !needle || [b.refId, b.name, b.phone, b.email].some((v) => String(v || '').toLowerCase().includes(needle)))
      .sort((a, b) => (a.date + a.timeSlot).localeCompare(b.date + b.timeSlot));
  }, [bookings, day, q]);
  const active = list.filter((b) => b.status !== 'Cancelled');
  const guests = active.reduce((t, b) => t + (Number(b.adults) || 0) + (Number(b.children) || 0), 0);

  async function act(booking, path, body, label) {
    if (!confirm(label)) return;
    setBusy(booking.rowIndex);
    try {
      await api(path, { method: 'POST', body });
      await reload();
    } catch (e) {
      alert(e.message);
    } finally {
      setBusy(null);
    }
  }

  async function onSpot(e) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, v));
      fd.append('isOnSpot', 'true');
      const res = await fetch('/api/createBooking', { method: 'POST', body: fd });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.message || 'Booking failed');
      alert(`Booking successful! Ref ID: #${json.refId}`);
      setForm(EMPTY);
      setShowForm(false);
      reload();
    } catch (err) {
      alert(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  const set = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
  const total = (Number(form.adults || 0) + Number(form.children || 0)) * TABLE_BOOKING.pricePerGuest;

  return (
    <section aria-labelledby="bk-title">
      <div className={a.panelHead}>
        <div>
          <h2 id="bk-title">Table bookings</h2>
          <p className={a.muted}>
            {TABLE_BOOKING.edition} · {TABLE_BOOKING.venue.name} · Public booking is {TABLE_BOOKING.enabled ? 'open' : 'closed'}
            {PAYMENT_REQUIRED ? ' · Payment required' : ' · Free, confirmed instantly'}
          </p>
        </div>
        <div className="btn-row">
          <button className="btn btn-outline btn-sm" onClick={reload}>
            <Icon name="refresh" /> Refresh
          </button>
          <button className="btn btn-burgundy btn-sm" onClick={() => setShowForm((s) => !s)} aria-expanded={showForm}>
            {showForm ? 'Close form' : '+ On-spot registration'}
          </button>
        </div>
      </div>

      {showForm && (
        <form className={a.onSpot} onSubmit={onSpot}>
          <input className={a.input} name="name" placeholder="Name" required value={form.name} onChange={set} aria-label="Name" />
          <input className={a.input} name="phone" placeholder="Phone" required value={form.phone} onChange={set} aria-label="Phone" />
          <input className={a.input} name="email" type="email" placeholder="Email" required value={form.email} onChange={set} aria-label="Email" />
          <select className={a.input} name="area" value={form.area} onChange={set} aria-label="Area">
            {TABLE_BOOKING.areas.map((x) => (
              <option key={x.name}>{x.name}</option>
            ))}
          </select>
          <select className={a.input} name="date" value={form.date} onChange={set} aria-label="Date">
            {TABLE_BOOKING.dates.map((d) => (
              <option key={d.value} value={d.value}>
                {d.label}
              </option>
            ))}
          </select>
          <select className={a.input} name="timeSlot" value={form.timeSlot} onChange={set} aria-label="Time slot">
            {TABLE_BOOKING.timeSlots.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
          <input className={a.input} name="adults" type="number" min="1" value={form.adults} onChange={set} aria-label="Adults" />
          <input className={a.input} name="children" type="number" min="0" value={form.children} onChange={set} aria-label="Children" />
          {PAYMENT_REQUIRED && (
            <input className={a.input} name="transactionId" placeholder="Transaction ID / UTR" required value={form.transactionId} onChange={set} aria-label="Transaction ID" />
          )}
          <input className={a.input} name="comments" placeholder="Comments" value={form.comments} onChange={set} aria-label="Comments" />
          <p className={a.totalBar}>
            {form.adults} adults + {form.children} children{PAYMENT_REQUIRED ? ` · Total: Rs. ${total}` : ' · Free'}
          </p>
          <button className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Booking…' : 'Book now'}
          </button>
        </form>
      )}

      <div className={a.toolbar} style={{ gridTemplateColumns: 'minmax(220px, 2fr) auto' }}>
        <label className={a.search}>
          <Icon name="search" size={18} />
          <span className="visually-hidden">Search table bookings</span>
          <input className={a.input} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, phone, email, ref…" />
        </label>
        <div className={a.quickStatus} role="group" aria-label="Filter by day">
          {[{ value: 'all', label: 'All days' }, ...TABLE_BOOKING.dates].map((d) => (
            <button key={d.value} type="button" className={`${a.statusChip} ${day === d.value ? a.statusChipOn : ''}`} aria-pressed={day === d.value} onClick={() => setDay(d.value)}>
              {d.value === 'all' ? d.label : d.label.split(' —')[0]}
            </button>
          ))}
        </div>
      </div>
      <p className={a.muted}>
        {active.length} active booking{active.length === 1 ? '' : 's'} · {guests} guests{day !== 'all' ? ' on this day' : ''}
      </p>
      {error && <p className={a.error}>{error}</p>}
      <div className={a.tableWrap}>
        <table className={a.table}>
          <thead>
            <tr>
              <th>Ref</th>
              <th>Guest</th>
              <th>Area · Date · Time</th>
              <th>Guests</th>
              {PAYMENT_REQUIRED && <th>Payment</th>}
              <th>Comments</th>
              <th>Status</th>
              <th>Manage</th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr>
                <td colSpan={8}>
                  <div className="skeleton" style={{ height: 20 }} />
                </td>
              </tr>
            )}
            {!loading &&
              list.map((b) => (
                <tr key={b.rowIndex}>
                  <td data-label="Ref" className={a.mono}>#{b.refId}</td>
                  <td data-label="Guest">
                    <strong>{b.name}</strong>
                    <div className={a.muted}>{b.phone}</div>
                    <div className={a.muted}>{b.email}</div>
                  </td>
                  <td data-label="When">
                    {b.area}
                    <div className={a.muted}>
                      {b.date} · {b.timeSlot ? slotLabel(b.timeSlot) : '—'}
                    </div>
                  </td>
                  <td data-label="Guests">
                    {b.adults} A · {b.children} C
                  </td>
                  {PAYMENT_REQUIRED && <td data-label="Payment" className={a.small}>
                    <div>Txn: {b.transactionId || 'N/A'}</div>
                    <div>UPI: {b.upiName || 'N/A'}</div>
                    {b.screenshotLink && /^https:\/\//.test(b.screenshotLink) && (
                      <a href={b.screenshotLink} target="_blank" rel="noopener noreferrer" className="link">
                        View screenshot
                      </a>
                    )}
                  </td>}
                  <td data-label="Comments" className={a.small} title={b.comments}>
                    {b.comments}
                  </td>
                  <td data-label="Status">
                    <span className={`${a.badge} ${a[`bk_${b.status.replace(/\s+/g, '')}`] || ''}`}>{b.status}</span>
                  </td>
                  <td data-label="Manage">
                    <div className={a.actions}>
                      {b.status === 'Pending Verification' && (
                        <button
                          className={`${a.actBtn} ${a.actVerify}`}
                          disabled={busy === b.rowIndex}
                          onClick={() => act(b, '/api/confirmPayment', { rowIndex: b.rowIndex }, `Verify payment for ${b.name} (Txn: ${b.transactionId})? This confirms the booking and emails the guest.`)}
                        >
                          Verify payment
                        </button>
                      )}
                      {(b.status === 'Reserved' || b.status === 'Confirmed') && (
                        <button
                          className={`${a.actBtn} ${a.actArrived}`}
                          disabled={busy === b.rowIndex}
                          onClick={() => act(b, '/api/updateBookingStatus', { rowIndex: b.rowIndex, status: 'Guest Arrived' }, 'Mark this booking as Guest Arrived?')}
                        >
                          Guest arrived
                        </button>
                      )}
                      {!['Cancelled', 'Guest Arrived', 'Arrived'].includes(b.status) && (
                        <button
                          className={`${a.actBtn} ${a.actCancel}`}
                          disabled={busy === b.rowIndex}
                          onClick={() => act(b, '/api/cancelBooking', { rowIndex: b.rowIndex }, 'Cancel this booking? The guest will be emailed.')}
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            {!loading && !list.length && (
              <tr>
                <td colSpan={8} className={a.empty}>
                  No table bookings found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
