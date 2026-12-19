// Registration for a Poppin × Brew & Brush workshop.
// Step 1: details (and vision-board pictures). Step 2: pay by UPI, then enter
// the transaction ID. Progress is saved on the device, so leaving for the UPI
// app and coming back (even if the browser reloads the page) loses nothing.
import { useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import Icon from '../ui/Icon';
import { track } from '@/lib/analytics';
import { compressImage, imgUrl } from '@/lib/images';
import { CONTACT, whatsappLink } from '@/lib/config/site';
import { AGE_GROUPS, MAX_ONLINE_SEATS, PARTNER, WORKSHOP_PAYMENT, priceBreakdown } from '@/lib/config/workshops';
import f from './forms.module.css';
import w from './workshopform.module.css';

const EMPTY = { name: '', attendees: '', ageGroups: [], phone: '', email: '', instagram: '', seats: 1, utr: '', paidConfirm: false, website: '' };
const SAVE_HOURS = 6;
const ACCEPT = 'image/jpeg,image/png,image/webp';
const CHECK = 'Please check the highlighted parts.';

const PHONE_RE = /^[6-9]\d{9}$/;
const tenDigits = (v) => {
  const d = String(v || '').replace(/\D/g, '');
  return d.length === 12 && d.startsWith('91') ? d.slice(2) : d.length === 11 && d.startsWith('0') ? d.slice(1) : d;
};
const utrOk = (v) => /^[A-Z0-9]{8,35}$/.test(String(v || '').replace(/[\s-]/g, '').toUpperCase());
const igOk = (v) => {
  let s = String(v || '').trim();
  const m = s.match(/instagram\.com\/([^/?#]+)/i);
  if (m) s = m[1];
  return /^[A-Za-z0-9._]{1,30}$/.test(s.replace(/^@/, ''));
};

function detailErrors(v, workshop, photos) {
  const e = {};
  if (v.name.trim().length < 2) e.name = 'Please enter your name.';
  if (v.attendees.trim().length < 2) e.attendees = 'Please enter the name of everyone attending.';
  if (!v.ageGroups.length) e.ageGroups = 'Please choose at least one age group.';
  if (!PHONE_RE.test(tenDigits(v.phone))) e.phone = 'Please enter a valid 10-digit mobile number.';
  if (!v.email.trim()) e.email = 'Please enter your email: your confirmation is sent there.';
  else if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(v.email.trim())) e.email = 'Please enter a valid email address.';
  if (!v.instagram.trim()) e.instagram = 'Please enter your Instagram handle.';
  else if (!igOk(v.instagram)) e.instagram = 'That doesn’t look like an Instagram handle.';
  if (workshop.photos && photos.length < workshop.photos.min) e.photos = 'Please upload at least one picture for your vision board.';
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

export default function WorkshopForm({ workshop }) {
  const key = `pp_ws_${workshop.slug}`;
  const [values, setValues] = useState(EMPTY);
  const [photos, setPhotos] = useState([]); // urls
  const [upload, setUpload] = useState({ uploadId: '', t: '' });
  const [uploading, setUploading] = useState(0);
  const [step, setStep] = useState('details');
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const [restored, setRestored] = useState(false);
  const [platform, setPlatform] = useState(''); // 'android' | 'ios' | '' (computer)
  const topRef = useRef(null);

  const price = useMemo(() => priceBreakdown(workshop, values.seats), [workshop, values.seats]);

  // Restore saved progress (e.g. after coming back from the UPI app).
  useEffect(() => {
    const ua = navigator.userAgent;
    if (/Android/i.test(ua)) setPlatform('android');
    else if (/iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) setPlatform('ios');
    try {
      const saved = JSON.parse(localStorage.getItem(key) || 'null');
      if (saved && Date.now() - saved.at < SAVE_HOURS * 3600_000) {
        setValues({ ...EMPTY, ...saved.values, website: '' });
        setPhotos(saved.photos || []);
        setUpload(saved.upload || { uploadId: '', t: '' });
        if (saved.step === 'pay') setStep('pay');
        setRestored(true);
      }
    } catch {
      /* storage unavailable: start fresh */
    }
  }, [key]);

  // Save progress as they go.
  useEffect(() => {
    if (step === 'done') return;
    try {
      localStorage.setItem(key, JSON.stringify({ at: Date.now(), values: { ...values, website: '' }, photos, upload, step }));
    } catch {
      /* ignore */
    }
  }, [key, values, photos, upload, step]);

  // After React shows the errors, move to the first one.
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
  }
  const onChange = (e) => set(e.target.name, e.target.type === 'checkbox' ? e.target.checked : e.target.value);
  const toggleAge = (a) => set('ageGroups', values.ageGroups.includes(a) ? values.ageGroups.filter((x) => x !== a) : [...values.ageGroups, a]);

  async function addPhotos(files) {
    const room = workshop.photos.max - photos.length;
    const list = files.slice(0, room);
    if (files.length > room) setErrors((e) => ({ ...e, photos: `You can upload up to ${workshop.photos.max} pictures.` }));
    else setErrors((e) => ({ ...e, photos: undefined }));
    let current = upload;
    for (const file of list) {
      setUploading((n) => n + 1);
      try {
        const prepared = await compressImage(file, { maxSize: 1800 });
        const fd = new FormData();
        if (current.uploadId) {
          fd.append('uploadId', current.uploadId);
          fd.append('t', current.t);
        }
        fd.append('file', prepared);
        const res = await fetch('/api/workshops/upload', { method: 'POST', body: fd });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(json.message || 'Upload failed. Please try again.');
        current = { uploadId: json.uploadId, t: json.t };
        setUpload(current);
        setPhotos((p) => [...p, json.url]);
      } catch (err) {
        setErrors((e) => ({ ...e, photos: err.message }));
      } finally {
        setUploading((n) => n - 1);
      }
    }
  }

  function toPay(e) {
    e.preventDefault();
    const errs = detailErrors(values, workshop, photos);
    setErrors(errs);
    if (Object.keys(errs).length) {
      setMessage(CHECK);
      focusFirstError();
      return;
    }
    if (uploading) {
      setMessage('Please wait for your pictures to finish uploading.');
      return;
    }
    setMessage('');
    setStep('pay');
    track('workshop_step', { workshop: workshop.slug, step: 'pay', seats: values.seats });
    scrollTop();
  }

  async function submit(e) {
    e.preventDefault();
    const errs = {};
    if (!utrOk(values.utr)) errs.utr = 'Please enter the UPI transaction ID (UTR) from your payment app: usually 12 digits.';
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
      const res = await fetch('/api/workshops/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...values,
          phone: tenDigits(values.phone),
          workshop: workshop.slug,
          photos,
          uploadId: upload.uploadId,
          uploadToken: upload.t,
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
        // Problems with step-1 fields send them back there.
        if (Object.keys(errs2).some((k) => !['utr', 'paidConfirm'].includes(k))) setStep('details');
        throw new Error(json.message || 'Something went wrong. Please try again.');
      }
      setResult({ ref: json.ref, amount: json.amount, emailSent: json.emailSent });
      setStep('done');
      try {
        localStorage.removeItem(key);
      } catch {
        /* ignore */
      }
      track('workshop_registered', { workshop: workshop.slug, seats: values.seats, amount: json.amount });
      scrollTop();
    } catch (err) {
      setMessage(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  function startOver() {
    setValues(EMPTY);
    setPhotos([]);
    setUpload({ uploadId: '', t: '' });
    setErrors({});
    setMessage('');
    setRestored(false);
    setStep('details');
    try {
      localStorage.removeItem(key);
    } catch {
      /* ignore */
    }
  }

  const aria = (name) => ({
    'aria-invalid': errors[name] ? 'true' : undefined,
    'aria-describedby': errors[name] ? `${name}-error` : undefined,
  });
  const Err = ({ name }) =>
    errors[name] ? (
      <p id={`${name}-error`} className={f.errorText}>
        {errors[name]}
      </p>
    ) : null;
  const showAlert = message && (message !== CHECK || Object.values(errors).some(Boolean));

  // UPI payment links with the payee, amount and a note filled in. Android
  // shows its own list of the UPI apps installed for upi://. iPhones have no
  // such list (upi:// can even open WhatsApp), so they get one button per app.
  const upiQuery = `pa=${encodeURIComponent(WORKSHOP_PAYMENT.upiId)}&pn=${encodeURIComponent(WORKSHOP_PAYMENT.payeeName)}&am=${price.total}&cu=INR&tn=${encodeURIComponent(`Poppin x Brew&Brush ${workshop.dayNum} Dec`)}`;
  const upiLink = `upi://pay?${upiQuery}`;
  const iosApps = [
    { id: 'gpay', label: 'Google Pay', href: `gpay://upi/pay?${upiQuery}` },
    { id: 'phonepe', label: 'PhonePe', href: `phonepe://pay?${upiQuery}` },
    { id: 'paytm', label: 'Paytm', href: `paytmmp://pay?${upiQuery}` },
  ];

  // ---------- Done ----------
  if (step === 'done' && result) {
    const wa = whatsappLink(`Hi Poppin! I registered for the ${workshop.name} on ${workshop.dateLabel}. Reference ${result.ref}, UPI transaction ID ${values.utr.replace(/[\s-]/g, '').toUpperCase()}.`);
    return (
      <div className={`${w.card} ${w.done}`} ref={topRef} tabIndex={-1} role="status" aria-live="polite">
        <span className={w.doneIcon}>
          <Icon name="check" size={30} />
        </span>
        <h2 className={w.h}>You’re registered, {values.name.split(' ')[0]}! 🎨</h2>
        <p>We’ve got your registration and payment details. The team will check your payment and confirm your seats{result.emailSent ? ' by email' : ''}.</p>
        <p className={f.refBox}>
          Reference <strong>{result.ref}</strong>
        </p>
        <dl className={w.summary}>
          <div>
            <dt>Workshop</dt>
            <dd>{workshop.name}</dd>
          </div>
          <div>
            <dt>When</dt>
            <dd>
              {workshop.dateLabel}, {workshop.time}
            </dd>
          </div>
          <div>
            <dt>Seats</dt>
            <dd>{values.seats}</dd>
          </div>
          <div>
            <dt>Paid</dt>
            <dd>₹{result.amount}</dd>
          </div>
        </dl>
        <p className={w.muted}>Keep your reference handy. Questions? WhatsApp {CONTACT.phoneDisplay}.</p>
        <div className="btn-row" style={{ justifyContent: 'center' }}>
          <a href={wa} target="_blank" rel="noopener noreferrer" className="btn btn-whatsapp">
            <Icon name="whatsapp" /> Message us
          </a>
          <a href="/workshops" className="btn btn-outline">
            All workshops
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className={w.wrap} ref={topRef}>
      <ol className={w.progress} aria-label="Registration steps">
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

          <div className={f.grid2}>
            <div className={`${f.field} ${errors.name ? f.hasError : ''}`}>
              <label htmlFor="name" className={f.label}>
                Your name <span className={f.req}>*</span>
              </label>
              <input id="name" name="name" className={f.input} value={values.name} onChange={onChange} autoComplete="name" maxLength={80} {...aria('name')} />
              <Err name="name" />
            </div>
            <div className={`${f.field} ${errors.phone ? f.hasError : ''}`}>
              <label htmlFor="phone" className={f.label}>
                Phone number <span className={f.req}>*</span>
              </label>
              <input id="phone" name="phone" type="tel" inputMode="tel" className={f.input} value={values.phone} onChange={onChange} autoComplete="tel" placeholder="98xxxxxxxx" maxLength={16} {...aria('phone')} />
              <Err name="phone" />
            </div>
          </div>

          <div className={`${f.field} ${errors.attendees ? f.hasError : ''}`}>
            <label htmlFor="attendees" className={f.label}>
              Name of the attendees <span className={f.req}>*</span>
            </label>
            <textarea id="attendees" name="attendees" rows={2} className={f.input} value={values.attendees} onChange={onChange} maxLength={320} placeholder="e.g. Riya Sharma, Aman Sharma" {...aria('attendees')} />
            <p className={f.hint}>Everyone who’s coming, including you.</p>
            <Err name="attendees" />
          </div>

          <fieldset className={`${f.field} ${w.fieldset} ${errors.seats ? f.hasError : ''}`}>
            <legend className={f.label}>
              No. of seats <span className={f.req}>*</span>
            </legend>
            <div className={w.seats} role="radiogroup" aria-label="Number of seats">
              {Array.from({ length: MAX_ONLINE_SEATS }, (_, i) => i + 1).map((n) => (
                <label key={n} className={`${w.seat} ${values.seats === n ? w.seatOn : ''}`}>
                  <input type="radio" name="seats" value={n} checked={values.seats === n} onChange={() => set('seats', n)} className="visually-hidden" />
                  {n}
                </label>
              ))}
            </div>
            <p className={f.hint}>
              More than {MAX_ONLINE_SEATS}?{' '}
              <a className="link" href={whatsappLink(`Hi Poppin! I'd like to book more than ${MAX_ONLINE_SEATS} seats for the ${workshop.name} on ${workshop.dateLabel}.`)} target="_blank" rel="noopener noreferrer">
                WhatsApp us
              </a>
              .
            </p>
          </fieldset>

          <fieldset className={`${f.field} ${w.fieldset} ${errors.ageGroups ? f.hasError : ''}`}>
            <legend className={f.label}>
              Age <span className={f.req}>*</span> <span className={f.optional}>(tick all that apply)</span>
            </legend>
            <div className={w.chips}>
              {AGE_GROUPS.map((a) => (
                <label key={a} className={`${w.chip} ${values.ageGroups.includes(a) ? w.chipOn : ''}`}>
                  <input type="checkbox" checked={values.ageGroups.includes(a)} onChange={() => toggleAge(a)} className="visually-hidden" aria-invalid={errors.ageGroups ? 'true' : undefined} />
                  {values.ageGroups.includes(a) && <Icon name="check" size={15} />} {a}
                </label>
              ))}
            </div>
            <Err name="ageGroups" />
          </fieldset>

          <div className={f.grid2}>
            <div className={`${f.field} ${errors.instagram ? f.hasError : ''}`}>
              <label htmlFor="instagram" className={f.label}>
                Instagram handle <span className={f.req}>*</span>
              </label>
              <input id="instagram" name="instagram" className={f.input} value={values.instagram} onChange={onChange} placeholder="@yourhandle" autoCapitalize="none" autoCorrect="off" maxLength={80} {...aria('instagram')} />
              <Err name="instagram" />
            </div>
            <div className={`${f.field} ${errors.email ? f.hasError : ''}`}>
              <label htmlFor="email" className={f.label}>
                Email <span className={f.req}>*</span>
              </label>
              <input id="email" name="email" type="email" inputMode="email" className={f.input} value={values.email} onChange={onChange} autoComplete="email" maxLength={160} {...aria('email')} />
              <p className={f.hint}>We’ll email your confirmation here.</p>
              <Err name="email" />
            </div>
          </div>

          {workshop.photos && (
            <fieldset className={`${f.field} ${w.fieldset} ${errors.photos ? f.hasError : ''}`}>
              <legend className={f.label}>
                {workshop.photos.label} <span className={f.req}>*</span>
              </legend>
              <p className={f.hint}>
                Up to {workshop.photos.max} pictures: places, people, quotes, anything you want on your board. {photos.length}/{workshop.photos.max} added.
              </p>
              <ul className={w.pics}>
                {photos.map((url, i) => (
                  <li key={url} className={w.pic}>
                    <img src={imgUrl(url, 300)} alt={`Picture ${i + 1}`} />
                    <button type="button" className={w.picRemove} onClick={() => setPhotos((p) => p.filter((x) => x !== url))} aria-label={`Remove picture ${i + 1}`}>
                      <Icon name="close" size={14} />
                    </button>
                  </li>
                ))}
                {Array.from({ length: uploading }, (_, i) => (
                  <li key={`up${i}`} className={`${w.pic} ${w.picBusy}`}>
                    <span className={f.spinner} aria-hidden="true" />
                    <span className="visually-hidden">Uploading…</span>
                  </li>
                ))}
                {photos.length + uploading < workshop.photos.max && (
                  <li>
                    <label className={w.picAdd} htmlFor="ws-photos">
                      <Icon name="image" size={22} />
                      <span>Add pictures</span>
                      <input
                        id="ws-photos"
                        type="file"
                        accept={ACCEPT}
                        multiple
                        className="visually-hidden"
                        onChange={(e) => {
                          const files = [...(e.target.files || [])];
                          e.target.value = '';
                          if (files.length) addPhotos(files);
                        }}
                      />
                    </label>
                  </li>
                )}
              </ul>
              <Err name="photos" />
            </fieldset>
          )}

          <div className={w.total}>
            <div>
              <span className={w.totalLabel}>
                {values.seats} seat{values.seats > 1 ? 's' : ''} · {price.text}
              </span>
              <strong className={w.totalAmount}>₹{price.total}</strong>
            </div>
            <button className="btn btn-burgundy btn-lg" disabled={Boolean(uploading)}>
              {uploading ? 'Uploading…' : 'Continue to payment'} <Icon name="arrowRight" />
            </button>
          </div>
        </form>
      )}

      {step === 'pay' && (
        <form className={`${w.card} ${f.form}`} onSubmit={submit} noValidate>
          <div className={w.payGrid}>
            <div className={w.payInfo}>
              <p className={w.payLabel}>Amount to pay</p>
              <p className={w.payAmount}>₹{price.total}</p>
              <p className={w.muted}>
                {values.seats} seat{values.seats > 1 ? 's' : ''} · {price.text}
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
                  Pay exactly <strong>₹{price.total}</strong> to <strong>{WORKSHOP_PAYMENT.payeeName}</strong> ({PARTNER.name})
                </li>
                <li>Copy the UPI transaction ID (UTR) from the payment details and paste it below</li>
              </ol>
              <div className={w.upiRow}>
                <span className={w.upiId}>{WORKSHOP_PAYMENT.upiId}</span>
                <CopyChip text={WORKSHOP_PAYMENT.upiId} label="Copy UPI ID" />
                <CopyChip text={String(price.total)} label="Copy amount" />
              </div>
              {platform === 'android' && (
                <>
                  <a href={upiLink} className={`btn btn-primary ${w.upiBtn}`} onClick={() => track('workshop_upi_open', { workshop: workshop.slug, app: 'chooser' })}>
                    Pay ₹{price.total} in UPI app <Icon name="arrowUpRight" />
                  </a>
                  <p className={w.muted}>Your phone shows your UPI apps (GPay, PhonePe, Paytm…). Pick one and the amount is filled in.</p>
                </>
              )}
              {platform === 'ios' && (
                <div className={w.appPay}>
                  <p className={w.payLabel}>Pay ₹{price.total} with</p>
                  <div className={w.appRow}>
                    {iosApps.map((app) => (
                      <a key={app.id} href={app.href} className={`btn btn-primary btn-sm ${w.appBtn}`} onClick={() => track('workshop_upi_open', { workshop: workshop.slug, app: app.id })}>
                        {app.label}
                      </a>
                    ))}
                  </div>
                  <p className={w.muted}>Opens the app with the amount filled in. Using another UPI app, or nothing opens? Scan or save the QR.</p>
                </div>
              )}
            </div>
            <figure className={w.qr}>
              <Image src={WORKSHOP_PAYMENT.qr} alt={`UPI QR code for ${WORKSHOP_PAYMENT.payeeName}, ${WORKSHOP_PAYMENT.upiId}`} width={1152} height={1600} sizes="(max-width: 760px) 70vw, 300px" />
              <a href={WORKSHOP_PAYMENT.qr} download="brew-and-brush-upi-qr.jpg" className={w.qrSave}>
                <Icon name="download" size={16} /> Save QR
              </a>
            </figure>
          </div>

          <div className={`${f.field} ${errors.utr ? f.hasError : ''}`}>
            <label htmlFor="utr" className={f.label}>
              UPI transaction ID (to be written after the payment) <span className={f.req}>*</span>
            </label>
            <input id="utr" name="utr" className={`${f.input} ${w.utr}`} value={values.utr} onChange={onChange} inputMode="text" autoCapitalize="characters" autoComplete="off" maxLength={40} placeholder="e.g. 412345678901" {...aria('utr')} />
            <p className={f.hint}>GPay: “UPI transaction ID” · PhonePe: “UTR” · Paytm: “UPI Ref. No.” Usually 12 digits.</p>
            <Err name="utr" />
          </div>

          <label className={`${f.check} ${errors.paidConfirm ? f.hasError : ''}`}>
            <input type="checkbox" name="paidConfirm" checked={values.paidConfirm} onChange={onChange} {...aria('paidConfirm')} />
            <span>
              I’ve paid ₹{price.total} for {values.seats} seat{values.seats > 1 ? 's' : ''}. I understand my seats are confirmed once the payment is verified.
            </span>
          </label>
          <Err name="paidConfirm" />

          <div className={w.payActions}>
            <button type="button" className="btn btn-outline" onClick={() => { setStep('details'); setMessage(''); scrollTop(); }}>
              Back
            </button>
            <button className="btn btn-burgundy btn-lg" disabled={submitting}>
              {submitting ? 'Submitting…' : 'Submit registration'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
