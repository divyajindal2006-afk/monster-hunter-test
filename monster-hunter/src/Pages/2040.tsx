// P7.tsx
import Header from "./Header";
import NavigationPages from "../Composents/NavigationPages";
import SectionAnnee from "../Composents/SectionAnnee";
import photo2040 from "../assets/photo2040.jpeg";

export default function P8() {
  return (
    <>
      <Header />
      <main>
        <SectionAnnee
  annee={2040}
  image={photo2040}
  alt="Remplacement total"
  auteur="Nezo S."
  titre="Remplacement total"
  disposition="photo-gauche"
  texte={[
    "Après une longue période marquée par l'automatisation et les systèmes autonomes, un retour en arrière s'opère sur de nombreux postes. Des humains sont rappelés pour reprendre des missions jugées trop délicates ou trop imprévisibles pour l'IA.",
    "Cette réintégration est perçue comme un rééquilibrage nécessaire face aux limites des machines. Le contact humain et le jugement direct redeviennent la référence sur ces tâches clés.",
  ]}

/>
      </main>
      <NavigationPages />
    </>
  );
}