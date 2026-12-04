import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./cyber.css";

export function PageCyber() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const navigate = useNavigate();

  const [userInput, setUserInput] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const comment = document.createComment(
      " FLAG{f6bc23780355dfcf245ca12ffeb37adc} Les Gostbusters et le frere caché de Jack The Ripper on y pense pas assez vous trouvez pas ?",
    );
    container.prepend(comment);

    return () => {
      comment.remove();
    };
  }, []);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = userInput
      .trim()
      .toLowerCase()
      .replace(/^flag\{|\}$/g, "");

    if (cleaned === "prenez_la_porte") {
      setErrorMsg("");
      navigate("/");
    } else {
      setErrorMsg(
        "Mauvais mot de passe. Vérifiez votre décodage et réessayez.",
      );
    }
  };

  return (
    <div ref={containerRef} className="cyber-wrapper">
      <div className="cyber-card">
        <Link to="/" className="cyber-back">
          ← Retour à l'accueil
        </Link>

        <h1 className="cyber-title">Cyber Escape Challenge</h1>
        <p className="cyber-subtitle">
          Trouvez les flags !!! (Bonne Inspection hihihihi)
        </p>

        <form onSubmit={handleSubmit} className="cyber-form">
          <label htmlFor="cyber-flag-input">Flag ou mot découvert :</label>
          <input
            id="cyber-flag-input"
            type="text"
            value={userInput}
            onChange={(e) => setUserInput(e.target.value)}
            className="cyber-input"
          />
          <button type="submit" className="cyber-button">
            Valider
          </button>
        </form>

        {errorMsg && <p className="cyber-error">{errorMsg}</p>}
      </div>
    </div>
  );
}

export default PageCyber;
