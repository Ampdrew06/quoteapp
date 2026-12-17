import {getTileProduct} from './tileProductConfig';
import {orderSteelHipRidgeRuns} from './steelHipRidgeOrder';
import {buildHipRidgeLathIntegrationAudit} from './hipRidgeLathIntegrationAudit';
import {tileFixingSupply} from './roofFixingAllowances';

const prefixes={britmetShingle:'britmet',metrotileShingle:'metrotile',liteSlate:'liteslate',tapcoSlate:'tapco'};
const rate=value=>value!=null&&String(value).trim()!==''&&Number.isFinite(Number(value))&&Number(value)>=0?Number(value):null;
const first=(...values)=>values.map(rate).find(value=>value!==null)??null;

export function buildVictorianPShapeEdgeCovering({roof,tiling,productId,materials:m}){
 const product=getTileProduct(productId);
 if(!tiling.valid||!product)return {valid:false,errors:['Resolve the external tiling set-out first.']};
 const steel=product.strategy==='steelShingleCourses';
 const prefix=prefixes[productId],five=roof.frontFacetCount===5;
 const distances=roof.hips.map((hip,index)=>{
  const toeIndex=roof.outline.findIndex(p=>Math.hypot(p.xMM-hip.end.xMM,p.yMM-hip.end.yMM)<0.01);
  const toe=tiling.outside[toeIndex];
  return {id:`H${index+1}`,kind:'hip',
   lengthMM:toe?Math.hypot(toe.xMM-hip.start.xMM,toe.yMM-hip.start.yMM,hip.start.zMM+tiling.dropMM):NaN};
 });
 const edges=[{id:'RG1',kind:'ridge',lengthMM:Math.hypot(
  roof.ridge.end.xMM-roof.ridge.start.xMM,roof.ridge.end.yMM-roof.ridge.start.yMM)},...distances];
 if(edges.some(edge=>!(edge.lengthMM>0&&Number.isFinite(edge.lengthMM))))return {valid:false,errors:['Check the external hip and ridge runs.']};
 const support=buildHipRidgeLathIntegrationAudit({edgeModel:{valid:true,edges},materials:m,tileSystem:productId}).quantities;
 const density=rate(m[`${prefix}_ridge_units_per_m`]??(productId==='liteSlate'?5.5:null));
 const ordered=steel?orderSteelHipRidgeRuns(edges):edges.map(edge=>({...edge,
  tileQty:density>0?Math.ceil(edge.lengthMM/1000*density):null}));
 const ridge=ordered[0],hips=ordered.slice(1);
 const hipTiles=hips.some(hip=>hip.tileQty==null)?null:hips.reduce((sum,hip)=>sum+hip.tileQty,0);
 const frontCaps=roof.frontFacetCount+1,tailCaps=roof.tailEnd==='hip'?1:0;
 const lines=[],notes=[];
 const add=(key,label,qty,unit,value)=>{
  const price=rate(value);
  lines.push({key,label,qty,unit,cost:qty===null||price===null?null:Math.round(qty*price*100)/100});
 };
 const edgePrice=m[`${prefix}_ridge_tile_price_each`];
 add('ridge','Ridge tiles · house wall to boss',ridge.tileQty,'tiles',edgePrice);
 add('hips','Hip tiles · full external runs',hipTiles,'tiles',edgePrice);
 add('front-caps',five?'135° hip end caps for 150° front joints':'135° front hip end caps',frontCaps,'each',
  first(m[`${prefix}_hip_end_cap_135_price_each`],m[`${prefix}_hip_end_cap_135_price`]));
 if(tailCaps)add('tail-cap','90° hipped-tail end cap',tailCaps,'each',
  first(m[`${prefix}_hip_end_cap_90_price_each`],m[`${prefix}_hip_end_cap_90_price`]));
 if(steel){
  if(five)add('junction','Universal ridge/hip adaptor',1,'each',
   first(m[`${prefix}_universal_ridge_adaptor_price_each`],prefix==='britmet'?m.britmet_universal_ridge_adaptor_price_each:null));
  else add('junction','Five-way hip/ridge adaptor',1,'each',m[`${prefix}_5way_adaptor_price_each`]);
  add('support','25 × 50 hip and ridge support laths',support.additionalLathM,'m',m.chamferLath?.price_per_m);
  add('tape','Expanding foam tape · hips only',support.tapeRollQty,'5.6 m rolls',m.expanding_foam_roll_price_each);
  add('vents','500 mm ridge ventilation strips',Math.ceil(2*ridge.lengthMM/500),'strips',m[`${prefix}_vent_strip_price_each`]);
  const fixings=tileFixingSupply({mainQty:tiling.tilesOrdered,hipQty:ridge.tileQty+hipTiles,capQty:frontCaps+tailCaps,steel:true,materials:m});
  const screwCount=fixings?fixings.totalScrews+(five?5:10):null;
  add('tile-fixings','Field, hip, ridge, cap and boss tile screws',screwCount==null?null:Math.ceil(screwCount/fixings.unitsPerBox),
   'boxes',first(m.screws_1x8_price_per_box,m.tileFixings?.price_per_box));
  if(screwCount!=null)notes.push(`${screwCount} covering screws at the existing Victorian fixing allowances.`);
 }else{
  add('junction','Victorian slate hip/ridge junction fitting · confirm product',1,'each',null);
  add('ridge-ventilation','Surplus 6 mm twinwall · ridge ventilation',Math.ceil(2*ridge.lengthMM/3000),'3 m strips',0);
  const fixings=tileFixingSupply({mainQty:tiling.tilesOrdered,hipQty:0,capQty:0,steel:false,materials:
   {...m,tileFixings:{...m.tileFixings,per_tile_liteslate:productId==='tapcoSlate'?m.tileFixings?.per_tile_tapco??2:m.tileFixings?.per_tile_liteslate??2}}});
  add('tile-fixings','Field slate fixings · edge fixings pending',fixings?.boxes??null,'boxes',
   first(m.screws_1x8_price_per_box,m.tileFixings?.price_per_box));
  notes.push('Confirm the slate junction fitting and its edge and accessory fixings.');
  if(ridge.tileQty==null)notes.push('Enter the selected slate product’s ridge and hip coverage rate in Materials.');
 }
 if(tailCaps)notes.push('The hipped-tail high end meets the house wall. Confirm the flashing detail at that junction.');
 return {valid:true,ordered,lines,notes,ridgeTiles:ridge.tileQty,hipTiles,
  knownCost:lines.reduce((sum,line)=>sum+(line.cost??0),0),
  missing:lines.filter(line=>line.cost==null).length};
}
