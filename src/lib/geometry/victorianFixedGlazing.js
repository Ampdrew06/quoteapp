import {fixedGlassOptions} from '../fixedGlazingOptions';

const widthMM=600, spacingMM=665;
const distance=(a,b)=>Math.hypot(a.u-b.u,a.v-b.v);

const depthAt=(outline,u)=>{
 const section=clip(outline,u,1);
 return Math.max(0,...section.filter(p=>Math.abs(p.u-u)<0.01).map(p=>p.v));
};

// Clip the facet to the two parallel sides of the glass.
function clip(points,edge,sign){
 return points.flatMap((b,i)=>{
  const a=points[(i+points.length-1)%points.length];
  const inside=p=>sign*(p.u-edge)>=0;
  const seam=inside(a)!==inside(b)?[{u:edge,v:a.v+(b.v-a.v)*(edge-a.u)/(b.u-a.u)}]:[];
  return inside(b)?[...seam,b]:seam;
 });
}

export function buildVictorianFixedGlazing(g,selections=[]){
 const bays=[],candidates=[],openings=[],errors=[];
 let bayNumber=0;
 for(const [i,facet] of g.facets.entries()){
  const left=i===0,right=i===g.facets.length-1,side=left||right;
  const {start,end,internalLengthMM:length}=facet;
  const ux=(end.xMM-start.xMM)/length,uy=(end.yMM-start.yMM)/length;
  const local=p=>({u:(p.xMM-start.xMM)*ux+(p.yMM-start.yMM)*uy,v:(p.xMM-start.xMM)*uy-(p.yMM-start.yMM)*ux});
  const global=({u,v})=>({xMM:start.xMM+ux*u+uy*v,yMM:start.yMM+uy*u-ux*v});
  const rearRidge={xMM:g.ridge.xMM,yMM:0};
  const outline=[start,end,...(right?[rearRidge,g.ridge]:left?[g.ridge,rearRidge]:[g.ridge])].map(local);
  const members=[...g.intermediateBars,...g.jackRafters].filter(r=>r.facetId===facet.id);
  const supports=members.map(r=>r.positionMM);
  if(side)supports.push(...g.layout.centresMM.map(y=>local({xMM:left?0:g.widthMM,yMM:y}).u));
  supports.sort((a,b)=>a-b);
  const vents=g.vents.openings.filter(vent=>vent.facetId===facet.id).map(vent=>vent.corners.map(p=>local(p).u));
  const slope=1/Math.cos(facet.pitchDeg*Math.PI/180);
  for(let j=1;j<supports.length;j++){
   const a=supports[j-1],b=supports[j];
   bayNumber++;
   const centreMM=(a+b)/2;
   if(b-a>0.01)bays.push({facetId:facet.id,centreMM,bayNumber,startMM:a,endMM:b,
    point:global({u:centreMM,v:depthAt(outline,centreMM)*0.25})});
   if(Math.abs(b-a-spacingMM)>0.5||a<=0||b>=length)continue;
   if(vents.some(span=>Math.min(...span)<b-0.01&&Math.max(...span)>a+0.01))continue;
   const lo=centreMM-widthMM/2,hi=centreMM+widthMM/2;
   if(members.some(r=>Math.min(local(r.start).u,local(r.end).u)<hi&&Math.max(local(r.start).u,local(r.end).u)>lo&&Math.abs(local(r.start).u-local(r.end).u)>0.5))continue;
   const points=clip(clip(outline,lo,1),hi,-1);
   const depth=(points,u)=>Math.max(0,...points.filter(p=>Math.abs(p.u-u)<0.01).map(p=>p.v));
   const leftCapMM=depth(points,lo)*slope,rightCapMM=depth(points,hi)*slope;
   if(!leftCapMM||!rightCapMM)continue;
   const areaM2=Math.abs(points.reduce((sum,p,k)=>{
    const q=points[(k+1)%points.length];return sum+p.u*q.v-p.v*q.u;
   },0))*slope/2e6;
   const perimeterMM=points.reduce((sum,p,k)=>sum+distance({u:p.u,v:p.v*slope},
    {u:points[(k+1)%points.length].u,v:points[(k+1)%points.length].v*slope}),0);
   const bearing=clip(clip(outline,a,1),b,-1);
   candidates.push({facetId:facet.id,centreMM,bayNumber,widthMM,corners:points.map(global),areaM2,leftCapMM,rightCapMM,
    supportRun:(depth(bearing,a)+depth(bearing,b))*slope+perimeterMM-leftCapMM-rightCapMM-widthMM,
    perimeterMM,cappingColour:'Grey',point:global({u:centreMM,v:Math.min(leftCapMM,rightCapMM)/slope*0.25})});
  }
 }
 for(const selection of selections){
  const index=candidates.findIndex(bay=>bay.facetId===selection?.facetId&&Math.abs(bay.centreMM-selection.centreMM)<0.01);
  const specification=fixedGlassOptions.find(glass=>glass.key===selection?.glassKey);
  if(index<0||!specification){errors.push('A fixed unit no longer fits its Victorian bay. Remove it or restore the framing.');continue;}
  const [bay]=candidates.splice(index,1);
  openings.push({...bay,specification,finish:specification.label});
 }
 return {bays,candidates,openings,errors};
}
