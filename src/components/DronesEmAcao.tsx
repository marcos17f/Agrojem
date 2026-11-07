/**
 * Cena animada: dois drones pulverizando talhões em zigue-zague, vistos de cima.
 * SVG + SMIL puro (zero JS). Com "reduzir movimento" ligado mostra a versão parada.
 */

// Rota em serpentina: 5 passadas de 470px ligadas por curvas de raio 45.
const rota = "M70 70H540a45 45 0 0 1 0 90H70a45 45 0 0 0 0 90H540a45 45 0 0 1 0 90H70a45 45 0 0 0 0 90H540";
const DUR = "18s";

function Drone() {
  return (
    <g>
      <circle r="44" fill="#9fd0ff" opacity=".22">
        <animate attributeName="r" values="38;48;38" dur="0.8s" repeatCount="indefinite" />
      </circle>
      <path d="M-26-26 26 26M26-26-26 26" stroke="#fff" strokeWidth="6" strokeLinecap="round" />
      {[[-26, -26], [26, -26], [-26, 26], [26, 26]].map(([x, y]) => (
        <g key={`${x}${y}`} transform={`translate(${x} ${y})`}>
          <circle r="15" fill="#8bdc4a" opacity=".25" />
          <path d="M-14 0H14" stroke="#b6f07a" strokeWidth="4" strokeLinecap="round">
            <animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="0.25s" repeatCount="indefinite" />
          </path>
        </g>
      ))}
      <rect x="-13" y="-16" width="26" height="32" rx="8" fill="#fff" />
      <circle cy="-6" r="4" fill="#8bdc4a" />
    </g>
  );
}

function Talhao({ x, atraso }: { x: number; atraso: string }) {
  return (
    <g transform={`translate(${x} 0)`}>
      <clipPath id={`talhao-${x}`}><rect x="20" y="20" width="570" height="460" rx="28" /></clipPath>
      <rect x="20" y="20" width="570" height="460" rx="28" fill="#12391f" />
      {[70, 160, 250, 340, 430].map((y) => (
        <rect key={y} x="45" y={y - 28} width="520" height="56" rx="12" fill="#1f6b3a" />
      ))}
      {/* faixa já aplicada: o traço "cresce" junto com o drone */}
      <path clipPath={`url(#talhao-${x})`} d={rota} pathLength={1} fill="none" stroke="#8bdc4a" strokeOpacity=".35" strokeWidth="56" strokeDasharray="1 1" strokeDashoffset="1">
        <animate attributeName="stroke-dashoffset" from="1" to="0" dur={DUR} begin={atraso} repeatCount="indefinite" />
      </path>
      <g>
        <animateMotion dur={DUR} begin={atraso} repeatCount="indefinite" path={rota} />
        <Drone />
      </g>
    </g>
  );
}

export function DronesEmAcao() {
  return (
    <div className="overflow-hidden rounded-[2rem] bg-mata ring-1 ring-white/10">
      <svg viewBox="0 0 1220 500" className="block w-full motion-reduce:hidden" role="img" aria-label="Animação de dois drones agrícolas pulverizando talhões em faixas">
        <Talhao x={0} atraso="0s" />
        <Talhao x={610} atraso="-9s" />
      </svg>
      <svg viewBox="0 0 1220 500" className="hidden w-full motion-reduce:block" role="img" aria-label="Dois drones agrícolas sobre talhões em faixas">
        {[0, 610].map((x) => (
          <g key={x} transform={`translate(${x} 0)`}>
            <rect x="20" y="20" width="570" height="460" rx="28" fill="#12391f" />
            {[70, 160, 250, 340, 430].map((y) => <rect key={y} x="45" y={y - 28} width="520" height="56" rx="12" fill="#1f6b3a" />)}
            <g transform="translate(305 250)"><Drone /></g>
          </g>
        ))}
      </svg>
    </div>
  );
}
