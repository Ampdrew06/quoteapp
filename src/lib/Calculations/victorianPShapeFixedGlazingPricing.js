import {fixedGlassOptions} from '../fixedGlazingOptions';
import {ventRafterThicknessMM} from '../geometry/ventRafterSpacing';
import {priceFixedGlazingMaterials} from './leanToFixedGlazingPricing';

const distance=(a,b)=>Math.hypot(b.xMM-a.xMM,b.yMM-a.yMM,b.zMM-a.zMM);
const total=(items,value)=>items.reduce((sum,item,index)=>sum+value(item,index),0);

export function priceVictorianPShapeFixedGlazing({roof,openings,materials,fasciaFinish}){
 const fixed=openings.filter(opening=>opening.kind==='fixed');
 if(!fixed.length)return {};
 const glassAreas=new Map(),capCuts=[];
 let plasterRun=0,supportRunMM=0;
 for(const opening of fixed){
  const glass=fixedGlassOptions.find(option=>option.key===opening.specCode);
  if(!glass)return {error:`Select a priced glass specification for ${opening.bay.label}.`};
  const {facet,local}=opening.bay;
  const angle=facet.pitchDeg*Math.PI/180;
  const base=facet.id==='tail-front'?roof.eavesBaseMM.tail:facet.id==='tail-end'?roof.eavesBaseMM.tailEnd:roof.eavesBaseMM.main;
  const eaves=base+Number(materials.eaves_overhang_mm??50);
  const split=opening.corners.length/2;
  const lower=opening.corners.slice(0,split);
  const upper=opening.corners.slice(split).reverse();
  const internal=opening.corners;
  const isEave=point=>Math.abs(point.zMM/Math.tan(angle)-(ventRafterThicknessMM+10)/2)<0.01;
  const extend=point=>isEave(point)?local.point(local.along(point),-eaves):point;
  const externalLower=lower.map(extend);
  const external=[...externalLower,...upper.slice().reverse()];
  // The pane outline lies on one plane, so convert its plan area to slope area.
  const area=Math.abs(total(external,(point,index)=>{
   const next=external[(index+1)%external.length];
   return point.xMM*next.yMM-next.xMM*point.yMM;
  }))/2e6/Math.cos(angle);
  glassAreas.set(glass.key,{glass,area:(glassAreas.get(glass.key)?.area??0)+area});
  capCuts.push(distance(externalLower[0],upper[0]),distance(externalLower.at(-1),upper.at(-1)));
  plasterRun+=total(internal,(point,index)=>distance(point,internal[(index+1)%internal.length]));
  // Side supports run to the ring-beam edge. Angled hip edges also receive support.
  supportRunMM+=distance(lower[0],upper[0])+distance(lower.at(-1),upper.at(-1))+
   total([lower[0],lower.at(-1)],point=>isEave(point)?(base+(ventRafterThicknessMM+10)/2)/Math.cos(angle):0);
  for(const chain of [lower,upper]){
   supportRunMM+=total(chain.slice(1),(point,index)=>{
    const previous=chain[index];
    return Math.abs(point.zMM-previous.zMM)>0.01?distance(previous,point):0;
   });
  }
 }
 const areas=[...glassAreas.values()];
 const supportRunM=supportRunMM/1000;
 const {ply18mm,pir50}=materials;
 const plyRate=ply18mm?.price_per_m2,pirRate=pir50?.price_per_sheet;
 return priceFixedGlazingMaterials({
  materials,fasciaFinish,glassAreas:areas,area:total(areas,row=>row.area),count:fixed.length,
  capCuts,lathCuts:capCuts,sideRun:total(capCuts,cut=>cut),plasterRun,
  extraRows:[
   {key:'vps-fixed-ply',label:'18 mm ply support strips (m²)',quantity:supportRunM*0.09,
    unitCost:plyRate==null||plyRate===''?null:Number(plyRate)*(1+Number(ply18mm.waste_percent??ply18mm.waste_pct??materials.global_waste_percent??10)/100)},
   {key:'vps-fixed-pir',label:'50 mm PIR stock to trim (m²)',quantity:supportRunM*0.13,
    unitCost:pirRate==null||pirRate===''?null:Number(pirRate)/(Number(pir50.sheet_w_m??1.2)*Number(pir50.sheet_h_m??2.4))},
  ],
 });
}
