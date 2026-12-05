import {fixedGlassOptions} from '../fixedGlazingOptions';
import {fixedGlazingCustomerNote} from './leanToFixedGlazing';
import {buildHippedLeanToVentLayout} from './hippedLeanToVentLayout';

const spacing = 665;
const half = spacing / 2;
const clearance = 49;
const glassWidth = 600;
const same = (a,b) => Math.abs(a-b)<0.01;
const overlap = ([a,b],[c,d]) => a<d-0.01&&b>c+0.01;
const byCentre = (a,b) => a-b;

export function buildHippedLeanToFixedGlazing(geometry, inputs={}) {
 return geometry?.fixedGlazing??resolveHippedFixedGlazing(geometry, inputs);
}

export function resolveHippedFixedGlazing(geometry, inputs={}, finalGeometry=geometry) {
 const g=geometry;
 const selections=inputs.hippedLeanToFixedGlazing??[];
 const positions={};
 const candidates=[],openings=[],bays=[];
 const fail=error=>({candidates,bays,openings:[],error});
 if(!g?.frontRafterLayoutV2||!g.widthMM||!g.projectionMM){
  return selections.length?fail('Enter valid roof dimensions to place the fixed glazing.'):{candidates,openings,bays,positions};
 }
 const w=g.widthMM,d=g.projectionMM;
 const l=g.hasLeftHip?g.resolvedLeftHipWidthMM:0;
 const r=g.hasRightHip?g.resolvedRightHipWidthMM:0;
 const overhang=Number(inputs.eaves_overhang_mm??50);
 const vents=buildHippedLeanToVentLayout(g,inputs.hippedVentQuantities).openings;
 const groups=[
  {id:'left',length:d,active:g.hasLeftHip,layout:g.leftSideRingBeamLayout,pitch:g.leftSidePitchDeg,
   base:g.leftFacet?.ringBeam?.baseWidthMM,run:u=>l*(1-u/d),point:(u,v)=>[v,u]},
  {id:'front',length:w,active:true,pitch:g.frontPitchDeg,base:g.frontFacet?.ringBeam?.baseWidthMM,
   run:u=>d*Math.min(1,l?u/l:1,r?(w-u)/r:1),point:(u,v)=>[u,d-v],breaks:[l,w-r]},
  {id:'right',length:d,active:g.hasRightHip,layout:g.rightSideRingBeamLayout,pitch:g.rightSidePitchDeg,
   base:g.rightFacet?.ringBeam?.baseWidthMM,run:u=>r*(1-u/d),point:(u,v)=>[w-v,u],reverse:true},
 ].filter(group=>group.active);
 let error;
 for(const group of groups){
  const {id,length,pitch,base,run,point,breaks=[],reverse}=group;
  const front=id==='front';
  const centresOf=roof=>front?roof.frontRafterLayoutV2.allRafters.map(row=>row.centreMM):
   (roof[id+'SideRingBeamLayout']?.intermediateJackRafters??[]).map(row=>row.centreMM);
  const centres=centresOf(g).filter(u=>u>0&&u<length).sort(byCentre);
  const original=[0,...centres,length];
  const ventBands=vents.filter(vent=>vent.facet===id).map(vent=>{
   if(vent.supportCentresMM)return vent.supportCentresMM;
   const u=vent.corners.map(p=>p[front?0:1]);
   return front&&vent.bayMM?[vent.centreMM-vent.bayMM/2,vent.centreMM+vent.bayMM/2]:[Math.min(...u)-24,Math.max(...u)+24];
  });
  const locked=front?(g.ventBaseFrontRafterLayout??g.frontRafterLayoutV2).allRafters
   .filter(row=>row.bossSide||row.role==='boss-rafter').map(row=>row.centreMM):[];
  const selected=selections.filter(unit=>(unit.facetId??'front')===id);
  const supports=[];
  const shape=(centre)=>{
   const start=centre-glassWidth/2,end=centre+glassWidth/2;
   const top=[start,...breaks.filter(u=>u>start&&u<end).sort(byCentre),end];
   const cosine=Math.cos(pitch*Math.PI/180);
   const eaves=base+overhang;
   const internalAreaM2=top.slice(1).reduce((sum,u,i)=>sum+(u-top[i])*(run(u)+run(top[i]))/2,0)/cosine/1e6;
   const corners=[point(start,0),point(end,0),...top.reverse().map(u=>point(u,run(u)))];
   return {widthMM:glassWidth,areaM2:internalAreaM2+glassWidth*eaves/cosine/1e6,internalAreaM2,corners,
    outline:[point(start,-eaves),point(end,-eaves),...corners.slice(2)].map(([x,y])=>({x,y})),
    leftCapMM:(run(start)+eaves)/cosine,rightCapMM:(run(end)+eaves)/cosine,
    glazingWidthAt:depth=>{
     const us=[start,...breaks.filter(u=>u>start&&u<end).sort(byCentre),end];
     return us.slice(1).reduce((sum,u,i)=>{
      const a=run(us[i])-depth,b=run(u)-depth;
      return sum+(u-us[i])*(a>=0&&b>=0?1:a<0&&b<0?0:Math.max(a,b)/Math.abs(a-b));
     },0);
    },eavesMM:eaves,cosine};
  };
  const bandAt=centre=>{
   const i=original.findIndex(u=>u>centre);
   const a=original[i-1],b=original[i];
   const centred=same(centre,(a+b)/2);
   if(centred&&b-a>=spacing&&b-a<=spacing+5&&
     (same(b-a,spacing)||front&&same(centre,(l+w-r)/2)))return [a,b];
   return [centre-half,centre+half];
  };
  const fits=(band,others)=>{
   const [a,b]=band;
   const hardPoints=[...locked,...others.flat(),...ventBands.flat()];
   return a>=clearance&&b<=length-clearance&&run(a)>0&&run(b)>0&&
    Number.isFinite(base)&&pitch>0&&pitch<90&&
    ![...ventBands,...others].some(other=>overlap(band,other))&&
    !hardPoints.some(u=>!same(a,u)&&!same(b,u)&&u>a-clearance&&u<b+clearance);
  };
  for(const unit of selected){
   const centre=Number(unit.centreMM),band=bandAt(centre);
   const specification=fixedGlassOptions.find(item=>item.key===unit.glassKey);
   if(!specification||!fits(band,supports)){
    error='A fixed unit no longer fits its bay. Remove or reselect it before quoting.';
    continue;
   }
   supports.push(band);
   const pane=shape(centre);
   const hipRun=pane.corners.slice(2).reduce((sum,[x,y],i,points)=>{
    if(!i)return sum;
    const [a,b]=points[i-1];
    return a!==x&&b!==y?sum+Math.hypot((x-a)/(front?1:pane.cosine),(y-b)/(front?pane.cosine:1)):sum;
   },0);
   const supportRun=(run(band[0])+run(band[1])+2*base)/pane.cosine+hipRun;
   openings.push({...pane,supportRun,facetId:id,centreMM:centre,leftSupportMM:band[0],rightSupportMM:band[1],
    finish:specification.label,specification,cappingColour:'Grey'});
  }
  if(supports.length){
   const anchors=[...new Set([...locked,...supports.flat(),...ventBands.flat().filter(u=>centres.some(c=>same(c,u)))])].sort(byCentre);
   const unchanged=supports.every(band=>band.every(u=>centres.some(c=>same(c,u))));
   if(!unchanged){
    const limits=[24,...anchors,length-24];
    positions[id]=limits.slice(1).flatMap((b,i)=>{
     const a=limits[i];
     if(supports.some(band=>overlap(band,[a,b]))||ventBands.some(band=>overlap(band,[a,b])))return [b];
     const span=b-a,sections=Math.max(1,Math.ceil((span-0.01)/spacing));
     const step=span/sections;
     return Array.from({length:sections},(_,j)=>j===sections-1?b:a+(j+1)*step);
    }).slice(0,-1);
   }
  }
  const applied=centresOf(finalGeometry).filter(u=>u>0&&u<length).sort(byCentre);
  const boundaries=[0,...applied,length];
  const rows=boundaries.slice(1).map((b,i)=>({a:boundaries[i],b}));
  if(reverse)rows.reverse();
  for(const {a,b} of rows){
   const centreMM=(a+b)/2,bayNumber=bays.length+1;
   const labelPoint=point(centreMM,Math.min(95,run(centreMM)/2));
   bays.push({bayNumber,facetId:id,labelPoint});
   const opening=openings.find(unit=>unit.facetId===id&&same(unit.leftSupportMM,a)&&same(unit.rightSupportMM,b));
   if(opening)opening.bayNumber=bayNumber;
   else {
    const nearby=locked.flatMap(u=>[u-half,u+half]).filter(u=>u>a&&u<b);
    const target=[centreMM,...nearby].find(u=>fits(bandAt(u),supports));
    if(target!=null)candidates.push({facetId:id,bayNumber,centreMM:target});
   }
  }
 }
 if(error||selections.length!==openings.length)return fail(error??'The selected glazing facet is unavailable.');
 if(finalGeometry!==g&&openings.some(unit=>unit.bayNumber==null))return fail('The roof layout could not retain the fixed glazing supports.');
 return {candidates,openings,bays,positions,areaM2:openings.reduce((sum,unit)=>sum+unit.areaM2,0),
  internalAreaM2:openings.reduce((sum,unit)=>sum+unit.internalAreaM2,0),
  note:openings.map(fixedGlazingCustomerNote).join(' ')};
}
