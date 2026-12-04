import { Link, useLocation } from "react-router-dom";
import { useVisitedPages } from "../context/VisitedPagesContext";
import precedenteImg from "../assets/page_precedente.png";
import suivanteImg from "../assets/page_suivante.png";
import "./NavigationPages.css";
import labyrintheImg from "../assets/bouton-labyrinthe.png";
import casinoImg from "../assets/bouton-casino.png";

const ORDRE = ["/", "/2026", "/2027", "/2028", "/2031", "/2035", "/2033", "/2037", "/2040"];

// Boutons du centre : ils apparaissent quand l'utilisateur a atteint la page "debloqueeA"
const ACCES_SPECIAUX = [
  { path: "/pjeu", label: "Labyrinthe", image: labyrintheImg, debloqueeA: "/2027" },
  { path: "/hautbas", label: "Casino", image: casinoImg, debloqueeA: "/2033" },
];

interface NavigationPagesProps {
  precedent?: string | null; // si fourni, remplace la page précédente calculée (null = pas de bouton)
  suivant?: string | null; // idem pour la page suivante
}

export default function NavigationPages({
  precedent: precedentImpose,
  suivant: suivantImpose,
}: NavigationPagesProps) {
  const { pathname } = useLocation();
  const { visited } = useVisitedPages();
  const index = ORDRE.indexOf(pathname);

  const precedent =
    precedentImpose !== undefined ? precedentImpose : index > 0 ? ORDRE[index - 1] : null;
  const suivant =
    suivantImpose !== undefined
      ? suivantImpose
      : index >= 0 && index < ORDRE.length - 1
        ? ORDRE[index + 1]
        : null;

  const aAtteint = (page: string) => {
    const dejaVisitee = visited.some((p) => p.path === page);
    const dejaDepassee = index >= 0 && index >= ORDRE.indexOf(page);
    return dejaVisitee || dejaDepassee;
  };

  // On n'affiche pas le bouton de la page où l'on se trouve déjà
  const acces = ACCES_SPECIAUX.filter((a) => a.path !== pathname && aAtteint(a.debloqueeA));

  return (
    <nav className={`navigation-pages ${acces.length > 0 ? "navigation-pages--avec-acces" : ""}`}>
      <div className="navigation-pages__precedent">
        {precedent && (
          <Link to={precedent} aria-label="Page précédente">
            <img src={precedenteImg} alt="Page précédente" />
          </Link>
        )}
      </div>

      <div className="navigation-pages__centre">
  {acces.map((a) => (
    <Link
      key={a.path}
      to={a.path}
      state={{ from: pathname }}
      className="navigation-pages__acces"
      aria-label={a.label}
    >
      <img src={a.image} alt={a.label} />
    </Link>
  ))}
</div>

      <div className="navigation-pages__suivant">
        {suivant && (
          <Link to={suivant} aria-label="Page suivante">
            <img src={suivanteImg} alt="Page suivante" />
          </Link>
        )}
      </div>
    </nav>
  );
}