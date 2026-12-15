import { useRef, useState } from 'react';
import Icon from '../ui/Icon';
import { confetti } from '../ui/motion';
import { compressImage, imgUrl } from '@/lib/images';
import { BRAND_KIT } from '@/lib/config/brandKit';
import f from './forms.module.css';
import k from './brandkit.module.css';

const ACCEPT = 'image/jpeg,image/png,image/webp,image/heic,image/heif,image/*';

async function upload(file, { ref, t, slot }) {
  const prepared = await compressImage(file, slot === 'logo' ? { maxSize: 1200, keepPng: true } : { maxSize: 1800 });
  const fd = new FormData();
  fd.append('ref', ref);
  fd.append('t', t);
  fd.append('slot', slot);
  fd.append('file', prepared);
  const res = await fetch('/api/brand-kit/upload', { method: 'POST', body: fd });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.message || 'Upload failed. Please try again.');
  return json.url;
}

// One image slot: tap to choose, shows preview, spinner while uploading, remove button.
function ImageTile({ url, busy, onPick, onRemove, label, round = false, error, inputId, multiple = false }) {
  return (
    <div className={`${k.tile} ${round ? k.round : ''} ${url ? k.filled : ''} ${error ? k.tileError : ''}`}>
      {url ? (
        <>
          <img src={imgUrl(url, 500)} alt={label} className={k.preview} />
          <button type="button" className={k.remove} onClick={onRemove} aria-label={`Remove ${label}`}>
            <Icon name="close" size={16} />
          </button>
        </>
      ) : (
        <label className={k.pick} htmlFor={inputId}>
          {busy ? <span className={k.spinner} aria-hidden="true" /> : <Icon name="sparkle" size={22} />}
          <span>{busy ? 'Uploading…' : label}</span>
          <input
            id={inputId}
            type="file"
            accept={ACCEPT}
            multiple={multiple}
            className="visually-hidden"
            disabled={busy}
            onChange={(e) => {
              const files = [...(e.target.files || [])];
              e.target.value = '';
              if (files.length) onPick(files);
            }}
          />
        </label>
      )}
      {busy && url && <span className={k.overlay}><span className={k.spinner} aria-hidden="true" /></span>}
    </div>
  );
}

// The summary alert hides itself once every highlighted field is fixed.
const CHECK_FIELDS = 'Please check the highlighted parts.';

export default function BrandKitForm({ refId, token, initial, status, reviewNote, onDone }) {
  const [v, setV] = useState({
    brandName: initial.brandName || '',
    tagline: initial.tagline || '',
    description: initial.description || '',
    instagram: initial.instagram ? `@${initial.instagram}` : '',
    logoUrl: initial.logoUrl || '',
    photos: initial.photos || [],
    ownerName: initial.ownerName || '',
    ownerPhotoUrl: initial.ownerPhotoUrl || '',
    consent: false,
  });
  const [busy, setBusy] = useState({ logo: false, owner: false, photos: 0 });
  const [errors, setErrors] = useState({});
  const [state, setState] = useState({ status: 'idle', message: '' });
  const inFlight = useRef(false);
  const formRef = useRef(null);
  const ctx = { ref: refId, t: token };

  const set = (name, value) => {
    setV((x) => ({ ...x, [name]: value }));
    if (errors[name]) setErrors((e) => ({ ...e, [name]: undefined }));
  };

  async function pickSingle(slot, field, files) {
    setBusy((b) => ({ ...b, [slot]: true }));
    setErrors((e) => ({ ...e, [field]: undefined }));
    try {
      const url = await upload(files[0], { ...ctx, slot });
      set(field, url);
    } catch (err) {
      setErrors((e) => ({ ...e, [field]: err.message }));
    } finally {
      setBusy((b) => ({ ...b, [slot]: false }));
    }
  }

  async function pickPhotos(files) {
    const room = BRAND_KIT.photos.max - v.photos.length;
    const chosen = files.slice(0, room);
    if (!chosen.length) return;
    setErrors((e) => ({ ...e, photos: files.length > room ? `Only ${BRAND_KIT.photos.max} photos allowed; the extra ones were skipped.` : undefined }));
    setBusy((b) => ({ ...b, photos: b.photos + chosen.length }));
    for (const file of chosen) {
      try {
        const url = await upload(file, { ...ctx, slot: 'photo' });
        setV((x) => ({ ...x, photos: [...x.photos, url].slice(0, BRAND_KIT.photos.max) }));
      } catch (err) {
        setErrors((e) => ({ ...e, photos: err.message }));
      } finally {
        setBusy((b) => ({ ...b, photos: Math.max(0, b.photos - 1) }));
      }
    }
  }

  function validate() {
    const e = {};
    if (v.brandName.trim().length < 2) e.brandName = 'Please enter your brand name.';
    if (v.description.trim().length < BRAND_KIT.description.min) e.description = `Please write at least ${BRAND_KIT.description.min} characters.`;
    if (v.instagram && !/^@?[A-Za-z0-9._]{1,30}$/.test(v.instagram.trim()) && !/instagram\.com\//i.test(v.instagram)) e.instagram = 'That doesn’t look like an Instagram handle.';
    if (v.photos.length < BRAND_KIT.photos.min) e.photos = `Please add at least ${BRAND_KIT.photos.min} photos (up to ${BRAND_KIT.photos.max}).`;
    if (v.ownerName.trim().length < 2) e.ownerName = 'Please enter the owner’s name.';
    if (!v.ownerPhotoUrl) e.ownerPhotoUrl = 'Please add a photo of the brand owner.';
    if (!v.consent) e.consent = 'Please confirm Poppin can use these images.';
    return e;
  }

  async function onSubmit(e) {
    e.preventDefault();
    if (inFlight.current) return;
    if (busy.logo || busy.owner || busy.photos) {
      setState({ status: 'error', message: 'Please wait for your photos to finish uploading.' });
      return;
    }
    const errs = validate();
    setErrors(errs);
    if (Object.keys(errs).length) {
      const first = formRef.current?.querySelector(`[data-field="${Object.keys(errs)[0]}"]`);
      first?.scrollIntoView({ block: 'center', behavior: 'smooth' });
      setState({ status: 'error', message: CHECK_FIELDS });
      return;
    }
    inFlight.current = true;
    setState({ status: 'loading', message: '' });
    try {
      const res = await fetch('/api/brand-kit/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ref: refId, t: token, ...v }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (json.errors) setErrors(json.errors);
        throw new Error(json.message || 'Something went wrong. Please try again.');
      }
      confetti();
      onDone();
    } catch (err) {
      setState({ status: 'error', message: err.message });
    } finally {
      inFlight.current = false;
    }
  }

  const err = (name) => errors[name] && <p className={f.errorText} role="alert">{errors[name]}</p>;
  const descLen = v.description.trim().length;

  return (
    <form ref={formRef} className={f.form} onSubmit={onSubmit} noValidate>
      {status === 'Changes requested' && reviewNote && (
        <div className={k.note} role="status">
          <strong>Note from the Poppin team</strong>
          <p>{reviewNote}</p>
        </div>
      )}
      {status === 'Submitted' && (
        <div className={k.note} role="status">
          <strong>Thank you — we’ve received your brand kit.</strong>
          <p>It’s waiting for review. You can still change anything below and send it again.</p>
        </div>
      )}

      <fieldset className={f.fieldset}>
        <legend className={f.legend}><span>01</span> About your brand</legend>
        <div className={`${f.field} ${errors.brandName ? f.hasError : ''}`} data-field="brandName">
          <label className={f.label} htmlFor="brandName">Brand name <span className={f.req} aria-hidden="true">*</span></label>
          <input className={f.input} id="brandName" value={v.brandName} onChange={(e) => set('brandName', e.target.value)} maxLength={80} />
          {err('brandName')}
        </div>
        <div className={f.field}>
          <label className={f.label} htmlFor="tagline">Tagline or quote <span className={f.optional}>(optional)</span></label>
          <input className={f.input} id="tagline" value={v.tagline} onChange={(e) => set('tagline', e.target.value)} maxLength={BRAND_KIT.taglineMax} placeholder="e.g. Handmade with love in Patna" />
          <p className={f.hint}>{v.tagline.length}/{BRAND_KIT.taglineMax}</p>
        </div>
        <div className={`${f.field} ${errors.description ? f.hasError : ''}`} data-field="description">
          <label className={f.label} htmlFor="description">Brand description <span className={f.req} aria-hidden="true">*</span></label>
          <textarea className={f.input} id="description" rows={5} value={v.description} onChange={(e) => set('description', e.target.value)} maxLength={BRAND_KIT.description.max} placeholder="What you make or sell, what makes it special, and the story behind your brand." />
          <p className={f.hint}>
            {descLen < BRAND_KIT.description.min ? `${BRAND_KIT.description.min - descLen} more characters needed` : `${descLen}/${BRAND_KIT.description.max}`}
          </p>
          {err('description')}
        </div>
        <div className={`${f.field} ${errors.instagram ? f.hasError : ''}`} data-field="instagram">
          <label className={f.label} htmlFor="instagram">Instagram handle <span className={f.optional}>(optional)</span></label>
          <input className={f.input} id="instagram" value={v.instagram} onChange={(e) => set('instagram', e.target.value)} placeholder="@yourbrand" autoCapitalize="none" maxLength={80} />
          {err('instagram')}
        </div>
      </fieldset>

      <fieldset className={f.fieldset}>
        <legend className={f.legend}><span>02</span> Logo</legend>
        <p className={f.hint} style={{ marginTop: '-0.5rem' }}>If you have one. A square logo or one on a plain background works best.</p>
        <div className={k.logoRow} data-field="logoUrl">
          <ImageTile
            inputId="logo-input"
            label="Add logo"
            url={v.logoUrl}
            busy={busy.logo}
            error={errors.logoUrl}
            onPick={(files) => pickSingle('logo', 'logoUrl', files)}
            onRemove={() => set('logoUrl', '')}
          />
        </div>
        {err('logoUrl')}
      </fieldset>

      <fieldset className={f.fieldset} data-field="photos">
        <legend className={f.legend}><span>03</span> Brand photos</legend>
        <p className={f.hint} style={{ marginTop: '-0.5rem' }}>
          {BRAND_KIT.photos.max} photos of your products, packaging or stall (at least {BRAND_KIT.photos.min}). Bright, clear photos look best.
        </p>
        <div className={k.photoGrid}>
          {v.photos.map((url, i) => (
            <ImageTile key={url} label={`Photo ${i + 1}`} url={url} onRemove={() => set('photos', v.photos.filter((p) => p !== url))} onPick={() => {}} />
          ))}
          {Array.from({ length: busy.photos }).map((_, i) => (
            <div key={`busy-${i}`} className={k.tile}>
              <span className={k.pick}><span className={k.spinner} aria-hidden="true" /> <span>Uploading…</span></span>
            </div>
          ))}
          {v.photos.length + busy.photos < BRAND_KIT.photos.max && (
            <ImageTile inputId="photos-input" label={v.photos.length ? 'Add more' : 'Add photos'} multiple busy={false} error={errors.photos} onPick={pickPhotos} />
          )}
        </div>
        <p className={f.hint} aria-live="polite">
          {v.photos.length} of {BRAND_KIT.photos.max} added
        </p>
        {err('photos')}
      </fieldset>

      <fieldset className={f.fieldset}>
        <legend className={f.legend}><span>04</span> Brand owner</legend>
        <div className={k.ownerRow}>
          <div data-field="ownerPhotoUrl">
            <ImageTile
              inputId="owner-input"
              label="Owner photo"
              round
              url={v.ownerPhotoUrl}
              busy={busy.owner}
              error={errors.ownerPhotoUrl}
              onPick={(files) => pickSingle('owner', 'ownerPhotoUrl', files)}
              onRemove={() => set('ownerPhotoUrl', '')}
            />
          </div>
          <div className={`${f.field} ${errors.ownerName ? f.hasError : ''}`} data-field="ownerName" style={{ flex: 1 }}>
            <label className={f.label} htmlFor="ownerName">Owner’s name <span className={f.req} aria-hidden="true">*</span></label>
            <input className={f.input} id="ownerName" value={v.ownerName} onChange={(e) => set('ownerName', e.target.value)} maxLength={80} autoComplete="name" />
            {err('ownerName')}
          </div>
        </div>
        {err('ownerPhotoUrl')}
        <p className={f.hint}>A clear photo of the person behind the brand. We may feature it in an owner spotlight.</p>
      </fieldset>

      <div className={`${f.field} ${errors.consent ? f.hasError : ''}`} data-field="consent">
        <label className={f.check}>
          <input type="checkbox" checked={v.consent} onChange={(e) => set('consent', e.target.checked)} />
          <span>
            I confirm I have the right to share these images and Poppin can use them on its website and Instagram to promote the carnival.{' '}
            <span className={f.req} aria-hidden="true">*</span>
          </span>
        </label>
        {err('consent')}
      </div>

      {state.status === 'error' && state.message && (state.message !== CHECK_FIELDS || Object.values(errors).some(Boolean)) && (
        <p className={f.alert} role="alert"><strong>{state.message}</strong></p>
      )}
      <div className={f.submitRow}>
        <button type="submit" className="btn btn-primary btn-lg" disabled={state.status === 'loading'} aria-busy={state.status === 'loading'}>
          {state.status === 'loading' ? (<><span className={f.spinner} aria-hidden="true" /> Sending…</>) : (<>Send my brand kit <Icon name="arrowRight" /></>)}
        </button>
        <p className={f.hint}>You can come back to this link and update your kit until it goes live.</p>
      </div>
    </form>
  );
}
