import { Link, useNavigate, useLocation } from "react-router-dom";
import { useVisitedPages } from "../context/VisitedPagesContext";
import type { ChangeEvent } from "react";
import "@fontsource/orbitron/700.css";
import "@fontsource/eb-garamond/400.css";

function Header() {
  const { visited } = useVisitedPages();
  const navigate = useNavigate();
  const location = useLocation();

  function handleChange(e: ChangeEvent<HTMLSelectElement>) {
    navigate(e.target.value);
  }

  return (
    <header
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        padding: "16px 24px",
        backgroundColor: "#0B162C",
        borderBottom: "1px solid #b8975a",
      }}
    >
      <Link to="/" style={{ textDecoration: "none" }}>
        <h1
          style={{
            margin: 0,
            fontFamily: "'Orbitron', sans-serif",
            fontWeight: 700,
            fontSize: "1.5rem",
            letterSpacing: "0.08em",
            color: "#eac431",
            cursor: "pointer",
          }}
        >
          Le musée du futur
        </h1>
      </Link>

      <div style={{ fontFamily: "'EB Garamond', Georgia, serif", fontSize: "1.1rem" }}>
        <label htmlFor="menu" style={{ marginRight: "8px", color: "#e9e4d8",fontFamily:'Orbitron' }}>
          Revenir en arrière :
        </label>
        <select
          id="menu"
          value={location.pathname}
          onChange={handleChange}
          style={{
            fontFamily: "Orbitron",
            fontSize: "1rem",
            padding: "4px 8px",
            color: "#f1f5f9",
            backgroundColor: "#101d38",
            border: "1px solid #b8975a",
            borderRadius: "4px",
          }}
        >
          {visited.map((page) => (
            <option key={page.path} value={page.path}>
              {page.title}
            </option>
          ))}
        </select>
      </div>
    </header>
  );
}

export default Header;