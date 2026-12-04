import { useEffect, useMemo, useState } from "react";
import { useLocation } from "react-router-dom";
import "@fontsource/orbitron/700.css";
import Header from "./Header";
import NavigationPages from "../Composents/NavigationPages";

/* ---------- Types ---------- */
type PlayingCard = { v: number; suit: string; red: boolean };
type Phase = "bet" | "result";
type Outcome = "win" | "lose";
type Choice = "high" | "low" | "equal";
type RoundResult = { outcome: Outcome; choice: Choice; bet: number; gain: number };

interface HautBasProps {
  startBalance?: number;
  rescueBalance?: number;
  /** Clé utilisée pour sauvegarder l'argent dans le navigateur */
  storageKey?: string;
}

interface CardProps {
  card?: PlayingCard;
  hidden?: boolean;
}

interface OddsRowProps {
  title: string;
  multiplier: number;
  win: number;
  lose: number;
  disabled?: boolean;
  onPlay: () => void;
}

/* ---------- Données du jeu ---------- */
const SUITS = [
  { s: "♠", red: false },
  { s: "♥", red: true },
  { s: "♦", red: true },
  { s: "♣", red: false },
];
// Multiplicateurs : tu récupères mise × multiplicateur si tu gagnes
const MULT_HIGH_LOW = 2;
const MULT_EQUAL = 10;

const FACES: Record<number, string> = { 11: "V", 12: "D", 13: "R", 14: "A" };
const label = (v: number): string => FACES[v] ?? String(v);

function newDeck(): PlayingCard[] {
  const d: PlayingCard[] = [];
  for (const suit of SUITS)
    for (let v = 2; v <= 14; v++) d.push({ v, suit: suit.s, red: suit.red });
  for (let i = d.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [d[i], d[j]] = [d[j], d[i]];
  }
  return d;
}

// Lecture / écriture de l'argent dans le navigateur (survit au changement de page et au rechargement)
function loadBalance(key: string, fallback: number): number {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) return fallback;
    const n = Number(raw);
    return Number.isFinite(n) && n >= 0 ? Math.floor(n) : fallback;
  } catch {
    return fallback; // localStorage indisponible (navigation privée, SSR…)
  }
}

function saveBalance(key: string, value: number): void {
  try {
    window.localStorage.setItem(key, String(value));
  } catch {
    /* on ignore : le jeu continue de fonctionner sans sauvegarde */
  }
}

const pct = (n: number, total: number): number => (total === 0 ? 0 : (n / total) * 100);

/* ---------- Composants ---------- */
function Card({ card, hidden }: CardProps) {
  if (hidden || !card) return <div className="hb-card hb-back" aria-label="Carte cachée" />;
  const isAceOfSpades = card.v === 14 && card.suit === "♠";
  return (
    <div className={`hb-card ${card.red ? "hb-red" : ""} ${isAceOfSpades ? "hb-rainbow" : ""}`} aria-label={`${label(card.v)} de ${card.suit}`}>
      <span className="hb-corner">{label(card.v)}<br />{card.suit}</span>
      <span className="hb-center">{card.suit}</span>
      <span className="hb-corner hb-corner-b">{label(card.v)}<br />{card.suit}</span>
    </div>
  );
}

function OddsRow({ title, multiplier, win, lose, onPlay, disabled }: OddsRowProps) {
  return (
    <div className="hb-odds">
      <div className="hb-odds-head">
        <strong>{title} <span className="hb-mult">×{multiplier}</span></strong>
        <button className="hb-btn" onClick={onPlay} disabled={disabled}>Jouer</button>
      </div>
      <div className="hb-bar" role="img" aria-label={`Gagner ${win.toFixed(0)}%, perdre ${lose.toFixed(0)}%`}>
        <span className="hb-win" style={{ width: `${win}%` }} />
        <span className="hb-lose" style={{ width: `${lose}%` }} />
      </div>
      <div className="hb-legend">
        <span className="hb-l-win">Gagner {win.toFixed(1)} %</span>
        <span className="hb-l-lose">Perdre {lose.toFixed(1)} %</span>
      </div>
    </div>
  );
}

/* ---------- Jeu ---------- */
export default function HautBas({
  startBalance = 100,
  rescueBalance = 30,
  storageKey = "hautbas-balance",
}: HautBasProps) {
    const location = useLocation();
    const pageDeDepart = (location.state as { from?: string } | null)?.from ?? "/";
  const [deck, setDeck] = useState<PlayingCard[]>(newDeck);
  const [idx, setIdx] = useState(0); // index de la carte visible
  const [balance, setBalance] = useState<number>(() => loadBalance(storageKey, startBalance));
  const [bet, setBet] = useState(10);
  const [phase, setPhase] = useState<Phase>("bet");
  const [result, setResult] = useState<RoundResult | null>(null);
  const [notice, setNotice] = useState("");

  // Sauvegarde automatique à chaque changement d'argent
  useEffect(() => {
    saveBalance(storageKey, balance);
  }, [balance, storageKey]);

  const current = deck[idx];
  const next = deck[idx + 1];
  const safeBet = Math.min(bet, balance);

  // L'IA : elle connaît toutes les cartes déjà sorties, donc elle sait ce qu'il reste
  const odds = useMemo(() => {
    const rest = deck.slice(idx + 1);
    const high = rest.filter((c) => c.v > current.v).length;
    const tie = rest.filter((c) => c.v === current.v).length;
    const low = rest.filter((c) => c.v < current.v).length;
    const n = rest.length;
    return { n, high: pct(high, n), tie: pct(tie, n), low: pct(low, n) };
  }, [deck, idx, current]);

  // Nombre de cartes pas encore sorties
  const cardsLeft = deck.length - (idx + 1 + (phase === "result" ? 1 : 0));

  function play(choice: Choice) {
    const diff = next.v - current.v;
    let won: boolean;
    if (choice === "equal") won = diff === 0;
    else if (diff === 0) won = false; // égalité sur « plus haute / plus basse » = perdu
    else won = (choice === "high") === diff > 0;

    const mult = choice === "equal" ? MULT_EQUAL : MULT_HIGH_LOW;
    const gain = won ? safeBet * (mult - 1) : -safeBet; // gain net
    setBalance((b) => b + gain);
    setResult({ outcome: won ? "win" : "lose", choice, bet: safeBet, gain });
    setPhase("result");
    setNotice("");
  }

  function nextRound() {
    const newIdx = idx + 1;
    // Plus de carte suivante possible : nouveau paquet mélangé
    if (newIdx >= deck.length - 1) {
      setDeck(newDeck());
      setIdx(0);
      setNotice("Le paquet est terminé : nouveau paquet mélangé, l'IA a oublié les anciennes cartes.");
    } else {
      setIdx(newIdx);
    }
    setBet((b) => Math.min(b, balance));
    setPhase("bet");
    setResult(null);
  }

  function restart(amount: number = startBalance) {
    setDeck(newDeck());
    setIdx(0);
    setBalance(amount);
    setBet(10);
    setPhase("bet");
    setResult(null);
    setNotice("");
  }

  const broke = balance <= 0 && phase === "bet";
  let msg = "";
  if (result) {
    const tied = next.v === current.v;
    if (result.outcome === "win") {
      msg = result.choice === "equal"
        ? `Carte égale ! ×${MULT_EQUAL} : +${result.gain}`
        : `Gagné ! +${result.gain}`;
    } else {
      msg = tied
        ? `Carte égale : tu perds ta mise (−${result.bet})`
        : `Perdu… −${result.bet}`;
    }
  }

  return (
    <>
    <Header />
    <main style={{ padding: "28px 18px 180px" }}>
    <div className="hb">
      <style>{css}</style>

      <header className="hb-top">
        <div>
          <div className="hb-money">{balance} <small>jetons</small></div>
          <div className="hb-sub">{cardsLeft} cartes restantes dans le paquet</div>
        </div>
        <button className="hb-link" onClick={() => restart(startBalance)}>Recommencer à zéro</button>
      </header>

      <section className="hb-table" aria-live="polite">
        <Card card={current} />
        <span className="hb-vs">puis</span>
        <Card card={next} hidden={phase !== "result"} />
      </section>

      {phase === "result" && result && (
        <div className={`hb-msg hb-msg-${result.outcome}`}>
          <span>{msg}</span>
          <button className="hb-btn" onClick={nextRound}>Carte suivante</button>
        </div>
      )}

      {broke && (
        <div className="hb-msg hb-msg-lose">
          <span>Tu n'as plus de jetons.</span>
          <button className="hb-btn" onClick={() => restart(rescueBalance)}>Repartir avec {rescueBalance}</button>
        </div>
      )}

      {notice && <p className="hb-notice">{notice}</p>}

      {!broke && (
        <section className="hb-bet">
          <label htmlFor="hb-range">Votre mise : <strong>{safeBet}</strong></label>
          <input
            id="hb-range"
            type="range"
            min={0}
            max={balance}
            value={safeBet}
            disabled={phase === "result"}
            onChange={(e) => setBet(Number(e.target.value))}
          />
        </section>
      )}

      {!broke && (
        <section className="hb-ai">
          <h3>Prédiction de l'IA pour la prochaine carte</h3>
          <OddsRow
            title="Plus haute"
            multiplier={MULT_HIGH_LOW}
            win={odds.high}
            lose={odds.low + odds.tie}
            disabled={phase === "result"}
            onPlay={() => play("high")}
          />
          <OddsRow
            title="Égale"
            multiplier={MULT_EQUAL}
            win={odds.tie}
            lose={odds.high + odds.low}
            disabled={phase === "result"}
            onPlay={() => play("equal")}
          />
          <OddsRow
            title="Plus basse"
            multiplier={MULT_HIGH_LOW}
            win={odds.low}
            lose={odds.high + odds.tie}
            disabled={phase === "result"}
            onPlay={() => play("low")}
          />
        </section>
      )}

    </div>
    </main>
    <NavigationPages precedent={pageDeDepart} suivant={null} />
    </>
  );
}

/* ---------- Styles (tout est préfixé hb- pour éviter les conflits) ---------- */
const css = `
.hb{--felt:#0d0d0d;--felt2:#1a1a1a;--paper:#f5f5f5;--ink:#1f1f1f;--red:#c0392b;--gold:#e3b04b;--win:#3fa66b;--tie:#b5aa7a;--lose:#c4513f;
  max-width:560px;margin:0 auto;padding:20px;color:var(--paper);background:var(--felt);border-radius:18px;
  font-family:Georgia,"Times New Roman",serif;box-sizing:border-box}
.hb *{box-sizing:border-box}
.hb h3{font-size:15px;font-weight:600;margin:0 0 10px;color:var(--paper)}
.hb-top{display:flex;justify-content:space-between;align-items:flex-start;gap:12px}
.hb-money{font-size:40px;line-height:1;font-weight:700}
.hb-money small{font-size:14px;font-weight:400;opacity:.7}
.hb-sub{font-size:13px;opacity:.7;margin-top:6px}
.hb-link{background:none;border:0;color:var(--paper);opacity:.7;text-decoration:underline;cursor:pointer;font:inherit;font-size:13px}
.hb-table{display:flex;align-items:center;justify-content:center;gap:18px;margin:22px 0 14px;padding:22px 10px;background:var(--felt2);border-radius:14px}
.hb-vs{font-size:13px;opacity:.6;font-style:italic}
.hb-card{position:relative;width:104px;height:148px;background:var(--paper);color:var(--ink);border-radius:10px;box-shadow:0 4px 14px rgba(0,0,0,.4);display:flex;align-items:center;justify-content:center}
.hb-red{color:var(--red)}
.hb-rainbow{background:linear-gradient(135deg,#ff6b6b,#ffb86b,#fff06b,#7be07b,#6bc4ff,#8f7bff,#e07bff);color:#111}
.hb-center{font-size:54px}
.hb-corner{position:absolute;top:8px;left:10px;font-size:17px;line-height:1.05;font-weight:700;text-align:center}
.hb-corner-b{top:auto;left:auto;bottom:8px;right:10px;transform:rotate(180deg)}
.hb-back{background:repeating-linear-gradient(45deg,#7c2430 0 8px,#5f1a24 8px 16px);border:5px solid var(--paper)}
.hb-msg{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:12px 14px;border-radius:10px;margin-bottom:14px;font-weight:600}
.hb-msg-win{background:#1a1a1a;border:1px solid #555}
.hb-msg-lose{background:#1a1a1a;border:1px solid #555}
.hb-msg-tie{background:#1a1a1a;border:1px solid #555}
.hb-notice{font-size:13px;opacity:.85;margin:0 0 14px;font-style:italic}
.hb-bet{margin-bottom:18px}
.hb-bet label{display:block;margin-bottom:8px}
.hb-bet input[type=range]{width:100%;accent-color:#fff}
.hb-btn{background:var(--gold);color:#26241d;border:0;border-radius:0;padding:8px 16px;font:inherit;font-weight:700;cursor:pointer}
.hb-btn:hover:not(:disabled){filter:brightness(1.08)}
.hb button:disabled{opacity:.4;cursor:not-allowed}
.hb button:focus-visible,.hb input:focus-visible{outline:2px solid var(--paper);outline-offset:2px}
.hb-ai{margin-bottom:18px}
.hb-odds{background:var(--felt2);border-radius:12px;padding:12px 14px;margin-bottom:10px}
.hb-odds-head{display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;font-size:15px}
.hb-bar{display:flex;height:12px;border-radius:6px;overflow:hidden;background:rgba(255,255,255,.08)}
.hb-win{background:var(--win)}.hb-tie{background:var(--tie)}.hb-lose{background:var(--lose)}
.hb-legend{display:flex;justify-content:space-between;gap:8px;font-size:13px;margin-top:8px;flex-wrap:wrap}
.hb-mult{color:var(--paper);opacity:.7;font-weight:400;margin-left:4px}
.hb-l-win,.hb-l-tie,.hb-l-lose{color:var(--paper)}
@media (max-width:480px){
  .hb{padding:14px}
  .hb-card{width:88px;height:126px}
}
@media (prefers-reduced-motion:no-preference){
  .hb-bar span{transition:width .35s ease}
}
`;

