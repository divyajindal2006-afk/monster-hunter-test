import { Link, useLocation } from "react-router-dom";

export default function BoutonJeu() {
  const { pathname } = useLocation();

  return (
    <div style={{ display: "flex", justifyContent: "center", padding: "20px 24px 0" }}>
      <Link
        to="/PJeu"
        state={{ from: pathname }}
        style={{
          padding: "14px 28px",
          borderRadius: "10px",
          border: "2px solid #b8975a",
          background: "#eac431",
          color: "#0B162C",
          fontFamily: "Orbitron, sans-serif",
          fontWeight: 700,
          letterSpacing: "0.08em",
          textDecoration: "none",
        }}
      >
        ACCÉDER AU JEU
      </Link>
    </div>
  );
}