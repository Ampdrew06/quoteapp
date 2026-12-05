import {fixedGlassOptions} from '../fixedGlazingOptions';
import {buildRoofPlaneCoveringGeometry} from '../Calculations/roofPlaneCoveringGeometry';

const halfBay=332.5, halfGlass=300, clearance=49;
const same=(a,b)=>Math.abs(a-b)<0.001;
const area=points=>Math.abs(points.reduce((sum,a,i)=>{
 const b=points[(i+1)%points.length];
 return sum+a.u*b.v-b.u*a.v;
},0))/2e6;

function clip(points,limit,sign){
 return points.flatMap((a,i)=>{
  const b=points[(i+1)%points.length],da=(a.u-limit)*sign,db=(b.u-limit)*sign;
  const crossing=(da<0&&db>0)||(da>0&&db<0);
  return [...(da>=0?[a]:[]),...(crossing?[{u:limit,v:a.v+(b.v-a.v)*da/(da-db)}]:[])];
 });
}

export function victorianHippedGlassSurfaces(g){
 const offsetsMM=g.internalOutline.map((_,index)=>{
  const a=g.internalOutline[index],b=g.internalOutline[(index+1)%g.internalOutline.length];
  const facet=g.facets.find(f=>f.start.xMM===a.xMM&&f.start.yMM===a.yMM&&f.end.xMM===b.xMM&&f.end.yMM===b.yMM);
  return facet?facet.plyBaseWidthMM+50:0;
 });
 return buildRoofPlaneCoveringGeometry({internalOutline:g.internalOutline,facets:g.facets,offsetsMM});
}

export function resolveVictorianHippedFixedFacet({facet,positions,vents,selected,protectedCentres,fan,spacing,manual,surface,firstBay}){
 const length=facet.internalLengthMM,reverse=facet.id==='F5';
 const ux=(facet.end.xMM-facet.start.xMM)/length,uy=(facet.end.yMM-facet.start.yMM)/length;
 const cos=Math.cos(facet.pitchDeg*Math.PI/180);
 const local=({xMM,yMM})=>{
  const x=xMM-facet.start.xMM,y=yMM-facet.start.yMM;
  const along=x*ux+y*uy;
  return {u:reverse?length-along:along,v:(x*uy-y*ux)/cos};
 };
 const plan=({u,v})=>{
  const along=reverse?length-u:u;
  return {xMM:facet.start.xMM+along*ux+v*cos*uy,yMM:facet.start.yMM+along*uy-v*cos*ux};
 };
 const outer=surface.facets.find(f=>f.id===facet.id)?.points.map(local)??[];
 const inner=facet.points.map(local);
 const strip=(points,centre,half)=>clip(clip(points,centre-half,1),centre+half,-1);
 const span=(points,axis,value)=>{
  const hits=points.flatMap((a,i)=>{
   const b=points[(i+1)%points.length],ac=a[axis],bc=b[axis],other=axis==='u'?'v':'u';
   if(same(ac,value)&&same(bc,value))return [a[other],b[other]];
   if(value<Math.min(ac,bc)-0.001||value>Math.max(ac,bc)+0.001||same(ac,bc))return [];
   return [a[other]+(b[other]-a[other])*(value-ac)/(bc-ac)];
  });
  return hits.length?Math.max(...hits)-Math.min(...hits):0;
 };
 const blocked=vents.map(({left,right})=>[left,right]);
 const fitted=[];
 const fits=(centre,excludedUnit)=>{
  const a=centre-halfBay,b=centre+halfBay;
  return !fan&&a>=73&&b<=length-73&&span(inner,'u',a)>0&&span(inner,'u',b)>0&&
   protectedCentres.every(p=>same(p,a)||same(p,b)||p<=a-clearance||p>=b+clearance)&&
   [...blocked,...fitted.filter(unit=>unit!==excludedUnit).map(unit=>[unit.left,unit.right])].every(([l,r])=>b<=l-clearance||a>=r+clearance);
 };
 const errors=[];
 for(const unit of selected){
  const centre=Number(unit.centreMM);
  const specification=fixedGlassOptions.find(finish=>finish.key===unit.glassKey);
  const pane=strip(outer,centre,halfGlass), internal=strip(inner,centre,halfGlass);
  const widthMM=2*halfGlass,leftCapMM=span(pane,'u',centre-halfGlass),rightCapMM=span(pane,'u',centre+halfGlass);
  if(!specification||!fits(centre)||!(leftCapMM>0&&rightCapMM>0&&area(pane)>0)){
   errors.push(`${facet.label}: a fixed glazed unit no longer fits. Check the bay or remove the unit.`);
   continue;
  }
  const left=centre-halfBay,right=centre+halfBay;
  const support=strip(outer,centre,halfBay);
  const head=support.reduce((sum,a,i)=>{
   const b=support[(i+1)%support.length];
   return sum+(!same(a.u,b.u)&&!same(a.v,b.v)?Math.hypot(a.u-b.u,a.v-b.v):0);
  },0);
  fitted.push({facetId:facet.id,centreMM:centre,left,right,widthMM,specification,finish:specification.label,cappingColour:'Grey',
   areaM2:area(pane),internalAreaM2:area(internal),leftCapMM,rightCapMM,
   supportRun:span(support,'u',left)+span(support,'u',right)+head,
   perimeterMM:internal.reduce((sum,a,i)=>{const b=internal[(i+1)%internal.length];return sum+Math.hypot(a.u-b.u,a.v-b.v);},0),
   corners:internal.map(plan),outline:pane.map(plan),
   widthAt:(row,external)=>span(external?pane:internal,'v',row+(external?Math.min(...outer.map(p=>p.v)):0)),
  });
 }
 for(const unit of fitted){
  const step=direction=>{
   const next=unit.centreMM+50*direction;
   return fits(next,unit)?next:undefined;
  };
  unit.previousCentreMM=step(-1);
  unit.nextCentreMM=step(1);
 }
 if(fitted.length){
  const glassBands=fitted.map(unit=>[unit.left,unit.right]);
  const openings=[...blocked,...glassBands];
  const reusable=positions.filter(p=>openings.every(([a,b])=>p<=a-clearance||p>=b+clearance));
  const anchors=[24,...protectedCentres,...reusable,...openings.flat(),length-24].sort((a,b)=>a-b)
   .filter((value,i,array)=>!i||!same(value,array[i-1]));
  positions=anchors.slice(1).flatMap((b,i)=>{
   const a=anchors[i];
   if(manual||openings.some(([l,r])=>a>=l-0.001&&b<=r+0.001))return [b];
   const count=Math.max(1,Math.ceil((b-a-0.001)/spacing));
   return Array.from({length:count},(_,n)=>n===count-1?b:a+(b-a)*(n+1)/count);
  }).slice(0,-1);
 }
 const candidates=[],bays=[],edges=[0,...positions,length];
 const indexes=edges.slice(1).map((_,i)=>i);
 if(reverse)indexes.reverse();
 for(const [order,i] of indexes.entries()){
  const a=edges[i],b=edges[i+1],mid=(a+b)/2,bayNumber=firstBay+order;
  const unit=fitted.find(item=>same(item.left,a)&&same(item.right,b));
  if(unit)unit.bayNumber=bayNumber;
  bays.push({bayNumber,facetId:facet.id,point:plan({u:mid,v:35})});
  const centreMM=[mid,...protectedCentres.flatMap(p=>[p-halfBay,p+halfBay])].find(p=>p>a&&p<b&&fits(p));
  if(centreMM!=null)candidates.push({bayNumber,facetId:facet.id,centreMM});
 }
 return {positions,candidates,bays,openings:fitted,errors};
}

export function moveVictorianHippedFixedGlazing(selections,layout,facetId,from,to){
 const unit=layout?.glass?.openings.find(item=>item.facetId===facetId&&item.centreMM===from);
 if(!unit||to==null||![unit.previousCentreMM,unit.nextCentreMM].includes(to))return selections;
 return selections.map(item=>item.facetId===facetId&&Number(item.centreMM)===from?{...item,centreMM:to}:item);
}
