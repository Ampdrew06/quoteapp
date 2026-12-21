import {buildEdwardianPShapeTiling} from './edwardianPShapeTiling';
import {buildHipRidgeLathIntegrationAudit} from './hipRidgeLathIntegrationAudit';
import {orderSteelHipRidgeRuns} from './steelHipRidgeOrder';

const tileRates={
 britmetShingle:'tile_britmet_price_each',
 metrotileShingle:'tile_metrotile_price_each',
 liteSlate:'liteslate_tile_price_each',
 tapcoSlate:'tapco_tile_price_each',
};
const productPrefixes={
 britmetShingle:'britmet',
 metrotileShingle:'metrotile',
 liteSlate:'liteslate',
 tapcoSlate:'tapco',
};
const rate=value=>value==null||String(value).trim()===''||!Number.isFinite(Number(value))||Number(value)<0?null:Number(value);

export function buildEdwardianPShapeCoveringMaterials({roof,inputs,materials:m,tiling=buildEdwardianPShapeTiling({roof,inputs})}){
 if(!tiling.valid)return {valid:false,errors:tiling.errors,lines:[]};
 const prefix=productPrefixes[inputs.tileProductId];
 const steel=prefix==='britmet'||prefix==='metrotile';
 const ridgeMM=roof.projectionMM-roof.edwardianWidthMM/2;
 // Use the same external set-out as the developed field facets.
 const hipSlope=(run,pitchDeg)=>Math.hypot(run,run,run*Math.tan(pitchDeg*Math.PI/180));
 const edwardianHipMM=hipSlope(roof.edwardianWidthMM/2+tiling.mainRun,roof.edwardianPitchDeg);
 const edges=[
  {id:'ridge',kind:'ridge',lengthMM:ridgeMM},
  {id:'outer-hip',kind:'hip',lengthMM:edwardianHipMM},
  {id:'return-hip',kind:'hip',lengthMM:edwardianHipMM},
 ];
 if(inputs.tailHip){
  const sideRun=roof.tailHipRunMM+(tiling.endRun??tiling.mainRun);
  const frontRun=roof.tailProjectionMM+tiling.tailRun;
  edges.push({id:'tail-hip',kind:'hip',lengthMM:Math.hypot(sideRun,frontRun,
   frontRun*Math.tan(roof.tailPitchDeg*Math.PI/180))});
 }
 const support=buildHipRidgeLathIntegrationAudit({edgeModel:{valid:true,edges},tileSystem:inputs.tileProductId,materials:m});
 const unitsPerM=prefix==='liteslate'?5.5:rate(m.tapco_ridge_units_per_m);
 const ordered=steel?orderSteelHipRidgeRuns(edges):edges.map(edge=>({
  ...edge,tileQty:unitsPerM>0?Math.ceil(edge.lengthMM/1000*unitsPerM):null,
 }));
 const ridgeTiles=ordered[0].tileQty;
 const hipTiles=ridgeTiles===null?null:ordered.slice(1).reduce((sum,edge)=>sum+edge.tileQty,0);
 const caps=edges.length-1;
 const lines=[];
 const add=(label,qty,unit,value)=>{
  const price=rate(value);
  lines.push({label,qty,unit,cost:qty===null||price===null?null:qty*price});
 };
 const edgeTileRate=m[`${prefix}_ridge_tile_price_each`];
 add('Ridge tiles',ridgeTiles,'tiles',edgeTileRate);
 add('Hip tiles',hipTiles,'tiles',edgeTileRate);
 add('90° hip end caps',caps,'each',m[`${prefix}_hip_end_cap_90_price_each`]??m[`${prefix}_hip_end_cap_90_price`]);
 add('Edwardian hip/ridge junction adaptor',1,'each',steel?m[`${prefix}_y_adaptor_price_each`]:
  m[`${prefix}_three_way_adaptor_price`]??m[`${prefix}_ridge_hip_adaptor_price_each`]);
 if(steel){
  add('25 × 50 hip and ridge support laths',support.quantities.additionalLathM,'m',m.chamferLath?.price_per_m);
  add('Hip foam tape',support.quantities.tapeRollQty,'5.6 m rolls',m.expanding_foam_roll_price_each);
  add('Ridge ventilation strips',Math.ceil(2*ridgeMM/500),'500 mm strips',m[`${prefix}_vent_strip_price_each`]);
 }else{
  add('Ridge ventilation · surplus 6 mm twinwall',Math.ceil(2*ridgeMM/3000),'3 m strips',0);
 }
 const osb=roof.materialsTakeoff.osb;
 const osbSheetPrice=rate(m.osb18_sheet_price);
 add('18 mm valley OSB strips · area allowance',osb.installedAreaM2,'m²',osbSheetPrice>0?osbSheetPrice/2.88:null);
 const rollArea=Number(m.breather_roll_width_m??m.breatherMembrane?.roll_width_m??1)*
  Number(m.breather_roll_length_m??m.breatherMembrane?.roll_length_m??50);
 add('Breather membrane',Number.isFinite(rollArea)&&rollArea>0?Math.ceil(tiling.facetAreaM2/rollArea):null,
  'rolls',m.breather_roll_price_each??m.breatherMembrane?.price_per_roll);
 const screwsPerBox=Number(m.tileFixings?.units_per_box??200);
 const screws=ridgeTiles===null?null:tiling.fixingQuantity+4*(hipTiles+ridgeTiles)+2*caps+6;
 add('Field, hip, ridge and junction tile fixings',screws!==null&&Number.isInteger(screwsPerBox)&&screwsPerBox>0?
  Math.ceil(screws/screwsPerBox):null,'boxes',m.screws_1x8_price_per_box??m.tileFixings?.price_per_box);
 add('Valley boss spar hook',roof.materialsTakeoff.bossSparHookCount,'each',m.spar_hook_price_each??m.metal?.spar_hook?.price_each);
 const fieldTileRate=rate(m[tileRates[inputs.tileProductId]]??m[inputs.tileProductId]?.price_each);
 const fieldTiles={
  label:'Field tiles',
  qty:tiling.tileQuantityOrdered,installedQty:tiling.tileQuantityRaw,
  unit:'tiles',
  cost:fieldTileRate===null?null:tiling.tileQuantityOrdered*fieldTileRate,
 };
 const lathM=tiling.lathLengthMM/1000;
 const lathRate=rate(m.lath25x50?.price_per_m);
 const fieldLaths={label:'External field laths',qty:lathM,unit:'m',cost:lathRate===null?null:lathM*lathRate};
 return {valid:true,edges:ordered,fieldTiles,fieldLaths,lines,facetAreaM2:tiling.facetAreaM2};
}
