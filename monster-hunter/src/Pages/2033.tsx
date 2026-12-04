// P6.tsx
import Header from "./Header";
import NavigationPages from "../Composents/NavigationPages";
import SectionAnnee from "../Composents/SectionAnnee";
import photo2033 from "../assets/photo2033.jpeg";

export default function P6() {
  return (
    <>
      <Header />
      <main>
        <SectionAnnee
  annee={2033}
  image={photo2033}
  alt="Argent plein les poches"
  auteur="Tinequ L."
  titre="Argent plein les poches"
  disposition="photo-gauche"
  texte={[
    "Face aux tensions économiques et aux doutes sur les devises classiques, une nouvelle monnaie numérique est mise en avant comme plus souple et plus transparente. Les campagnes d'adoption promettent une circulation simplifiée à grande échelle.",
    "Les particuliers et les acteurs financiers s'y engouffrent, convaincus de sécuriser ou d'optimiser leur valeur. La confiance repose sur l'adhésion collective et sur l'idée que ce nouveau système corrige les défauts des précédents.",
  ]}

/>
      </main>
      <NavigationPages />
    </>
  );
}