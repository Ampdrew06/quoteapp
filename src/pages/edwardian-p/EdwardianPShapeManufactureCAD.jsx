import React,{useId} from 'react';

export function pShapeMemberPitchDeg({start,end}){
 return Math.atan2(Math.abs(end.zMM-start.zMM),Math.hypot(end.xMM-start.xMM,end.yMM-start.yMM))*180/Math.PI;
}

const labelPaint={paintOrder:'stroke',stroke:'white',strokeWidth:3,strokeLinejoin:'round'};
const point=(xMM,yMM)=>({xMM,yMM});
const average=(a,b)=>point((a.xMM+b.xMM)/2,(a.yMM+b.yMM)/2);
const pitch=value=>value.toFixed(1)+'°';

export default function EdwardianPShapeManufactureCAD({roof,inputs,runs=[]}){
 const marker=useId();
 const left=roof.tailSide==='left',width=roof.widthMM,depth=roof.projectionMM;
 const edwardian=roof.edwardianWidthMM,tail=roof.tailProjectionMM;
 const baseByRun=Object.fromEntries(runs.map(run=>[run.id,run.base]));
 const sideBase=Number(baseByRun.outer??roof.eaves?.main.base??inputs.returnBaseWidthMM);
 const returnBase=Number(baseByRun.return??sideBase);
 const frontBase=Number(baseByRun.tail??roof.eaves?.tail.base??inputs.tailBaseWidthMM);
 const mainFrontBase=Number(baseByRun.front??(roof.eaves?sideBase:frontBase));
 const endBase=Number(baseByRun.end??roof.eaves?.tailEnd?.base??sideBase);
 const orientX=value=>left?width-value:value;
 const externalTail=width+(inputs.tailHip?endBase:(roof.openTailAllowanceMM??0));
 const external=[
  point(-sideBase,0),point(-sideBase,depth+mainFrontBase),point(edwardian+returnBase,depth+mainFrontBase),
  point(edwardian+returnBase,tail+frontBase),point(externalTail,tail+frontBase),point(externalTail,0),
 ].map(p=>point(orientX(p.xMM),p.yMM));
 const minX=Math.min(...external.map(p=>p.xMM)),maxX=Math.max(...external.map(p=>p.xMM));
 const scale=Math.min(585/(maxX-minX),435/(depth+mainFrontBase));
 const x=value=>value*scale,y=value=>value*scale;
 const coords=points=>points.map(p=>`${x(p.xMM)},${y(p.yMM)}`).join(' ');
 const member=({start,end},stroke,strokeWidth,dash)=><line x1={x(start.xMM)} y1={y(start.yMM)}
  x2={x(end.xMM)} y2={y(end.yMM)} stroke={stroke} strokeWidth={strokeWidth} strokeDasharray={dash}/>;
 const dimension=(from,to,label)=>{
  const c=average(from,to),horizontal=from.yMM===to.yMM;
  const tx=x(c.xMM),ty=y(c.yMM);
  return <g color="#334155">
   <line x1={x(from.xMM)} y1={y(from.yMM)} x2={x(to.xMM)} y2={y(to.yMM)} stroke="currentColor"
    markerStart={`url(#${marker})`} markerEnd={`url(#${marker})`}/>
   <text x={tx} y={ty-5} textAnchor="middle" fontSize="11" fill="currentColor"
    transform={horizontal?undefined:`rotate(-90 ${tx} ${ty})`} style={labelPaint}>{label}</text>
  </g>;
 };
 const offset=px=>px/scale;
 const tailEdgeDirection=left?-1:1;
 const tailDimension=(lane,projection,label)=>{
  const baseline=orientX(externalTail)+tailEdgeDirection*offset(lane);
  return dimension(point(baseline,0),point(baseline,projection),label);
 };
 const leftDimensionX=minX-offset(left?86:55),rightDimensionX=maxX+offset(left?55:86);
 const overhang=roof.tailOverhangMM??0;
 const showOverhang=overhang>0;
 const manufacturedTailEnd=width+overhang;
 const manufacturedOutline=roof.outline.map((p,i)=>showOverhang&&i>=4?point(orientX(manufacturedTailEnd),p.yMM):p);
 const dimReturn=orientX(edwardian+(roof.tailWidthMM+sideBase)/2);
 const hipLabel=(line,name,offsetY)=>{
  const c=average(line.start,line.end);
  return <text x={x(c.xMM)+5} y={y(c.yMM)+offsetY} textAnchor="middle" fill="#a32424" fontSize="12"
   fontWeight="700" style={labelPaint}>{name} {pitch(pShapeMemberPitchDeg(line))}</text>;
 };
 const stations=(group,endName,axis,filter=()=>true)=>roof.framing.members
  .filter(member=>member.group===group&&filter(member[endName]))
  .map(member=>axis==='x'?orientX(member[endName].xMM):member[endName].yMM);
 const onDatum=(value,datum)=>Math.abs(value-datum)<1e-6;
 const half=edwardian/2;
 const tailRearEnd=width-roof.tailHipRunMM;
 const stationChain=({name,values,start,end,axis,fixed,direction=1})=>{
  const centres=[...new Set(values)].filter(value=>value>=start&&value<=end).sort((a,b)=>a-b);
  if(!centres.length)return null;
  const boundaries=[...new Set([start,...centres,end])];
  const at=(station,lane)=>axis==='x'?point(x(orientX(station)),fixed+direction*lane):
   point(fixed+direction*lane,y(station));
  const label=(station,lane,value,bold,key)=>{
   const p=at(station,lane);
   return <text key={key} x={p.xMM} y={p.yMM} textAnchor="middle" dominantBaseline="central"
    fontSize="8.5" fontWeight={bold?'700':'400'} fill="#334155" style={labelPaint}>{Math.round(value)}</text>;
  };
  return <g aria-label={name}>
   {centres.map(centre=>label(centre,0,centre-start,true,`position-${centre}`))}
   {boundaries.slice(1).map((to,i)=>{
    const from=boundaries[i];
    return label((from+to)/2,10,to-from,false,`gap-${from}`);
   })}
  </g>;
 };
 const dimensionX=(start,end,level,label)=>dimension(point(orientX(start),level),point(orientX(end),level),label);
 const stationsByRun={
  outer:[point(0,depth*.45),point(-sideBase,depth*.45)],
  front:[point(edwardian/2,depth),point(edwardian/2,depth+mainFrontBase)],
  return:[point(edwardian,(tail+depth)/2),point(edwardian+returnBase,(tail+depth)/2)],
  tail:[point((edwardian+width)/2,tail),point((edwardian+width)/2,tail+frontBase)],
  end:[point(width,tail*.45),point(width+endBase,tail*.45)],
 };
 const planEnd=y(depth+mainFrontBase)+(showOverhang?125:88);
 const drawRingBeamKey=({id,label,base},index)=>{
  const [inner,outer]=stationsByRun[id];
  const a=point(x(orientX(inner.xMM)),y(inner.yMM));
  const b=point(x(orientX(outer.xMM)),y(outer.yMM));
  const horizontal=inner.yMM===outer.yMM;
  const tagX=(a.xMM+b.xMM)/2+(horizontal?0:21);
  const tagY=(a.yMM+b.yMM)/2+(horizontal?-7:4);
  const left=x(minX)+12;
  const keyX=index%2===0?left:left+(x(maxX)-x(minX))/2;
  const keyY=planEnd+28+Math.floor(index/2)*15;
  return <g key={id} fill="#075985" aria-label={`RB${index+1} · ${label} · ${base.toFixed(1)} mm ply base`}>
   <path d={`M${a.xMM},${a.yMM} L${b.xMM},${b.yMM}`} stroke="#075985" strokeWidth="1.5"/>
   <text x={tagX} y={tagY} textAnchor="middle" fontSize="9" fontWeight="700" style={labelPaint}>RB{index+1}</text>
   <text x={keyX} y={keyY} fontSize="10">RB{index+1} {label} · {Number(base.toFixed(1))} mm</text>
  </g>;
 };
 return <svg role="img" aria-label="Workshop roof plan with facet, hip and valley hip pitches"
  viewBox={`${x(minX)-101} -100 ${x(maxX-minX)+202} ${y(depth+mainFrontBase)+((showOverhang?245:195)+(runs.length?65:0))}`}>
  <defs><marker id={marker} viewBox="0 0 8 8" refX="4" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
   <path d="M7 1 1 4l6 3" fill="none" stroke="#334155"/>
  </marker></defs>
  <polygon points={coords(external)} fill="none" stroke="#94a3b8" strokeWidth="1.2" strokeDasharray="4 3"/>
  {roof.facets.map(f=><polygon key={f.id} points={coords(f.outline)} fill="#f8fafc"/>)}
  {roof.framing.members.map(rafter=>{
   const c=average(rafter.start,rafter.end);
   return <g key={rafter.id}>
    {member(rafter,'#2563a0',1)}
    <text x={x(c.xMM)+3} y={y(c.yMM)-3} fill="#174d86" fontSize="8.5" style={labelPaint}>{rafter.id}</text>
   </g>;
  })}
  <polygon points={coords(manufacturedOutline)} fill="none" stroke="#0f172a" strokeWidth="2.5"/>
  {showOverhang&&<g aria-label="Internal tail frame edge">
   {member({start:point(orientX(width),0),end:point(orientX(width),tail)},'#64748b',1,'3 3')}
  </g>}
  {inputs.tailAgainstWall&&!inputs.tailHip&&<g aria-label="Side wall">
   {member({start:point(orientX(width),0),end:point(orientX(width),tail+frontBase)},'#475569',4)}
   <text x={x(orientX(width))-tailEdgeDirection*10} y={y(tail)*.24} textAnchor="middle"
    transform={`rotate(-90 ${x(orientX(width))-tailEdgeDirection*10} ${y(tail)*.24})`}
    fontSize="10" fill="#334155" style={labelPaint}>Side wall</text>
  </g>}
  {member(roof.ridge,'#0f172a',2.5)}
  {roof.hips.map((hip,i)=><g key={i}>{member(hip,'#0f172a',2.5)}{hipLabel(hip,`H${i+1}`,-7)}</g>)}
  {member(roof.valley,'#0369a1',3)}
  {member({start:roof.valley.end,end:roof.valley.externalFoot},'#0369a1',2,'4 3')}
  {hipLabel(roof.valley,'V1',12)}
  {roof.facets.map(f=>{
   const mean=f.outline.reduce((acc,p)=>point(acc.xMM+p.xMM/f.outline.length,acc.yMM+p.yMM/f.outline.length),point(0,0));
   return <text key={f.id} x={x(mean.xMM)} y={y(mean.yMM)+12} textAnchor="middle" fill="#087044" fontSize="14"
    fontWeight="700" style={labelPaint}>{pitch(f.pitchDeg)}</text>;
  })}
  {stationChain({name:'Edwardian outer rafter set-out',values:stations('Edwardian outer slope','start','y'),
   start:0,end:depth,axis:'y',fixed:x(orientX(-sideBase))-tailEdgeDirection*11,direction:-tailEdgeDirection})}
  {stationChain({name:'Edwardian front rafter set-out',values:stations('Edwardian front','start','x'),
   start:0,end:edwardian,axis:'x',fixed:y(depth+mainFrontBase)+9})}
  {stationChain({name:'Return rafter set-out',values:stations('Edwardian valley slope','start','y',p=>onDatum(orientX(p.xMM),edwardian)),
   start:tail,end:depth,axis:'y',fixed:x(orientX(edwardian+returnBase))+tailEdgeDirection*11,direction:tailEdgeDirection})}
  {stationChain({name:'Lean-to rear rafter set-out',values:stations('Lean-to tail','start','x',p=>onDatum(p.yMM,0)),
   start:half,end:tailRearEnd,axis:'x',fixed:-12,direction:-1})}
  {stationChain({name:'Lean-to front rafter set-out',values:stations('Lean-to tail','end','x',p=>onDatum(p.yMM,tail)),
   start:edwardian,end:width,axis:'x',fixed:y(tail+frontBase)+9})}
  {stationChain({name:'Lean-to end rafter set-out',values:stations('Tail end hip','start','y'),
   start:0,end:tail,axis:'y',fixed:x(orientX(externalTail))+tailEdgeDirection*12,direction:tailEdgeDirection})}
  {dimensionX(0,width,-offset(61),`IW ${width} mm`)}
  {dimensionX(0,half,-offset(39),`${half}`)}
  {dimensionX(half,tailRearEnd+overhang,-offset(39),`${tailRearEnd+overhang-half}${showOverhang?' mm to wallplate end':''}`)}
  {inputs.tailHip&&dimensionX(tailRearEnd,width,-offset(39),`${Math.round(roof.tailHipRunMM)}`)}
  {dimensionX(0,edwardian,depth+mainFrontBase+offset(37),`Edwardian IW ${edwardian} mm`)}
  {dimensionX(edwardian,width,depth+mainFrontBase+offset(37),`Tail ${showOverhang?'internal ':''}width ${roof.tailWidthMM} mm`)}
  {dimensionX(-sideBase,edwardian+returnBase,depth+mainFrontBase+offset(57),`Edwardian EW ${Math.round((edwardian+sideBase+returnBase)*10)/10} mm`)}
  {dimensionX(-sideBase,externalTail,depth+mainFrontBase+offset(78),`EW ${Math.round((maxX-minX)*10)/10} mm`)}
  {dimension(point(rightDimensionX,0),point(rightDimensionX,depth),`Edwardian IP ${depth} mm`)}
  {dimension(point(leftDimensionX,0),point(leftDimensionX,depth+mainFrontBase),`Edwardian EP ${Math.round((depth+mainFrontBase)*10)/10} mm`)}
  {dimension(point(dimReturn,tail+frontBase+offset(24)),point(dimReturn,depth+mainFrontBase+offset(24)),`Return ${roof.returnMM} mm`)}
  {tailDimension(40,tail,`Tail IP ${tail} mm`)}
  {tailDimension(62,tail+frontBase,`Tail EP ${Math.round((tail+frontBase)*10)/10} mm`)}
  <text x={x(width/2)} y="-87" textAnchor="middle" fontSize="10" fill="#334155">House wall</text>
  {showOverhang&&dimensionX(edwardian,manufacturedTailEnd,depth+mainFrontBase+offset(99),
   `Manufactured tail span ${roof.tailWidthMM+overhang} mm`)}
  {showOverhang&&<text x={x((minX+maxX)/2)} y={y(depth+mainFrontBase)+120} textAnchor="middle"
   fontSize="11" fill="#334155">Tail end overhang {overhang} mm beyond frame</text>}
  {runs.length>0&&<g aria-label="Ring-beam ply base widths">
   <text x={x(minX)+12} y={planEnd+13} fontSize="11" fontWeight="700" fill="#334155">Ring-beam ply base widths</text>
   {runs.map(drawRingBeamKey)}
  </g>}
 </svg>;
}
