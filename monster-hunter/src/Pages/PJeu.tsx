import { useEffect, useRef, useState } from "react";
import astronautSpritesheet from "../assets/perso.png";
import backgroundMusic from "../assets/musicSpace.mp3";
import mapTmxRaw from "../assets/Map.tmx?raw";
import { useLocation } from "react-router-dom";
import "@fontsource/orbitron/700.css";
import Header from "./Header";
import NavigationPages from "../Composents/NavigationPages";

type Direction = "down" | "left" | "right" | "up";
type GameStatus = "menu" | "playing" | "dead" | "won";

type SessionRunEntry = {
  id: number;
  score: number;
  timeSeconds: number;
  doorsOpened: number;
};

type CollisionRect = {
  x: number;
  y: number;
  width: number;
  height: number;
};

type DoorZone = {
  id: string;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  isOpen: boolean;
  alreadyOpened: boolean;
};

type DoorEffectType =
  | "win_earth"
  | "kill"
  | "invert_controls"
  | "flip_top_bottom"
  | "flip_left_right"
  | "teleport"
  | "lose_points"
  | "bonus_points"
  | "upside_down_player"
  | "moonwalk"
  | "speed_boost"
  | "slow_motion"
  | "screen_shake"
  | "none";

type DoorOutcome = {
  effect: DoorEffectType;
  label: string;
  pointDelta?: number;
};

type TilesetInfo = {
  firstGid: number;
  tileWidth: number;
  tileHeight: number;
  columns: number;
  imageSrc: string;
  image?: HTMLImageElement;
};

type TileLayerData = {
  name: string;
  width: number;
  height: number;
  gids: number[];
};

const DIRECTION_ROW_INDEX: Record<Direction, number> = {
  down: 0,
  left: 1,
  right: 2,
  up: 3,
};

const BASE_VOLUME = 0.25;
const BASE_PLAYBACK_RATE = 1.0;
const BASE_SPEED = 180;

const DOOR_EFFECT_POOL: DoorOutcome[] = [
  ...Array.from({ length: 3 }, () => ({
    effect: "win_earth" as const,
    pointDelta: 5,
    label: "Portail trouve : retour sur Terre (+5 pts)",
  })),
  {
    effect: "kill",
    label: "Porte piegee : tu es mort",
  },
  ...Array.from({ length: 4 }, () => ({
    effect: "invert_controls" as const,
    label: "Controles inverses (gauche <-> droite)",
  })),
  ...Array.from({ length: 2 }, () => ({
    effect: "flip_top_bottom" as const,
    label: "Ecran inverse (haut <-> bas)",
  })),
  ...Array.from({ length: 2 }, () => ({
    effect: "flip_left_right" as const,
    label: "Ecran inverse (droite <-> gauche)",
  })),
  ...Array.from({ length: 4 }, () => ({
    effect: "teleport" as const,
    label: "Teleportation",
  })),
  ...Array.from({ length: 3 }, () => ({
    effect: "lose_points" as const,
    pointDelta: -1,
    label: "-1 point",
  })),
  ...Array.from({ length: 2 }, () => ({
    effect: "lose_points" as const,
    pointDelta: -2,
    label: "-2 points",
  })),
  {
    effect: "lose_points",
    pointDelta: -3,
    label: "-3 points",
  },
  ...Array.from({ length: 3 }, () => ({
    effect: "bonus_points" as const,
    pointDelta: 2,
    label: "+2 points bonus",
  })),
  ...Array.from({ length: 3 }, () => ({
    effect: "upside_down_player" as const,
    label: "Personnage retourne",
  })),
  ...Array.from({ length: 3 }, () => ({
    effect: "moonwalk" as const,
    label: "Moonwalk",
  })),
  ...Array.from({ length: 3 }, () => ({
    effect: "speed_boost" as const,
    label: "Mode turbo (vitesse x1.5)",
  })),
  ...Array.from({ length: 3 }, () => ({
    effect: "slow_motion" as const,
    label: "Gravite lourde (vitesse x0.6)",
  })),
  ...Array.from({ length: 3 }, () => ({
    effect: "screen_shake" as const,
    label: "Secousse de la station",
  })),
  ...Array.from({ length: 4 }, () => ({
    effect: "none" as const,
    label: "Porte sans action",
  })),
];

function drawRandomDoorOutcome(remainingDoorsAfterOpen: number, totalDoors: number): DoorOutcome {
  if (remainingDoorsAfterOpen <= 0) {
    return {
      effect: "win_earth",
      pointDelta: 5,
      label: "Portail trouve : retour sur Terre (+5 pts)",
    };
  }

  const openedRatio = totalDoors > 0 ? (totalDoors - remainingDoorsAfterOpen) / totalDoors : 0;
  const allowWin = remainingDoorsAfterOpen <= 2 || openedRatio >= 0.4;

  const eligiblePool = DOOR_EFFECT_POOL.filter((item) =>
    item.effect === "win_earth" ? allowWin : true
  );

  const index = Math.floor(Math.random() * eligiblePool.length);
  return eligiblePool[index];
}

function formatTimer(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

const FALLBACK_DOORS: Array<{ id: string; x: number; y: number; w: number; h: number }> = [
  { id: "80", x: 160, y: 160, w: 32, h: 31 },
  { id: "81", x: 128, y: 479.375, w: 33.3125, h: 32 },
  { id: "82", x: 191.739, y: 671.174, w: 33.6087, h: 33.7391 },
  { id: "83", x: 95, y: 831.818, w: 34.0909, h: 32.4545 },
  { id: "84", x: 574, y: 832.273, w: 35.1818, h: 32.3636 },
  { id: "86", x: 543.75, y: 704.375, w: 33.625, h: 32.875 },
  { id: "88", x: 351.636, y: 736.364, w: 34.3636, h: 31.4545 },
  { id: "89", x: 413.091, y: 542.727, w: 41.2727, h: 33.6364 },
  { id: "90", x: 350.625, y: 416.25, w: 34.5, h: 31 },
  { id: "91", x: 383.455, y: 224.545, w: 34, h: 33.2727 },
  { id: "92", x: 601.375, y: 126.25, w: 43.25, h: 35 },
  { id: "93", x: 637.375, y: 383.75, w: 37.125, h: 33.375 },
  { id: "94", x: 542.727, y: 702.909, w: 34.5455, h: 34.3636 },
  { id: "95", x: 573.545, y: 831.182, w: 37.8182, h: 33.9091 },
  { id: "96", x: 798, y: 383.5, w: 40.25, h: 33 },
  { id: "97", x: 831.818, y: 574.364, w: 35.6364, h: 32.7273 },
  { id: "98", x: 895.25, y: 669.875, w: 34.75, h: 35.375 },
  { id: "99", x: 991.375, y: 830, w: 34.875, h: 35.625 },
  { id: "100", x: 895.875, y: 224.25, w: 33.625, h: 32.5 },
  { id: "101", x: 958.125, y: 64.125, w: 37.875, h: 31.125 },
  { id: "102", x: 1085.45, y: 159.455, w: 36, h: 33.8182 },
  { id: "104", x: 1020.55, y: 382.182, w: 42, h: 37.8182 },
  { id: "105", x: 1116.88, y: 576.125, w: 37.5, h: 33.375 },
  { id: "107", x: 1213.45, y: 704.364, w: 36.5455, h: 32.5455 },
  { id: "108", x: 1245.88, y: 416.5, w: 37.25, h: 32.375 },
  { id: "109", x: 1273, y: 192, w: 41, h: 31.5 },
  { id: "110", x: 1338.5, y: 352.5, w: 38, h: 31.5 },
  { id: "111", x: 1438.25, y: 128.25, w: 36.75, h: 31.375 },
  { id: "112", x: 1471.63, y: 448.625, w: 35.375, h: 30.75 },
  { id: "113", x: 1407, y: 607.375, w: 35.5, h: 32.625 },
  { id: "114", x: 1470.75, y: 800.5, w: 38.75, h: 33.75 },
];

const assetImagesMap = import.meta.glob("../assets/**/*.{png,jpg,jpeg,webp}", {
  eager: true,
  import: "default",
}) as Record<string, string>;

const externalTilesetDocsMap = import.meta.glob("../assets/**/*.{xml,tsx}", {
  eager: true,
  query: "?raw",
  import: "default",
}) as Record<string, string>;

function resolveTilesetImageSrc(sourceAttr: string): string {
  const cleanFileName = (sourceAttr.split("/").pop()?.split("\\").pop() ?? "").toLowerCase();
  if (cleanFileName) {
    for (const [path, url] of Object.entries(assetImagesMap)) {
      const assetName = (path.split("/").pop() ?? "").toLowerCase();
      if (assetName === cleanFileName) {
        return url;
      }
    }
  }

  if (!sourceAttr) return "";
  if (sourceAttr.startsWith("http") || sourceAttr.startsWith("/") || sourceAttr.startsWith("data:")) {
    return sourceAttr;
  }

  try {
    return new URL(`../assets/${cleanFileName}`, import.meta.url).href;
  } catch {
    return sourceAttr;
  }
}

function findExternalTilesetXml(sourceAttr: string): string | null {
  const rawBaseName = sourceAttr.split("/").pop()?.split("\\").pop() ?? "";
  const cleanName = rawBaseName.toLowerCase();
  const cleanNameSwapExt = cleanName.endsWith(".tsx")
    ? cleanName.replace(/\.tsx$/i, ".xml")
    : cleanName.replace(/\.xml$/i, ".tsx");
  if (!cleanName) return null;

  for (const [path, rawContent] of Object.entries(externalTilesetDocsMap)) {
    const fileName = (path.split("/").pop() ?? "").toLowerCase();
    if (fileName === cleanName || fileName === cleanNameSwapExt) {
      return rawContent;
    }
  }
  return null;
}

function getObjectBounds(objEl: Element): CollisionRect | null {
  const baseX = Number(objEl.getAttribute("x") ?? 0);
  const baseY = Number(objEl.getAttribute("y") ?? 0);
  const attrW = Number(objEl.getAttribute("width") ?? 0);
  const attrH = Number(objEl.getAttribute("height") ?? 0);

  if (attrW > 0 && attrH > 0) {
    return { x: baseX, y: baseY, width: attrW, height: attrH };
  }

  const polyEl = objEl.querySelector("polygon, polyline");
  const pointsAttr = polyEl?.getAttribute("points")?.trim();
  if (!pointsAttr) {
    return { x: baseX, y: baseY, width: 32, height: 32 };
  }

  const coords = pointsAttr
    .split(/\s+/)
    .map((pair) => pair.split(",").map(Number))
    .filter(([px, py]) => Number.isFinite(px) && Number.isFinite(py));

  if (coords.length === 0) {
    return { x: baseX, y: baseY, width: 32, height: 32 };
  }

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const [px, py] of coords) {
    const absX = baseX + px;
    const absY = baseY + py;
    if (absX < minX) minX = absX;
    if (absY < minY) minY = absY;
    if (absX > maxX) maxX = absX;
    if (absY > maxY) maxY = absY;
  }

  return {
    x: minX,
    y: minY,
    width: Math.max(16, maxX - minX),
    height: Math.max(16, maxY - minY),
  };
}

function parseCsvGids(rawText: string): number[] {
  return rawText
    .replace(/\s+/g, "")
    .split(",")
    .filter((token) => token.length > 0)
    .map((token) => Number(token) || 0);
}

function parseUncompressedBase64Gids(rawBase64: string): number[] {
  const cleanBase64 = rawBase64.replace(/\s+/g, "");
  const binaryString = atob(cleanBase64);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }

  const view = new DataView(bytes.buffer);
  const gids: number[] = [];
  for (let offset = 0; offset + 3 < view.byteLength; offset += 4) {
    gids.push(view.getUint32(offset, true));
  }
  return gids;
}

function parseTmxMap(xmlString: string): {
  rects: CollisionRect[];
  doors: DoorZone[];
  tilesets: TilesetInfo[];
  layers: TileLayerData[];
  worldWidth: number;
  worldHeight: number;
  tileSize: number;
} {
  const normalizedXml = xmlString.replace(/\r\n/g, "\n");
  const parser = new DOMParser();
  const doc = parser.parseFromString(normalizedXml, "application/xml");

  const mapEl = doc.querySelector("map");
  const cols = Number(mapEl?.getAttribute("width") ?? 50);
  const rows = Number(mapEl?.getAttribute("height") ?? 30);
  const tileSize = Number(mapEl?.getAttribute("tilewidth") ?? 32);

  const worldWidth = Math.max(800, cols * tileSize);
  const worldHeight = Math.max(500, rows * tileSize);

  const tilesets: TilesetInfo[] = [];
  doc.querySelectorAll("tileset").forEach((tsEl) => {
    const firstGid = Number(tsEl.getAttribute("firstgid") ?? 1);
    const tsSource = tsEl.getAttribute("source") ?? "";

    let resolvedTsEl: Element = tsEl;
    if (tsSource) {
      const extXml = findExternalTilesetXml(tsSource);
      if (extXml) {
        const extDoc = parser.parseFromString(extXml, "application/xml");
        const externalRoot = extDoc.querySelector("tileset");
        if (externalRoot) {
          resolvedTsEl = externalRoot;
        }
      }
    }

    const tileWidth = Number(resolvedTsEl.getAttribute("tilewidth") ?? tileSize);
    const tileHeight = Number(resolvedTsEl.getAttribute("tileheight") ?? tileSize);
    const columns = Number(resolvedTsEl.getAttribute("columns") ?? 1);
    const imgSource = resolvedTsEl.querySelector("image")?.getAttribute("source") ?? "";
    const imageSrc = resolveTilesetImageSrc(imgSource);

    tilesets.push({
      firstGid,
      tileWidth,
      tileHeight,
      columns,
      imageSrc,
    });
  });
  tilesets.sort((a, b) => b.firstGid - a.firstGid);

  const layers: TileLayerData[] = [];
  doc.querySelectorAll("layer").forEach((layerEl) => {
    const name = layerEl.getAttribute("name") ?? "layer";
    const width = Number(layerEl.getAttribute("width") ?? cols);
    const height = Number(layerEl.getAttribute("height") ?? rows);
    const dataEl = layerEl.querySelector("data");
    const encoding = dataEl?.getAttribute("encoding");
    const compression = dataEl?.getAttribute("compression");
    const rawContent = dataEl?.textContent ?? "";

    if (!encoding || encoding === "csv") {
      layers.push({ name, width, height, gids: parseCsvGids(rawContent) });
      return;
    }

    if (encoding === "base64" && !compression) {
      try {
        layers.push({ name, width, height, gids: parseUncompressedBase64Gids(rawContent) });
      } catch {
        // Ignore si le decodage echoue
      }
    }
  });

  const rects: CollisionRect[] = [];
  const doors: DoorZone[] = [];

  doc.querySelectorAll("objectgroup").forEach((groupEl) => {
    const gName = (groupEl.getAttribute("name") || "").trim().toLowerCase();
    const gType = (groupEl.getAttribute("type") || groupEl.getAttribute("class") || "")
      .trim()
      .toLowerCase();

    const isCollisionGroup =
      gName === "collisions" || gName === "collision" || gType === "collisions" || gType === "collision";
    const isDoorGroup =
      gName === "portes" || gName === "porte" || gName === "doors" || gName === "door";

    groupEl.querySelectorAll("object").forEach((objEl, idx) => {
      const bounds = getObjectBounds(objEl);
      if (!bounds) return;

      const oType = (objEl.getAttribute("type") || objEl.getAttribute("class") || "")
        .trim()
        .toLowerCase();

      if (isCollisionGroup || oType === "collisions" || oType === "collision") {
        rects.push(bounds);
      } else if (
        isDoorGroup ||
        oType === "portes" ||
        oType === "porte" ||
        oType === "doors" ||
        oType === "door"
      ) {
        const objId = objEl.getAttribute("id") ?? `${idx + 1}`;
        doors.push({
          id: `door-${objId}-${idx}`,
          name: objEl.getAttribute("name")?.trim() || `Porte #${objId}`,
          x: bounds.x,
          y: bounds.y,
          width: bounds.width,
          height: bounds.height,
          isOpen: false,
          alreadyOpened: false,
        });
      }
    });
  });

  if (doors.length === 0) {
    FALLBACK_DOORS.forEach((d, idx) => {
      doors.push({
        id: `fallback-${d.id}-${idx}`,
        name: `Porte #${d.id}`,
        x: d.x,
        y: d.y,
        width: d.w,
        height: d.h,
        isOpen: false,
        alreadyOpened: false,
      });
    });
  }

  const dedupedDoors: DoorZone[] = [];
  for (const candidate of doors) {
    const cCenterX = candidate.x + candidate.width / 2;
    const cCenterY = candidate.y + candidate.height / 2;

    const existing = dedupedDoors.find((existingDoor) => {
      const eCenterX = existingDoor.x + existingDoor.width / 2;
      const eCenterY = existingDoor.y + existingDoor.height / 2;
      return Math.hypot(cCenterX - eCenterX, cCenterY - eCenterY) < 16;
    });

    if (!existing) {
      dedupedDoors.push(candidate);
    }
  }

  return {
    rects,
    doors: dedupedDoors,
    tilesets,
    layers,
    worldWidth,
    worldHeight,
    tileSize,
  };
}

export function GamePage() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const startOrResetGameRef = useRef<(() => void) | null>(null);
  const scoreRef = useRef(0);
  const elapsedSecondsRef = useRef(0);
  const openDoorsRef = useRef(0);
  const runCounterRef = useRef(0);
  const location = useLocation();
  const pageDeDepart = (location.state as { from?: string } | null)?.from ?? "/";

  const [gameStatus, setGameStatus] = useState<GameStatus>("menu");
  const [isMuted, setIsMuted] = useState(false);
  const [score, setScore] = useState(0);
  const [sessionRuns, setSessionRuns] = useState<SessionRunEntry[]>([]);
  const [openDoorsCount, setOpenDoorsCount] = useState(0);
  const [remainingDoorsCount, setRemainingDoorsCount] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [lastEventText, setLastEventText] = useState<string | null>(null);

  scoreRef.current = score;
  elapsedSecondsRef.current = elapsedSeconds;
  openDoorsRef.current = openDoorsCount;

  const bestRun = sessionRuns[0] ?? null;

  useEffect(() => {
    const audio = new Audio(backgroundMusic);
    audio.loop = true;
    audio.volume = BASE_VOLUME;
    audio.playbackRate = BASE_PLAYBACK_RATE;
    audioRef.current = audio;

    return () => {
      audio.pause();
      audioRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!audioRef.current) return;
    audioRef.current.muted = isMuted;
  }, [isMuted]);

  useEffect(() => {
    if (gameStatus !== "playing") return;

    const intervalId = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [gameStatus]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const {
      rects: collisionRects,
      doors,
      tilesets,
      layers,
      worldWidth,
      worldHeight,
      tileSize,
    } = parseTmxMap(mapTmxRaw);

    const syncDoorCounters = () => {
      const opened = doors.filter((d) => d.alreadyOpened).length;
      const remaining = Math.max(0, doors.length - opened);
      setOpenDoorsCount(opened);
      setRemainingDoorsCount(remaining);
      return { opened, remaining, total: doors.length };
    };

    syncDoorCounters();

    for (const ts of tilesets) {
      if (!ts.imageSrc) continue;
      const img = new Image();
      img.src = ts.imageSrc;
      img.onload = () => {
        ts.image = img;
      };
    }

    const findTilesetForGid = (rawGid: number): { ts: TilesetInfo; localId: number } | null => {
      const gid = rawGid & 0x1fffffff;
      if (gid === 0) return null;

      for (const ts of tilesets) {
        if (gid >= ts.firstGid) {
          return { ts, localId: gid - ts.firstGid };
        }
      }
      return null;
    };

    const rawSpriteImg = new Image();
    rawSpriteImg.src = astronautSpritesheet;

    let processedSpriteCanvas: HTMLCanvasElement | null = null;
    let frameWidth = 32;
    let frameHeight = 32;
    const cols = 9;
    const rows = 4;

    rawSpriteImg.onload = () => {
      const tempCanvas = document.createElement("canvas");
      tempCanvas.width = rawSpriteImg.naturalWidth;
      tempCanvas.height = rawSpriteImg.naturalHeight;
      const tempCtx = tempCanvas.getContext("2d");
      if (!tempCtx) return;

      frameWidth = tempCanvas.width / cols;
      frameHeight = tempCanvas.height / rows;

      tempCtx.drawImage(rawSpriteImg, 0, 0);
      const imgData = tempCtx.getImageData(0, 0, tempCanvas.width, tempCanvas.height);
      const data = imgData.data;

      for (let i = 0; i < data.length; i += 4) {
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];

        const isViolet = r > 170 && b > 170 && g < 100;
        if (isViolet) {
          data[i + 3] = 0;
        } else if (data[i + 3] > 0) {
          data[i + 3] = 255;
        }
      }

      tempCtx.putImageData(imgData, 0, 0);
      processedSpriteCanvas = tempCanvas;
    };

    const ANIMATION_SPEED = 0.12;
    const ZOOM = 1.75;
    const RENDER_SIZE = 44;
    const SHOW_COLLISION_DEBUG = false;

    let direction: Direction = "down";
    let frameIndex = 0;
    let animationTimer = 0;
    let currentStatus: GameStatus = "menu";

    let invertControlsActive = false;
    let flipTopBottomActive = false;
    let flipLeftRightActive = false;
    let upsideDownPlayerActive = false;
    let moonwalkActive = false;
    let speedMultiplier = 1.0;
    let shakeTimer = 0;

    const player = {
      x: 1.5 * tileSize,
      y: 1.5 * tileSize,
      size: 24,
      speed: BASE_SPEED,
    };

    const keys = new Set<string>();

    const rectsOverlap = (
      ax: number,
      ay: number,
      aw: number,
      ah: number,
      bx: number,
      by: number,
      bw: number,
      bh: number
    ) => ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;

    const hitsCollision = (x: number, y: number, size: number) => {
      if (x < 0 || y < 0 || x + size > worldWidth || y + size > worldHeight) {
        return true;
      }

      for (const rect of collisionRects) {
        if (rectsOverlap(x, y, size, size, rect.x, rect.y, rect.width, rect.height)) {
          return true;
        }
      }

      for (const door of doors) {
        if (door.isOpen) continue;
        if (rectsOverlap(x, y, size, size, door.x, door.y, door.width, door.height)) {
          return true;
        }
      }

      return false;
    };

    const findNearbyDoor = (): DoorZone | null => {
      const margin = 28;
      let closestUnopened: DoorZone | null = null;
      let bestUnopenedDist = Infinity;
      let closestAny: DoorZone | null = null;
      let bestAnyDist = Infinity;

      const playerCenterX = player.x + player.size / 2;
      const playerCenterY = player.y + player.size / 2;

      for (const door of doors) {
        const near = rectsOverlap(
          player.x - margin,
          player.y - margin,
          player.size + margin * 2,
          player.size + margin * 2,
          door.x,
          door.y,
          door.width,
          door.height
        );

        if (!near) continue;
        const cx = door.x + door.width / 2;
        const cy = door.y + door.height / 2;
        const dist = Math.hypot(cx - playerCenterX, cy - playerCenterY);

        if (dist < bestAnyDist) {
          bestAnyDist = dist;
          closestAny = door;
        }

        if (!door.alreadyOpened && dist < bestUnopenedDist) {
          bestUnopenedDist = dist;
          closestUnopened = door;
        }
      }

      return closestUnopened ?? closestAny;
    };

    const teleportPlayerRandomly = () => {
      for (let attempt = 0; attempt < 80; attempt++) {
        const maxX = Math.max(0, worldWidth - player.size);
        const maxY = Math.max(0, worldHeight - player.size);
        const candidateX = Math.random() * maxX;
        const candidateY = Math.random() * maxY;
        if (!hitsCollision(candidateX, candidateY, player.size)) {
          player.x = candidateX;
          player.y = candidateY;
          return;
        }
      }
    };

    const resetAllDoorEffects = () => {
      invertControlsActive = false;
      flipTopBottomActive = false;
      flipLeftRightActive = false;
      upsideDownPlayerActive = false;
      moonwalkActive = false;
      speedMultiplier = 1.0;
      shakeTimer = 0;

      if (audioRef.current) {
        audioRef.current.volume = BASE_VOLUME;
        audioRef.current.playbackRate = BASE_PLAYBACK_RATE;
      }
    };

    const triggerDeath = () => {
      currentStatus = "dead";
      keys.clear();
      resetAllDoorEffects();
      setGameStatus("dead");
      setLastEventText("Porte piegee : tu es mort.");
    };

    const triggerWin = (bonus = 5, doorsOpenedNow = openDoorsRef.current) => {
      currentStatus = "won";
      keys.clear();
      resetAllDoorEffects();

      const finalScore = scoreRef.current + bonus;
      const finalTime = elapsedSecondsRef.current;

      setScore(finalScore);

      runCounterRef.current += 1;
      const newEntry: SessionRunEntry = {
        id: runCounterRef.current,
        score: finalScore,
        timeSeconds: finalTime,
        doorsOpened: doorsOpenedNow,
      };

      setSessionRuns((prev) =>
        [...prev, newEntry]
          .sort((a, b) => {
            if (b.score !== a.score) return b.score - a.score;
            return a.timeSeconds - b.timeSeconds;
          })
          .slice(0, 5)
      );

      setGameStatus("won");
      setLastEventText("Bravo t'as finis tu es de retour sur terre");
    };

    const openDoorOnceAndTriggerEffect = (door: DoorZone) => {
      if (currentStatus !== "playing") return;

      if (door.alreadyOpened) {
        setLastEventText("Porte deja ouverte");
        return;
      }

      door.isOpen = true;
      door.alreadyOpened = true;
      const { opened, remaining, total } = syncDoorCounters();

      resetAllDoorEffects();
      const outcome = drawRandomDoorOutcome(remaining, total);

      if (outcome.effect === "kill" && remaining > 0) {
        triggerDeath();
        return;
      }

      if (outcome.effect === "win_earth" || remaining === 0) {
        triggerWin(outcome.pointDelta ?? 5, opened);
        return;
      }

      setScore((prev) => prev + 1);

      switch (outcome.effect) {
        case "invert_controls":
          invertControlsActive = true;
          break;
        case "flip_top_bottom":
          flipTopBottomActive = true;
          break;
        case "flip_left_right":
          flipLeftRightActive = true;
          break;
        case "teleport":
          teleportPlayerRandomly();
          break;
        case "lose_points":
          setScore((prev) => prev + (outcome.pointDelta ?? -1));
          break;
        case "bonus_points":
          setScore((prev) => prev + (outcome.pointDelta ?? 2));
          break;
        case "upside_down_player":
          upsideDownPlayerActive = true;
          break;
        case "moonwalk":
          moonwalkActive = true;
          break;
        case "speed_boost":
          speedMultiplier = 1.5;
          break;
        case "slow_motion":
          speedMultiplier = 0.6;
          break;
        case "screen_shake":
          shakeTimer = 0.65;
          break;
        case "none":
          break;
      }

      setLastEventText(`Porte ouverte -> +1 pt • ${outcome.label}`);
    };

    startOrResetGameRef.current = () => {
      for (const door of doors) {
        door.isOpen = false;
        door.alreadyOpened = false;
      }

      player.x = 1.5 * tileSize;
      player.y = 1.5 * tileSize;
      direction = "down";
      frameIndex = 0;
      animationTimer = 0;
      keys.clear();
      resetAllDoorEffects();

      if (audioRef.current && audioRef.current.paused) {
        audioRef.current.play().catch(() => {});
      }

      currentStatus = "playing";
      setGameStatus("playing");
      setScore(0);
      setElapsedSeconds(0);
      setLastEventText(null);
      syncDoorCounters();
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(e.key)) {
        e.preventDefault();
      }

      if (currentStatus !== "playing") return;

      if (audioRef.current && audioRef.current.paused) {
        audioRef.current.play().catch(() => {});
      }

      const key = e.key.toLowerCase();
      keys.add(key);

      if (key === "e") {
        const nearbyDoor = findNearbyDoor();
        if (nearbyDoor) {
          openDoorOnceAndTriggerEffect(nearbyDoor);
        } else {
          setLastEventText("Aucune porte a proximite (appuie sur E pres d'une porte)");
        }
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      keys.delete(e.key.toLowerCase());
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);

    const getRowForDirection = (dir: Direction): number => {
      return DIRECTION_ROW_INDEX[dir];
    };

    let lastTime = performance.now();
    let rafId = 0;

    const loop = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      if (shakeTimer > 0) {
        shakeTimer = Math.max(0, shakeTimer - dt);
      }

      let dx = 0;
      let dy = 0;

      if (currentStatus === "playing") {
        if (keys.has("arrowleft") || keys.has("q") || keys.has("a")) dx -= 1;
        if (keys.has("arrowright") || keys.has("d")) dx += 1;
        if (keys.has("arrowup") || keys.has("z") || keys.has("w")) dy -= 1;
        if (keys.has("arrowdown") || keys.has("s")) dy += 1;
      }

      if (invertControlsActive) {
        dx = -dx;
      }

      const isMoving = dx !== 0 || dy !== 0;

      if (isMoving) {
        if (!moonwalkActive) {
          if (Math.abs(dx) >= Math.abs(dy)) {
            direction = dx < 0 ? "left" : "right";
          } else {
            direction = dy < 0 ? "up" : "down";
          }
        }

        const len = Math.hypot(dx, dy);
        const currentSpeed = player.speed * speedMultiplier;
        const stepX = (dx / len) * currentSpeed * dt;
        const stepY = (dy / len) * currentSpeed * dt;

        if (!hitsCollision(player.x + stepX, player.y, player.size)) {
          player.x += stepX;
        }
        if (!hitsCollision(player.x, player.y + stepY, player.size)) {
          player.y += stepY;
        }

        animationTimer += dt;
        if (animationTimer >= ANIMATION_SPEED) {
          animationTimer = 0;
          frameIndex = moonwalkActive
            ? (frameIndex - 1 + cols) % cols
            : (frameIndex + 1) % cols;
        }
      } else {
        frameIndex = 0;
        animationTimer = 0;
      }

      const viewWidth = canvas.width / ZOOM;
      const viewHeight = canvas.height / ZOOM;
      const maxCamX = Math.max(0, worldWidth - viewWidth);
      const maxCamY = Math.max(0, worldHeight - viewHeight);
      const camX = Math.max(0, Math.min(maxCamX, player.x + player.size / 2 - viewWidth / 2));
      const camY = Math.max(0, Math.min(maxCamY, player.y + player.size / 2 - viewHeight / 2));

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      ctx.save();
      const shakeOffsetX = shakeTimer > 0 ? (Math.random() - 0.5) * 10 : 0;
      const shakeOffsetY = shakeTimer > 0 ? (Math.random() - 0.5) * 10 : 0;

      const scaleX = flipLeftRightActive ? -ZOOM : ZOOM;
      const scaleY = flipTopBottomActive ? -ZOOM : ZOOM;
      const translateX = (flipLeftRightActive ? canvas.width : 0) + shakeOffsetX;
      const translateY = (flipTopBottomActive ? canvas.height : 0) + shakeOffsetY;
      ctx.translate(translateX, translateY);
      ctx.scale(scaleX, scaleY);
      ctx.imageSmoothingEnabled = false;

      for (const layer of layers) {
        if (layer.name.toLowerCase() === "collisions") continue;

        for (let row = 0; row < layer.height; row++) {
          for (let col = 0; col < layer.width; col++) {
            const rawGid = layer.gids[row * layer.width + col] ?? 0;
            const found = findTilesetForGid(rawGid);
            if (!found) continue;

            const tilesetImage = found.ts.image;
            if (!tilesetImage) continue;

            const { ts, localId } = found;
            const safeCols = Math.max(1, ts.columns);
            const sx = (localId % safeCols) * ts.tileWidth;
            const sy = Math.floor(localId / safeCols) * ts.tileHeight;

            const dxWorld = col * tileSize - camX;
            const dyWorld = row * tileSize - camY + (tileSize - ts.tileHeight);

            ctx.drawImage(
              tilesetImage,
              sx,
              sy,
              ts.tileWidth,
              ts.tileHeight,
              dxWorld,
              dyWorld,
              ts.tileWidth,
              ts.tileHeight
            );
          }
        }
      }

      for (const door of doors) {
        const dx = door.x - camX;
        const dy = door.y - camY;
        const cx = dx + door.width / 2;
        const cy = dy + door.height / 2;

        ctx.strokeStyle = door.isOpen ? "rgba(74, 222, 128, 0.35)" : "rgba(248, 113, 113, 0.45)";
        ctx.lineWidth = 1;
        ctx.strokeRect(dx + 1, dy + 1, Math.max(0, door.width - 2), Math.max(0, door.height - 2));

        ctx.fillStyle = door.isOpen ? "rgba(74, 222, 128, 0.65)" : "rgba(248, 113, 113, 0.75)";
        ctx.beginPath();
        ctx.arc(cx, cy, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }

      if (SHOW_COLLISION_DEBUG) {
        for (const rect of collisionRects) {
          ctx.fillStyle = "rgba(239, 68, 68, 0.25)";
          ctx.fillRect(rect.x - camX, rect.y - camY, rect.width, rect.height);

          ctx.strokeStyle = "rgba(248, 113, 113, 0.85)";
          ctx.lineWidth = 1;
          ctx.strokeRect(rect.x - camX, rect.y - camY, rect.width, rect.height);
        }
      }

      const drawX = player.x - (RENDER_SIZE - player.size) / 2 - camX;
      const drawY = player.y - (RENDER_SIZE - player.size) / 2 - camY;

      if (processedSpriteCanvas) {
        const rowOnSpritesheet = getRowForDirection(direction);

        ctx.save();
        if (upsideDownPlayerActive) {
          ctx.translate(drawX + RENDER_SIZE / 2, drawY + RENDER_SIZE / 2);
          ctx.rotate(Math.PI);
          ctx.drawImage(
            processedSpriteCanvas,
            frameIndex * frameWidth,
            rowOnSpritesheet * frameHeight,
            frameWidth,
            frameHeight,
            -RENDER_SIZE / 2,
            -RENDER_SIZE / 2,
            RENDER_SIZE,
            RENDER_SIZE
          );
        } else {
          ctx.drawImage(
            processedSpriteCanvas,
            frameIndex * frameWidth,
            rowOnSpritesheet * frameHeight,
            frameWidth,
            frameHeight,
            drawX,
            drawY,
            RENDER_SIZE,
            RENDER_SIZE
          );
        }
        ctx.restore();
      } else {
        ctx.fillStyle = "#38bdf8";
        ctx.fillRect(player.x - camX, player.y - camY, player.size, player.size);
      }

      if (currentStatus === "playing") {
        const nearby = findNearbyDoor();
        if (nearby && !nearby.alreadyOpened) {
          const promptX = nearby.x + nearby.width / 2 - camX;
          const promptY = nearby.y - 6 - camY;
          ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
          ctx.fillRect(promptX - 9, promptY - 11, 18, 13);
          ctx.fillStyle = "#fde047";
          ctx.font = "bold 10px sans-serif";
          ctx.textAlign = "center";
          ctx.fillText("E", promptX, promptY - 1);
          ctx.textAlign = "start";
        }
      }

      ctx.restore();

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
      startOrResetGameRef.current = null;
    };
  }, []);

  const statCardStyle: React.CSSProperties = {
    background: "rgba(15, 23, 42, 0.82)",
    border: "1px solid rgba(148, 163, 184, 0.22)",
    borderRadius: "10px",
    padding: "8px 14px",
    display: "flex",
    flexDirection: "column",
    gap: "2px",
    minWidth: "104px",
  };

  const statLabelStyle: React.CSSProperties = {
    fontSize: "0.72rem",
    textTransform: "uppercase",
    letterSpacing: "0.06em",
    color: "#94a3b8",
  };

  const statValueStyle: React.CSSProperties = {
    fontSize: "1rem",
    fontWeight: 700,
    color: "#f8fafc",
    fontVariantNumeric: "tabular-nums",
  };

  return (
    <>
    <Header />
    <main
      style={{
        minHeight: "calc(100vh - 70px)",
        background:
          "radial-gradient(ellipse at 50% 15%, rgba(255, 255, 255, 0.07), transparent 65%)",
        color: "#f8fafc",
        padding: "28px 18px 130px",
        fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
      }}
    >
      <div style={{ maxWidth: "860px", margin: "0 auto" }}>
        <header
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "12px",
            marginBottom: "18px",
          }}
        >
          <div>
            <div
              style={{
                fontSize: "0.75rem",
                textTransform: "uppercase",
                letterSpacing: "0.12em",
                color: "#38bdf8",
                fontWeight: 700,
                marginBottom: "4px",
              }}
            >
              Station orbitale • Exploration
            </div>
            <h1
              style={{
                margin: 0,
                fontSize: "2rem",
                fontWeight: 800,
                letterSpacing: "-0.02em",
                color: "#f8fafc",
              }}
            >
              Musee du Futur
            </h1>
          </div>

          <button
            type="button"
            onClick={() => {
              if (audioRef.current && audioRef.current.paused) {
                audioRef.current.play().catch(() => {});
              }
              setIsMuted((prev) => !prev);
            }}
            style={{
              padding: "9px 16px",
              borderRadius: "10px",
              border: "1px solid rgba(148, 163, 184, 0.3)",
              background: isMuted ? "rgba(30, 41, 59, 0.75)" : "rgba(56, 189, 248, 0.14)",
              color: isMuted ? "#cbd5e1" : "#7dd3fc",
              fontWeight: 600,
              fontSize: "0.88rem",
              cursor: "pointer",
            }}
          >
            {isMuted ? "Musique coupee" : "Musique active"}
          </button>
        </header>

        <section
          aria-label="Statistiques de la partie"
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "10px",
            marginBottom: "12px",
          }}
        >
          <div style={statCardStyle}>
            <span style={statLabelStyle}>Temps</span>
            <span style={statValueStyle}>{formatTimer(elapsedSeconds)}</span>
          </div>
          <div style={statCardStyle}>
            <span style={statLabelStyle}>Portes ouvertes</span>
            <span style={statValueStyle}>{openDoorsCount}</span>
          </div>
          <div style={statCardStyle}>
            <span style={statLabelStyle}>Restantes</span>
            <span style={statValueStyle}>{remainingDoorsCount}</span>
          </div>
          <div style={statCardStyle}>
            <span style={statLabelStyle}>Score</span>
            <span style={{ ...statValueStyle, color: "#38bdf8" }}>{score}</span>
          </div>
          <div style={{ ...statCardStyle, flex: "1 1 170px" }}>
            <span style={statLabelStyle}>Record session</span>
            <span style={{ ...statValueStyle, color: "#4ade80" }}>
              {bestRun ? `${bestRun.score} pts • ${formatTimer(bestRun.timeSeconds)}` : "--"}
            </span>
          </div>
        </section>

        <div
          style={{
            minHeight: "38px",
            marginBottom: "14px",
            padding: "8px 14px",
            borderRadius: "10px",
            background: "rgba(15, 23, 42, 0.7)",
            border: "1px solid rgba(56, 189, 248, 0.2)",
            color: lastEventText ? "#e2e8f0" : "#64748b",
            fontSize: "0.9rem",
            display: "flex",
            alignItems: "center",
          }}
        >
          {lastEventText
            ? `Dernier evenement : ${lastEventText}`
            : "Utilise ZQSD ou les fleches pour te deplacer et E pres d'une porte."}
        </div>

        <div
          style={{
            position: "relative",
            width: "100%",
            maxWidth: "800px",
            aspectRatio: "800 / 500",
            margin: "0 auto",
            borderRadius: "14px",
            overflow: "hidden",
            boxShadow: "0 20px 50px rgba(0, 0, 0, 0.65), 0 0 0 1px rgba(56, 189, 248, 0.35)",
          }}
        >
          <canvas
            ref={canvasRef}
            width={800}
            height={500}
            style={{
              width: "100%",
              height: "100%",
              backgroundColor: "#0f172a",
              display: "block",
            }}
          />

          {gameStatus === "menu" && (
            <div
              style={{
                position: "absolute",
                inset: 0,
                background: "rgba(6, 11, 25, 0.9)",
                backdropFilter: "blur(6px)",
                display: "flex",
                flexDirection: "column",
                justifyContent: "center",
                alignItems: "center",
                gap: "16px",
                color: "#f8fafc",
                textAlign: "center",
                padding: "28px",
              }}
            >
              <span
                style={{
                  fontSize: "0.75rem",
                  textTransform: "uppercase",
                  letterSpacing: "0.14em",
                  color: "#38bdf8",
                  fontWeight: 700,
                }}
              >
                Briefing de mission
              </span>
              <h2
  style={{
    margin: 0,
    fontSize: "2rem",
    fontFamily: "'Orbitron', sans-serif",
    fontWeight: 700,
    letterSpacing: "0.06em",
    color: "#eac431",
  }}
>
  Musee du Futur
</h2>
              <p
                style={{
                  margin: 0,
                  maxWidth: "470px",
                  lineHeight: 1.6,
                  color: "#cbd5e1",
                  fontSize: "0.96rem",
                }}
              >
                Deplace-toi avec <strong>Z Q S D</strong> ou les <strong>fleches</strong> et appuie
                sur <strong>E</strong> pour ouvrir les portes. Chaque porte declenche un effet
                aleatoire : trouve la porte qui te ramene sur Terre avant de tomber sur une porte
                piegee.
              </p>
              {bestRun && (
                <div
                  style={{
                    padding: "6px 14px",
                    borderRadius: "999px",
                    background: "rgba(74, 222, 128, 0.14)",
                    border: "1px solid rgba(74, 222, 128, 0.35)",
                    color: "#86efac",
                    fontSize: "0.85rem",
                    fontWeight: 600,
                  }}
                >
                  Meilleur score de la session : {bestRun.score} pts en{" "}
                  {formatTimer(bestRun.timeSeconds)}
                </div>
              )}
              <button
                type="button"
                onClick={() => startOrResetGameRef.current?.()}
                style={{
                  marginTop: "4px",
                  padding: "12px 26px",
                  fontSize: "1rem",
                  fontWeight: 700,
                  cursor: "pointer",
                  borderRadius: "10px",
                  border: "none",
                  background: "linear-gradient(135deg, #38bdf8, #0284c7)",
                  color: "#060913",
                  boxShadow: "0 8px 24px rgba(56, 189, 248, 0.3)",
                }}
              >
                Commencer la partie
              </button>
            </div>
          )}

          {gameStatus === "dead" && (
            <div
              style={{
                position: "absolute",
                inset: 0,
                background: "rgba(38, 8, 12, 0.92)",
                backdropFilter: "blur(6px)",
                display: "flex",
                flexDirection: "column",
                justifyContent: "center",
                alignItems: "center",
                gap: "14px",
                color: "#fef2f2",
                textAlign: "center",
                padding: "28px",
              }}
            >
              <span
                style={{
                  fontSize: "0.75rem",
                  textTransform: "uppercase",
                  letterSpacing: "0.14em",
                  color: "#fca5a5",
                  fontWeight: 700,
                }}
              >
                Signal perdu
              </span>
              <h2 style={{ margin: 0, fontSize: "1.9rem", fontWeight: 800, color: "#f87171" }}>
                Tu es mort
              </h2>
              <p style={{ margin: 0, color: "#fecaca", maxWidth: "420px", lineHeight: 1.5 }}>
                Tu es tombe sur une porte piegee apres{" "}
                <strong>{formatTimer(elapsedSeconds)}</strong> avec un score de{" "}
                <strong>{score}</strong>.
              </p>
              <button
                type="button"
                onClick={() => startOrResetGameRef.current?.()}
                style={{
                  marginTop: "6px",
                  padding: "12px 26px",
                  fontSize: "1rem",
                  fontWeight: 700,
                  cursor: "pointer",
                  borderRadius: "10px",
                  border: "none",
                  background: "#f87171",
                  color: "#1f070a",
                }}
              >
                Relancer la partie
              </button>
            </div>
          )}

          {gameStatus === "won" && (
            <div
              style={{
                position: "absolute",
                inset: 0,
                background: "rgba(6, 15, 24, 0.92)",
                backdropFilter: "blur(6px)",
                display: "flex",
                flexDirection: "column",
                justifyContent: "center",
                alignItems: "center",
                gap: "14px",
                color: "#f8fafc",
                textAlign: "center",
                padding: "28px",
              }}
            >
              <span
                style={{
                  fontSize: "0.75rem",
                  textTransform: "uppercase",
                  letterSpacing: "0.14em",
                  color: "#4ade80",
                  fontWeight: 700,
                }}
              >
                Extraction reussie
              </span>
              <h2 style={{ margin: 0, fontSize: "1.65rem", fontWeight: 800, color: "#4ade80" }}>
                Bravo t&apos;as finis tu es de retour sur terre
              </h2>
              <p style={{ margin: 0, color: "#e2e8f0" }}>
                Temps : <strong>{formatTimer(elapsedSeconds)}</strong> • Score :{" "}
                <strong>{score}</strong> • Portes ouvertes : <strong>{openDoorsCount}</strong>
              </p>
              <button
                type="button"
                onClick={() => startOrResetGameRef.current?.()}
                style={{
                  marginTop: "6px",
                  padding: "12px 26px",
                  fontSize: "1rem",
                  fontWeight: 700,
                  cursor: "pointer",
                  borderRadius: "10px",
                  border: "none",
                  background: "#4ade80",
                  color: "#052e16",
                }}
              >
                Rejouer
              </button>
            </div>
          )}
        </div>

        <section
          aria-label="Classement de session"
          style={{
            maxWidth: "800px",
            margin: "20px auto 0",
            background: "rgba(15, 23, 42, 0.78)",
            border: "1px solid rgba(148, 163, 184, 0.2)",
            borderRadius: "14px",
            padding: "16px 20px",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: "12px",
            }}
          >
            <h2 style={{ margin: 0, fontSize: "1rem", fontWeight: 700, color: "#f8fafc" }}>
              Classement de la session
            </h2>
            <span style={{ fontSize: "0.78rem", color: "#94a3b8" }}>
              Top 5 victoires (session active)
            </span>
          </div>

          {sessionRuns.length === 0 ? (
            <p style={{ margin: 0, fontSize: "0.88rem", color: "#94a3b8" }}>
              Aucune victoire enregistree sur cette session pour l&apos;instant. Reussis un retour
              sur Terre pour inscrire ton premier record.
            </p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              {sessionRuns.map((entry, idx) => (
                <div
                  key={entry.id}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: "9px 14px",
                    borderRadius: "10px",
                    background:
                      idx === 0 ? "rgba(74, 222, 128, 0.12)" : "rgba(30, 41, 59, 0.55)",
                    border:
                      idx === 0
                        ? "1px solid rgba(74, 222, 128, 0.35)"
                        : "1px solid rgba(148, 163, 184, 0.14)",
                    fontSize: "0.9rem",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                    <span
                      style={{
                        fontWeight: 800,
                        color: idx === 0 ? "#4ade80" : "#38bdf8",
                        minWidth: "24px",
                      }}
                    >
                      #{idx + 1}
                    </span>
                    <span style={{ fontWeight: 700 }}>{entry.score} pts</span>
                  </div>
                  <div style={{ display: "flex", gap: "16px", color: "#cbd5e1", fontSize: "0.85rem" }}>
                    <span>{entry.doorsOpened} portes</span>
                    <span style={{ fontVariantNumeric: "tabular-nums" }}>
                      {formatTimer(entry.timeSeconds)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
    <NavigationPages precedent={pageDeDepart} suivant={null} />
  </>
  );
}

export default GamePage;