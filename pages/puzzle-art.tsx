export function Sprouts() {
  return (
    <svg viewBox="0 0 200 200">
      <g fill="none" stroke="#18463f" strokeWidth="6">
        <path d="M48 148Q-9 83 71 34T108 72Q85 124 130 130T154 59" />
        <path d="M48 148Q49 100 96 125T105 175Q83 182 65 178T48 148" />
      </g>
      {[[48,148],[108,72],[154,59],[130,130],[71,34],[96,125],[65,178]].map(([x,y],i) =>
        <circle key={x} cx={x} cy={y} r="10" stroke="#18463f" strokeWidth="4" fill={i<3 ? "#ff794b" : "#fff6db"} />
      )}
    </svg>
  );
}

export function Untangle() {
  return (
    <svg viewBox="0 0 200 200">
      <path d="M100 22L167 145 33 145 100 22 100 182 22 75 178 75 100 182M22 75L33 145M178 75L167 145"
        fill="none" stroke="#dbc9ff" strokeWidth="4" />
      {[[100,22],[167,145],[33,145],[100,182],[22,75],[178,75]].map(([x,y]) =>
        <circle key={y+"-"+x} cx={x} cy={y} r="12" fill={y===22 ? "#ff855b" : "#fff0c9"} />
      )}
    </svg>
  );
}

export function Islands() {
  const ring = [6, 7, 8, 10, 14, 16, 17, 18];
  return (
    <svg viewBox="0 0 200 200">
      <path d="M22 22H178V178H22ZM22 61H178M22 100H178M22 139H178M61 22V178M100 22V178M139 22V178"
        stroke="#639da2" strokeWidth="2" fill="none" />
      <path d="M61 61H139L178 100 139 139H61L22 100Z" stroke="#ff9076" strokeWidth="5" fill="#ff9076" fillOpacity=".22" />
      {[...ring,2,12,22].map(i =>
        <circle key={i} cx={22+i%5*39} cy={22+Math.floor(i/5)*39} r="11"
          fill={ring.includes(i) ? "#ff9076" : "#91edbd"} />
      )}
    </svg>
  );
}

export function HexPaths() {
  return (
    <svg viewBox="0 0 200 200">
      {[[100,43,0],[49,131,120],[151,131,240]].map(([x,y,angle]) => (
        <g key={x} transform={`translate(${x} ${y+8}) rotate(${angle})`}>
          <path d="M0-55 47.6-27.5V27.5L0 55-47.6 27.5V-27.5Z" fill="#47283b" />
          <g fill="none" strokeWidth="7">
            <path d="M-47.6 0Q-5 0 23.8-41.25M23.8 41.25Q32 14 47.6 0" stroke="#fff0c9" />
            <path d="M-23.8-41.25Q4 0-23.8 41.25" stroke="#ff865e" />
          </g>
        </g>
      ))}
    </svg>
  );
}

export function Galaxies() {
  return (
    <svg viewBox="0 0 200 200" stroke="#222b50" strokeWidth="4">
      <path d="M15 15H185V185H15Z" fill="#d4ccff" />
      <path d="M15 15H83V83H15ZM185 185H117V117H185Z" fill="#f4a49e" />
      <path d="M15 83H49V185H15ZM185 117H151V15H185Z" fill="#ffc655" />
      {[[49,49],[151,151],[32,134],[168,66],[100,100]].map(([x,y]) =>
        <circle key={x} cx={x} cy={y} r="10" fill="#fff9ea" />
      )}
    </svg>
  );
}

export function Railway() {
  return (
    <svg viewBox="0 0 200 200" fill="none">
      <defs>
        <path id="rail" d="M12 39H137a31 31 0 0 1 0 62H63a31 31 0 0 0 0 62H188" />
      </defs>
      <use href="#rail" stroke="#ad4926" strokeWidth="40" strokeDasharray="7 10" />
      <use href="#rail" stroke="#17303a" strokeWidth="26" />
      <use href="#rail" stroke="#fce5ad" strokeWidth="15" />
      <use href="#rail" stroke="#ad4926" strokeWidth="15" strokeDasharray="7 10" />
    </svg>
  );
}

export function Loopy() {
  return (
    <svg viewBox="0 0 200 200">
      <path d="M22 22H100V61H178V178H100V139H139V100H61V178H22Z"
        fill="#e0ecea" stroke="#13736c" strokeWidth="8" strokeLinejoin="round" />
      {Array.from({length:25},(_,i) =>
        <circle key={i} cx={22+i%5*39} cy={22+Math.floor(i/5)*39} r="5" fill="#172734" />
      )}
      <g fontSize="25" fontFamily="Georgia, serif" textAnchor="middle" fill="#172734">
        <text x="42" y="50">2</text><text x="120" y="89">2</text>
        <text x="159" y="128">2</text><text x="42" y="167">3</text>
      </g>
    </svg>
  );
}

export function Tangram() {
  return (
    <svg viewBox="0 0 200 200" stroke="#372142" strokeWidth="4" strokeLinejoin="round">
      <path d="M16 16H184L100 100Z" fill="#ffc960" />
      <path d="M16 16V184L100 100Z" fill="#ff8070" />
      <path d="M184 16V100L142 58Z" fill="#98dfe4" />
      <path d="M100 100L142 58 184 100 142 142Z" fill="#b3a4fa" />
      <path d="M184 100V184H100Z" fill="#ffe8b0" />
      <path d="M58 142L100 100 142 142Z" fill="#87d3a9" />
      <path d="M16 184L58 142H142L100 184Z" fill="#fa6348" />
    </svg>
  );
}
