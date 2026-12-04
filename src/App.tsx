import "./App.css";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import { VisitedPagesProvider } from "./context/VisitedPagesContext";
import PremierePage from "./Pages/PremierePage";
import P1 from "./Pages/2026";
import P2 from "./Pages/2027";
import PJeu from "./Pages/PJeu";
import P3 from "./Pages/2028";
import P4 from "./Pages/2031";
import P5 from "./Pages/2035";
import P6 from "./Pages/2033";
import P7 from "./Pages/2037";
import P8 from "./Pages/2040";
import SymbolTrail from "./Composents/SymbolTrail";
import PageCyber from "./CyberEscapeChallenge/PageCyber";
import PageFinalFlag from "./CyberEscapeChallenge/PageFinalFlag";
import HautBas from "./Pages/HautBas";

const SYMBOLS = ["福", "ㅊ", "力", "قوة", "☾", "✿", "§", "∞"];
const COLORS = ["#e0e79a", "#e0e79a", "#e0e79a", "#e0e79a"];
const SIZE: [number, number] = [10, 30];

function App() {
  return (
    <Router>
      <SymbolTrail
        symbols={SYMBOLS}
        colors={COLORS}
        spacing={10}
        lifetime={1500}
        size={SIZE}
        maxCount={70}
      />
      <VisitedPagesProvider>
        <Routes>
          <Route path="/" element={<PremierePage />} />
          <Route path="/pjeu" element={<PJeu />} />
          <Route path="/2026" element={<P1 />} />
          <Route path="/2027" element={<P2 />} />
          <Route path="/2028" element={<P3 />} />
          <Route path="/2031" element={<P4 />} />
          <Route path="/2035" element={<P5 />} />
          <Route path="/2033" element={<P6 />} />
          <Route path="/2037" element={<P7 />} />
          <Route path="/2040" element={<P8 />} />
          <Route path="/hautbas" element={<HautBas />} />
          <Route path="/cyber" element={<PageCyber />} />
          <Route path="/final-flag" element={<PageFinalFlag />} />
        </Routes>
      </VisitedPagesProvider>
    </Router>
  );
}

export default App;
