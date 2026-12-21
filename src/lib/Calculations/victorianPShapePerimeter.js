import {buildHippedPlasticsIntegrationAudit} from './plasticsIntegrationAudit';
import {buildHippedGutteringIntegrationAudit} from './gutteringIntegrationAudit';
import {victorianPShapeOffsetOutline} from '../Manufacturing/victorianPShapeWorkshop';

const distance=(a,b)=>Math.hypot(a.xMM-b.xMM,a.yMM-b.yMM);
const rad=Math.PI/180;
const numericRate=value=>value!=null&&String(value).trim()!==''&&Number.isFinite(Number(value))&&Number(value)>=0?Number(value):null;

export function buildVictorianPShapePerimeter({roof,inputs,materials}){
 const colour=inputs.fasciaColour??'White',profile=inputs.gutterProfile??'square';
 const bases=roof.facets.map(facet=>facet.id==='tail-front'?roof.eavesBaseMM.tail:facet.id==='tail-end'?roof.eavesBaseMM.tailEnd:roof.eavesBaseMM.main);
 const outer=victorianPShapeOffsetOutline(roof,bases);
 if(outer.some(point=>!point))return {valid:false,errors:['Check the external eaves outline.']};
 const frame=Number(materials.side_frame_thickness_mm??70);
 const depth=Number(materials.rafter_depth_mm??220);
 const noSoffit=inputs.soffitMode==='none';
 const rows=roof.facets.map((facet,index)=>{
  const eaves=facet.id==='tail-front'?roof.alignedEaves?.tail:facet.id==='tail-end'?roof.alignedEaves?.tailEnd??roof.alignedEaves?.main:roof.alignedEaves?.main;
  const pitch=facet.pitchDeg*rad;
  return {id:facet.id,label:facet.id==='victorian-valley-side'?'Internal return':facet.label,
   lengthMM:distance(outer[index],outer[index+1]),baseMM:bases[index],pitchDeg:facet.pitchDeg,
   soffitMM:noSoffit?0:eaves?.soffit??Math.max(0,bases[index]-frame),
   vfcMM:eaves?.vfc??depth/Math.cos(pitch)-bases[index]*Math.tan(pitch)};
 });
 const edges=rows.map(row=>({id:row.id,side:row.id,kind:'eaves',lengthMM:row.lengthMM,facetIds:[row.id]}));
 const edgeModel={valid:true,edges};
 const plastics=buildHippedPlasticsIntegrationAudit({
  geometry:{widthMM:roof.widthMM,projectionMM:roof.projectionMM,facets:rows.map(row=>({
   id:row.id,ringBeam:{eavesGeometry:{soffitDepthMM:row.soffitMM,plumbCutHeightMM:row.vfcMM,
    finishedFasciaHeightMM:roof.alignedEaves?.fasciaHeightMM}},
  }))},edgeModel,materials,plasticsColor:colour,
 });
 const gutters=buildHippedGutteringIntegrationAudit({edgeModel,materials,profile});
 if(!plastics.valid||!gutters.valid)return {valid:false,errors:[...plastics.errors,...gutters.errors]};
 const {band}=plastics;
 const lines=[];
 const add=(key,label,qty,unit,rawRate)=>{
  if(!(qty>0))return;
  const rate=numericRate(rawRate);
  lines.push({key,label,qty,unit,cost:rate===null?null:Math.round(qty*rate*100)/100});
 };
 for(const width of new Set(plastics.fasciaPlan.boards.map(board=>board.widthMM))){
  add(`fascia-${width}`,`${width} mm fascia reveal liner`,plastics.fasciaPlan.boards.filter(b=>b.widthMM===width).length,
   `${plastics.rows[0].fasciaStockM} m lengths`,materials[`fascia_price_per_length_${band}_mm`]?.[width]);
 }
 for(const row of plastics.soffitPlan.order){
  add(`soffit-${row.widthMM}`,`${row.widthMM} mm soffit board`,row.qty,
   `${plastics.rows[0].soffitStockM} m lengths`,materials[`soffit_price_per_length_${band}_mm`]?.[row.widthMM]);
 }
 const inner=victorianPShapeOffsetOutline(roof,rows.map(row=>row.baseMM-row.soffitMM));
 if(inner.some(point=>!point))return {valid:false,errors:['Check the soffit mitre and inner eaves outline.']};
 const jRunM=rows.reduce((sum,row,i)=>sum+(row.soffitMM>0?distance(inner[i],inner[i+1])/1000:0),0);
 const jStock=plastics.accessories.jStockM;
 add('j-trim','Soffit starter / J-trim',Math.ceil(jRunM/jStock),`${jStock} m lengths`,
  materials[`fascia_j_section_${band}_price`]??materials[`j_section_price_each_${band}`]);
 const trimmedJoins=plastics.soffitPlan.runPieces.reduce((sum,run)=>
  sum+Math.max(0,run.lengthsM.length-1)*(rows.find(row=>row.id===run.edgeId)?.soffitMM??0),0);
 const mitres=rows.slice(1).reduce((sum,row,i)=>sum+
  (row.soffitMM>0&&rows[i].soffitMM>0?Math.ceil(distance(inner[i+1],outer[i+1])/10)*10:0),0);
 const hPrice=numericRate(materials[`fascia_h_section_${band}_price`]);
 add('h-trim','H-trim · mitres and straight joins',(trimmedJoins+mitres)/1000,'m from 5 m stock',hPrice===null?null:hPrice/5);
 lines.push(...plastics.accessories.lines.filter(row=>row.qty>0&&['fascia_joints','polytop_pins'].includes(row.key)));
 add('fascia-venting','Factory fascia venting',plastics.totals.ventQtyM,'m',materials.fascia_vent_price_per_m??0.5);
 lines.push(...gutters.items.filter(row=>row.key!=='g_corner_90'));
 const victorianCorners=roof.frontFacetCount+1,tailCorners=roof.tailEnd==='hip'?1:0;
 add('fascia-front-corners',roof.frontFacetCount===5?'135° fascia corners · adapt to 150°':'135° external fascia corners',
  victorianCorners,'each',materials[`fascia_corner_135_300_${band}_price`]);
 add('fascia-tail-corner','90° external fascia corner',tailCorners,'each',
  materials[`fascia_corner_90_ext_300_${band}_price`]??materials[`fascia_corner_price_each_${band}`]);
 add('fascia-return-corner','90° internal fascia corner',1,'each',materials[`fascia_corner_int_500_${band}_price`]);
 add('gutter-front-corners',roof.frontFacetCount===5?'135° gutter bends · factory cut/weld to 150°':'135° external gutter corners',
  victorianCorners,'each',materials[`gutter_${profile}_corner_135_ext_price`]);
 add('gutter-tail-corner','90° external gutter corner',tailCorners,'each',materials[`gutter_${profile}_corner_90_ext_price`]);
 add('gutter-return-corner','90° internal gutter corner',1,'each',materials[`gutter_${profile}_corner_90_int_price`]);
 return {valid:true,rows:rows.map((row,index)=>({...row,fasciaWidthMM:plastics.rows[index].fasciaWidthMM,finishedFasciaHeightMM:plastics.rows[index].finishedFasciaHeightMM,
  soffitWidthMM:plastics.rows[index].soffitWidthMM,gutterUnions:gutters.rows[index].unions})),
  lines,totalRunM:gutters.totalRunM,colour,profile,gutterColour:inputs.gutterColour??'Black',
  gutterCounts:gutters.counts,missingRates:lines.filter(row=>row.cost==null).length,
  knownCost:lines.reduce((sum,row)=>sum+(row.cost??0),0)};
}
