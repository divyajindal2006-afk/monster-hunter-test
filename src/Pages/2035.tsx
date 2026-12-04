




// P5.tsx
import Header from "./Header";
import NavigationPages from "../Composents/NavigationPages";
import SectionAnnee from "../Composents/SectionAnnee";
import photo2035 from "../assets/photo2035.jpeg";

export default function P5() {
  return (
    <>
      <Header />
      <main>
        <SectionAnnee
  annee={2035}
  image={photo2035}
  alt="Caillou volant"
  auteur="Yivida J."
  titre="Caillou volant"
  disposition="photo-droite"
  texte={[
    "Une brève information circule : un simple caillou a été observé en train de se déplacer sans cause mécanique ou humaine apparente. L'événement reste marginal dans le flux quotidien des actualités.",
    "La plupart des gens n'y prêtent guère attention, occupés par des sujets jugés plus concrets. L'incident est vite rangé au rang des curiosités sans conséquence.",
  ]}

/>
      </main>
      <NavigationPages />
    </>
  );
}