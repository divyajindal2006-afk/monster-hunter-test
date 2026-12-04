// P2.tsx
import Header from "./Header";
import NavigationPages from "../Composents/NavigationPages";
import SectionAnnee from "../Composents/SectionAnnee";
import photo2028 from "../assets/photo2028.jpeg";

export default function P3() {
  return (
    <>
      <Header />
      <main>
        <SectionAnnee
  annee={2028}
  image={photo2028}
  alt="La finale exceptionnelle"
  auteur="Enal S."
  titre="La finale exceptionnelle"
  disposition="photo-gauche"
  texte={[
    "Intégrée au programme des Jeux de 2028, la battle d'aura oppose deux participants dans un face-à-face sans contact physique. Le principe repose sur la projection d'une présence, d'une posture et d'une intensité perceptible par le public et le jury.",
    "Les arènes et les écrans captent ces duels silencieux où tout se joue dans l'impact visuel et psychologique. Les spectateurs applaudissent la maîtrise et le charisme comme une véritable performance sportive.",
  ]}

/>
      </main>
      <NavigationPages />
    </>
  );
}