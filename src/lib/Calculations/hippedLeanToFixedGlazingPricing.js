import {priceFixedGlazingMaterials} from './leanToFixedGlazingPricing';

export function calculateHippedLeanToFixedGlazing(design,materials,manual,fasciaFinish) {
 if(design?.error)return {error:design.error};
 const units=design?.openings??[];
 if(!units.length)return {};
 if(Number(manual)>0)return {error:'Remove the manual fixed glazing charge before pricing the fitted units.'};
 const glassAreas=new Map();
 for(const unit of units){
  const {specification:glass,areaM2}=unit;
  glassAreas.set(glass.key,{glass,area:(glassAreas.get(glass.key)?.area??0)+areaM2});
 }
 const capCuts=units.flatMap(unit=>[unit.leftCapMM,unit.rightCapMM]);
 const supportRunM = units.reduce((run,unit)=>run+unit.supportRun/1000,0);
 const {ply18mm,pir50}=materials;
 const plyRate=ply18mm?.price_per_m2;
 const pirRate=pir50?.price_per_sheet;
 return priceFixedGlazingMaterials({
  extraRows:[
    {key:'hipped_fixed_ply',label:'18 mm ply support strips (m²)',quantity:supportRunM*0.09,
     unitCost:plyRate==null||plyRate===''?null:Number(plyRate)*(1+Number(ply18mm.waste_percent??ply18mm.waste_pct??materials.global_waste_percent??10)/100)},
    {key:'hipped_fixed_pir',label:'50 mm PIR stock to trim (m²)',quantity:supportRunM*0.13,
     unitCost:pirRate==null||pirRate===''?null:Number(pirRate)/(Number(pir50.sheet_w_m??1.2)*Number(pir50.sheet_h_m??2.4))},
  ],
  materials,fasciaFinish,area:design.areaM2,count:units.length,glassAreas:[...glassAreas.values()],
  capCuts,lathCuts:capCuts,sideRun:capCuts.reduce((sum,length)=>sum+length,0),
  plasterRun:units.reduce((sum,unit)=>sum+unit.corners.reduce((perimeter,[x,y],index,points)=>{
    const [a,b]=points[(index+1)%points.length];
    return perimeter+Math.hypot((a-x)/(unit.facetId==='front'?1:unit.cosine),(b-y)/(unit.facetId==='front'?unit.cosine:1));
  },0),0),
 });
}
