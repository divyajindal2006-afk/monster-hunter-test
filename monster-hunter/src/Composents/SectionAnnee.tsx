import { useState } from "react";
import "@fontsource/orbitron/700.css";
import "@fontsource/eb-garamond/400.css";
import "@fontsource/eb-garamond/400-italic.css";
import "./SectionAnnee.css";

type Disposition = "photo-gauche" | "photo-droite" | "photo-haut" | "photo-bas";
type Orientation = "paysage" | "portrait";

interface SectionAnneeProps {
  annee: number | string;
  image: string;
  alt: string;
  auteur: string;
  titre: string; // nom de l'œuvre
  texte: string[]; // un élément = un paragraphe
  disposition: Disposition;
}

export default function SectionAnnee({
  annee,
  image,
  alt,
  auteur,
  titre,
  texte,
  disposition,
}: SectionAnneeProps) {
  const [orientation, setOrientation] = useState<Orientation>("paysage");

  return (
    <section className={`section-annee ${disposition} ${orientation}`}>
      <h2 className="section-annee__annee">{annee}</h2>

      <figure className="section-annee__cadre">
        <img
          className="section-annee__photo"
          src={image}
          alt={alt}
          onLoad={(e) => {
            const { naturalWidth, naturalHeight } = e.currentTarget;
            setOrientation(naturalHeight > naturalWidth ? "portrait" : "paysage");
          }}
        />
      </figure>

      <div className="section-annee__texte cartel" lang="fr">
        <p className="cartel__auteur">{auteur}</p>
        <h3 className="cartel__titre">{titre}</h3>
        <div className="cartel__corps">
          {texte.map((paragraphe, i) => (
            <p key={i}>{paragraphe}</p>
          ))}
        </div>
      </div>
    </section>
  );
}