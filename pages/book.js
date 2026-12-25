// Table booking for Poppin Winter Carnival 2026 at Cafe The Cartel.
// Free this year: pick a day, area and slot, enter details, get an instant
// confirmation. If payment is switched back on (lib/config/tableBooking.js),
// the original UPI QR + screenshot step appears before submitting.
import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import Layout from '@/components/layout/Layout';
import PageHeader from '@/components/layout/PageHeader';
import Icon from '@/components/ui/Icon';
import VenueChip from '@/components/ui/VenueChip';
import { confetti } from '@/components/ui/motion';
import { TABLE_BOOKING, PAYMENT_REQUIRED, slotLabel, dateLong } from '@/lib/config/tableBooking';
import { WINTER_CARNIVAL as E } from '@/lib/config/event';
import { CONTACT, whatsappLink } from '@/lib/config/site';
import { track } from '@/lib/analytics';
import f from '@/components/forms/forms.module.css';
import p from '@/styles/pages.module.css';

const INITIAL = {
  name: '', phone: '', email: '', area: TABLE_BOOKING.areas[0].name,
  date: '', timeSlot: '', adults: 2, children: 0, comments: '',
};

function validate(v) {
  const e = {};
  if (!v.date) e.date = 'Please choose a day.';
  if (!v.timeSlot) e.timeSlot = 'Please choose a time slot.';
  if (v.name.trim().length < 2) e.name = 'Please enter your name.';
  const digits = v.phone.replace(/\D/g, '').replace(/^(91|0)(?=\d{10}$)/, '');
  if (!/^[6-9]\d{9}$/.test(digits)) e.phone = 'Please enter a valid 10-digit mobile number.';
  if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(v.email.trim())) e.email = 'Please enter a valid email address.';
  if (!(Number(v.adults) >= 1)) e.adults = 'At least 1 adult.';
  if (Number(v.children) < 0) e.children = 'Cannot be negative.';
  return e;
}

export default function Book() {
  const [form, setForm] = useState(INITIAL);
  const [errors, setErrors] = useState({});
  const [payment, setPayment] = useState({ transactionId: '', upiName: '', screenshot: null });
  const [status, setStatus] = useState('idle');
  const [message, setMessage] = useState('');
  const [showPayment, setShowPayment] = useState(false);
  const [availability, setAvailability] = useState({});
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [done, setDone] = useState(null);
  const inFlight = useRef(false);
  const successRef = useRef(null);
  const formRef = useRef(null);

  useEffect(() => {
    if (!form.date) return;
    setLoadingSlots(true);
    fetch(`/api/getSlots?date=${encodeURIComponent(form.date)}`)
      .then((r) => r.json())
      .then((d) => setAvailability(d.availability || {}))
      .catch(() => setAvailability({}))
      .finally(() => setLoadingSlots(false));
  }, [form.date]);

  useEffect(() => {
    if (!showPayment) return;
    const onKey = (e) => e.key === 'Escape' && setShowPayment(false);
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [showPayment]);

  const info = availability[form.timeSlot]?.[form.area];
  const remaining = info ? Math.max(0, info.limit - info.count) : null;
  const set = (name, value) => {
    setForm((x) => ({ ...x, [name]: value }));
    if (errors[name]) setErrors((e) => ({ ...e, [name]: undefined }));
  };
  const onChange = (e) => set(e.target.name, e.target.value);

  async function submit(paymentData) {
    if (inFlight.current) return;
    inFlight.current = true;
    setStatus('loading');
    setMessage('');
    const data = new FormData();
    Object.entries(form).forEach(([k, v]) => data.append(k, v));
    if (paymentData) {
      data.append('transactionId', paymentData.transactionId);
      data.append('upiName', paymentData.upiName);
      if (paymentData.screenshot) data.append('screenshot', paymentData.screenshot);
    }
    try {
      const res = await fetch('/api/createBooking', { method: 'POST', body: data });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.message || 'Something went wrong. Please try again.');
      track('table_booked', { area: form.area });
      setDone({ refId: json.refId, status: json.status, ...form });
      setStatus('success');
      setShowPayment(false);
      setForm(INITIAL);
      setPayment({ transactionId: '', upiName: '', screenshot: null });
      requestAnimationFrame(() => successRef.current?.focus());
      confetti();
    } catch (err) {
      setStatus('error');
      setMessage(err.message);
      setShowPayment(false);
      // Refresh availability in case the slot just filled up.
      if (form.date) fetch(`/api/getSlots?date=${encodeURIComponent(form.date)}`).then((r) => r.json()).then((d) => setAvailability(d.availability || {})).catch(() => {});
    } finally {
      inFlight.current = false;
    }
  }

  function onSubmit(e) {
    e.preventDefault();
    const v = validate(form);
    if (remaining !== null && Number(form.adults) > remaining) {
      v.adults = remaining === 0 ? 'This slot is full for the selected area.' : `Only ${remaining} adult spot${remaining !== 1 ? 's' : ''} left in this slot.`;
    }
    setErrors(v);
    if (Object.keys(v).length) {
      formRef.current?.querySelector(`[name="${Object.keys(v)[0]}"]`)?.focus();
      return;
    }
    if (PAYMENT_REQUIRED) setShowPayment(true);
    else submit(null);
  }

  if (status === 'success' && done) {
    const confirmed = done.status === 'Reserved';
    return (
      <Layout stickyCta={false} seo={{ title: 'Table reserved', noindex: true }}>
        <PageHeader eyebrow={TABLE_BOOKING.edition} title={confirmed ? 'Your table is reserved!' : 'Request received!'} />
        <section className="section bg-cream">
          <div className="container-narrow">
            <div className={p.formCard}>
              <div className={f.success} ref={successRef} tabIndex={-1} role="status" aria-live="polite">
                <span className={f.successIcon}>
                  <Icon name="check" size={30} />
                </span>
                <h2>{confirmed ? `See you there, ${done.name.split(' ')[0]}!` : 'We’ll verify your payment shortly.'}</h2>
                <p className={f.refBox}>
                  <span>Your reference</span>
                  <strong className="tabular">#{done.refId}</strong>
                </p>
                <ul className={p.bookedList}>
                  <li><Icon name="calendar" size={18} /> {dateLong(done.date)}</li>
                  <li><Icon name="clock" size={18} /> {slotLabel(done.timeSlot)} · {TABLE_BOOKING.slotMinutes} minutes</li>
                  <li><Icon name="users" size={18} /> {done.adults} adult{Number(done.adults) === 1 ? '' : 's'}{Number(done.children) ? `, ${done.children} child${Number(done.children) === 1 ? '' : 'ren'}` : ''} · {done.area}</li>
                  <li><Icon name="pin" size={18} /> {TABLE_BOOKING.venue.name}, {TABLE_BOOKING.venue.address}</li>
                </ul>
                <p className="muted">
                  A confirmation has been sent to <strong>{done.email}</strong>. Please arrive on time: tables are held for {TABLE_BOOKING.bufferMinutes} minutes after your slot starts.
                </p>
                <div className="btn-row">
                  <a href={TABLE_BOOKING.venue.mapUrl} target="_blank" rel="noopener noreferrer" className="btn btn-burgundy">
                    <Icon name="pin" /> Get directions
                  </a>
                  <button type="button" className="btn btn-outline" onClick={() => { setStatus('idle'); setDone(null); }}>
                    Book another table
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>
      </Layout>
    );
  }

  const err = (k) => errors[k] && <p id={`${k}-error`} className={f.errorText}>{errors[k]}</p>;
  const aria = (k) => ({ 'aria-invalid': errors[k] ? true : undefined, 'aria-describedby': errors[k] ? `${k}-error` : undefined });

  return (
    <Layout
      stickyCta={false}
      seo={{
        title: `Book a table — ${E.fullName}`,
        description: `Reserve a free table at ${TABLE_BOOKING.venue.name}, Patna for ${E.fullName}, ${E.dateLabel}. 45-minute slots starting every hour from 4 PM, last slot 9 PM.`,
      }}
    >
      <PageHeader
        eyebrow={`${E.fullName} · Free table reservations`}
        title={
          <>
            Save your spot <span className="display-italic">at the carnival.</span>
          </>
        }
        intro={`Reserve a table at ${TABLE_BOOKING.venue.name} for 23, 24 or 25 December. It’s free: pick a day and a ${TABLE_BOOKING.slotMinutes}-minute slot and you’re confirmed instantly.`}
      />

      <section className="section bg-cream">
        <div className={`container ${p.formLayout}`}>
          <div className={p.formCard}>
            <form ref={formRef} className={f.form} onSubmit={onSubmit} noValidate>
              <fieldset className={f.fieldset}>
                <legend className={f.legend}>
                  <span>01</span> Choose your day
                </legend>
                <div className={p.dayPick} role="radiogroup" aria-label="Day">
                  {TABLE_BOOKING.dates.map((d) => {
                    const wd = d.long.split(',')[0];
                    return (
                      <button
                        key={d.value}
                        type="button"
                        role="radio"
                        name="date"
                        aria-checked={form.date === d.value}
                        className={p.dayBtn}
                        onClick={() => { set('date', d.value); set('timeSlot', ''); }}
                      >
                        <span className={p.dayBtnWd}>{wd.slice(0, 3)}</span>
                        <strong>{d.value.slice(-2)}</strong>
                        <span className={p.dayBtnMo}>{d.value.endsWith('24') ? 'Christmas Eve' : d.value.endsWith('25') ? 'Christmas Day' : 'Dec'}</span>
                      </button>
                    );
                  })}
                </div>
                {err('date')}
              </fieldset>

              <fieldset className={f.fieldset}>
                <legend className={f.legend}>
                  <span>02</span> Area &amp; time
                </legend>
                <div className={p.areaPick} role="radiogroup" aria-label="Area">
                  {TABLE_BOOKING.areas.map((a) => (
                    <button
                      key={a.name}
                      type="button"
                      role="radio"
                      aria-checked={form.area === a.name}
                      className={p.areaBtn}
                      onClick={() => set('area', a.name)}
                    >
                      {a.name}
                    </button>
                  ))}
                </div>
                <div className={p.slotGrid} role="radiogroup" aria-label="Time slot">
                  {TABLE_BOOKING.timeSlots.map((slot) => {
                    const i = availability[slot]?.[form.area];
                    const full = i?.status === 'red';
                    const left = form.date && i ? Math.max(0, i.limit - i.count) : null;
                    return (
                      <button
                        type="button"
                        role="radio"
                        name="timeSlot"
                        key={slot}
                        className={`${p.slot} ${p[`slot_${i?.status || 'green'}`]}`}
                        aria-checked={form.timeSlot === slot}
                        aria-pressed={form.timeSlot === slot}
                        disabled={!form.date || full}
                        onClick={() => set('timeSlot', slot)}
                      >
                        {slotLabel(slot)}
                        <small>{!form.date ? 'Pick a day' : loadingSlots ? '…' : full ? 'Full' : left !== null ? `${left} left` : ''}</small>
                      </button>
                    );
                  })}
                </div>
                {err('timeSlot')}
                <p className={f.hint}>Each table is held for {TABLE_BOOKING.slotMinutes} minutes. Seats left are for adults; children don’t count towards the limit.</p>
              </fieldset>

              <fieldset className={f.fieldset}>
                <legend className={f.legend}>
                  <span>03</span> Your details
                </legend>
                <div className={f.grid2}>
                  <div className={`${f.field} ${errors.name ? f.hasError : ''}`}>
                    <label className={f.label} htmlFor="name">Full name <span className={f.req} aria-hidden="true">*</span></label>
                    <input className={f.input} id="name" name="name" value={form.name} onChange={onChange} autoComplete="name" maxLength={80} {...aria('name')} />
                    {err('name')}
                  </div>
                  <div className={`${f.field} ${errors.phone ? f.hasError : ''}`}>
                    <label className={f.label} htmlFor="phone">Phone <span className={f.req} aria-hidden="true">*</span></label>
                    <input className={f.input} id="phone" name="phone" type="tel" inputMode="tel" value={form.phone} onChange={onChange} autoComplete="tel" maxLength={16} {...aria('phone')} />
                    {err('phone')}
                  </div>
                </div>
                <div className={`${f.field} ${errors.email ? f.hasError : ''}`}>
                  <label className={f.label} htmlFor="email">Email <span className={f.req} aria-hidden="true">*</span></label>
                  <input className={f.input} id="email" name="email" type="email" inputMode="email" value={form.email} onChange={onChange} autoComplete="email" maxLength={160} {...aria('email')} />
                  {err('email')}
                  <p className={f.hint}>Your confirmation is sent here.</p>
                </div>
                <div className={f.grid2}>
                  <div className={`${f.field} ${errors.adults ? f.hasError : ''}`}>
                    <label className={f.label} htmlFor="adults">Adults <span className={f.req} aria-hidden="true">*</span></label>
                    <input className={f.input} id="adults" name="adults" type="number" inputMode="numeric" min="1" max={remaining ?? undefined} value={form.adults} onChange={onChange} {...aria('adults')} />
                    {err('adults')}
                  </div>
                  <div className={`${f.field} ${errors.children ? f.hasError : ''}`}>
                    <label className={f.label} htmlFor="children">Children</label>
                    <input className={f.input} id="children" name="children" type="number" inputMode="numeric" min="0" value={form.children} onChange={onChange} {...aria('children')} />
                    {err('children')}
                  </div>
                </div>
                <div className={f.field}>
                  <label className={f.label} htmlFor="comments">Special requests <span className={f.optional}>(optional)</span></label>
                  <textarea className={f.input} id="comments" name="comments" rows={3} value={form.comments} onChange={onChange} maxLength={500} />
                </div>
              </fieldset>

              {status === 'error' && message && (
                <p className={f.alert} role="alert">
                  <strong>{message}</strong>
                </p>
              )}
              <div className={f.submitRow}>
                <button type="submit" className="btn btn-primary btn-lg" disabled={status === 'loading'} aria-busy={status === 'loading'}>
                  {status === 'loading' ? (
                    <>
                      <span className={f.spinner} aria-hidden="true" /> Reserving…
                    </>
                  ) : PAYMENT_REQUIRED ? (
                    <>Continue to payment <Icon name="arrowRight" /></>
                  ) : (
                    <>Reserve my table <Icon name="arrowRight" /></>
                  )}
                </button>
                <p className={f.hint}>
                  By booking you agree to the{' '}
                  <Link href="/terms" className="link">table terms</Link>. Questions? Call {TABLE_BOOKING.queriesPhone}.
                </p>
              </div>
            </form>
          </div>

          <aside className={p.formAside} aria-label="Booking details">
            <div className={p.asideCard}>
              <h2 className={p.asideTitle}>Good to know</h2>
              <ul className={p.asideList}>
                <li><Icon name="calendar" size={18} /> {E.dateLabelLong}</li>
                <li><Icon name="clock" size={18} /> Hourly slots from 4 PM, last slot 9 PM</li>
                <li><VenueChip location="book_table" /></li>
                {!PAYMENT_REQUIRED && <li><Icon name="ticket" size={18} /> Free to reserve</li>}
              </ul>
              <ul className={p.asideNotes}>
                <li>Tables are held for {TABLE_BOOKING.slotMinutes} minutes, with a {TABLE_BOOKING.bufferMinutes}-minute buffer if you’re running late.</li>
                <li>After the buffer, your table may go to the next guest.</li>
                <li>Library (Smoking) has limited seating.</li>
              </ul>
            </div>
            <div className={`${p.asideCard} ${p.asideDark} tone-dark`}>
              <h2 className={p.asideTitle}>Need help?</h2>
              <p className="muted">Call or WhatsApp us about bookings or large groups.</p>
              <a href={`tel:${CONTACT.phoneE164}`} className={p.asidePhone}>{CONTACT.phone}</a>
              <div className="btn-row">
                <a href={`tel:${CONTACT.phoneE164}`} className="btn btn-primary btn-sm"><Icon name="phone" /> Call</a>
                <a href={whatsappLink('Hi Poppin! I have a question about table booking for Poppin Winter Carnival 2026.')} target="_blank" rel="noopener noreferrer" className="btn btn-whatsapp btn-sm">
                  <Icon name="whatsapp" /> WhatsApp
                </a>
              </div>
            </div>
          </aside>
        </div>
      </section>

      {PAYMENT_REQUIRED && showPayment && (
        <div className={p.modal} role="dialog" aria-modal="true" aria-labelledby="pay-title" onClick={() => setShowPayment(false)}>
          <div className={p.modalCard} onClick={(e) => e.stopPropagation()}>
            <button className={p.modalClose} onClick={() => setShowPayment(false)} aria-label="Close payment">
              <Icon name="close" />
            </button>
            <h2 id="pay-title">Scan to pay</h2>
            <Image src="/payment-qr.png" alt="UPI payment QR code" width={240} height={340} className={p.qr} />
            <p className={p.total}>
              Total: Rs. {(Number(form.adults || 0) + Number(form.children || 0)) * (TABLE_BOOKING.payment.pricePerGuest || 0)}
            </p>
            <form onSubmit={(e) => { e.preventDefault(); submit(payment); }} className={f.form}>
              <div className={f.field}>
                <label className={f.label} htmlFor="transactionId">Transaction ID / UTR</label>
                <input className={f.input} id="transactionId" required value={payment.transactionId} onChange={(e) => setPayment((x) => ({ ...x, transactionId: e.target.value }))} />
              </div>
              <div className={f.field}>
                <label className={f.label} htmlFor="upiName">Name on UPI</label>
                <input className={f.input} id="upiName" required value={payment.upiName} onChange={(e) => setPayment((x) => ({ ...x, upiName: e.target.value }))} />
              </div>
              <div className={f.field}>
                <label className={f.label} htmlFor="screenshot">Payment screenshot (max 5 MB)</label>
                <input className={f.input} id="screenshot" type="file" accept="image/*" required onChange={(e) => setPayment((x) => ({ ...x, screenshot: e.target.files[0] }))} />
              </div>
              <button type="submit" className="btn btn-primary btn-lg" disabled={status === 'loading'}>
                {status === 'loading' ? 'Uploading & submitting…' : 'Confirm booking'}
              </button>
            </form>
          </div>
        </div>
      )}
    </Layout>
  );
}

// While table bookings are switched off, send visitors to the stall enquiry page.
export function getServerSideProps() {
  if (!TABLE_BOOKING.enabled) return { redirect: { destination: '/winter-carnival', permanent: false } };
  return { props: {} };
}
