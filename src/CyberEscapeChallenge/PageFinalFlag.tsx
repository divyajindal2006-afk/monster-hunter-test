import { Link } from "react-router-dom";
import rickrollVideo from "../assets/rickroll.mp4";
import "./cyber.css";

export function PageFinalFlag() {
  return (
    <div className="cyber-wrapper">
      <div className="cyber-card">
        <div style={{ textAlign: "left" }}>
          <Link to="/" className="cyber-back">
            ← Retour à l'accueil
          </Link>
        </div>

        <h1 className="cyber-title">Bravo ! Récompense finale débloquée</h1>
        <p className="cyber-subtitle">
          Tu as trouvé le chemin <code>/final-flag</code> caché dans la porte d'entrée.
        </p>

        <video
          src={rickrollVideo}
          controls
          autoPlay
          playsInline
          className="cyber-video"
        >
          Votre navigateur ne supporte pas la lecture de vidéos MP4.
        </video>
      </div>
    </div>
  );
}

export default PageFinalFlag;