import { useNavigate } from "react-router-dom";
import porteImg from "../assets/porte.png";

export default function Porte() {
  const navigate = useNavigate();

  return (
    <div style={{ position: "relative", width: "100%", maxWidth: "1400px", margin: "0 auto" }}>
      <img
        src={porteImg}
        alt="Une porte fermée"
        style={{ display: "block", width: "100%", height: "auto" }}
      />

      {/* Bouton posé sur la poignée */}
      <button
        onClick={() => navigate("/2026")}
        aria-label="Ouvrir la porte"
        title="Ouvrir la porte"
        style={{
          position: "absolute",
          left: "46.8%",
          top: "38%",
          width: "4%",
          height: "7%",
          transform: "translate(-50%, -50%) rotate(22deg)",
          background: "transparent",
          border: "none",
          borderRadius: "6px",
          cursor: "pointer",
        }}
        onMouseEnter={(e) => (e.currentTarget.style.boxShadow = "0 0 12px 4px rgba(255,255,255,0.6)")}
        onMouseLeave={(e) => (e.currentTarget.style.boxShadow = "none")}
      />
    </div>
  );
}