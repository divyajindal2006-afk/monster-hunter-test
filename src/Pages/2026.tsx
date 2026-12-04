// P1.tsx
import Header from "./Header";
import NavigationPages from "../Composents/NavigationPages";
import SectionAnnee from "../Composents/SectionAnnee";
import photo2026 from "../assets/photo2026.jpeg";

export default function P1() {
  return (
    <>
      <Header />
      <main>
        <SectionAnnee
  annee={2026}
  image={photo2026}
  alt="Une équipe soudée"
  auteur="Noulean G."
  titre="Une équipe soudée"
  disposition="photo-gauche"
  texte={[
    "Une équipe d'ingénieurs a été retrouvée morte après une nuit blanche consacrée à un projet encore confidentiel baptisé « Monster Hunter ». Des traces de boisson énergisante ont été détectées dans leur organisme. [Stats boissons]",
    "À la suite de cet épisode, une percée inattendue en physique quantique a bouleversé l'équilibre mondial, entraînant un afflux massif de financements vers la recherche quantique au détriment de l'intelligence artificielle.",
    "Dès le milieu de l'année, le chiffrement RSA a été brisé. Faute d'avoir anticipé cette rupture, les gouvernements n'ont pas pu réagir à temps, provoquant un krach boursier.",
  ]}

/>
      </main>
      <NavigationPages />
    </>
  );
}