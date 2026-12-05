import {priceFixedGlazingMaterials} from './leanToFixedGlazingPricing';

export function priceVictorianHippedFixedGlazing(glass,materials,fasciaFinish){
 if(glass?.errors.length)return {error:glass.errors.join(' ')};
 const units=glass?.openings??[];
 if(!units.length)return undefined;
 const sum=select=>units.reduce((total,unit)=>total+select(unit),0);
 const glassAreas=[...new Set(units.map(unit=>unit.specification))].map(specification=>({
  glass:specification,area:sum(unit=>unit.specification===specification?unit.areaM2:0),
 }));
 const caps=units.flatMap(unit=>[unit.leftCapMM,unit.rightCapMM]);
 const ply=materials.ply18mm,pir=materials.pir50;
 const rate=value=>value==null||value===''?null:Number(value);
 const plyRate=rate(ply?.price_per_m2),pirRate=rate(pir?.price_per_sheet);
 return priceFixedGlazingMaterials({
  materials,fasciaFinish,glassAreas,area:sum(unit=>unit.areaM2),count:units.length,capCuts:caps,lathCuts:caps,
  sideRun:caps.reduce((total,length)=>total+length,0),plasterRun:sum(unit=>unit.perimeterMM),
  extraRows:[
   {key:'vh_fixed_ply',label:'18 mm ply support strips (m²)',quantity:sum(unit=>unit.supportRun)*0.09/1000,
    unitCost:plyRate==null?null:plyRate*(1+Number(ply.waste_percent??ply.waste_pct??materials.global_waste_percent??10)/100)},
   {key:'vh_fixed_pir',label:'50 mm PIR stock to trim (m²)',quantity:sum(unit=>unit.supportRun)*0.13/1000,
    unitCost:pirRate==null?null:pirRate/(Number(pir.sheet_w_m??1.2)*Number(pir.sheet_h_m??2.4))},
  ],
 });
}
