import React, { useEffect, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';

// The newcomer's line: leaves main, calls at five stops, merges back
const ROUTE = 'M40 70V110L90 160V300L150 360H400L470 290V130L530 70';

const BRANCH_LINES = [
  { name: 'docs', colour: 'yellow', d: 'M14 236L60 190H90', chip: [4, 238], seconds: 3 },
  { name: 'code', colour: 'green', d: 'M210 360V290L250 250H390', chip: [378, 238], seconds: 5 },
  { name: 'issues', colour: 'red', d: 'M350 360V300L300 250V150L330 120', chip: [308, 88], seconds: 6 },
];

// at = how far along ROUTE the stop sits, in percent
const STOPS = [
  { x: 90, y: 190, at: 16, label: 'What it does', tx: 114, ty: 196, anchor: 'start' },
  { x: 90, y: 280, at: 27, label: 'Run it', tx: 114, ty: 286, anchor: 'start' },
  { x: 210, y: 360, at: 49, label: 'Read the code', tx: 196, ty: 402, anchor: 'middle' },
  { x: 350, y: 360, at: 63, label: 'Pick an issue', tx: 368, ty: 402, anchor: 'middle' },
  { x: 470, y: 220, at: 85, label: 'Open a PR', tx: 446, ty: 226, anchor: 'end' },
] as const;

// How far the line is filled during each loading stage
const LOADING_REACH = [20, 52, 78];

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Animated route map. Pass `step` while loading so the line fills with the real stages. */
export const RouteMap: React.FC<{ step?: number }> = ({ step }) => {
  const svg = useRef<SVGSVGElement>(null);
  const [still] = useState(reducedMotion);
  const [paused, setPaused] = useState(false);
  const loading = step !== undefined;
  const reach = loading ? LOADING_REACH[step] : 100;

  useEffect(() => {
    if (paused) svg.current?.pauseAnimations();
    else svg.current?.unpauseAnimations();
  }, [paused]);

  const train = (path: string, seconds: number, colour: string, delay: number) => (
    // hidden until it departs, otherwise it waits in the top left corner
    <g opacity="0">
      <set attributeName="opacity" to="1" begin={`${delay}s`} />
      <rect x="-13" y="-7" width="26" height="14" rx="7" className="fill-surface" stroke={`var(--color-line-${colour})`} strokeWidth="4" />
      <animateMotion path={path} dur={`${seconds}s`} begin={`${delay}s`} repeatCount="indefinite" rotate="auto" />
    </g>
  );

  return (
    <figure className={`route-map w-full ${paused ? 'is-paused' : ''}`}>
      <svg
        ref={svg}
        viewBox="0 0 560 420"
        role="img"
        aria-label="Route to a first pull request: see what the repo does, run it, read the code, pick an issue, open a pull request, get merged"
        className="w-full h-auto"
      >
        {/* main line */}
        <path d="M14 70H546" pathLength={100} className="line draw" stroke="var(--color-on-surface)" />
        <text x="60" y="48" className="appear fill-on-surface font-semibold">main</text>

        {BRANCH_LINES.map((line, i) => (
          <g key={line.name}>
            <path d={line.d} pathLength={100} className="line draw" stroke={`var(--color-line-${line.colour})`} style={{ animationDelay: `${600 + i * 200}ms` }} />
            <g className="appear" style={{ animationDelay: `${1200 + i * 200}ms` }}>
              <rect x={line.chip[0]} y={line.chip[1]} width="68" height="26" rx="6" fill={`var(--color-line-${line.colour})`} />
              <text x={line.chip[0] + 34} y={line.chip[1] + 19} textAnchor="middle" className={`font-semibold ${line.colour === 'yellow' ? 'fill-[#101d42]' : 'fill-on-line'}`}>{line.name}</text>
            </g>
          </g>
        ))}

        {/* your line: a faint bed, then the coloured fill */}
        <path d={ROUTE} className="line opacity-20" stroke="var(--color-line-blue)" />
        <path
          d={ROUTE}
          pathLength={100}
          className={loading ? 'line progress' : 'line draw'}
          stroke="var(--color-line-blue)"
          style={loading ? { strokeDashoffset: 100 - reach } : { animationDuration: '1.8s', animationDelay: '200ms' }}
        />

        {/* trains run under the stations, as on a real map */}
        {!still && (
          <>
            {BRANCH_LINES.map((line) => (
              <React.Fragment key={line.name}>{train(line.d, line.seconds, line.colour, 1.6)}</React.Fragment>
            ))}
            {!loading && [1.8, 6.3].map((delay) => (
              <React.Fragment key={delay}>{train(ROUTE, 9, 'blue', delay)}</React.Fragment>
            ))}
          </>
        )}

        {STOPS.map((stop, i) => {
          const reached = stop.at <= reach;
          return (
            <g key={stop.label} className="appear" style={{ animationDelay: `${loading ? 0 : 300 + i * 300}ms` }}>
              <circle cx={stop.x} cy={stop.y} r="13" className="fill-surface" stroke={`var(--color-${reached ? 'on-surface' : 'outline'})`} strokeWidth="6" />
              <text x={stop.tx} y={stop.ty} textAnchor={stop.anchor} className={`halo font-semibold ${reached ? 'fill-on-surface' : 'fill-on-surface-variant'}`}>
                {stop.label}
              </text>
            </g>
          );
        })}

        {!loading && (
          <g className="appear" style={{ animationDelay: '1900ms' }}>
            <circle cx="530" cy="70" r="15" fill="var(--color-line-blue)" />
            <path d="M523 70l5 5 9-10" fill="none" stroke="var(--color-on-line)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
            <text x="546" y="42" textAnchor="end" className="fill-on-surface font-semibold">Merged</text>
          </g>
        )}
      </svg>

      {!still && (
        <button type="button" onClick={() => setPaused(!paused)} className="btn ml-auto mt-2 flex">
          {paused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
          {paused ? 'Play animation' : 'Pause animation'}
        </button>
      )}
    </figure>
  );
};
