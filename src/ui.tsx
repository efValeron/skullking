// Shared building blocks; styles in app.css.
import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { ArrowLeft, Check, GripVertical, Menu, Mic, Minus, PlayingCardsFan, Plus, Star, Toilet, Trash2, Undo2, X, type LucideIcon } from 'lucide-react';
import type { Standing } from './game/model';
import { t } from './i18n';

// One icon set (Lucide, ISC): rounded strokes that match the rounded type and card stock.
const ICONS = { menu: Menu, back: ArrowLeft, close: X, drag: GripVertical, star: Star, check: Check, cards: PlayingCardsFan, minus: Minus, plus: Plus, mic: Mic, toilet: Toilet, trash: Trash2, undo: Undo2 } satisfies Record<string, LucideIcon>;

export const Icon = ({ name, size = 24 }: { name: keyof typeof ICONS; size?: number }) => {
  const Svg = ICONS[name];
  return <Svg className="icon" size={size} strokeWidth={2} aria-hidden="true" />;
};

/** Dealer mark next to a player's name. */
export const DealerMark = () => (
  <span className="dealer-mark" role="img" aria-label={t.dealer} title={t.dealer}>
    <Icon name="cards" size={18} />
  </span>
);

/** Score, the leader's star or the outsider's toilet, name and dealer mark, always on one line: a long name shrinks to the room left (then «…»). */
export function PlayerHead({ name, score, dealer }: { name: string; score?: Standing; dealer: boolean }) {
  const head = useRef<HTMLDivElement>(null);
  const text = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const fit = () => {
      const el = text.current;
      if (!el) return;
      el.style.fontSize = '';
      el.classList.remove('cut');
      const words = document.createRange();
      words.selectNodeContents(el);
      const tooLong = () => words.getBoundingClientRect().width > el.getBoundingClientRect().width + 0.05; // sub-pixel, unlike scrollWidth
      for (let size = 21.5; tooLong() && size >= 14; size -= 0.5) el.style.fontSize = `${size}px`;
      el.classList.toggle('cut', tooLong());
    };
    fit();
    void document.fonts.ready.then(fit);
    const seen = new ResizeObserver(fit); // the column's width, not the name's: no loop
    seen.observe(head.current!);
    return () => seen.disconnect();
  }, [name, score?.total, score?.leader, score?.last, dealer]);
  return (
    <div className="player-head" ref={head}>
      {score && (
        <span className="player-score">
          <span className="visually-hidden">{t.score}</span> {score.total}
          {score.leader && (
            <span className="score-mark" role="img" aria-label={t.leader} title={t.leader}>
              <Icon name="star" size={16} />
            </span>
          )}
          {score.last && (
            <span className="score-mark" role="img" aria-label={t.outsider} title={t.outsider}>
              <Icon name="toilet" size={16} />
            </span>
          )}
        </span>
      )}
      <h2 className="player-name">
        <span className="player-text" ref={text}>
          {name}
        </span>
        {dealer && <DealerMark />}
      </h2>
    </div>
  );
}

export function AppBar(props: {
  title: string;
  icon?: 'menu' | 'back' | 'close';
  onIcon?: () => void;
  /** Shown in place of the title (voice input); the h1 stays for screen readers. */
  live?: ReactNode;
  /** Buttons on the right (voice). */
  children?: ReactNode;
}) {
  const { title, icon, onIcon, live, children } = props;
  const label = icon === 'menu' ? t.menuOpen : icon === 'back' ? t.back : t.close;
  return (
    <header className={icon ? 'appbar' : 'appbar appbar-plain'}>
      {icon && (
        <button className="appbar-icon" aria-label={label} onClick={onIcon}>
          <Icon name={icon} />
        </button>
      )}
      <h1 className={live ? 'visually-hidden' : undefined}>{title}</h1>
      {live}
      {children && <div className="appbar-end">{children}</div>}
    </header>
  );
}

export function Button(props: { children: ReactNode; onClick: () => void; disabled?: boolean; small?: boolean; /** secondary action: outline only */ outline?: boolean }) {
  const { children, onClick, disabled, small, outline } = props;
  return (
    <button className={['btn', outline ? 'btn-outline' : 'btn-primary', small && 'btn-small'].filter(Boolean).join(' ')} onClick={onClick} disabled={disabled}>
      {children}
    </button>
  );
}

/** − value +; clamps to [min, max]. `label` names the group for screen readers and tests. */
export function Stepper(props: { label: string; value: number; onChange: (v: number) => void; min?: number; max?: number; step?: number; disabled?: boolean; /** set by voice: highlighted, unless 0 */ mark?: boolean }) {
  const { label, value, onChange, min = 0, max = Infinity, step = 1, disabled, mark } = props;
  const set = (v: number) => onChange(Math.min(max, Math.max(min, v)));
  return (
    <div className="stepper" role="group" aria-label={label}>
      <button className="circle" aria-label={t.decrease} disabled={disabled} onClick={() => set(value - step)}>
        <Icon name="minus" size={18} />
      </button>
      <span className="stepper-value">{mark && value !== 0 ? <mark>{value}</mark> : value}</span>
      <button className="circle" aria-label={t.increase} disabled={disabled} onClick={() => set(value + step)}>
        <Icon name="plus" size={18} />
      </button>
    </div>
  );
}

export function Checkbox({ label, checked, onChange, disabled, hideLabel, mark }: { label: string; checked: boolean; onChange: (v: boolean) => void; disabled?: boolean; hideLabel?: boolean; /** set by voice */ mark?: boolean }) {
  return (
    <label className="checkbox">
      <input type="checkbox" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} aria-label={hideLabel ? label : undefined} />
      <span className="checkbox-box" aria-hidden="true">
        {checked && <Icon name="check" size={16} />}
      </span>
      {!hideLabel && <span>{mark ? <mark>{label}</mark> : label}</span>}
    </label>
  );
}

/** Light paper card (summary, card-limit warning, edit hint). */
export const Card = ({ children }: { children: ReactNode }) => <div className="card">{children}</div>;

/** Modal bottom sheet; tap on the scrim closes it. */
export function Sheet({ onClose, children }: { onClose: () => void; children: ReactNode }) {
  return (
    <div className="scrim" onClick={onClose}>
      <div className="sheet" role="dialog" onClick={(e) => e.stopPropagation()}>
        {children}
      </div>
    </div>
  );
}

export function ConfirmDialog({ title, text, onNo, onYes }: { title: string; text: string; onNo: () => void; onYes: () => void }) {
  return (
    <div className="scrim scrim-center">
      <div className="dialog" role="alertdialog" aria-label={title}>
        <h2>{title}</h2>
        <p>{text}</p>
        <div className="dialog-actions">
          <Button small outline onClick={onNo}>
            {t.no}
          </Button>
          <Button small onClick={onYes}>
            {t.yes}
          </Button>
        </div>
      </div>
    </div>
  );
}
