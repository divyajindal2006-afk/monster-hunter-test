// P2.tsx
import Header from "./Header";
import NavigationPages from "../Composents/NavigationPages";
import SectionAnnee from "../Composents/SectionAnnee";
import photo2031 from "../assets/photo1.jpg";

export default function P4() {
  return (
    <>
      <Header />
      <main>
        <SectionAnnee
  annee={2031}
  image={photo2031}
  alt="Compréhension ultime"
  auteur="Trerauh M."
  titre="Compréhension ultime"
  disposition="photo-gauche"
  texte={[
    "L'outil est présenté comme la solution définitive aux barrières linguistiques : un système capable de traduire en temps réel n'importe quelle langue, accent ou expression. Les entreprises y voient l'accélération immédiate des échanges mondiaux.",
    "À l'usage, chacun s'habitue à parler sans filtre ni effort de compréhension. Les nuances, les hésitations et les sous-entendus sont lissés au profit d'une communication jugée plus fluide et plus rapide.",
  ]}

/>
      </main>
      <NavigationPages />
    </>
  );
}