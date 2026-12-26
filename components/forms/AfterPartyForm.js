// Booking for the Poppin After Party (26 Dec / 31st Night).
// Step 1: details. Step 2: pay by UPI, then enter the transaction ID (UTR).
// Progress is saved on the device, so leaving for the UPI app and coming back
// (even if the browser reloads the page) loses nothing.
import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Icon from '../ui/Icon';
import { track } from '@/lib/analytics';
import { compressImage, imgUrl } from '@/lib/images';
import { AFTER_PARTY, AFTER_PARTY_PAYMENT, nightOpen, partyContactsText, partyWhatsApp, pricePerPerson } from '@/lib/config/afterParty';
import f from './forms.module.css';
import w from './workshopform.module.css';
import o from './onspot.module.css';

const KEY = 'pp_after_party';
const EMPTY = { night: '', name: '', phone: '', email: '', people: 1, attendees: '', utr: '', paidConfirm: false, screenshot: '', uploadId: '', uploadToken: '', website: '' };
const SAVE_HOURS = 6;
const CHECK = 'Please check the highlighted parts.';
const PHONE_RE = /^[6-9]\d{9}$/;
const tenDigits = (v) => {
  const d = String(v || '').replace(/\D/g, '');
  return d.length === 12 && d.startsWith('91') ? d.slice(2) : d.length === 11 && d.startsWith('0') ? d.slice(1) : d;
};
const KRISH = AFTER_PARTY.contacts[0];
const whatsappLink = (message) => partyWhatsApp(KRISH, message);
const cleanUtr = (v) => String(v || '').replace(/[\s-]/g, '').toUpperCase();

function detailErrors(v) {
  const e = {};
  if (!v.night) e.night = 'Please choose a night.';
  if (v.name.trim().length < 2) e.name = 'Please enter your name.';
  if (!PHONE_RE.test(tenDigits(v.phone))) e.phone = 'Please enter a valid 10-digit mobile number.';
  if (!v.email.trim()) e.email = 'Please enter your email: your confirmation is sent there.';
  else if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(v.email.trim())) e.email = 'Please enter a valid email address.';
  if (v.people > 1 && v.attendees.trim().length < 2) e.attendees = 'Please enter the names of everyone coming.';
  return e;
}

function CopyChip({ text, label }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className={w.copy}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setDone(true);
          setTimeout(() => setDone(false), 1800);
        } catch {
          window.prompt('Copy this:', text);
        }
      }}
    >
      <Icon name={done ? 'check' : 'link'} size={16} /> {done ? 'Copied' : label}
    </button>
  );
}

export default function AfterPartyForm({ selected, onSelect }) {
  const [values, setValues] = useState(EMPTY);
  const [step, setStep] = useState('details');
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const [restored, setRestored] = useState(false);
  const [platform, setPlatform] = useState('');
  const [uploading, setUploading] = useState(false);
  const topRef = useRef(null);

  const price = pricePerPerson();
  const total = price * values.people;
  const night = AFTER_PARTY.nights.find((n) => n.slug === values.night) || null;
  const openNights = AFTER_PARTY.nights.filter((n) => nightOpen(n));

  useEffect(() => {
    const ua = navigator.userAgent;
    if (/Android/i.test(ua)) setPlatform('android');
    else if (/iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) setPlatform('ios');
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (saved && Date.now() - saved.at < SAVE_HOURS * 3600_000) {
        setValues({ ...EMPTY, ...saved.values, website: '' });
        if (saved.step === 'pay') setStep('pay');
        setRestored(true);
      }
    } catch {
      /* storage unavailable: start fresh */
    }
  }, []);

  // A night picked on the page (the "Book" buttons) fills the form in.
  useEffect(() => {
    if (selected && selected !== values.night) setValues((v) => ({ ...v, night: selected }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected]);

  useEffect(() => {
    if (step === 'done') return;
    try {
      localStorage.setItem(KEY, JSON.stringify({ at: Date.now(), values: { ...values, website: '' }, step }));
    } catch {
      /* ignore */
    }
  }, [values, step]);

  const focusFirstError = () =>
    setTimeout(() => {
      const field = topRef.current?.querySelector('[aria-invalid="true"]');
      if (field) field.focus({ preventScroll: true });
      (field?.closest('fieldset, div') || topRef.current?.querySelector('[role="alert"]'))?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 60);
  const scrollTop = () => requestAnimationFrame(() => topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));

  function set(name, value) {
    setValues((v) => ({ ...v, [name]: value }));
    if (errors[name]) setErrors((e) => ({ ...e, [name]: undefined }));
    if (name === 'night') onSelect?.(value);
  }
  const onChange = (e) => set(e.target.name, e.target.type === 'checkbox' ? e.target.checked : e.target.value);

  function toPay(e) {
    e.preventDefault();
    const errs = detailErrors(values);
    setErrors(errs);
    if (Object.keys(errs).length) {
      setMessage(CHECK);
      focusFirstError();
      return;
    }
    setMessage('');
    setStep('pay');
    track('party_step', { night: values.night, step: 'pay', people: values.people });
    scrollTop();
  }

  // Payment screenshot: resized in the browser, uploaded straight away, and
  // kept in the saved progress so leaving for the UPI app loses nothing.
  async function attachScreenshot(file) {
    if (!file) return;
    setUploading(true);
    setErrors((e) => ({ ...e, screenshot: undefined }));
    try {
      const prepared = await compressImage(file, { maxSize: 1800 });
      const fd = new FormData();
      if (values.uploadId) {
        fd.append('uploadId', values.uploadId);
        fd.append('t', values.uploadToken);
      }
      fd.append('file', prepared);
      const res = await fetch('/api/after-party/upload', { method: 'POST', body: fd });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.message || 'Upload failed. Please try again.');
      setValues((v) => ({ ...v, screenshot: json.url, uploadId: json.uploadId, uploadToken: json.t }));
      track('party_screenshot', { night: values.night });
    } catch (err) {
      setErrors((e) => ({ ...e, screenshot: err.message }));
    } finally {
      setUploading(false);
    }
  }

  async function submit(e) {
    e.preventDefault();
    if (uploading) {
      setMessage('Please wait for your screenshot to finish uploading.');
      return;
    }
    const errs = {};
    if (!/^[A-Z0-9]{8,35}$/.test(cleanUtr(values.utr))) errs.utr = 'Please enter the UPI transaction ID (UTR) from your payment app: usually 12 digits.';
    if (!values.screenshot) errs.screenshot = 'Please attach a screenshot of your payment.';
    if (!values.paidConfirm) errs.paidConfirm = 'Please confirm you have made the payment.';
    setErrors(errs);
    if (Object.keys(errs).length) {
      setMessage(CHECK);
      focusFirstError();
      return;
    }
    setSubmitting(true);
    setMessage('');
    try {
      const params = new URLSearchParams(window.location.search);
      const res = await fetch('/api/after-party/book', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...values,
          phone: tenDigits(values.phone),
          utr: cleanUtr(values.utr),
          source: {
            utm_source: params.get('utm_source') || '',
            utm_medium: params.get('utm_medium') || '',
            utm_campaign: params.get('utm_campaign') || '',
            referrer: document.referrer ? new URL(document.referrer).hostname : '',
          },
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        const errs2 = json.errors || {};
        setErrors(errs2);
        if (Object.keys(errs2).some((k) => !['utr', 'paidConfirm', 'screenshot'].includes(k))) setStep('details');
        throw new Error(json.message || 'Something went wrong. Please try again.');
      }
      setResult({ ref: json.ref, amount: json.amount, emailSent: json.emailSent });
      setStep('done');
      try {
        localStorage.removeItem(KEY);
      } catch {
        /* ignore */
      }
      track('party_booked', { night: values.night, people: values.people, amount: json.amount });
      scrollTop();
    } catch (err) {
      setMessage(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  function startOver() {
    setValues(EMPTY);
    setErrors({});
    setMessage('');
    setRestored(false);
    setStep('details');
    try {
      localStorage.removeItem(KEY);
    } catch {
      /* ignore */
    }
  }

  const aria = (name) => ({ 'aria-invalid': errors[name] ? 'true' : undefined, 'aria-describedby': errors[name] ? `ap-${name}-error` : undefined });
  const Err = ({ name }) =>
    errors[name] ? (
      <p id={`ap-${name}-error`} className={f.errorText}>
        {errors[name]}
      </p>
    ) : null;
  const showAlert = message && (message !== CHECK || Object.values(errors).some(Boolean));

  const upiQuery = `pa=${encodeURIComponent(AFTER_PARTY_PAYMENT.upiId)}&pn=${encodeURIComponent(AFTER_PARTY_PAYMENT.payeeName)}&am=${total}&cu=INR&tn=${encodeURIComponent(`Poppin After Party ${night?.dayNum || ''} Dec`)}`;
  const upiLink = `upi://pay?${upiQuery}`;
  const iosApps = [
    { id: 'gpay', label: 'Google Pay', href: `gpay://upi/pay?${upiQuery}` },
    { id: 'phonepe', label: 'PhonePe', href: `phonepe://pay?${upiQuery}` },
    { id: 'paytm', label: 'Paytm', href: `paytmmp://pay?${upiQuery}` },
  ];

  if (!openNights.length) {
    return (
      <div className={`${w.card} ${w.done}`}>
        <h2 className={w.h}>Bookings are closed.</h2>
        <p>Online bookings for the after party have closed. Call or WhatsApp {partyContactsText()} to check for entry.</p>
        <div className="btn-row" style={{ justifyContent: 'center' }}>
          <a href={whatsappLink('Hi Poppin! Is there entry left for the after party?')} target="_blank" rel="noopener noreferrer" className="btn btn-whatsapp">
            <Icon name="whatsapp" /> WhatsApp us
          </a>
        </div>
      </div>
    );
  }

  // ---------- Done ----------
  if (step === 'done' && result && night) {
    const wa = whatsappLink(`Hi Poppin! I booked the ${night.name} on ${night.dateLabel}. Reference ${result.ref}, UPI transaction ID ${cleanUtr(values.utr)}.`);
    return (
      <div className={`${w.card} ${w.done}`} ref={topRef} tabIndex={-1} role="status" aria-live="polite">
        <span className={w.doneIcon}>
          <Icon name="check" size={30} />
        </span>
        <h2 className={w.h}>Booking received, {values.name.trim().split(' ')[0]}! 🪩</h2>
        <p>We’ve got your booking and payment details. The team will check your payment and confirm your booking in a while{result.emailSent ? ' by email' : ''}.</p>
        <p className={f.refBox}>
          Reference <strong>{result.ref}</strong>
        </p>
        <dl className={w.summary}>
          <div>
            <dt>Night</dt>
            <dd>{night.name}</dd>
          </div>
          <div>
            <dt>When</dt>
            <dd>
              {night.dateLabel} · {night.time}
            </dd>
          </div>
          <div>
            <dt>People</dt>
            <dd>{values.people}</dd>
          </div>
          <div>
            <dt>Paid</dt>
            <dd>₹{result.amount}</dd>
          </div>
        </dl>
        <p className={w.muted}>Keep your reference handy. Questions? Call or WhatsApp {partyContactsText()}.</p>
        <div className="btn-row" style={{ justifyContent: 'center' }}>
          <a href={wa} target="_blank" rel="noopener noreferrer" className="btn btn-whatsapp">
            <Icon name="whatsapp" /> Message us
          </a>
          <button type="button" className="btn btn-outline" onClick={startOver}>
            Make another booking
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={w.wrap} ref={topRef}>
      <ol className={w.progress} aria-label="Booking steps">
        <li className={step === 'details' ? w.on : w.past} aria-current={step === 'details' ? 'step' : undefined}>
          <span>1</span> Your details
        </li>
        <li className={step === 'pay' ? w.on : ''} aria-current={step === 'pay' ? 'step' : undefined}>
          <span>2</span> Pay &amp; confirm
        </li>
      </ol>

      {restored && step === 'details' && (
        <p className={w.restored}>
          We saved your details from earlier.{' '}
          <button type="button" className="link" onClick={startOver}>
            Start over
          </button>
        </p>
      )}
      {showAlert && (
        <p className={f.alert} role="alert">
          {message}
        </p>
      )}

      {step === 'details' && (
        <form className={`${w.card} ${f.form}`} onSubmit={toPay} noValidate>
          <div className={f.honeypot} aria-hidden="true">
            <label>
              Website <input name="website" tabIndex={-1} autoComplete="off" value={values.website} onChange={onChange} />
            </label>
          </div>

          <fieldset className={`${f.field} ${w.fieldset} ${errors.night ? f.hasError : ''}`}>
            <legend className={f.label}>
              Which night? <span className={f.req}>*</span>
            </legend>
            <div className={o.events} role="radiogroup" aria-label="Night">
              {AFTER_PARTY.nights.map((n) => {
                const open = nightOpen(n);
                return (
                  <label key={n.slug} className={`${o.event} ${n.accent === 'gold' ? o.accent_yellow : o.accent_red} ${values.night === n.slug ? o.eventOn : ''} ${open ? '' : o.eventOff}`}>
                    <input type="radio" name="night" value={n.slug} checked={values.night === n.slug} disabled={!open} onChange={() => set('night', n.slug)} className="visually-hidden" {...aria('night')} />
                    <span className={o.eventTop}>
                      <span className={o.eventName}>
                        {n.dayNum} Dec · {n.name}
                      </span>
                      <span className={o.tick} aria-hidden="true">
                        {values.night === n.slug && <Icon name="check" size={14} />}
                      </span>
                    </span>
                    <span className={o.eventDesc}>
                      {n.dateLabel} · {n.time}
                    </span>
                    {!open && <span className={o.eventDesc}>Bookings closed</span>}
                  </label>
                );
              })}
            </div>
            <Err name="night" />
          </fieldset>

          <div className={f.grid2}>
            <div className={`${f.field} ${errors.name ? f.hasError : ''}`}>
              <label htmlFor="ap-name" className={f.label}>
                Your name <span className={f.req}>*</span>
              </label>
              <input id="ap-name" name="name" className={f.input} value={values.name} onChange={onChange} autoComplete="name" maxLength={80} {...aria('name')} />
              <Err name="name" />
            </div>
            <div className={`${f.field} ${errors.phone ? f.hasError : ''}`}>
              <label htmlFor="ap-phone" className={f.label}>
                Mobile number <span className={f.req}>*</span>
              </label>
              <input id="ap-phone" name="phone" type="tel" inputMode="tel" className={f.input} value={values.phone} onChange={onChange} autoComplete="tel" placeholder="98xxxxxxxx" maxLength={16} {...aria('phone')} />
              <Err name="phone" />
            </div>
          </div>

          <div className={`${f.field} ${errors.email ? f.hasError : ''}`}>
            <label htmlFor="ap-email" className={f.label}>
              Email <span className={f.req}>*</span>
            </label>
            <input id="ap-email" name="email" type="email" inputMode="email" className={f.input} value={values.email} onChange={onChange} autoComplete="email" maxLength={160} {...aria('email')} />
            <p className={f.hint}>We’ll email you when we receive your booking, and again once it’s confirmed.</p>
            <Err name="email" />
          </div>

          <fieldset className={`${f.field} ${w.fieldset}`}>
            <legend className={f.label}>
              No. of people <span className={f.req}>*</span>
            </legend>
            <div className={w.seats} role="radiogroup" aria-label="Number of people">
              {Array.from({ length: AFTER_PARTY.maxPeople }, (_, i) => i + 1).map((n) => (
                <label key={n} className={`${w.seat} ${values.people === n ? w.seatOn : ''}`}>
                  <input type="radio" name="people" value={n} checked={values.people === n} onChange={() => set('people', n)} className="visually-hidden" />
                  {n}
                </label>
              ))}
            </div>
            <p className={f.hint}>
              More than {AFTER_PARTY.maxPeople}?{' '}
              <a className="link" href={whatsappLink(`Hi Poppin! I'd like to book the after party for more than ${AFTER_PARTY.maxPeople} people.`)} target="_blank" rel="noopener noreferrer">
                WhatsApp us
              </a>
              .
            </p>
          </fieldset>

          {values.people > 1 && (
            <div className={`${f.field} ${errors.attendees ? f.hasError : ''}`}>
              <label htmlFor="ap-attendees" className={f.label}>
                Names of everyone coming <span className={f.req}>*</span>
              </label>
              <textarea id="ap-attendees" name="attendees" rows={2} className={f.input} value={values.attendees} onChange={onChange} maxLength={320} placeholder="e.g. Riya Sharma, Aman Sharma" {...aria('attendees')} />
              <p className={f.hint}>All {values.people} people, including you.</p>
              <Err name="attendees" />
            </div>
          )}

          <div className={w.total}>
            <div>
              <span className={w.totalLabel}>
                {values.people} × ₹{price}
                {AFTER_PARTY.earlyBird ? ' early bird' : ''}
              </span>
              <strong className={w.totalAmount}>₹{total}</strong>
            </div>
            <button className="btn btn-burgundy btn-lg">
              Continue to payment <Icon name="arrowRight" />
            </button>
          </div>
        </form>
      )}

      {step === 'pay' && (
        <form className={`${w.card} ${f.form}`} onSubmit={submit} noValidate>
          <div className={w.payGrid}>
            <div className={w.payInfo}>
              <p className={w.payLabel}>Amount to pay</p>
              <p className={w.payAmount}>₹{total}</p>
              <p className={w.muted}>
                {values.people} × ₹{price} · {night ? `${night.name}, ${night.dayNum} Dec` : ''}
              </p>
              <ol className={w.payHow}>
                <li>
                  {platform === 'android'
                    ? 'Tap “Pay in UPI app”, or scan / save the QR'
                    : platform === 'ios'
                      ? 'Tap your UPI app below, or scan / save the QR'
                      : 'Scan the QR with any UPI app (GPay, PhonePe, Paytm…)'}
                </li>
                <li>
                  Pay exactly <strong>₹{total}</strong> to <strong>{AFTER_PARTY_PAYMENT.payeeName}</strong>
                </li>
                <li>Copy the UPI transaction ID (UTR) from the payment details and paste it below</li>
              </ol>
              <div className={w.upiRow}>
                <span className={w.upiId}>{AFTER_PARTY_PAYMENT.upiId}</span>
                <CopyChip text={AFTER_PARTY_PAYMENT.upiId} label="Copy UPI ID" />
                <CopyChip text={String(total)} label="Copy amount" />
              </div>
              {platform === 'android' && (
                <>
                  <a href={upiLink} className={`btn btn-primary ${w.upiBtn}`} onClick={() => track('party_upi_open', { app: 'chooser' })}>
                    Pay ₹{total} in UPI app <Icon name="arrowUpRight" />
                  </a>
                  <p className={w.muted}>Your phone shows your UPI apps (GPay, PhonePe, Paytm…). Pick one and the amount is filled in.</p>
                </>
              )}
              {platform === 'ios' && (
                <div className={w.appPay}>
                  <p className={w.payLabel}>Pay ₹{total} with</p>
                  <div className={w.appRow}>
                    {iosApps.map((app) => (
                      <a key={app.id} href={app.href} className={`btn btn-primary btn-sm ${w.appBtn}`} onClick={() => track('party_upi_open', { app: app.id })}>
                        {app.label}
                      </a>
                    ))}
                  </div>
                  <p className={w.muted}>Opens the app with the amount filled in. Using another UPI app, or nothing opens? Scan or save the QR.</p>
                </div>
              )}
            </div>
            <figure className={w.qr}>
              <Image src={AFTER_PARTY_PAYMENT.qr} alt={`UPI QR code for ${AFTER_PARTY_PAYMENT.payeeName}, ${AFTER_PARTY_PAYMENT.upiId}`} width={AFTER_PARTY_PAYMENT.qrWidth} height={AFTER_PARTY_PAYMENT.qrHeight} sizes="(max-width: 760px) 70vw, 300px" />
              <a href={AFTER_PARTY_PAYMENT.qr} download="poppin-after-party-upi-qr.png" className={w.qrSave}>
                <Icon name="download" size={16} /> Save QR
              </a>
            </figure>
          </div>

          <div className={`${f.field} ${errors.utr ? f.hasError : ''}`}>
            <label htmlFor="ap-utr" className={f.label}>
              UPI transaction ID / UTR (after you pay) <span className={f.req}>*</span>
            </label>
            <input id="ap-utr" name="utr" className={`${f.input} ${w.utr}`} value={values.utr} onChange={onChange} inputMode="text" autoCapitalize="characters" autoComplete="off" maxLength={40} placeholder="e.g. 412345678901" {...aria('utr')} />
            <p className={f.hint}>GPay: “UPI transaction ID” · PhonePe: “UTR” · Paytm: “UPI Ref. No.” Usually 12 digits.</p>
            <Err name="utr" />
          </div>

          <div className={`${f.field} ${errors.screenshot ? f.hasError : ''}`}>
            <span className={f.label} id="ap-shot-label">
              Payment screenshot <span className={f.req}>*</span>
            </span>
            {values.screenshot ? (
              <div className={o.shot}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={imgUrl(values.screenshot, 300)} alt="Your payment screenshot" className={o.shotImg} />
                <div className={o.shotInfo}>
                  <span className={o.shotOk}>
                    <Icon name="check" size={16} /> Screenshot attached
                  </span>
                  <label className={`btn btn-outline btn-sm ${o.shotReplace}`}>
                    <input type="file" accept="image/*" className="visually-hidden" disabled={uploading} onChange={(e) => attachScreenshot(e.target.files?.[0])} />
                    {uploading ? 'Uploading…' : 'Replace'}
                  </label>
                </div>
              </div>
            ) : (
              <label className={`${o.shotDrop} ${uploading ? o.shotBusy : ''}`} aria-labelledby="ap-shot-label">
                <input
                  type="file"
                  accept="image/*"
                  className="visually-hidden"
                  disabled={uploading}
                  aria-invalid={errors.screenshot ? 'true' : undefined}
                  aria-describedby={errors.screenshot ? 'ap-screenshot-error' : undefined}
                  onChange={(e) => attachScreenshot(e.target.files?.[0])}
                />
                <Icon name="image" size={22} />
                <span>{uploading ? 'Uploading…' : 'Attach screenshot'}</span>
              </label>
            )}
            <p className={f.hint}>A screenshot of the successful payment in your UPI app, showing the amount and transaction ID.</p>
            <Err name="screenshot" />
          </div>

          <label className={`${f.check} ${errors.paidConfirm ? f.hasError : ''}`}>
            <input type="checkbox" name="paidConfirm" checked={values.paidConfirm} onChange={onChange} {...aria('paidConfirm')} />
            <span>
              I’ve paid ₹{total} for {values.people} {values.people > 1 ? 'people' : 'person'}. I understand my booking is confirmed once the payment is verified.
            </span>
          </label>
          <Err name="paidConfirm" />

          <div className={w.payActions}>
            <button type="button" className="btn btn-outline" onClick={() => { setStep('details'); setMessage(''); scrollTop(); }}>
              Back
            </button>
            <button className="btn btn-burgundy btn-lg" disabled={submitting || uploading}>
              {submitting ? 'Submitting…' : uploading ? 'Uploading…' : 'Submit booking'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
