import {RING_BEAM_MEMBER_SLOT_WIDTH_MM} from './ringBeamBuilder';
import {calculateSparHookEnd} from '../geometry/hipPerimeterIntersection';

const deg=radians=>radians*180/Math.PI;
const rad=degrees=>degrees*Math.PI/180;
const cross=(a,b)=>a.xMM*b.yMM-a.yMM*b.xMM;
const dot=(a,b)=>a.xMM*b.xMM+a.yMM*b.yMM;
const diff=(a,b)=>({xMM:a.xMM-b.xMM,yMM:a.yMM-b.yMM});
const shift=(a,d,t)=>({xMM:a.xMM+d.xMM*t,yMM:a.yMM+d.yMM*t});
const length=v=>Math.hypot(v.xMM,v.yMM);

function outlineEdges(outline){
 const orientation=Math.sign(outline.reduce((sum,p,i)=>sum+cross(p,outline[(i+1)%outline.length]),0));
 return outline.map((start,i)=>{
  const end=outline[(i+1)%outline.length],vector=diff(end,start),run=length(vector);
  const along={xMM:vector.xMM/run,yMM:vector.yMM/run};
  return {start,end,run,along,outward:{xMM:orientation*along.yMM,yMM:-orientation*along.xMM}};
 });
}

function intersection(a,aOffset,b,bOffset){
 const start=shift(a.start,a.outward,aOffset),end=shift(b.start,b.outward,bOffset);
 const determinant=cross(a.along,b.along);
 if(Math.abs(determinant)<1e-8){
  return Math.abs(aOffset-bOffset)<1e-8?shift(b.start,b.outward,bOffset):null;
 }
 return shift(start,a.along,cross(diff(end,start),b.along)/determinant);
}

function offsetCorners(edges,offsets){
 return edges.map((edge,i)=>{
  const prev=(i+edges.length-1)%edges.length;
  return intersection(edges[prev],offsets[prev],edge,offsets[i]);
 });
}

export function victorianPShapeOffsetOutline(roof,eavesOffsets){
 const edges=outlineEdges(roof.outline);
 const offsets=edges.map((_,index)=>eavesOffsets[index]??
  (index===edges.length-2&&roof.tailEnd==='open'?roof.openTailAllowanceMM:0));
 return offsetCorners(edges,offsets);
}

function layerProfile(edges,index,inner,outer,label){
 const edge=edges[index],prev=(index+edges.length-1)%edges.length,next=(index+1)%edges.length;
 const corners=offsets=>[
  intersection(edges[prev],offsets[prev],edge,offsets[index]),
  intersection(edge,offsets[index],edges[next],offsets[next]),
 ];
 const [a,b]=corners(inner),[c,d]=corners(outer);
 if(![a,b,c,d].every(Boolean))return null;
 const axis=p=>dot(diff(p,a),edge.along);
 const widthMM=outer[index]-inner[index];
 const innerMM=axis(b),outerMM=axis(d)-axis(c);
 if(!(widthMM>0&&innerMM>0&&outerMM>0))return null;
 return {label,widthMM,innerMM,outerMM,
  startAngle:deg(Math.atan2(-axis(c),widthMM)),endAngle:deg(Math.atan2(axis(d)-innerMM,widthMM)),
  outline:[{xMM:0,yMM:0},{xMM:innerMM,yMM:0},{xMM:axis(d),yMM:widthMM},{xMM:axis(c),yMM:widthMM}]};
}

// Find the first outside face across the full 45 mm Victorian hip width.
function hipToe(member,outside){
 const vector=diff(member.end,member.start),run=length(vector);
 const along={xMM:vector.xMM/run,yMM:vector.yMM/run};
 const across={xMM:-along.yMM,yMM:along.xMM};
 const half=22.5;
 const distances=[-half,0,half].map(station=>{
  const start=shift(member.end,across,station);
  const hits=outside.flatMap((a,i)=>{
   const edge=diff(outside[(i+1)%outside.length],a);
   const determinant=cross(along,edge);
   if(Math.abs(determinant)<1e-8)return [];
   const delta=diff(a,start);
   const forward=cross(delta,edge)/determinant,edgeFraction=cross(delta,along)/determinant;
   return forward>=0&&edgeFraction>=-1e-8&&edgeFraction<=1+1e-8?[forward]:[];
  });
  return Math.min(...hits);
 });
 for(const point of outside){
  const delta=diff(point,member.end);
  const station=dot(delta,across),forward=dot(delta,along);
  if(Math.abs(station)<=half+1e-8&&forward>=0)distances.push(forward);
 }
 if(!distances.every(Number.isFinite))return null;
 return {trimMM:Math.min(...distances),footRunMM:Math.max(...distances)};
}

export function buildVictorianHipProfile(hip,outside,index){
 const toe=outside?hipToe(hip,outside):null;
 const plan=length(diff(hip.end,hip.start)),rise=hip.start.zMM-hip.end.zMM;
 const angle=Math.atan2(rise,plan),pitchDeg=deg(angle),ref=`H${index+1}`;
 const setOut={ref,pitchDeg,planMM:plan,centrelineMM:Math.hypot(plan,rise)};
 if(!toe)return setOut;
 const depth=220,bossAllowance=160,cos=Math.cos(angle),sin=Math.sin(angle);
 const hook=calculateSparHookEnd({pitchDeg,depthMM:depth});
 const {footRunMM,trimMM}=toe;
 const topEdgeMM=setOut.centrelineMM+footRunMM/cos-bossAllowance;
 const footRiseMM=depth/cos-footRunMM*Math.tan(angle);
 if(!(topEdgeMM>0&&footRiseMM>0&&hook.valid))return setOut;
 const foot={xMM:-footRunMM,yMM:footRiseMM};
 const top={xMM:foot.xMM+topEdgeMM*cos,yMM:foot.yMM+topEdgeMM*sin};
 const cutSlope=Math.tan(rad(hook.topCutOffSquareDeg));
 const bottom={xMM:top.xMM-depth*(-sin+cos*cutSlope),yMM:top.yMM-depth*(cos+sin*cutSlope)};
 const bottomEdgeMM=bottom.xMM*cos+bottom.yMM*sin;
 if(!(bottomEdgeMM>0))return setOut;
 return {...setOut,topEdgeMM,bottomEdgeMM,footRunMM,trimMM,footRiseMM,
  topCutDeg:hook.topCutOffSquareDeg,topCutMM:hook.topCutLengthMM,
  outline:[{xMM:0,yMM:0},bottom,top,foot,{xMM:-footRunMM,yMM:0}]};
}

function beamSeats(edge,members,ref){
 const tolerance=0.01;
 const centres=[];
 for(const member of members){
  for(const point of [member.start,member.end]){
   const delta=diff(point,edge.start);
   const station=dot(delta,edge.along);
   if(Math.abs(point.zMM??0)>tolerance||Math.abs(cross(delta,edge.along))>tolerance||
    station<-tolerance||station>edge.run+tolerance)continue;
   const mm=Math.min(edge.run,Math.max(0,station));
   const existing=centres.find(seat=>Math.abs(seat.station-mm)<tolerance);
   if(existing){if(!existing.refs.includes(member.ref))existing.refs.push(member.ref);}
   else centres.push({station:mm,refs:[member.ref]});
  }
 }
 centres.sort((a,b)=>a.station-b.station);
 const width=Math.min(RING_BEAM_MEMBER_SLOT_WIDTH_MM,edge.run);
 const seats=[];
 let overlaps=false;
 for(const centre of centres){
  const from=Math.max(0,Math.min(edge.run-width,centre.station-width/2));
  const to=from+width;
  const previous=seats.at(-1);
  if(previous&&from<previous.to-tolerance){
   overlaps=true;
   previous.to=Math.max(previous.to,to);
   previous.refs=[...new Set([...previous.refs,...centre.refs])];
  }else seats.push({from,to,refs:centre.refs});
 }
 const upstands=seats.slice(1).flatMap((seat,index)=>{
  const from=seats[index].to,to=seat.from;
  return to-from>tolerance?[{ref:`${ref} B${index+1}`,from,to,widthMM:to-from}]:[];
 });
 const ends=seats.length?[
  {from:0,to:seats[0].from},{from:seats.at(-1).to,to:edge.run},
 ].filter(end=>end.to-end.from>tolerance):[{from:0,to:edge.run}];
 return {seats,upstands,ends,overlaps};
}

export function buildRingBeamPlanSetout({outline,baseWidthsMM,members,eaveIndexes}) {
 const edges=outlineEdges(outline);
 const zero=edges.map(()=>0);
 const pse=edges.map((_,index)=>eaveIndexes.includes(index)?95:0);
 const lathInner=baseWidthsMM.map((width,index)=>eaveIndexes.includes(index)?width-50:0);
 return eaveIndexes.map((index,sequence)=>{
  const edge=edges[index],ref=`RB${sequence+1}`;
  const layers=[
   layerProfile(edges,index,zero,pse,'30 × 90 PSE'),
   layerProfile(edges,index,zero,baseWidthsMM,'9 mm ply base'),
   layerProfile(edges,index,lathInner,baseWidthsMM,'25 × 50 outer lath'),
  ];
  return {ref,internalMM:edge.run,layers,...beamSeats(edge,members,ref)};
 });
}

export function buildVictorianPShapeWorkshop(roof,members=[]){
 const edges=outlineEdges(roof.outline);
 // Facets follow the eaves chain. The outer tail side has a beam only with a hipped tail.
 const eavesCount=roof.facets.length;
 const base=edges.map((_,i)=>i<eavesCount?
  roof.facets[i].id==='tail-front'?roof.eavesBaseMM.tail:roof.facets[i].id==='tail-end'?roof.eavesBaseMM.tailEnd:roof.eavesBaseMM.main:
  i===edges.length-2&&roof.tailEnd==='open'?roof.openTailAllowanceMM:0);
 const pse=edges.map((_,i)=>i<eavesCount?95:i===edges.length-2?roof.tailOverhangMM:0);
 const zero=edges.map(()=>0);
 const outerLathInner=base.map((width,i)=>i<eavesCount?width-50:width);
 const beams=roof.facets.map((facet,index)=>{
  const layers=base[index]>=95?[
   layerProfile(edges,index,zero,pse,'30 × 95 PSE'),
   layerProfile(edges,index,zero,base,'9 mm ply base'),
   layerProfile(edges,index,outerLathInner,base,'25 × 50 outer lath'),
  ].filter(Boolean):[];
  const ref=`RB${index+1}`;
  return {ref,label:facet.label,internalMM:edges[index].run,layers,...beamSeats(edges[index],members,ref)};

 });
 const outside=offsetCorners(edges,base);
 const hips=roof.hips.map((hip,index)=>{
  if(roof.tailEnd!=='hip'||index!==roof.hips.length-1){
   return buildVictorianHipProfile(hip,outside.every(Boolean)?outside:null,index);
  }
  const profile=roof.tailHipProfile;
  const setOut=buildVictorianHipProfile(hip,null,index);
  return profile?.valid?{...setOut,pitchDeg:profile.hipPitchDeg,
   topEdgeMM:profile.externalSlopeLengthMM,sharedProfile:profile}:setOut;
 });
 // The factory cuts the same square-toe blank for both hips on a hipped tail.
 // The valley still has its own fitted foot and covering geometry.
 const valleyBlank=roof.tailEnd==='hip'&&!roof.independentTailHip?hips.at(-1)?.sharedProfile:roof.valley.hip;
 return {beams,hips,valleyBlank,valleyExternalMM:roof.valley.externalLengthMM};
}
