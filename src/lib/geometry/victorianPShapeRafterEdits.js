const tolerance=0.025;
const thickness=48;
const midpoint=(a,b)=>({xMM:(a.xMM+b.xMM)/2,yMM:(a.yMM+b.yMM)/2});

function facetAxis(facet){
 const [a,b]=facet.eave;
 const length=Math.hypot(b.xMM-a.xMM,b.yMM-a.yMM);
 // Both side facets share the house-wall datum for paired trusses.
 if(['victorian-outer-side','victorian-valley-side'].includes(facet.id))return p=>p.yMM;
 return p=>((p.xMM-a.xMM)*(b.xMM-a.xMM)+(p.yMM-a.yMM)*(b.yMM-a.yMM))/length;
}

function fixed(roof,member){
 return member.id===roof.factoryValley.firstTailRef||member.connection==='front-boss'||
  (member.trussStationMM!=null&&(member.trussStationMM<=32||
   Math.abs(member.trussStationMM-roof.bossTrussMM)<tolerance));
}

export function victorianPShapeRafterBounds(facet){
 const values=facet.outline.map(facetAxis(facet));
 return [Math.min(...values),Math.max(...values)];
}

export function victorianPShapeRafterStations(roof,facet){
 const axis=facetAxis(facet);
 return roof.framing.filter(member=>member.group===facet.group&&
  Math.abs(axis(member.start)-axis(member.end))<tolerance)
  .map(member=>({id:member.id,station:axis(midpoint(member.start,member.end)),fixed:fixed(roof,member),
   removable:!fixed(roof,member)&&(member.trussStationMM==null||Boolean(member.manualAddition)),manualAddition:member.manualAddition}))
  .sort((a,b)=>a.station-b.station);
}

function intersections(facet,axis,station){
 return facet.outline.flatMap((a,index)=>{
  const b=facet.outline[(index+1)%facet.outline.length];
  const run=axis(b)-axis(a);
  if(Math.abs(run)<tolerance)return [];
  const t=(station-axis(a))/run;
  if(t<0||t>1)return [];
  return [{index,point:{xMM:a.xMM+t*(b.xMM-a.xMM),yMM:a.yMM+t*(b.yMM-a.yMM),zMM:a.zMM+t*(b.zMM-a.zMM)}}];
 });
}

function onLine(point,line){
 const dx=line.end.xMM-line.start.xMM,dy=line.end.yMM-line.start.yMM;
 const px=point.xMM-line.start.xMM,py=point.yMM-line.start.yMM;
 const length=Math.hypot(dx,dy);
 return length>0&&Math.abs(px*dy-py*dx)/length<tolerance&&
  px*dx+py*dy>=-tolerance&&px*dx+py*dy<=length*length+tolerance;
}

function addedMembers(roof,id,addition){
 const {facetId}=addition;
 const station=Number(addition.station);
 const facet=roof.facets.find(face=>face.id===facetId);
 if(!facet||addition.station===''||!Number.isFinite(station))return null;
 const sideIds=['victorian-outer-side','victorian-valley-side'];
 const paired=sideIds.includes(facetId)&&station<roof.bossTrussMM;
 const faces=paired?roof.facets.filter(face=>sideIds.includes(face.id)):[facet];
 const members=[];
 for(const face of faces){
  const [low,high]=victorianPShapeRafterBounds(face);
  if(station<low+thickness||station>high-thickness)return null;
  const hits=intersections(face,facetAxis(face),station).map(hit=>hit.point);
  if(hits.length!==2)return null;
  const [start,end]=hits.sort((a,b)=>a.zMM-b.zMM);
  const valley=hits.some(point=>onLine(point,roof.valley));
  const hip=hits.some(point=>roof.hips.some(line=>onLine(point,line)));
  const connection=valley?'valley-screwed':hip?(face.id.startsWith('tail-')?'tail-hip':'front-hip'):
   face.id==='tail-front'?'wallplate':'ridge';
  members.push({id:face.id===facetId?id:`${id}-paired`,group:face.group,start,end,connection,
   trussStationMM:paired?station:undefined,
   centrelineLengthMM:Math.hypot(end.xMM-start.xMM,end.yMM-start.yMM,end.zMM-start.zMM),
   manualAddition:{id,facetId:face.id,sourceFacetId:facetId,station}});
 }
 return members;
}

export function applyVictorianPShapeRafterEdits(roof,positions={}){
 let framing=roof.framing;
 const moved=new Set();
 for(const [id,position] of Object.entries(positions)){
  if(position===null&&roof.framing.some(row=>row.id===id)){
   const member=framing.find(row=>row.id===id);
   if(!member||fixed(roof,member)||member.trussStationMM!=null)return null;
   framing=framing.filter(row=>row.id!==id);
  }
 }
 for(const [id,position] of Object.entries(positions)){
  if(position===null||typeof position==='object')continue;
  const member=roof.framing.find(row=>row.id===id);
  if(!member||position===''||!Number.isFinite(Number(position))||fixed(roof,member))return null;
  const facet=roof.facets.find(face=>face.group===member.group);
  const station=facetAxis(facet)(midpoint(member.start,member.end));
  const delta=Number(position)-station;
  if(Math.abs(delta)<1e-7)continue;
  const pair=member.trussStationMM==null?[member]:roof.framing.filter(row=>row.trussStationMM===member.trussStationMM);
  for(const row of pair){
   if(moved.has(row.id))return null;
   moved.add(row.id);
   const face=roof.facets.find(item=>item.group===row.group),axis=facetAxis(face);
   const old=axis(midpoint(row.start,row.end)),next=old+delta;
   const supports=victorianPShapeRafterStations({...roof,framing},face);
   const index=supports.findIndex(support=>support.id===row.id);
   const bounds=face.outline.map(axis);
   const low=supports[index-1]?.station??Math.min(...bounds);
   const high=supports[index+1]?.station??Math.max(...bounds);
   if(index<0||next<low+thickness||next>high-thickness)return null;
   const before=intersections(face,axis,old),after=intersections(face,axis,next);
   if(before.length!==2||after.length!==2||before.some((hit,i)=>hit.index!==after[i].index))return null;
   const forward=Math.hypot(before[0].point.xMM-row.start.xMM,before[0].point.yMM-row.start.yMM)<tolerance;
   const [start,end]=(forward?after:[...after].reverse()).map(hit=>hit.point);
   framing=framing.map(item=>item.id===row.id?{...row,start,end,
    trussStationMM:row.trussStationMM==null?undefined:next,
    centrelineLengthMM:Math.hypot(end.xMM-start.xMM,end.yMM-start.yMM,end.zMM-start.zMM)}:item);
  }
 }
 for(const [id,addition] of Object.entries(positions)){
  if(!addition||typeof addition!=='object')continue;
  if(roof.framing.some(row=>row.id===id))return null;
  const members=addedMembers(roof,id,addition);
  if(!members)return null;
  for(const member of members)moved.add(member.id);
  framing=[...framing,...members];
 }
 for(const facet of roof.facets){
  const stations=victorianPShapeRafterStations({...roof,framing},facet);
  if(stations.some((row,i)=>i>0&&row.station-stations[i-1].station<thickness&&
   (moved.has(row.id)||moved.has(stations[i-1].id))))return null;
 }
 return {...roof,framing};
}
