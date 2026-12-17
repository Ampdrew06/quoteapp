import GlassBayMarker from './GlassBayMarker';
import QuotationOutline from './QuotationOutline';
import {resolveLeanToRafterLayout} from '../lib/geometry/leanToRafterLayout';
// src/components/PlanDiagramLeanTo.jsx
import React, { useMemo } from "react";

const round = (v, dp = 0) => {
  const p = 10 ** dp;
  return Math.round((Number(v) || 0) * p) / p;
};

export default function PlanDiagramLeanTo({
  separateOutlineStrokes = false,
  roofVentLayout,
  fixedGlazingOpening,
  fixedGlazingOpenings=fixedGlazingOpening?[fixedGlazingOpening]:[],
  onMoveFixedGlazing,
  glassBays = [], selectedGlassBay, onSelectGlassBay, pickerId,
  canMoveFixedGlazing,
  canMoveVent,
  onMoveVent,
  iw, ip,
  sft, lip,

  leftSupportDepthMM,
  rightSupportDepthMM,

  soffit, frameOn,
  leftOH = 0, rightOH = 0,
  leftWall = false, rightWall = false,
  rafterSpacing = 665, firstCentre = 690, rafterPositionsMM=null,
  outlet = "left", gutterColor = "black",
  pitchDeg = 15,
}) {
  // --- compute per-side deltas (full rule set) ---
  const { extW, extP, leftDelta, rightDelta } = useMemo(() => {
  const FT = Number(sft) || 70;

const LEFT_FT =
  Number(leftSupportDepthMM) || FT;

const RIGHT_FT =
  Number(rightSupportDepthMM) || FT;

const LIP = Number(lip) || 25;
const L_OH = Number(leftOH) || 0;
const R_OH = Number(rightOH) || 0;

const leftDelta = leftWall
  ? 0
  : (L_OH > 0
      ? LEFT_FT + L_OH
      : LEFT_FT + LIP);

const rightDelta = rightWall
  ? 0
  : (R_OH > 0
      ? RIGHT_FT + R_OH
      : RIGHT_FT + LIP);

  const extW = iw + leftDelta + rightDelta;
  const extP = ip + (Number(frameOn) || 70) + (Number(soffit) || 150);

  return { extW, extP, leftDelta, rightDelta };
}, [
  iw,
  ip,
  sft,
  lip,
  leftSupportDepthMM,
  rightSupportDepthMM,
  soffit,
  frameOn,
  leftOH,
  rightOH,
  leftWall,
  rightWall,
]);

  // --- drawing area setup ---
  const VB_W = 900, VB_H = 520;
  const M_TOP = 70, M_RIGHT = 80, M_BOTTOM = 90, M_LEFT = 80;
  const innerW = VB_W - M_LEFT - M_RIGHT;
  const innerH = VB_H - M_TOP - M_BOTTOM;
  const scale = Math.min(innerW / Math.max(1, extW), innerH / Math.max(1, extP));

  const ox = M_LEFT, oy = M_TOP;
  const ow = extW * scale, oh = extP * scale;

  // --- internal rect (wall top → eaves bottom) ---
  const ix = ox + leftDelta * scale;
  const iy = oy + (frameOn * scale); // wall is top; frameOn offsets downward
  const iw_px = iw * scale;
  const ip_px = ip * scale;

  // --- rafters ---
  const layout=resolveLeanToRafterLayout({widthMM:iw,positions:roofVentLayout?.positions ?? rafterPositionsMM,firstCentreMM:firstCentre,spacingMM:rafterSpacing});
  const centres = layout?.valid?[...layout.interiorMM]:[];


  const rafterStroke = Math.max(2, Math.min(6, 0.005 * iw_px + 2));
  const labelFont = "14px Inter, system-ui, Arial";
  const faint = "#6b7280";

  const uid = onSelectGlassBay ? `pdlt-${pickerId??"picker"}` : "pdlt";
  const arrId = `arr-${uid}`;
  const arrYId = `arrY-${uid}`;

  const DimX = ({ x1, x2, y, text }) => {
    const mid = (x1 + x2) / 2;
    return (
      <g>
        <line
          x1={x1} y1={y} x2={x2} y2={y}
          stroke="#374151" strokeWidth="1.5"
          markerStart={`url(#${arrId}-start)`}
          markerEnd={`url(#${arrId}-end)`}
        />
        <text x={mid} y={y - 6} textAnchor="middle"
          style={{ font: labelFont }} fill="#111827">{text}</text>
      </g>
    );
  };

  const DimY = ({ x, y1, y2, text }) => {
    const mid = (y1 + y2) / 2;
    return (
      <g>
        <line
          x1={x} y1={y1} x2={x} y2={y2}
          stroke="#374151" strokeWidth="1.5"
          markerStart={`url(#${arrYId}-start)`}
          markerEnd={`url(#${arrYId}-end)`}
        />
        <text
          x={x - 6} y={mid} textAnchor="end"
          style={{ font: labelFont }} fill="#111827"
          transform={`rotate(-90 ${x - 6} ${mid})`}
        >
          {text}
        </text>
      </g>
    );
  };

  const dim = (n) => `${round(n, 0)}`;

  // --- render ---
  return (
    <svg width="100%" height="360" role={onSelectGlassBay?"group":"img"} aria-label={pickerId==='roof-vents'?'Roof vent bay plan':'Lean-To roof plan'} viewBox={`0 0 ${VB_W} ${VB_H}`}>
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

      {/* --- external rectangle (wall = top, eaves = bottom) --- */}
      <QuotationOutline editable={separateOutlineStrokes} x={ox} y={oy} width={ow} height={oh} fill="#f8fafc" stroke="#111827" strokeWidth="2" />

      {/* --- internal rectangle --- */}
      <QuotationOutline
        editable={separateOutlineStrokes}
        x={ix}
        y={oy + oh - ip_px - (soffit * scale)}   // push down so eaves at bottom
        width={iw_px}
        height={ip_px}
        fill="#ffffff"
        stroke="#1f2937"
        strokeWidth="1.5"
      />

      {/* --- rafters --- */}
      {centres.map((mm, i) => {
        const x = ix + mm * scale;
        return (
          <g key={i}>
            <line x1={x} y1={oy} x2={x} y2={oy + oh} stroke="#2563eb" strokeWidth={rafterStroke} />
            <text x={x} y={oy + oh + 22} textAnchor="middle"
              style={{ font: labelFont }} fill="#111827">{dim(mm)}</text>
          </g>
        );
      })}

      {/* --- pitch at centre of roof --- */}
<text
  x={ox + ow / 2}
  y={oy + oh / 2}
  textAnchor="middle"
  dominantBaseline="middle"
  style={{
    font: "16px Inter, system-ui, Arial",
    fontWeight: 700,
  }}
  fill="#111827"
>
  {round(pitchDeg, 1)}°
</text>

      {/* --- side labels on actual external edges --- */}
<g>
  <text
    x={ox - 10}
    y={oy + oh / 2}
    textAnchor="end"
    dominantBaseline="middle"
    style={{ font: "12px Inter, system-ui, Arial" }}
    fill="#111827"
  >
    {leftWall ? "WALL" : "END"}
  </text>

  <text
    x={ox + ow + 10}
    y={oy + oh / 2}
    textAnchor="start"
    dominantBaseline="middle"
    style={{ font: "12px Inter, system-ui, Arial" }}
    fill="#111827"
  >
    {rightWall ? "WALL" : "END"}
  </text>
</g>

      {/* --- dimensions --- */}
      <DimX x1={ix} x2={ix + iw_px} y={oy - 22} text={`${dim(iw)} int`} />
      <DimX x1={ox} x2={ox + ow} y={oy + oh + 46} text={`${dim(extW)} ext`} />
      <DimY x={ox - 50} y1={oy} y2={oy + oh} text={`${dim(extP)} ext`} />
      <DimY x={ox + ow + 50} y1={oy + oh - ip_px - (soffit * scale)} y2={oy + oh - (soffit * scale)} text={`${dim(ip)} int`} />

      {/* --- gutter indicators (bottom edge) --- */}
      {(() => {
        const eavesY = oy + oh;
        const fill =
          gutterColor === "white" ? "#e5e7eb" :
          gutterColor === "anthracite" ? "#374151" :
          gutterColor === "brown" ? "#7c3e1d" : "#111827";

        const dot = (cx) => (
          <circle key={cx} cx={cx} cy={eavesY + 14} r={6} fill={fill} stroke="#111827" strokeWidth="1" />
        );

        const leftX = ox + 10;
        const rightX = ox + ow - 10;
        const centerX = ox + ow / 2;

        if (outlet === "none") return null;
        if (outlet === "left") return dot(leftX);
        if (outlet === "right") return dot(rightX);
        if (outlet === "center") return dot(centerX);
        if (outlet === "both") return <g>{[dot(leftX), dot(rightX)]}</g>;
        return null;
      })()}

      {fixedGlazingOpenings.map((opening,index)=>{
        const x=ix+opening.xMM*scale,y=oy+oh-ip_px-soffit*scale;
        const width=opening.widthMM*scale,height=opening.planHeightMM*scale;
        const size=Math.min(28,width*.42);
        return <g key={opening.bayNumber} aria-label={`Fixed glazing in bay ${opening.bayNumber}`}>
          <rect {...{x,y,width,height}} fill="#bfdbfe" fillOpacity=".8" stroke="#1e40af" strokeWidth="2"/>
          {onMoveFixedGlazing&&[-50,50].map(delta=>{
            const label=`Move fixed unit in bay ${opening.bayNumber} ${delta<0?'left':'right'} 50 mm`;
            return <foreignObject key={delta} x={delta<0?x+1:x+width-size-1} y={y+(height-size)/2} width={size} height={size}>
              <button type="button" aria-label={label} title={label} disabled={!canMoveFixedGlazing(index,delta)}
                onClick={()=>onMoveFixedGlazing(index,delta)} style={{width:'100%',height:'100%',padding:0}}>{delta<0?'‹':'›'}</button>
            </foreignObject>;
          })}
        </g>;
      })}
      {roofVentLayout?.openings.map((opening, index, openings) => {
        const x = ix + opening.xMM * scale;
        const y = oy + oh - ip_px - soffit * scale + opening.planYMM * scale;
        const width = opening.widthMM * scale;
        const height = opening.planHeightMM * scale;
        const previous = openings[index - 1];
        const next = openings[index + 1];
        const leftGap = previous ? (opening.xMM - previous.xMM - previous.widthMM) * scale : x;
        const rightGap = next ? (next.xMM - opening.xMM - opening.widthMM) * scale : VB_W - x - width;

        return <g key={opening.id} aria-label={`Roof vent ${opening.widthMM} × ${opening.heightMM} mm, ${opening.finish}`}>
          <rect {...{x,y,width,height}} fill="#dbeafe" stroke="#111827" strokeWidth="2" />
          <path d={`M ${x} ${y + height} L ${x + width / 2} ${y} L ${x + width} ${y + height}`} fill="none" stroke="#111827" />
          {onMoveVent && [-50, 50].map(delta => {
            const left = delta < 0;
            const direction = left ? 'left' : 'right';
            const label = `Move vent ${index + 1} ${direction} 50 mm`;
            const disabled = !canMoveVent(opening.id, delta);
            const gap = left ? leftGap : rightGap;
            // Keep controls apart when neighbouring openings have a narrow gap.
            const size = gap >= 80 ? 34 : Math.min(34, width * 0.45);
            const buttonX = gap >= 80
              ? (left ? x - size - 4 : x + width + 4)
              : (left ? x + 1 : x + width - size - 1);
            return <foreignObject key={delta} x={buttonX} y={y + (height - size) / 2} width={size} height={size}>
              <button
                type="button"
                aria-label={label}
                title={label}
                disabled={disabled}
                onClick={() => onMoveVent(opening.id, opening.centreMM + delta)}
                style={{
                  display: 'block', width: '100%', height: '100%', padding: 0, borderRadius: 6,
                  border: '1px solid #0ea5e9', background: disabled ? '#e2e8f0' : '#0284c7',
                  color: disabled ? '#475569' : '#fff', fontSize: Math.min(22, size * 0.65),
                  fontWeight: 600, cursor: disabled ? 'default' : 'pointer',
                }}
              >{left ? '‹' : '›'}</button>
            </foreignObject>;
          })}
        </g>;
      })}

      {onSelectGlassBay&&glassBays.map(bay=>{
        const centre=(bay.left+bay.right)/2;
        return <GlassBayMarker key={bay.index} x={ix+centre*scale} y={iy+ip_px*0.8}
          number={bay.index} selected={String(centre)===selectedGlassBay}
          onSelect={()=>onSelectGlassBay(centre)}/>;
      })}
      {/* --- faint baseline under bottom labels --- */}
      <polyline
        points={`${ox},${oy + oh} ${ox},${oy + oh + 8} ${ox + ow},${oy + oh + 8} ${ox + ow},${oy + oh}`}
        fill="none"
        stroke={faint}
        strokeWidth="1"
      />
    </svg>
  );
}
