import React from 'react';

export function pShapeQuotationOutline(roof, inputs) {
  const { widthMM: width, edwardianWidthMM: main, projectionMM: depth, tailProjectionMM: tail } = roof;
  const side = Number(roof.eaves?.main.base??inputs.returnBaseWidthMM ?? 220);
  const front = Number(roof.eaves?.tail.base??inputs.tailBaseWidthMM ?? 220);
  const mainFront = roof.eaves ? side : front;
  const externalTail = width + (roof.tailHipRunMM > 0 ? (roof.eaves?.tailEnd?.base??side) : (roof.openTailAllowanceMM ?? 0));
  const mirror = x => roof.tailSide === 'left' ? width - x : x;
  const outline = [[-side, 0], [-side, depth + mainFront], [main + side, depth + mainFront],
    [main + side, tail + front], [externalTail, tail + front], [externalTail, 0]]
    .map(([x, yMM]) => ({ xMM: mirror(x), yMM }));
  return { outline, widthMM: externalTail + side, projectionMM: depth + mainFront };
}

const mm = value => Math.round(value);
const paint = { paintOrder: 'stroke', stroke: '#fff', strokeWidth: 3, strokeLinejoin: 'round' };

export default function EdwardianPShapeQuotationCAD({ roof, inputs, selectedRafter, glazingPreviews = [], bayMarkers = [], selectedBay, onSelectBay, onMoveGlazing, moveKind }) {
  const external = pShapeQuotationOutline(roof, inputs);
  const minX = Math.min(...external.outline.map(p => p.xMM));
  const maxX = Math.max(...external.outline.map(p => p.xMM));
  const scale = Math.min(530 / external.widthMM, 350 / external.projectionMM);
  const x = value => (value - minX) * scale;
  const y = value => value * scale;
  const coords = points => points.map(p => `${x(p.xMM)},${y(p.yMM)}`).join(' ');
  const member = ({ start, end }, colour, width, dash) => <line x1={x(start.xMM)} y1={y(start.yMM)}
    x2={x(end.xMM)} y2={y(end.yMM)} stroke={colour} strokeWidth={width} strokeDasharray={dash}/>;
  const dimension = (a, b, label) => {
    const horizontal = a[1] === b[1];
    const [x1, y1] = a;
    const [x2, y2] = b;
    const tx = (x1 + x2) / 2;
    const ty = (y1 + y2) / 2;
    const dx = horizontal ? 4 * Math.sign(x2 - x1) : 0;
    const dy = horizontal ? 0 : 4 * Math.sign(y2 - y1);
    return <g stroke="#59636f" strokeWidth=".8">
      <line x1={x1} y1={y1} x2={x2} y2={y2}/>
      {[[x1,y1,dx,dy],[x2,y2,-dx,-dy]].map(([px,py,sx,sy],i) =>
        <path key={i} d={`M ${px+sx+sy*.6} ${py+sy+sx*.6} L ${px} ${py} L ${px+sx-sy*.6} ${py+sy-sx*.6}`} fill="none"/>)}
      <text x={tx} y={ty-5} textAnchor="middle" fontSize="11" stroke="none" fill="#111827"
        transform={horizontal?undefined:`rotate(-90 ${tx} ${ty})`}>{label}</text>
    </g>;
  };
  const drawingWidth = x(maxX);
  const drawingHeight = y(external.projectionMM);
  const tailOnLeft = roof.tailSide === 'left';
  const tailEndX = tailOnLeft ? -23 : drawingWidth + 23;
  const mainCornerX = x(tailOnLeft ? roof.tailWidthMM : roof.edwardianWidthMM);
  const tailEdgeX = x(tailOnLeft ? 0 : roof.widthMM);

  return <svg role="img" aria-label="Edwardian P-Shape quotation roof plan"
    viewBox={`-72 -58 ${drawingWidth+144} ${drawingHeight+119}`}
    style={{ display: 'block', width: '100%', maxHeight: '100%', fontFamily: 'Arial, sans-serif' }}>
    <polygon points={coords(external.outline)} fill="#fbfcfd" stroke="#89939d" strokeWidth="1"/>
    <polygon points={coords(roof.outline)} fill="#f5f7fa" stroke="#1f2937" strokeWidth="1.2"/>
    {roof.framing.members.map(rafter => <g key={rafter.id}>
      <title>{`${rafter.id} · ${rafter.group}`}</title>
      {member(rafter, rafter.id === selectedRafter ? '#b45309' : '#2463b9', rafter.id === selectedRafter ? 3 : 1.55)}
    </g>)}
    {member(roof.ridge, '#111827', 2.2)}
    {roof.hips.map((hip, index) => <g key={index}>{member(hip, '#111827', 2.2)}</g>)}
    {member(roof.valley, '#03688e', 2.5)}
    {member({ start: roof.valley.end, end: roof.valley.externalFoot }, '#03688e', 1.5, '4 3')}
    {roof.facets.map(facet => {
      const centre = facet.outline.reduce((sum,p) => [sum[0]+x(p.xMM)/facet.outline.length,
        sum[1]+y(p.yMM)/facet.outline.length], [0,0]);
      const label = `${facet.pitchDeg.toFixed(1)}°`;
      const labelWidth = label.length * 7 + 4;
      return <g key={facet.id} transform={`translate(${centre.join(' ')})`}>
        <rect x={-labelWidth/2} y="-8" width={labelWidth} height="16" rx="2" fill="#f5f7fa"/>
        <text textAnchor="middle" dominantBaseline="central" fontSize="13"
          fontWeight="700" fill="#111827">{label}</text>
      </g>;
    })}
    {glazingPreviews.filter(unit=>unit.corners).map(unit=>
      <polygon key={`${unit.facetId}/${unit.bayId}`} points={coords(unit.displayCorners??unit.corners)}
        fill={unit.kind==='fixed'?'#ccfbf1':'#dbeafe'} stroke="#03688e" strokeWidth="2">
        <title>{unit.kind==='fixed'?'Fixed glazed unit':'Opening roof vent'} · {unit.label}</title>
      </polygon>)}
    {bayMarkers.map(({key,label,corners,markerPoint,meetsValley})=>{
      const centreX=x(markerPoint?.xMM??(corners[0].xMM+corners[2].xMM)/2);
      const centreY=y(markerPoint?.yMM??(corners[0].yMM+corners[2].yMM)/2);
      return <g key={key} transform={`translate(${centreX} ${centreY})`} tabIndex={0} role="button"
        aria-label={meetsValley?`Office enquiry for valley bay ${label}`:`Select bay ${label}`} aria-pressed={key===selectedBay} style={{cursor:'pointer'}}
        onClick={()=>onSelectBay(key)} onKeyDown={event=>{
          if(event.key==='Enter'||event.key===' '){event.preventDefault();onSelectBay(key);}
        }}>
        <rect x="-14" y="-9" width="28" height="18" rx="4" fill={key===selectedBay?'#dbeafe':'white'} stroke={meetsValley?'#b91c1c':'#2463b9'}/>
        <text textAnchor="middle" dominantBaseline="central" fontSize="11" fill={meetsValley?'#b91c1c':'#111827'}>{label}</text>
      </g>;
    })}
    {onMoveGlazing&&glazingPreviews.filter(unit=>unit.corners&&(!moveKind||unit.kind===moveKind)).map(unit=>{
      const xs=unit.corners.map(point=>x(point.xMM));
      const ys=unit.corners.map(point=>y(point.yMM));
      const centreX=(Math.min(...xs)+Math.max(...xs))/2;
      const centreY=(Math.min(...ys)+Math.max(...ys))/2;
      const vertical=unit.moveAxis==='yMM';
      const directions=vertical?['up','down']:['left','right'];
      const glyphs=vertical?['↑','↓']:['‹','›'];
      return <g key={`move/${unit.facetId}/${unit.bayId}`}>
        {unit.moveTargets.map((target,index)=>{
          const offset=index===0?-11:11;
          const label=`Nudge ${unit.kind==='fixed'?'fixed glazing':'roof vent'} in ${unit.bayLabel??unit.bayId} ${directions[index]}`;
          const movement=target==null?'At clearance limit':`Move ${Number(Math.abs(target-(unit.stationOffsetMM??0)).toFixed(1))} mm`;
          return <foreignObject key={index}
            x={centreX-9+(vertical?0:offset)} y={centreY-9+(vertical?offset:0)} width="18" height="18">
            <button type="button" disabled={target==null} aria-label={label} title={`${label} · ${movement}`}
              onClick={()=>onMoveGlazing(unit,index)}
              style={{display:'block',width:'100%',height:'100%',padding:0,borderRadius:4,
                border:'1px solid #0ea5e9',background:target==null?'#e2e8f0':'#0284c7',
                color:target==null?'#475569':'#fff',fontWeight:600,cursor:target==null?'default':'pointer'}}>
              {glyphs[index]}
            </button>
          </foreignObject>;
        })}
      </g>;
    })}
    {inputs.tailAgainstWall&&!roof.tailHipRunMM&&<>
      <line x1={tailEdgeX} y1="0" x2={tailEdgeX} y2={y(external.outline[4].yMM)} stroke="#374151" strokeWidth="3"/>
      <text x={tailEdgeX+(tailOnLeft?-5:5)} y={y(roof.tailProjectionMM)/2} fontSize="10"
        textAnchor="middle" transform={`rotate(-90 ${tailEdgeX+(tailOnLeft?-5:5)} ${y(roof.tailProjectionMM)/2})`}
        dy={tailOnLeft?'-.15em':'.8em'} style={paint}>Side wall</text>
    </>}
    <text x={drawingWidth/2} y="-10" textAnchor="middle" fontSize="11" fill="#374151">House wall</text>
    {dimension([x(0),-30],[x(roof.widthMM),-30],`${mm(roof.widthMM)} int`)}
    {dimension([0,drawingHeight+39],[drawingWidth,drawingHeight+39],`${mm(external.widthMM)} ext`)}
    {dimension([-49,0],[-49,drawingHeight],`${mm(external.projectionMM)} ext`)}
    {dimension([drawingWidth+49,0],[drawingWidth+49,y(roof.projectionMM)],`${mm(roof.projectionMM)} int`)}
    {dimension([tailEndX,0],[tailEndX,y(roof.tailProjectionMM)],`${mm(roof.tailProjectionMM)} tail int`)}
    {dimension([Math.min(mainCornerX,tailEdgeX),y(roof.tailProjectionMM)+24],
      [Math.max(mainCornerX,tailEdgeX),y(roof.tailProjectionMM)+24],`${mm(roof.tailWidthMM)} tail int`)}
  </svg>;
}
