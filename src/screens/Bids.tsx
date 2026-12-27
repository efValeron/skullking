import { useLayoutEffect, useRef, useState } from 'react';
import { dealerOf, lastRound, standings, type Game } from '../game/model';
import { t } from '../i18n';
import { AppBar, Button, Card, DealerMark, Icon, Stepper } from '../ui';
import { applyBids } from '../voice/drafts';
import { useVoice, VoiceButtons, voiceLive } from '../voice/Voice';
import './forms.css';

export type BidsProps =
  | { mode: 'before'; game: Game; onMenu: () => void; onSubmit: (bids: number[]) => void; onClose?: never }
  | { mode: 'edit'; game: Game; onClose: () => void; onSubmit: (bids: number[]) => void; onMenu?: never };

/** Score, the leader's star or the outsider's toilet, name and dealer mark, always on one line: a long name shrinks to the room left (then «…»). */
function BidHead({ name, score, dealer }: { name: string; score?: { total: number; leader: boolean; last: boolean }; dealer: boolean }) {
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
    <div className="bid-head" ref={head}>
      {score && (
        <span className="bid-score">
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
        <span className="bid-name" ref={text}>
          {name}
        </span>
        {dealer && <DealerMark />}
      </h2>
    </div>
  );
}

export function BidsScreen(props: BidsProps) {
  const { game, onSubmit } = props;
  const before = props.mode === 'before';
  const r = lastRound(game);
  const names = game.playerNames;
  const dealer = dealerOf(game);
  const scores = standings(game);
  const [bids, setBids] = useState(() => r.players.map((p) => p.bid));

  // Voice writes into the steppers (highlighted); the game gets the bids only on «Начать раунд».
  const voice = useVoice(bids, setBids, applyBids(names, r));

  const title = before ? t.bidsTitle(r.number) : t.editBidsTitle(r.number);
  const blocks = r.players.map((p, i) => {
    const name = names[i]!;
    return (
      <div className="bid-block" key={i}>
        <BidHead name={name} score={scores?.[i]} dealer={i === dealer} />
        <Stepper
          label={name}
          value={bids[i]!}
          max={r.cardsInRound}
          disabled={p.away}
          mark={voice.marks.has(`bid:${i}`)}
          onChange={(v) => setBids(bids.map((b, j) => (j === i ? v : b)))}
        />
      </div>
    );
  });

  return (
    <>
      <AppBar icon={before ? 'menu' : 'close'} onIcon={props.onMenu ?? props.onClose} title={title} live={voiceLive(voice, title)}>
        <VoiceButtons voice={voice} />
      </AppBar>
      <main className={before ? 'screen bids' : 'screen bids bids-edit'}>
        {r.players.length > 5 ? <div className="grid2">{blocks}</div> : <div className="bid-list">{blocks}</div>}
        <Card>{t.bidsInGame(bids.reduce((s, b) => s + b, 0), r.cardsInRound)}</Card>
        <Button onClick={() => onSubmit(bids)}>{before ? t.startRound : t.saveBids}</Button>
      </main>
    </>
  );
}
