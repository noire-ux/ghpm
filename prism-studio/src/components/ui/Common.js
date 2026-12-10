import Icon from './Icon';
import { PrismMark } from './Logo';
import { initials } from '@/lib/utils';

export function Spinner() {
  return <span className="spinner" aria-label="Memuat" />;
}

export function FullLoader({ label = 'MEMUAT' }) {
  return (
    <div className="fullloader">
      <div className="box">
        <div className="prism-spin">
          <PrismMark size={54} />
        </div>
        <span>{label}</span>
      </div>
    </div>
  );
}

export function Empty({ icon = 'folder', title, children, action }) {
  return (
    <div className="empty">
      <div className="ring">
        <Icon name={icon} size={24} />
      </div>
      <b style={{ color: 'var(--ink)' }}>{title}</b>
      {children && <p className="sm" style={{ maxWidth: 380 }}>{children}</p>}
      {action}
    </div>
  );
}

export function Alert({ type = 'info', icon, children }) {
  const defaults = { info: 'info', ok: 'check', warn: 'alert', err: 'alert' };
  return (
    <div className={`alert ${type}`} role={type === 'err' ? 'alert' : undefined}>
      <Icon name={icon || defaults[type]} size={18} />
      <div>{children}</div>
    </div>
  );
}

export function Avatar({ name, src, size }) {
  return (
    <span className={`avatar ${size || ''}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {src ? <img src={src} alt="" /> : initials(name)}
    </span>
  );
}

export function Toggle({ checked, onChange, label }) {
  return (
    <label className="toggle" aria-label={label}>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span />
    </label>
  );
}

export function Field({ label, hint, children }) {
  return (
    <div className="field">
      {label && <label>{label}</label>}
      {children}
      {hint && <span className="hint">{hint}</span>}
    </div>
  );
}
