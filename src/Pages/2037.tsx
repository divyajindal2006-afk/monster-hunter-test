// P7.tsx
import Header from "./Header";
import NavigationPages from "../Composents/NavigationPages";
import SectionAnnee from "../Composents/SectionAnnee";
import photo2037 from "../assets/photo2037.jpeg";

export default function P7() {
  return (
    <>
      <Header />
      <main>
        <SectionAnnee
  annee={2037}
  image={photo2037}
  alt="Un sommeil réparateur"
  auteur="Cilo L."
  titre="Un sommeil réparateur"
  disposition="photo-droite"
  texte={[
    "Un marché encadré permet désormais d'acheter ou de céder des heures de sommeil profond et réparateur. Ceux qui manquent de temps ou d'énergie y voient un moyen pratique de récupérer rapidement sans sacrifier leur rythme.",
    "D'autres choisissent au contraire de ",
  ]}

/>
      </main>
      <NavigationPages />
    </>
  );
}