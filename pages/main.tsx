import { StrictMode, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { Galaxies, HexPaths, Islands, Loopy, Railway, Sprouts, Tangram, Untangle } from "./puzzle-art";
import "./hub.css";

function PondArt() {
  return (
    <svg viewBox="0 0 200 200">
      <defs>
        <g id="pal">
          <ellipse cy="16" rx="47" ry="21" fill="#75cbb0" />
          <path d="M-48 15a48 23 0 1 0 96 0L13 22l30-17A48 23 0 0 0-48 15" fill="#69bf94" />
          <ellipse cy="9" rx="32" ry="16" />
          <circle cx="-15" cy="-14" r="14" /><circle cx="15" cy="-14" r="14" />
          <ellipse cy="-2" rx="30" ry="20" />
          <g fill="#142f38">
            <circle cx="-14" cy="-15" r="5" /><circle cx="14" cy="-15" r="5" />
          </g>
          <path d="M-6 0q6 8 12 0" fill="none" stroke="#142f38" strokeWidth="3" strokeLinecap="round" />
        </g>
      </defs>
      <path d="M55 76 152 55 139 151 55 76" fill="none" stroke="#b5e7cf" strokeDasharray="3 10" strokeWidth="4" strokeLinecap="round"/>
      <ellipse cx="151" cy="54" rx="29" ry="16" fill="#69bf94" />
      <use href="#pal" x="58" y="65" fill="#ffd05d" />
      <use href="#pal" x="139" y="139" fill="#ff9288" />
      <path d="M35 147h30m-18 12h8m89-69h25" stroke="#87c8bd" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

function Tracks() {
  return (
    <svg viewBox="0 0 200 200" fill="none" strokeLinecap="round">
      <path d="M39 52c-14 127 112-23 122 96" stroke="#40214a" strokeWidth="44" />
      <path d="M39 52c-14 127 112-23 122 96" stroke="#f59ba5" strokeWidth="34" />
      <circle cx="39" cy="52" r="17" fill="#fff1d0" />
      <path d="M158 36C69 37 142 165 41 164" stroke="#40214a" strokeWidth="48" />
      <path d="M158 36C69 37 142 165 41 164" stroke="#ff673e" strokeWidth="34" />
      <circle cx="41" cy="164" r="17" fill="#fff1d0" />
      <path d="m149 32 6 5-5 7" stroke="#40214a" strokeWidth="4"/>
    </svg>
  );
}

function Squares() {
  return (
    <svg viewBox="0 0 200 200">
      {Array.from({length: 25}, (_, i) => <circle key={i} cx={24 + i%5*38} cy={24 + Math.floor(i/5)*38} r="4.5" fill="#7c97ac"/>)}
      <path d="M100 24 176 100 100 176 24 100Z" fill="#ff6846" fillOpacity=".12" stroke="#ff6846" strokeWidth="4"/>
      {[[100,24],[176,100],[100,176],[24,100]].map(([x,y]) => <rect key={x+"-"+y} x={x-11} y={y-11} width="22" height="22" rx="3" fill="#ff6846"/>)}
      <path d="M62 49l13 23H49ZM138 49l13 23h-26ZM138 125l13 23h-26Z" fill="#172734" />
    </svg>
  );
}

function Chain() {
  return (
    <svg viewBox="0 0 200 200">
      <path d="M42 120 88 46 158 91 113 160" stroke="#84342e" fill="none" strokeWidth="8" strokeLinecap="round"/>
      {[[42,120,3],[88,46,12],[158,91,4],[113,160,8]].map(([x,y,n],i) => (
        <g key={n} transform={`translate(${x} ${y})`}>
          <circle r="32" fill={i%2 ? "#fff0c9" : "#172734"} />
          <text fontFamily="Georgia, serif" fontSize="34" fill={i%2 ? "#172734" : "#fff0c9"} y="11" textAnchor="middle">{n}</text>
        </g>
      ))}
    </svg>
  );
}

type Game = {
  name: string;
  id: string;
  href: string;
  mode: string;
  description: string;
  action: string;
  art: ReactNode;
};

const games: Game[] = [
  {
    name: "Triple Bloom", id: "bloom", href: "/games/triple-bloom/", mode: "One player",
    description: "Swipe in six directions. When two equal tiles collide, connected multiples join the sum. Can you reach 120 in 45 swipes?",
    action: "Play now",
    art: <svg viewBox="0 0 210 176">
      {[[105,45,6,"#ff8864"],[62,118,3,"#ffc34b"],[148,118,3,"#ffc34b"]].map(([x,y,value,color]) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          <path d="M0-42 37-21V21L0 42-37 21V-21Z" stroke={String(color)} strokeWidth="4" strokeLinejoin="round" fill={String(color)} />
          <text y="12" textAnchor="middle" fontFamily="ui-rounded, system-ui" fontWeight="900" fontSize="35" fill="#532b19">{value}</text>
        </g>
      ))}
      <path fill="#fff0c9" d="M34 14Q35 37 54 38Q35 39 34 62Q33 39 14 38Q33 37 34 14M172 5Q173 21 187 22Q173 23 172 39Q171 23 157 22Q171 21 172 5"/>
    </svg>,
  },
  {
    name: "Pond Pals", id: "pond", href: "/games/pond-pals/", mode: "Play together",
    description: "Each of you controls a frog. Light every path once and meet on the same lily pad.",
    action: "Play now", art: <PondArt />,
  },
  {
    name: "Slide to Unlock", id: "slide", href: "https://slide.isohedral.ca/", mode: "Touchscreen",
    description: "Keep your fingers on the disks as you slide. When the tracks cross, try moving around the iPad together.",
    action: "Play on Craig Kaplan’s site", art: <Tracks />,
  },
  {
    name: "Yin · Yang", id: "yin-yang", href: "/games/yin-yang/", mode: "Two players",
    description: "Choose both opening moves, then watch two balls redraw the territory one brick at a time.",
    action: "Play now",
    art: <><span className="orbit orbit-one" /><span className="orbit orbit-two" /><span className="ball coral" /><span className="ball cream" /></>,
  },
  {
    name: "One Short", id: "one-short", href: "/games/tiling-puzzle/", mode: "One player",
    description: "Fit L-triominoes around today’s date, with no hints and one piece short.",
    action: "Solve today", art: <>{Array.from({length: 9}, (_, i) => <span key={i} />)}</>,
  },
  {
    name: "Square It", id: "square", href: "https://nrich.maths.org/squareitnew/main.html", mode: "Two players",
    description: "Take turns claiming dots. Be the first to mark all four corners of a square. Tilted squares count!",
    action: "Play at NRICH", art: <Squares />,
  },
  {
    name: "Factors & Multiples", id: "chain", href: "https://nrich.maths.org/factmult/", mode: "Play together",
    description: "Take turns building one long chain. Each new number must be a factor or multiple of the last.",
    action: "Play at NRICH", art: <Chain />,
  },
  {
    name: "Sprouts", id: "sprouts", href: "https://sprouts.ashershores.com/", mode: "Two players",
    description: "Join two dots with a curve. A new dot sprouts on your line. Whoever draws the last curve wins.",
    action: "Play Sprouts", art: <Sprouts />,
  },
  {
    name: "Untangle", id: "untangle", href: "https://puzzles.twistymaze.com/untangle", mode: "One player",
    description: "Drag the dots until no lines cross. Can you spot the one dot that will free up several lines?",
    action: "Play at Twisty Maze", art: <Untangle />,
  },
  {
    name: "Islands", id: "islands", href: "https://bigboard.games/play/islands?players=2", mode: "Two players",
    description: "Take turns placing dots. Surround your rival’s dots to capture them. The board wraps around!",
    action: "Play at BigBoard", art: <Islands />,
  },
  {
    name: "Entanglement", id: "hex-paths", href: "https://entanglement.gopherwoodstudios.com/", mode: "Play together",
    description: "Take turns rotating and placing hexagons. How far can you stretch one path before it hits a wall?",
    action: "Play at Gopherwood", art: <HexPaths />,
  },
  {
    name: "Galaxies", id: "galaxies", href: "https://puzzles.twistymaze.com/galaxies", mode: "One player",
    description: "Draw a region around each dot. Give it a half turn in your mind. Does it still fit exactly?",
    action: "Play at Twisty Maze", art: <Galaxies />,
  },
  {
    name: "Tracks", id: "railway", href: "https://puzzles.twistymaze.com/tracks", mode: "One player",
    description: "Lay a railway between the stations. The numbers tell you how many squares need track in each row and column.",
    action: "Play at Twisty Maze", art: <Railway />,
  },
  {
    name: "Loopy", id: "loopy", href: "https://puzzles.twistymaze.com/loopy", mode: "One player",
    description: "Join the dots to make one loop. Each number tells you how many sides of that space the loop uses.",
    action: "Play at Twisty Maze", art: <Loopy />,
  },
  {
    name: "Tangram Builder", id: "tangram", href: "https://polypad.amplify.com/tangram", mode: "One player",
    description: "Choose a shadow, then slide, turn and flip all seven pieces to fill it. Try the boat first!",
    action: "Play at Polypad", art: <Tangram />,
  },
];

function GameHub() {
  return (
    <main className="hub">
      <header className="hub-header">
        <a className="hub-brand" href="/games/" aria-label="Pocket Arcade home">
          <span className="hub-mark" aria-hidden="true"><i /><i /></span>
          <span>Pocket Arcade</span>
        </a>
        <span className="edition">{games.length} games · one screen</span>
      </header>

      <section className="hero">
        <h1>Pick a game. <em>Pass it around.</em></h1>
      </section>

      <section className="game-grid" aria-label="Games">
        {games.map((game, index) => (
          <a className={`game-card ${game.id}`} key={game.id} href={game.href}>
            <div className="card-art" aria-hidden="true">{game.art}</div>
            <div className="card-copy">
              <span className="number">{String(index+1).padStart(2,"0")} · {game.mode}</span>
              <h2>{game.name}</h2>
              <p>{game.description}</p>
              <strong>{game.action}<span aria-hidden="true">↗</span></strong>
            </div>
          </a>
        ))}
      </section>

      <a className="collection" href="https://hoptoplay.com/">
        <svg aria-hidden="true" viewBox="0 0 80 64" fill="none" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round">
          <path d="M10 10h40v22h20" stroke="#ff6846" />
          <path d="M10 32h19v22h41" stroke="#103f46" />
          <circle cx="10" cy="10" r="9" fill="#ff6846" />
          <circle cx="70" cy="54" r="9" fill="#103f46" />
        </svg>
        <div>
          <h2>HopToPlay</h2>
          <p>Explore Numberlink, Light Up and more logic puzzles.</p>
        </div>
        <strong>Browse collection <span aria-hidden="true">↗</span></strong>
      </a>

      <a className="collection twisty" href="https://puzzles.twistymaze.com/">
        <svg aria-hidden="true" viewBox="0 0 80 64" fill="none" strokeWidth="7" strokeLinejoin="round" strokeLinecap="round">
          <path d="M5 17V5H75V46H47V32H60V18H33V45H19V5M5 32V59H75" stroke="#183c43" />
          <path d="M5 17V24H26V51H40V18" stroke="#cb4630" />
        </svg>
        <div>
          <h2>Twisty Maze</h2>
          <p>Explore over 50 puzzles, from Bridges to Untangle.</p>
        </div>
        <strong>Browse collection <span aria-hidden="true">↗</span></strong>
      </a>

      <footer><span>liuyao12 / games</span><span>Small games for shared moments</span></footer>
    </main>
  );
}

createRoot(document.getElementById("root")!).render(<StrictMode><GameHub /></StrictMode>);
