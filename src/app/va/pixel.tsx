// Pixel art for the VA Garden, drawn in code: every sprite is a grid of letters, one letter per pixel.
// Shading uses a highlight and a shadow color per sprite so things read as round, not flat.

type Palette = Record<string, string>;

export function Sprite({ rows, palette, px = 4, className, label }: { rows: string[]; palette: Palette; px?: number; className?: string; label?: string }) {
  const w = Math.max(...rows.map((r) => r.length));
  const h = rows.length;
  // Merge same-colored runs in each row into one rect to keep the DOM small.
  const rects: React.ReactNode[] = [];
  rows.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const c = row[x];
      let end = x + 1;
      while (end < row.length && row[end] === c) end++;
      if (palette[c]) rects.push(<rect key={`${x}-${y}`} x={x} y={y} width={end - x} height={1} fill={palette[c]} />);
      x = end;
    }
  });
  return (
    <svg
      width={w * px}
      height={h * px}
      viewBox={`0 0 ${w} ${h}`}
      shapeRendering="crispEdges"
      className={className}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      {rects}
    </svg>
  );
}


// The mascot: an original pixel Shih Tzu (gold and white, long fur, topknot with a pink bow).
export const DOG = {
  rows: [
    ".......pp.pp......",
    "......opPpPpo.....",
    ".......oggo.......",
    ".....oogwwgoo.....",
    "...oogwwwwwwgoo...",
    "..ogggwwwwwwgggo..",
    "oggGweewwwweewGggo",
    "oggGwehwwwwehwGggo",
    "oggGwwwwnnwwwwGggo",
    "ogGGwkwwttwwkwGGgo",
    "ogGGwwwwwwwwwwGGgo",
    ".oGGswwwwwwwwsGGo.",
    ".oGGgswwwwwwsgGGo.",
    "..oGgswwwwwwsgGo..",
    "...owwwwwwwwwwo...",
    "...owwsowwowswo...",
    "...oooo.oo.oooo...",
  ],
  palette: { o: "#7a4a2a", w: "#fffaf3", s: "#efe1d0", g: "#e8b56e", G: "#c98a45", p: "#ff6f9c", P: "#ffc2d6", e: "#2a120c", h: "#ffffff", n: "#2a120c", k: "#ffb3c6", t: "#ff7aa2" },
};

export const HEART = {
  rows: [".ooo.ooo.", "ohhpopppo", "ohppppppo", "oppppppdo", ".oppppdo.", "..oppdo..", "...odo...", "....o...."],
  palette: { o: "#b93a61", h: "#ffd0de", p: "#ff6f9c", d: "#e04a7c" },
};

export const SPARKLE = {
  rows: ["...p...", "...p...", "..lpl..", "pppwppp", "..lpl..", "...p...", "...p..."],
  palette: { p: "#ff6f9c", l: "#ffc2d6", w: "#ffffff" },
};

export const CLOUD = {
  rows: [
    "......wwww..........",
    "....wwwwwwww..ww....",
    "...wwwwwwwwwwwwwww..",
    ".wwwwwwwwwwwwwwwwww.",
    "wwwwwwwwwwwwwwwwwwww",
    "ssssssssssssssssssss",
  ],
  palette: { w: "#ffffff", s: "#f7dbe5" },
};

// Blossom tree: shaded pixel balls stacked into a canopy (light from the top left), on a brown trunk.
function tree(seed: number) {
  const W = 26;
  const H = 30;
  const g = Array.from({ length: H }, () => Array<string>(W).fill("."));
  const balls = [
    [13, 9, 8],
    [7, 13, 6],
    [19, 13, 6],
    [10 + (seed % 3), 5, 5],
    [16, 16, 5],
  ];
  for (const [cx, cy, r] of balls)
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const dx = x - cx;
        const dy = y - cy;
        const d = Math.hypot(dx, dy);
        if (d > r) continue;
        const light = (-dx * 0.6 - dy * 0.8) / r;
        const c = d > r - 1 ? "o" : light > 0.45 ? "h" : light > -0.1 ? "p" : light > -0.55 ? "d" : "D";
        if (g[y][x] === "." || c !== "o") g[y][x] = c;
      }
  for (let y = 18; y < H; y++) for (let x = 12; x < 15 + (y > 26 ? 1 : 0); x++) g[y][x] = x === 12 ? "T" : "t";
  if (seed % 2) for (const [x, y] of [[8, 9], [18, 7], [14, 13]]) g[y][x] = "w";
  return g.map((r) => r.join(""));
}
const TREE_PAL = { o: "#c2366c", h: "#ffc6da", p: "#ff86ae", d: "#f2608f", D: "#d9467a", t: "#9a5a44", T: "#6e3a2c", w: "#ffffff" };

export function Tree({ seed = 0, px = 5, className }: { seed?: number; px?: number; className?: string }) {
  return <Sprite rows={tree(seed)} palette={TREE_PAL} px={px} className={className} />;
}

// Stepped pixel edge: the top of the pink ground in the hero.
export function PixelEdge({ color, className }: { color: string; className?: string }) {
  const steps = [3, 2, 2, 1, 1, 2, 3, 3, 2, 1, 0, 0, 1, 2, 2, 3, 2, 1, 1, 0, 1, 2, 3, 3, 2, 2, 1, 1, 2, 3, 2, 1, 0, 1, 1, 2, 3, 2, 2, 1];
  return (
    <svg viewBox={`0 0 ${steps.length} 4`} preserveAspectRatio="none" shapeRendering="crispEdges" className={className} aria-hidden>
      {steps.map((s, i) => (
        <rect key={i} x={i} y={s} width={1.02} height={4 - s} fill={color} />
      ))}
    </svg>
  );
}
