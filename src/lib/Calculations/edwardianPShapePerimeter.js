import {getEdwardianPShapeRingbeamClearLengthM} from './edwardianPShapeRingbeam';
import {buildHippedWallplateIntegrationAudit} from './wallplateIntegrationAudit';
import {buildHippedGutteringIntegrationAudit} from './gutteringIntegrationAudit';
import {buildHippedPlasticsIntegrationAudit} from './plasticsIntegrationAudit';

export function estimatePShapeWallplate(roof,tailHip){
 const rise=roof.ridge.start.zMM;
 const manufacturedWidthMM=roof.widthMM+(roof.tailOverhangMM??0);
 const half=roof.edwardianWidthMM/2;
 const tailWallbarRun=tailHip?roof.tailHipRunMM:0;
 return buildHippedWallplateIntegrationAudit({geometry:{
  horizontalWallplateExternalLengthMM:manufacturedWidthMM-half-tailWallbarRun,
  leftExternalWallBarSlopeMM:Math.hypot(half,rise),
  rightExternalWallBarSlopeMM:tailHip?Math.hypot(tailWallbarRun,rise):0,
 },currentSummaryExternalWidthMM:manufacturedWidthMM});
}

export function buildPShapePerimeter({roof,returnBaseWidthMM,tailBaseWidthMM,tailHip,soffitDepthMM,materials,colour='white',profile='square'}){
 const side=Number(roof.eaves?.main.base??returnBaseWidthMM),front=Number(roof.eaves?.tail.base??tailBaseWidthMM);
 const frame=Number(materials.side_frame_thickness_mm??70);
 const depth=Number(materials.rafter_depth_mm??220);
 const mainFront=roof.eaves?side:front;
 const end=roof.eaves?.tailEnd??roof.eaves?.main;
 const definitions=[
  ['outer','Edwardian outer side',roof.projectionMM,side,roof.edwardianPitchDeg,mainFront,1],
  ['front','Edwardian front',roof.edwardianWidthMM,mainFront,roof.edwardianPitchDeg,side*2,2],
  ['return','Internal return',roof.returnMM,side,roof.edwardianPitchDeg,roof.eaves?side-front:0,0],
  ['tail','Lean-to front',roof.tailWidthMM,front,roof.tailPitchDeg,(tailHip?(end?.base??side):(roof.openTailAllowanceMM??0))-side,tailHip||roof.openTailAllowanceMM>0?0:-1],
 ];
 if(tailHip)definitions.push(['end','Hipped tail end',roof.tailProjectionMM,end?.base??side,roof.tailHipPitchDeg,front,1]);
 const runs=definitions.map(([id,label,inside,base,pitch,extension,frameExtensions])=>({
  id,label,inside,base,pitch,outside:inside+extension,
  manufacturedInside:inside+(id==='tail'?(roof.tailOverhangMM??0):0),frameLength:inside+frame*frameExtensions,
  soffit:(id==='tail'?roof.eaves?.tail.soffit:id==='end'?end?.soffit:roof.eaves?.main.soffit)??soffitDepthMM??base-frame,
 }));
 if(![side,front,frame,depth].every(n=>Number.isFinite(n)&&n>0)||runs.some(r=>r.outside<=0||r.soffit<0)){
  return {valid:false,errors:['Check that the ringbeam bases cover the frame and leave positive eaves runs.']};
 }
 const edges=runs.map(r=>({id:r.id,side:r.id,kind:'eaves',lengthMM:r.outside,facetIds:[r.id]}));
 const edgeModel={valid:true,edges};
 const facets=runs.map(r=>{
  const angle=r.pitch*Math.PI/180;
  return {id:r.id,ringBeam:{eavesGeometry:{
   soffitDepthMM:r.soffit,
   plumbCutHeightMM:(r.id==='tail'?roof.eaves?.tail.vfc:r.id==='end'?end?.vfc:roof.eaves?.main.vfc)??depth/Math.cos(angle)-r.base*Math.tan(angle),
   finishedFasciaHeightMM:roof.eaves?.fasciaHeightMM,
  }}};
 });
 const plastics=buildHippedPlasticsIntegrationAudit({
  geometry:{widthMM:roof.widthMM,projectionMM:roof.projectionMM,facets},
  edgeModel,materials,plasticsColor:colour,
 });
 const gutters=buildHippedGutteringIntegrationAudit({edgeModel,materials,profile});
 const cornerQty=tailHip?3:2;
 const jStock=Number(materials.j_section_stock_length_m)||5;
 const jMetres=runs.reduce((sum,r)=>sum+r.frameLength,0)/1000;
 const hMitres=runs.slice(1).reduce((sum,r,i)=>sum+Math.ceil(Math.hypot(r.soffit,runs[i].soffit)/10)*10,0);
 const hMM=plastics.accessories.hLengthMM+hMitres;
 const band=plastics.band;
 const fasciaStock=plastics.rows[0].fasciaStockM,soffitStock=plastics.rows[0].soffitStockM;
 const lines=[];
 const add=(label,qty,unit,rate)=>{
  const price=rate==null||rate===''?NaN:Number(rate);
  lines.push({label,qty,unit,cost:Number.isFinite(price)&&price>=0?qty*price:null});
 };
 const baseArea=runs.reduce((sum,r)=>sum+(r.manufacturedInside+r.outside)*r.base/2e6,0);
 const frameRunM=jMetres+(roof.tailOverhangMM??0)/1000;
 add('Ringbeam · 9 mm ply bases',baseArea,'m²',materials.ply9mm?.price_per_m2);
 add('Ringbeam · inner PSE run allowance',frameRunM,'m',materials.pse30x90?.price_per_m);
 const clearBayM=getEdwardianPShapeRingbeamClearLengthM(roof,tailHip);
 add('Ringbeam · 9 mm ply upstands',clearBayM*0.195,'m²',materials.ply9mm?.price_per_m2);
 add('Ringbeam · 25 × 50 outer fixing laths',edges.reduce((sum,edge)=>sum+edge.lengthMM,0)/1000,'m',materials.lath25x50?.price_per_m);
 add('Ringbeam · 25 × 50 upstand finishing laths',clearBayM,'m',materials.lathFinish?.price_per_m);
 const wallplate=estimatePShapeWallplate(roof,tailHip);
 if(wallplate.valid){
  add('Wallplate · 9 mm ply faceplates and packers (estimate)',wallplate.ply9.manufacture,'m²',materials.ply9mm?.price_per_m2);
  add('Wallplate · 18 mm ply infill and chevrons (estimate)',wallplate.ply18.manufacture,'m²',materials.ply18mm?.price_per_m2);
 }
 for(const width of new Set(plastics.fasciaPlan.boards.map(b=>b.widthMM))){
  add(`${width} mm fascia reveal liner`,plastics.fasciaPlan.boards.filter(b=>b.widthMM===width).length,
   `${fasciaStock} m lengths`,materials[`fascia_price_per_length_${band}_mm`]?.[width]);
 }
 for(const row of plastics.soffitPlan.order){
  add(`${row.widthMM} mm soffit board`,row.qty,`${soffitStock} m lengths`,materials[`soffit_price_per_length_${band}_mm`]?.[row.widthMM]);
 }
 add('J-trim',Math.ceil(jMetres/jStock),`${jStock} m lengths`,materials[`fascia_j_section_${band}_price`]??materials[`j_section_price_each_${band}`]);
 add('H-trim · straight joins and mitres',hMM/1000,'m',materials[`fascia_h_section_${band}_price`]==null?null:materials[`fascia_h_section_${band}_price`]/5);
 add('External fascia corners',cornerQty,'each',materials[`fascia_corner_90_ext_300_${band}_price`]??materials[`fascia_corner_price_each_${band}`]);
 add('Internal fascia corner',1,'each',materials[`fascia_corner_int_500_${band}_price`]);
 lines.push(...plastics.accessories.lines.filter(row=>['fascia_joints','polytop_pins'].includes(row.key)));
 add('Factory fascia venting',plastics.totals.ventQtyM,'m',materials.fascia_vent_price_per_m??0.5);
 lines.push(...gutters.items);
 add('90° external gutter corners',cornerQty,'each',materials[`gutter_${profile}_corner_90_ext_price`]);
 add('90° internal gutter corner',1,'each',materials[`gutter_${profile}_corner_90_int_price`]);
 return {valid:plastics.valid&&gutters.valid,errors:[...plastics.errors,...gutters.errors],runs,lines,fasciaRows:plastics.rows};
}
