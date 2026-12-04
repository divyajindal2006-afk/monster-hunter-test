import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useLocation } from "react-router-dom";

export interface VisitedPage {
  path: string;
  title: string;
}

const PAGE_TITLES: Record<string, string> = {
  "/": "Accueil",
  "/2026": "2026",
  "/2027": "2027",
  "/2028": "2028",
  "/2031": "2031",
  "/2035": "2035",
  "/2033": "2033",
  "/2037": "2037",
  "/2040": "2040",
  "/pjeu": "Labyrinthe",
  "/hautbas": "Casino",
};

function makePage(path: string): VisitedPage {
  return { path, title: PAGE_TITLES[path] ?? path };
}

interface VisitedPagesContextType {
  visited: VisitedPage[];
  clearHistory: () => void;
}

const VisitedPagesContext = createContext<VisitedPagesContextType | undefined>(undefined);

export function VisitedPagesProvider({ children }: { children: ReactNode }) {
  const location = useLocation();

  // La page courante est dans la liste dès le premier rendu
  const [visited, setVisited] = useState<VisitedPage[]>(() => [makePage(location.pathname)]);

  // À chaque changement de route, on ajoute la page si elle n'y est pas déjà
  useEffect(() => {
    const path = location.pathname;
    setVisited((prev) =>
      prev.some((p) => p.path === path) ? prev : [...prev, makePage(path)]
    );
  }, [location.pathname]);

  const clearHistory = () => setVisited([makePage(location.pathname)]);

  return (
    <VisitedPagesContext.Provider value={{ visited, clearHistory }}>
      {children}
    </VisitedPagesContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useVisitedPages() {
  const ctx = useContext(VisitedPagesContext);
  if (!ctx) throw new Error("useVisitedPages doit être utilisé dans VisitedPagesProvider");
  return ctx;
}