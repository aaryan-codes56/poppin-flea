// On-spot registration at the Poppin × Brew & Brush desk: pay there by cash
// or UPI, then fill this in. Often filled in by the team on one phone for many
// people, so nothing is saved on the device and "Register someone else" resets it.
import { useMemo, useRef, useState } from 'react';
import Icon from '../ui/Icon';
import { track } from '@/lib/analytics';
import { ON_SPOT, PAYMENT_METHODS } from '@/lib/config/workshops';
import f from './forms.module.css';
import w from './workshopform.module.css';
import o from './onspot.module.css';

const EMPTY = { event: '', name: '', phone: '', email: '', seats: 1, attendees: '', paymentMethod: '', utr: '', website: '' };
const CHECK = 'Please check the highlighted parts.';
const PHONE_RE = /^[6-9]\d{9}$/;
const tenDigits = (v) => {
  const d = String(v || '').replace(/\D/g, '');
  return d.length === 12 && d.startsWith('91') ? d.slice(2) : d.length === 11 && d.startsWith('0') ? d.slice(1) : d;
};
const cleanUtr = (v) => String(v || '').replace(/[\s-]/g, '').toUpperCase();

function check(v) {
  const e = {};
  if (!v.event) e.event = 'Please choose an activity.';
  if (v.name.trim().length < 2) e.name = 'Please enter your name.';
  if (!PHONE_RE.test(tenDigits(v.phone))) e.phone = 'Please enter a valid 10-digit mobile number.';
  if (!v.email.trim()) e.email = 'Please enter your email: the receipt is sent there.';
  else if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(v.email.trim())) e.email = 'Please enter a valid email address.';
  if (v.attendees.trim().length < 2) e.attendees = 'Please enter the name of everyone taking part.';
  if (!v.paymentMethod) e.paymentMethod = 'Please choose how you paid.';
  if (v.paymentMethod === 'UPI' && !/^[A-Z0-9]{8,35}$/.test(cleanUtr(v.utr))) e.utr = 'Please enter the UPI transaction ID (UTR): usually 12 digits.';
  return e;
}

export default function OnSpotForm() {
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const topRef = useRef(null);

  const event = ON_SPOT.events.find((e) => e.slug === values.event) || null;
  const total = useMemo(() => (event ? event.price * values.seats : 0), [event, values.seats]);

  function set(name, value) {
    setValues((v) => ({ ...v, [name]: value }));
    if (errors[name]) setErrors((e) => ({ ...e, [name]: undefined }));
  }
  const onChange = (e) => set(e.target.name, e.target.value);
  const scrollTop = () => requestAnimationFrame(() => topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));

  async function submit(e) {
    e.preventDefault();
    const errs = check(values);
    setErrors(errs);
    if (Object.keys(errs).length) {
      setMessage(CHECK);
      setTimeout(() => {
        const field = topRef.current?.querySelector('[aria-invalid="true"]');
        field?.focus({ preventScroll: true });
        field?.closest('fieldset, div')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 60);
      return;
    }
    setSubmitting(true);
    setMessage('');
    try {
      const res = await fetch('/api/workshops/on-spot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...values, phone: tenDigits(values.phone), utr: values.paymentMethod === 'UPI' ? cleanUtr(values.utr) : '' }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrors(json.errors || {});
        throw new Error(json.message || 'Something went wrong. Please try again.');
      }
      setResult({ ref: json.ref, amount: json.amount, emailSent: json.emailSent, event, values });
      track('onspot_registered', { event: values.event, seats: values.seats, method: values.paymentMethod, amount: json.amount });
      scrollTop();
    } catch (err) {
      setMessage(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  function another() {
    setValues({ ...EMPTY, event: result?.values.event || '' });
    setErrors({});
    setMessage('');
    setResult(null);
    scrollTop();
  }

  const aria = (name) => ({ 'aria-invalid': errors[name] ? 'true' : undefined, 'aria-describedby': errors[name] ? `os-${name}-error` : undefined });
  const Err = ({ name }) =>
    errors[name] ? (
      <p id={`os-${name}-error`} className={f.errorText}>
        {errors[name]}
      </p>
    ) : null;
  const showAlert = message && (message !== CHECK || Object.values(errors).some(Boolean));

  if (result) {
    const v = result.values;
    return (
      <div className={`${w.card} ${w.done}`} ref={topRef} tabIndex={-1} role="status" aria-live="polite">
        <span className={w.doneIcon}>
          <Icon name="check" size={30} />
        </span>
        <h3 className={w.h}>You’re in, {v.name.trim().split(' ')[0]}! 🎨</h3>
        <p>
          Registered for <strong>{result.event.name}</strong>.{' '}
          {result.emailSent ? (
            <>
              Your receipt is on its way to <strong>{v.email.trim()}</strong>.
            </>
          ) : (
            'Show this screen at the desk.'
          )}
        </p>
        <p className={f.refBox}>
          Receipt no. <strong>{result.ref}</strong>
        </p>
        <dl className={w.summary}>
          <div>
            <dt>Activity</dt>
            <dd>{result.event.name}</dd>
          </div>
          <div>
            <dt>Seats</dt>
            <dd>
              {v.seats} × ₹{result.event.price}
            </dd>
          </div>
          <div>
            <dt>Paid</dt>
            <dd>₹{result.amount}</dd>
          </div>
          <div>
            <dt>Paid by</dt>
            <dd>{v.paymentMethod}</dd>
          </div>
        </dl>
        <div className="btn-row" style={{ justifyContent: 'center' }}>
          <button type="button" className="btn btn-burgundy" onClick={another}>
            Register someone else <Icon name="arrowRight" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={w.wrap} ref={topRef}>
      {showAlert && (
        <p className={f.alert} role="alert">
          {message}
        </p>
      )}
      <form className={`${w.card} ${f.form}`} onSubmit={submit} noValidate>
        <div className={f.honeypot} aria-hidden="true">
          <label>
            Website <input name="website" tabIndex={-1} autoComplete="off" value={values.website} onChange={onChange} />
          </label>
        </div>

        <fieldset className={`${f.field} ${w.fieldset} ${errors.event ? f.hasError : ''}`}>
          <legend className={f.label}>
            Activity <span className={f.req}>*</span>
          </legend>
          <div className={o.events} role="radiogroup" aria-label="Activity">
            {ON_SPOT.events.map((ev) => (
              <label key={ev.slug} className={`${o.event} ${o[`accent_${ev.accent}`] || ''} ${values.event === ev.slug ? o.eventOn : ''}`}>
                <input type="radio" name="event" value={ev.slug} checked={values.event === ev.slug} onChange={() => set('event', ev.slug)} className="visually-hidden" {...aria('event')} />
                <span className={o.eventTop}>
                  <span className={o.eventName}>{ev.name}</span>
                  <span className={o.tick} aria-hidden="true">
                    {values.event === ev.slug && <Icon name="check" size={14} />}
                  </span>
                </span>
                <span className={o.eventPrice}>
                  ₹{ev.price} <small>per person</small>
                </span>
                <span className={o.eventDesc}>{ev.description}</span>
              </label>
            ))}
          </div>
          <Err name="event" />
        </fieldset>

        <div className={f.grid2}>
          <div className={`${f.field} ${errors.name ? f.hasError : ''}`}>
            <label htmlFor="os-name" className={f.label}>
              Name <span className={f.req}>*</span>
            </label>
            <input id="os-name" name="name" className={f.input} value={values.name} onChange={onChange} autoComplete="name" maxLength={80} {...aria('name')} />
            <Err name="name" />
          </div>
          <div className={`${f.field} ${errors.phone ? f.hasError : ''}`}>
            <label htmlFor="os-phone" className={f.label}>
              Mobile number <span className={f.req}>*</span>
            </label>
            <input id="os-phone" name="phone" type="tel" inputMode="tel" className={f.input} value={values.phone} onChange={onChange} autoComplete="tel" placeholder="98xxxxxxxx" maxLength={16} {...aria('phone')} />
            <Err name="phone" />
          </div>
        </div>

        <div className={`${f.field} ${errors.email ? f.hasError : ''}`}>
          <label htmlFor="os-email" className={f.label}>
            Email <span className={f.req}>*</span>
          </label>
          <input id="os-email" name="email" type="email" inputMode="email" className={f.input} value={values.email} onChange={onChange} autoComplete="email" maxLength={160} {...aria('email')} />
          <p className={f.hint}>We’ll email your receipt here.</p>
          <Err name="email" />
        </div>

        <fieldset className={`${f.field} ${w.fieldset} ${errors.seats ? f.hasError : ''}`}>
          <legend className={f.label}>
            No. of seats <span className={f.req}>*</span>
          </legend>
          <div className={w.seats} role="radiogroup" aria-label="Number of seats">
            {Array.from({ length: ON_SPOT.maxSeats }, (_, i) => i + 1).map((n) => (
              <label key={n} className={`${w.seat} ${values.seats === n ? w.seatOn : ''}`}>
                <input type="radio" name="seats" value={n} checked={values.seats === n} onChange={() => set('seats', n)} className="visually-hidden" />
                {n}
              </label>
            ))}
          </div>
        </fieldset>

        <div className={`${f.field} ${errors.attendees ? f.hasError : ''}`}>
          <label htmlFor="os-attendees" className={f.label}>
            Name of the attendees <span className={f.req}>*</span>
          </label>
          <textarea id="os-attendees" name="attendees" rows={2} className={f.input} value={values.attendees} onChange={onChange} maxLength={320} placeholder="e.g. Riya Sharma, Aman Sharma" {...aria('attendees')} />
          <p className={f.hint}>Everyone taking part, including you.</p>
          <Err name="attendees" />
        </div>

        <fieldset className={`${f.field} ${w.fieldset} ${errors.paymentMethod ? f.hasError : ''}`}>
          <legend className={f.label}>
            Payment method <span className={f.req}>*</span>
          </legend>
          <div className={w.chips} role="radiogroup" aria-label="Payment method">
            {PAYMENT_METHODS.map((m) => (
              <label key={m} className={`${w.chip} ${o.payChip} ${values.paymentMethod === m ? w.chipOn : ''}`}>
                <input type="radio" name="paymentMethod" value={m} checked={values.paymentMethod === m} onChange={() => set('paymentMethod', m)} className="visually-hidden" {...aria('paymentMethod')} />
                {values.paymentMethod === m && <Icon name="check" size={15} />} {m}
              </label>
            ))}
          </div>
          <Err name="paymentMethod" />
        </fieldset>

        {values.paymentMethod === 'UPI' && (
          <div className={`${f.field} ${errors.utr ? f.hasError : ''}`}>
            <label htmlFor="os-utr" className={f.label}>
              UPI transaction ID (UTR) <span className={f.req}>*</span>
            </label>
            <input id="os-utr" name="utr" className={`${f.input} ${w.utr}`} value={values.utr} onChange={onChange} autoCapitalize="characters" autoComplete="off" maxLength={40} placeholder="e.g. 412345678901" {...aria('utr')} />
            <p className={f.hint}>GPay: “UPI transaction ID” · PhonePe: “UTR” · Paytm: “UPI Ref. No.” Usually 12 digits.</p>
            <Err name="utr" />
          </div>
        )}

        <div className={w.total}>
          <div>
            <span className={w.totalLabel}>{event ? `${values.seats} × ₹${event.price} · ${event.name}` : 'Choose an activity'}</span>
            <strong className={w.totalAmount}>₹{total}</strong>
          </div>
          <button className="btn btn-burgundy btn-lg" disabled={submitting}>
            {submitting ? 'Registering…' : 'Register'} <Icon name="arrowRight" />
          </button>
        </div>
      </form>
    </div>
  );
}
