// src/components/PlanDiagramHippedLeanTo.jsx
import GlassBayMarker from './GlassBayMarker';
import React, { useMemo } from "react";
import { calculateHippedLeanToGeometry } from "../lib/geometry/hippedLeanToGeometry";

const round = (v, dp = 0) => {
  const p = 10 ** dp;
  return Math.round((Number(v) || 0) * p) / p;
};

export default function PlanDiagramHippedLeanTo({
  bossArrangement = "offset",
  iw = 4000,
  ip = 2000,
  leftHipWidth = 1000,
  rightHipWidth = 1000,
  frontRafterLayout,
  isAdmin = false,
  hippedSides = "both",
  rafterSpacing = 665,
  firstCentre = 690,
  pitchDeg = 15,
  leftSidePitchDeg: suppliedLeftSidePitchDeg,
  rightSidePitchDeg: suppliedRightSidePitchDeg,
  tileSystem = "britmet",
  soffitDepthMM = 150,
  externalWidthMM,
  externalProjectionMM,
  leftExternalAllowanceMM,
  rightExternalAllowanceMM,
  leftSideRingBeamLayout,
  rightSideRingBeamLayout,
  leftBoundaryType,
  rightBoundaryType,
  leftWall,
  rightWall,
  separateOutlineStrokes = false,
  showRunningOutlet = false,
  roofVentOpenings = [], fixedGlazingOpenings = [],
  onMoveFrontVent, onMoveSideVent, onMoveFixedGlazing, glazingBays = [], onSelectGlassBay, selectedGlassBay,
}) {
  const geom = calculateHippedLeanToGeometry({
    bossArrangement,
    widthMM: iw,
    projectionMM: ip,
    pitchDeg,
    soffitDepthMM,
    materials: {},
    hippedSides,
    leftHipWidthMM: leftHipWidth,
    rightHipWidthMM: rightHipWidth,
  });
  
  const {
    hasLeftHip,
    hasRightHip,
    centreStart,
    centreEnd,
    centreWidth,
    rafters,
  } = useMemo(() => {
    
    const width = Number(iw) || 0;
    const leftHip = Number(leftHipWidth) || 0;
    const rightHip = Number(rightHipWidth) || 0;

    const hasLeft = hippedSides === "left" || hippedSides === "both";
    const hasRight = hippedSides === "right" || hippedSides === "both";

    const start = hasLeft ? leftHip : 0;
    const end = hasRight ? width - rightHip : width;

    const list =
  Array.isArray(frontRafterLayout?.allRafters)
    ? frontRafterLayout.allRafters.map((rafter) => ({
        centreMM: Number(rafter.centreMM) || 0,

        type:
          rafter.zone === "left-jack"
            ? "leftJack"
            : rafter.zone === "right-jack"
              ? "rightJack"
              : "plain",

        role: rafter.role,
        id: rafter.id,
      }))
    : [];

    return {
      hasLeftHip: hasLeft,
      hasRightHip: hasRight,
      centreStart: start,
      centreEnd: end,
      centreWidth: Math.max(0, end - start),
      rafters: list,
    };
  }, [iw, leftHipWidth, rightHipWidth, hippedSides, rafterSpacing, firstCentre, frontRafterLayout,]);

  const leftSidePitchDeg =
  Number.isFinite(Number(suppliedLeftSidePitchDeg))
    ? Number(suppliedLeftSidePitchDeg)
    : Number(geom.leftSidePitchDeg || 0);

const rightSidePitchDeg =
  Number.isFinite(Number(suppliedRightSidePitchDeg))
    ? Number(suppliedRightSidePitchDeg)
    : Number(geom.rightSidePitchDeg || 0);

  const minPitchDeg = tileSystem === "liteslate" ? 12 : 15;

  const leftPitchColour =
  leftSidePitchDeg < minPitchDeg ? "#dc2626" : "#16a34a";

  const rightPitchColour =
  rightSidePitchDeg < minPitchDeg ? "#dc2626" : "#16a34a";

  const frontPitchColour =
  Number(pitchDeg) < minPitchDeg ? "#dc2626" : "#16a34a";

  const VB_W = 900;
  const VB_H = 520;
  const M_TOP = 70;
  const M_RIGHT = 80;
  const M_BOTTOM = 130;
  const M_LEFT = 80;

  const innerW = VB_W - M_LEFT - M_RIGHT;
  const innerH = VB_H - M_TOP - M_BOTTOM;
  const scale = Math.min(innerW / Math.max(1, iw), innerH / Math.max(1, ip));

  const ox = M_LEFT;
  const oy = M_TOP;
  const ow = iw * scale;
  const oh = ip * scale;

  const x = (mm) => ox + mm * scale;
  const yFront = oy + oh;
  const yBack = oy;
  const sidePositionY = (positionMM) =>
  yBack + Math.max(0, Math.min(Number(ip) || 0, Number(positionMM) || 0)) * scale;
const resolvedLeftAllowanceMM =
  Number.isFinite(Number(leftExternalAllowanceMM))
    ? Number(leftExternalAllowanceMM)
    : Number(geom.leftCalculatedSoffitMM || 0);

const resolvedRightAllowanceMM =
  Number.isFinite(Number(rightExternalAllowanceMM))
    ? Number(rightExternalAllowanceMM)
    : Number(geom.rightCalculatedSoffitMM || 0);

const resolvedFrontAllowanceMM =
  Number.isFinite(Number(externalProjectionMM))
    ? Math.max(0, Number(externalProjectionMM) - Number(ip || 0))
    : Number(geom.frontSoffitMM || 0);

const extLeft = ox - resolvedLeftAllowanceMM * scale;
const extRight = ox + ow + resolvedRightAllowanceMM * scale;
const extFront = yFront + resolvedFrontAllowanceMM * scale;
const extBack = yBack;

  const labelFont = "14px Inter, system-ui, Arial";
  const smallFont = "12px Inter, system-ui, Arial";
  const rafterStroke = Math.max(2, Math.min(6, 0.005 * ow + 2));

  const arrId = onSelectGlassBay ? "arr-hlt-picker" : "arr-hlt";
  const arrYId = onSelectGlassBay ? "arrY-hlt-picker" : "arrY-hlt";

  const dim = (n) => `${round(n, 0)}`;

  const DimX = ({ x1, x2, y, text }) => {
    const mid = (x1 + x2) / 2;
    return (
      <g>
        <line
          x1={x1}
          y1={y}
          x2={x2}
          y2={y}
          stroke="#374151"
          strokeWidth="1.5"
          markerStart={`url(#${arrId}-start)`}
          markerEnd={`url(#${arrId}-end)`}
        />
        <text
          x={mid}
          y={y - 6}
          textAnchor="middle"
          style={{ font: labelFont }}
          fill="#111827"
        >
          {text}
        </text>
      </g>
    );
  };

  const DimY = ({ x, y1, y2, text }) => {
    const mid = (y1 + y2) / 2;
    return (
      <g>
        <line
          x1={x}
          y1={y1}
          x2={x}
          y2={y2}
          stroke="#374151"
          strokeWidth="1.5"
          markerStart={`url(#${arrYId}-start)`}
          markerEnd={`url(#${arrYId}-end)`}
        />
        <text
          x={x - 6}
          y={mid}
          textAnchor="end"
          style={{ font: labelFont }}
          fill="#111827"
          transform={`rotate(-90 ${x - 6} ${mid})`}
        >
          {text}
        </text>
      </g>
    );
  };

  return (
    <svg width="100%" height="360" viewBox={`0 0 ${VB_W} ${VB_H}`}>
      <defs>
  {/* Horizontal arrows */}
  <marker
    id={`${arrId}-start`}
    markerWidth="10"
    markerHeight="10"
    refX="1"
    refY="3"
    orient="auto"
  >
    <path d="M6,0 L0,3 L6,6" fill="none" stroke="#374151" strokeWidth="1.5" />
  </marker>

  <marker
    id={`${arrId}-end`}
    markerWidth="10"
    markerHeight="10"
    refX="5"
    refY="3"
    orient="auto"
  >
    <path d="M0,0 L6,3 L0,6" fill="none" stroke="#374151" strokeWidth="1.5" />
  </marker>

  {/* Vertical arrows */}
  <marker
    id={`${arrYId}-start`}
    markerWidth="10"
    markerHeight="10"
    refX="1"
    refY="3"
    orient="auto"
  >
    <path d="M6,0 L0,3 L6,6" fill="none" stroke="#374151" strokeWidth="1.5" />
  </marker>

  <marker
    id={`${arrYId}-end`}
    markerWidth="10"
    markerHeight="10"
    refX="5"
    refY="3"
    orient="auto"
  >
    <path d="M0,0 L6,3 L0,6" fill="none" stroke="#374151" strokeWidth="1.5" />
  </marker>
</defs>

      {separateOutlineStrokes ? (
        <>
          {/* The fill has no outline. Each visible perimeter edge is its own stroke. */}
          <rect x={ox} y={oy} width={ow} height={oh} fill="#f8fafc" />
          {/* Near-identical greys give each export stroke a distinct paint colour. */}
          <line x1={extLeft} y1={extBack} x2={extRight} y2={extBack} stroke="#9ca3af" strokeWidth="2" strokeLinecap="square" />
          <line x1={extRight} y1={extBack} x2={extRight} y2={extFront} stroke="#9da4b0" strokeWidth="2" strokeLinecap="square" />
          <line x1={extRight} y1={extFront} x2={extLeft} y2={extFront} stroke="#9ba2ae" strokeWidth="2" strokeLinecap="square" />
          <line x1={extLeft} y1={extFront} x2={extLeft} y2={extBack} stroke="#9ea5b1" strokeWidth="2" strokeLinecap="square" />
          {/* Wallplate and front ringbeam strokes already draw the other two edges. */}
          <line x1={ox} y1={yBack} x2={ox} y2={yFront} stroke="#111827" strokeWidth="2" />
          <line x1={ox + ow} y1={yBack} x2={ox + ow} y2={yFront} stroke="#111827" strokeWidth="2" />
        </>
      ) : (
        <>
          <rect x={extLeft} y={extBack} width={extRight - extLeft} height={extFront - extBack} fill="none" stroke="#9ca3af" strokeWidth="2" />
          <rect x={ox} y={oy} width={ow} height={oh} fill="#f8fafc" stroke="#111827" strokeWidth="2" />
        </>
      )}

      {showRunningOutlet&&<circle cx={extLeft-7} cy={extBack+7} r="4" fill="#111827">
        <title>Running gutter outlet included</title>
      </circle>}

      {/* Wallplate: centre flat section */}
      <line
        x1={x(centreStart)}
        y1={yBack}
        x2={x(centreEnd)}
        y2={yBack}
        stroke="#111827"
        strokeWidth="5"
      />

      {/* Left hip return */}
      {hasLeftHip && (
        <>
          <line
  x1={ox}
  y1={yBack}
  x2={x(centreStart)}
  y2={yBack}
  stroke="#2563eb"
  strokeWidth={rafterStroke}
/>
          <line x1={ox} y1={yFront} x2={x(centreStart)} y2={yBack} stroke="#111827" strokeWidth="4" />
          <circle cx={x(centreStart)} cy={yBack} r="4" fill="#111827" />
          
         <text
  x={x(centreStart / 2)}
  y={yBack + oh * 0.18}
  textAnchor="middle"
  style={{ font: smallFont, fontWeight: 700 }}
  fill={leftPitchColour}
>
  {round(leftSidePitchDeg, 1)}°
</text>
        </>
      )}

      {/* Right hip return */}
      {hasRightHip && (
        <>
          <line
  x1={x(centreEnd)}
  y1={yBack}
  x2={ox + ow}
  y2={yBack}
  stroke="#2563eb"
  strokeWidth={rafterStroke}
/>
          <line x1={ox + ow} y1={yFront} x2={x(centreEnd)} y2={yBack} stroke="#111827" strokeWidth="4" />
          <circle cx={x(centreEnd)} cy={yBack} r="4" fill="#111827" />
          
          <text
  x={x((centreEnd + iw) / 2)}
  y={yBack + oh * 0.18}
  textAnchor="middle"
  style={{ font: smallFont, fontWeight: 700 }}
  fill={rightPitchColour}
>
  {round(rightSidePitchDeg, 1)}°
</text>
        </>
      )}
{/* Left side-facet jack rafters */}
{hasLeftHip &&
  (leftSideRingBeamLayout?.intermediateJackRafters || []).map(
    (jack, index) => {
      const positionMM = Number(jack.centreMM) || 0;
      const progress =
        (Number(ip) || 0) > 0
          ? Math.max(
              0,
              Math.min(1, positionMM / Number(ip))
            )
          : 0;

      // Left hip runs from the boss at the wall
      // to the front-left corner.
      const hipIntersectionX =
        x(centreStart * (1 - progress));

      const jackY = sidePositionY(positionMM);

      return (
  <g key={`left-side-jack-${positionMM}-${index}`} aria-label={`Left side jack at ${dim(positionMM)}mm`}>
    <line
      x1={ox}
      y1={jackY}
      x2={hipIntersectionX}
      y2={jackY}
      stroke="#2563eb"
      strokeWidth={rafterStroke}
    />

    {isAdmin && (
      <text
        x={ox + 8}
        y={jackY - 6}
        textAnchor="start"
        style={{ font: smallFont }}
        fill="#111827"
      >
        {dim(positionMM)}
      </text>
    )}
  </g>
);
    }
  )}

{/* Right side-facet jack rafters */}
{hasRightHip &&
  (rightSideRingBeamLayout?.intermediateJackRafters || []).map(
    (jack, index) => {
      const positionMM = Number(jack.centreMM) || 0;
      const progress =
        (Number(ip) || 0) > 0
          ? Math.max(
              0,
              Math.min(1, positionMM / Number(ip))
            )
          : 0;

      // Right hip runs from the boss at the wall
      // to the front-right corner.
      const hipIntersectionX =
        x(
          centreEnd +
            (Number(iw) - centreEnd) * progress
        );

      const jackY = sidePositionY(positionMM);

      return (
  <g key={`right-side-jack-${positionMM}-${index}`} aria-label={`Right side jack at ${dim(positionMM)}mm`}>
    <line
      x1={hipIntersectionX}
      y1={jackY}
      x2={ox + ow}
      y2={jackY}
      stroke="#2563eb"
      strokeWidth={rafterStroke}
    />

    {isAdmin && (
      <text
        x={ox + ow - 8}
        y={jackY - 6}
        textAnchor="end"
        style={{ font: smallFont }}
        fill="#111827"
      >
        {dim(positionMM)}
      </text>
    )}
  </g>
);
    }
  )}
      {/* Rafters and jack rafters */}
{rafters.map((rafter, i) => {
  const mm = Number(rafter.centreMM) || 0;
  const rx = x(mm);

  let rafterTopY = yBack;

  // Left jack: terminate where this rafter intersects the left hip.
  if (
    rafter.type === "leftJack" &&
    hasLeftHip &&
    centreStart > 0
  ) {
    const progressAcrossHip = mm / centreStart;

    rafterTopY =
      yFront -
      Math.max(0, Math.min(1, progressAcrossHip)) * oh;
  }

  // Right jack: terminate where this rafter intersects the right hip.
  if (
    rafter.type === "rightJack" &&
    hasRightHip &&
    iw > centreEnd
  ) {
    const progressAcrossHip =
      (iw - mm) / (iw - centreEnd);

    rafterTopY =
      yFront -
      Math.max(0, Math.min(1, progressAcrossHip)) * oh;
  }

  return (
    <g key={`${rafter.type}-${mm}-${i}`}>
      <line
        x1={rx}
        y1={rafterTopY}
        x2={rx}
        y2={yFront}
        stroke="#2563eb"
        strokeWidth={rafterStroke}
      />
{isAdmin && (
  <text
    x={rx}
    y={yFront + 22}
    textAnchor="middle"
    style={{ font: labelFont }}
    fill="#111827"
  >
    {dim(mm)}
  </text>
)}
      
    </g>
  );
})}

      {/* Labels */}
    
    {/* Non-hip side labels */}
{leftBoundaryType !== "hipped" && (
  <text
    x={ox - 14}
    y={oy + oh / 2}
    textAnchor="middle"
    dominantBaseline="middle"
    transform={`rotate(-90 ${ox - 14} ${oy + oh / 2})`}
    style={{
      font: "12px Inter, system-ui, Arial",
      fontWeight: 700,
    }}
    fill="#374151"
  >
    {leftBoundaryType === "wall" ? "WALL" : "END"}
  </text>
)}

{rightBoundaryType !== "hipped" && (
  <text
    x={ox + ow + 14}
    y={oy + oh / 2}
    textAnchor="middle"
    dominantBaseline="middle"
    transform={`rotate(90 ${ox + ow + 14} ${oy + oh / 2})`}
    style={{
      font: "12px Inter, system-ui, Arial",
      fontWeight: 700,
    }}
    fill="#374151"
  >
    {rightBoundaryType === "wall" ? "WALL" : "END"}
  </text>
)}

      {/* Internal dimensions */}
<DimX
  x1={ox}
  x2={ox + ow}
  y={oy - 20}
  text={`${dim(iw)} int`}
/>

<DimY
  x={ox + ow + 50}
  y1={oy}
  y2={oy + oh}
  text={`${dim(ip)} int`}
/>

{/* Hip positions + external wallplate length */}
{hasLeftHip && (
  <DimX
    x1={ox}
    x2={x(centreStart)}
    y={extFront + 28}
    text={`${dim(centreStart)} HP`}
  />
)}

{centreWidth > 0 && <DimX
  x1={x(centreStart)}
  x2={x(centreEnd)}
  y={extFront + 28}
  text={`${dim(centreWidth)} EWPL`}
/>}

{hasRightHip && (
  <DimX
    x1={x(centreEnd)}
    x2={ox + ow}
    y={extFront + 28}
    text={`${dim(iw - centreEnd)} HP`}
  />
)}

{/* External dimensions */}
<DimX
  x1={extLeft}
  x2={extRight}
  y={extFront + 68}
  text={`${dim(
    Number.isFinite(Number(externalWidthMM))
      ? Number(externalWidthMM)
      : geom.externalWidthMM
  )} ext`}
/>

<DimY
  x={Math.max(25, extLeft - 50)}
  y1={extBack}
  y2={extFront}
  text={`${dim(
    Number.isFinite(Number(externalProjectionMM))
      ? Number(externalProjectionMM)
      : geom.externalProjectionMM
  )} ext`}
/>


      {fixedGlazingOpenings.map(unit=><polygon key={unit.bayNumber} aria-label={`Fixed glazing in bay B${unit.bayNumber}`}
        points={unit.corners.map(([u,v])=>`${x(u)},${yBack+v*scale}`).join(' ')}
        fill="#bfdbfe" stroke="#2563eb" strokeWidth="1.2"/>)}
      {onSelectGlassBay&&glazingBays.map(({bayNumber,labelPoint:[u,v]})=>
        <GlassBayMarker key={bayNumber} number={bayNumber} x={x(u)} y={yBack+v*scale}
          selected={bayNumber===selectedGlassBay} onSelect={onSelectGlassBay}/>)}
      {!onSelectGlassBay&&glazingBays.map(({bayNumber,labelPoint:[u,v]})=><text key={bayNumber} x={x(u)} y={yBack+v*scale}
        textAnchor="middle" dominantBaseline="middle" fill="#1e40af" fontSize="11">B{bayNumber}</text>)}
      {roofVentOpenings.map(vent=><polygon key={vent.id} aria-label={`Roof vent on ${vent.facet} facet`}
        points={vent.corners.map(([u,v])=>`${x(u)},${yBack+v*scale}`).join(' ')}
        fill="#dbeafe" stroke="#111827" strokeWidth="2"/>)}
      {/* Front ring beam */}
<line x1={ox} y1={yFront} x2={ox + ow} y2={yFront} stroke="#111827" strokeWidth="5" />

<text
  x={ox + ow / 2}
  y={yBack + oh * 0.5}
  textAnchor="middle"
  style={{ font: "14px Inter, system-ui, Arial", fontWeight: 700 }}
  fill={frontPitchColour}
>
  {round(pitchDeg, 1)}°
</text>

      {roofVentOpenings.filter(vent=>vent.centreMM!=null).map(vent => {
          const front=vent.facet==='front';
          const move=front?onMoveFrontVent:onMoveSideVent;
          if(!move)return null;
          const index=roofVentOpenings.filter(item=>item.facet===vent.facet).indexOf(vent);
          const xs=vent.corners.map(([u])=>x(u));
          const ys=vent.corners.map(([,v])=>yBack+v*scale);
          const left=Math.min(...xs),right=Math.max(...xs),top=Math.min(...ys),bottom=Math.max(...ys);
          const size=Math.min(34,(front?right-left:bottom-top)*0.45);
          return <g key={vent.id}>
            {[
              {direction:front?'left':'up',centre:vent.previousCentreMM,glyph:front?'‹':'↑',first:true},
              {direction:front?'right':'down',centre:vent.nextCentreMM,glyph:front?'›':'↓',first:false},
            ].map(({direction,centre,glyph,first})=>{
              const label = `Move ${vent.facet} facet vent ${index + 1} ${direction}`;
              const buttonX=front?(first?left+1:right-size-1):(left+right-size)/2;
              const buttonY=front?(top+bottom-size)/2:(first?top+1:bottom-size-1);
              const disabled = centre == null;
              return <foreignObject key={direction} x={buttonX} y={buttonY} width={size} height={size}>
                <button type="button" aria-label={label} title={label} disabled={disabled}
                  onClick={() => front?move(index,centre):move(vent.facet,index,centre)}
                  style={{
                    display: 'block', width: '100%', height: '100%', padding: 0, borderRadius: 6,
                    border: '1px solid #0ea5e9', background: disabled ? '#e2e8f0' : '#0284c7',
                    color: disabled ? '#475569' : '#fff', fontSize: Math.min(22, size * 0.65),
                    fontWeight: 600, cursor: disabled ? 'default' : 'pointer',
                  }}
                >{glyph}</button>
              </foreignObject>;
            })}
          </g>;
        })}
          {onMoveFixedGlazing&&fixedGlazingOpenings.map(unit=>{
        const [u,v]=unit.corners.reduce(([a,b],[x,y])=>[a+x/unit.corners.length,b+y/unit.corners.length],[0,0]);
        const front=unit.facetId==='front';
        return [-1,1].map(direction=><foreignObject key={`${unit.bayNumber}:${direction}`}
          x={x(u)-13+(front?direction*17:0)} y={yBack+v*scale-13+(front?0:direction*17)} width="26" height="26">
          <button type="button" aria-label={`Move fixed unit in bay B${unit.bayNumber} ${front?(direction<0?'left':'right'):(direction<0?'up':'down')}`}
            style={{width:'100%',height:'100%',padding:0,border:0,borderRadius:4,background:'#0284b6',color:'white',cursor:'pointer'}}
            onClick={()=>onMoveFixedGlazing(unit,direction)}>{front?(direction<0?'‹':'›'):(direction<0?'↑':'↓')}</button>
        </foreignObject>);
      })}
</svg>
  );
}