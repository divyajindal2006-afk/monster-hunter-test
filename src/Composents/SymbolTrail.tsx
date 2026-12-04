import { useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";

/**
 * SymbolTrail
 * Fait apparaître des symboles là où passe la souris (ou le doigt sur mobile).
 *
 * Utilisation :
 *   <SymbolTrail />
 *   <SymbolTrail symbols={["★", "♥", "☾"]} spacing={30} />
 *
 * Next.js (App Router) : ajoute "use client"; tout en haut du fichier.
 */

type SymbolTrailProps = {
  symbols?: string[];
  colors?: string[];
  /** Distance minimale (px) entre deux symboles */
  spacing?: number;
  /** Durée de vie d'un symbole (ms) */
  lifetime?: number;
  /** Taille min / max (px) */
  size?: [number, number];
  /** Nombre maximum de symboles affichés en même temps */
  maxCount?: number;
};

type TrailItem = {
  id: number;
  x: number;
  y: number;
  symbol: string;
  color: string;
  fontSize: number;
  driftX: number;
  rotate: number;
};

// Variables CSS personnalisées : on étend CSSProperties pour que TypeScript les accepte
type TrailStyle = CSSProperties & {
  "--dx": string;
  "--rot": string;
};

// Valeurs par défaut hors du composant (évite les avertissements ESLint sur les dépendances)
const DEFAULT_SYMBOLS: string[] = ["✦", "✧", "★", "♥", "☾", "✿", "♪", "∞"];
const DEFAULT_COLORS: string[] = [
  "#ff6b6b",
  "#feca57",
  "#48dbfb",
  "#1dd1a1",
  "#a29bfe",
  "#ff9ff3",
];
const DEFAULT_SIZE: [number, number] = [16, 32];

export default function SymbolTrail({
  symbols = DEFAULT_SYMBOLS,
  colors = DEFAULT_COLORS,
  spacing = 28,
  lifetime = 1200,
  size = DEFAULT_SIZE,
  maxCount = 60,
}: SymbolTrailProps) {
  const [items, setItems] = useState<TrailItem[]>([]);
  const lastPos = useRef<{ x: number; y: number }>({ x: -9999, y: -9999 });
  const idRef = useRef<number>(0);
  const timeouts = useRef<number[]>([]);

  useEffect(() => {
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (reduceMotion) return; // on respecte les préférences d'accessibilité

    const spawn = (x: number, y: number): void => {
      const dx = x - lastPos.current.x;
      const dy = y - lastPos.current.y;
      if (Math.hypot(dx, dy) < spacing) return;
      lastPos.current = { x, y };

      const id = idRef.current++;
      const item: TrailItem = {
        id,
        x,
        y,
        symbol: symbols[Math.floor(Math.random() * symbols.length)],
        color: colors[Math.floor(Math.random() * colors.length)],
        fontSize: size[0] + Math.random() * (size[1] - size[0]),
        driftX: (Math.random() - 0.5) * 60,
        rotate: (Math.random() - 0.5) * 120,
      };

      setItems((prev) => [...prev.slice(-(maxCount - 1)), item]);

      // Suppression automatique après la durée de vie
      const t = window.setTimeout(() => {
        setItems((prev) => prev.filter((i) => i.id !== id));
      }, lifetime);
      timeouts.current.push(t);
    };

    const onMouseMove = (e: MouseEvent): void => spawn(e.clientX, e.clientY);
    const onTouchMove = (e: TouchEvent): void => {
      const t = e.touches[0];
      if (t) spawn(t.clientX, t.clientY);
    };

    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("touchmove", onTouchMove, { passive: true });

    return () => {
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("touchmove", onTouchMove);
      timeouts.current.forEach((t) => window.clearTimeout(t));
      timeouts.current = [];
    };
  }, [symbols, colors, spacing, lifetime, size, maxCount]);

  return (
    <>
      <style>{`
        @keyframes symbol-float {
          0%   { opacity: 1; transform: translate(-50%, -50%) scale(0.4) rotate(0deg); }
          20%  { opacity: 1; transform: translate(-50%, -50%) scale(1) rotate(0deg); }
          100% {
            opacity: 0;
            transform:
              translate(calc(-50% + var(--dx)), calc(-50% - 70px))
              scale(0.6)
              rotate(var(--rot));
          }
        }
      `}</style>

      {/* Calque plein écran qui ne bloque pas les clics */}
      <div
        aria-hidden="true"
        style={{
          position: "fixed",
          inset: 0,
          pointerEvents: "none",
          overflow: "hidden",
          zIndex: 9999,
        }}
      >
        {items.map((it) => {
          const style: TrailStyle = {
            position: "absolute",
            left: it.x,
            top: it.y,
            color: it.color,
            fontSize: it.fontSize,
            lineHeight: 1,
            userSelect: "none",
            "--dx": `${it.driftX}px`,
            "--rot": `${it.rotate}deg`,
            animation: `symbol-float ${lifetime}ms ease-out forwards`,
          };
          return (
            <span key={it.id} style={style}>
              {it.symbol}
            </span>
          );
        })}
      </div>
    </>
  );
}