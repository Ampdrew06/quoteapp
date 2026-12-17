import {buildFactoryStapleAllowance} from './factoryStapleAllowance';
import {buildRingbeamCornerBraceRequirement,buildWatercourseWallbarRequirement} from './metalIntegrationAudit';
import {estimatePShapeWallplate} from './edwardianPShapePerimeter';
import {buildRoofPlaneLathRows} from './roofPlaneLathRows';
import {chooseSuperQuiltMix} from './insulationIntegrationAudit';
import {pirBoardAllowance} from './pirInsulationRules';
import {resolvePir100SheetRate} from './pir100SheetSupply';
import {concreteScrewAllowance,lathFixingSupply} from './roofFixingAllowances';
import {normalizeRoofOpenings} from './facetTilingCalc';
import {buildVictorianPShapeWorkshop,victorianPShapeOffsetOutline} from '../Manufacturing/victorianPShapeWorkshop';
import {buildVictorianPShapeJackReview} from '../Manufacturing/victorianPShapeJacks';
import {developVictorianPShapeFacet,deductVictorianPShapeLathOpenings} from './victorianPShapeTiling';

const rad=Math.PI/180;
const rate=v=>v==null||String(v).trim()===''||!Number.isFinite(Number(v))||Number(v)<0?null:Number(v);
const stock=v=>rate(v)>0?Number(v):null;
const packs=(used,size)=>stock(size)?Math.ceil(used/size-1e-9):null;
const per=(value,size)=>rate(value)!==null&&stock(size)?Number(value)/Number(size):null;
const priced=(qty,value)=>qty===0?0:qty==null||rate(value)==null?null:Math.round(qty*Number(value)*100)/100;
const area=polygon=>Math.abs(polygon.reduce((sum,p,i)=>{
 const q=polygon[(i+1)%polygon.length];return sum+p.xMM*q.yMM-q.xMM*p.yMM;
},0))/2e6;

export function buildVictorianPShapeMaterials({roof,review,openings,tiling,perimeter,covering,productId,materials:m}){
 const fail=message=>({valid:false,errors:[message]});
 if(!tiling?.valid||!perimeter?.valid)return fail('Resolve external tiling and eaves before reconciling these materials.');
 const frame=Number(m.side_frame_thickness_mm??70);
 const frameDrop=frame*Math.tan(roof.tailPitchDeg*rad);
 const frameWidth=roof.facets.map(f=>frameDrop/Math.tan(f.pitchDeg*rad));
 const frameRoof={...roof,openTailAllowanceMM:roof.tailEnd==='open'?frame+(roof.tailOverhangMM??0):0};
 const frameOutline=victorianPShapeOffsetOutline(frameRoof,frameWidth);
 if(frameOutline.some(point=>!point))return fail('Check the frame-line insulation perimeter.');
 const developed=roof.facets.map(f=>developVictorianPShapeFacet(roof,f,roof.outline,openings,false));
 const frameAreaM2=roof.facets.reduce((sum,f)=>sum+area(developVictorianPShapeFacet(roof,f,frameOutline,[],false).outline),0);
 const apertures=new Map(developed.map(f=>[f.id,normalizeRoofOpenings(f.openings)]));
 const rawLaths=buildRoofPlaneLathRows({facets:developed,maximumSpacingMM:400});
 if(!rawLaths.valid)return {valid:false,errors:rawLaths.errors};
 const internalRows=rawLaths.rows.map(row=>deductVictorianPShapeLathOpenings(
  developed.find(f=>f.id===row.facetId),apertures.get(row.facetId),{yMM:row.positionMM,widthMM:row.lengthMM}));
 const lathM=internalRows.reduce((sum,row)=>sum+row.widthMM/1000,0);

 const workshop=buildVictorianPShapeWorkshop(roof,review.structure);
 const clearBeamM=workshop.beams.reduce((sum,beam)=>sum+
  beam.upstands.reduce((n,bay)=>n+bay.widthMM,0)/1000,0);
 const timber=review.structure.filter(member=>member.ref!=='RG1');
 const memberM=timber.reduce((sum,member)=>sum+member.lengthMM,0)/1000;
 const mainWallbarM=(roof.mainWidthMM/2+roof.eavesBaseMM.main)/Math.cos(roof.mainPitchDeg*rad)/1000;
 const rightWallbarM=roof.tailEnd==='hip'?mainWallbarM:roof.tailEnd==='wall'?
  (roof.tailProjectionMM+roof.eavesBaseMM.tail)/Math.cos(roof.tailPitchDeg*rad)/1000:0;
 const wallCradleM=mainWallbarM+rightWallbarM;
 const cradleM2=(memberM*2+wallCradleM)*0.14;
 const ringPirM2=clearBeamM*2*0.185;
 const slabM2=Math.max(0,frameAreaM2-review.openingM2-(memberM+wallCradleM)*0.047);
 const pir50=pirBoardAllowance({
  areaM2:cradleM2+ringPirM2,sheetWidthM:m.pir50?.sheet_w_m,sheetLengthM:m.pir50?.sheet_h_m,wastePercent:m.pir50?.waste_pct??5,
 });
 const pir100=pirBoardAllowance({
  areaM2:slabM2,sheetWidthM:m.pir100?.sheet_w_m,sheetLengthM:m.pir100?.sheet_h_m,
  wastePercent:m.slab100_wastage_pct??m.slab100?.wastage_pct??m.pir100?.waste_pct??5,
 });
 const rollWidth=Number(m.superquilt_roll_width_mm??1200),overlap=Number(m.superquilt_overlap_mm??50);
 const quiltWaste=Number(m.superquilt_wastage_pct??6);
 if(![rollWidth,overlap,quiltWaste].every(Number.isFinite)||rollWidth<=0||overlap<0||overlap>=rollWidth||quiltWaste<0)
  return fail('Check SuperQuilt roll width, overlap and waste in Materials.');
 const quiltArea=review.netM2/(1-overlap/rollWidth)*(1+quiltWaste/100);
 const option=size=>(m.superquilt_options??[]).find(row=>Number(row.coverage_m2)===size);
 const price12=rate(m.superquilt_12m_price_each??option(12)?.price_per_roll);
 const price15=rate(m.superquilt_15m_price_each??option(15)?.price_per_roll);
 const mix=chooseSuperQuiltMix({requiredNominalM2:quiltArea,price12:price12??0,price15:price15??0});
 const rollArea=Number(m.breather_roll_width_m??m.breatherMembrane?.roll_width_m??1)*
  Number(m.breather_roll_length_m??m.breatherMembrane?.roll_length_m??50);

 const internal=[],hardware=[];
 const add=(table,key,label,qty,unit,price,basis)=>{if(qty!==0)table.push({key,label,qty,unit,cost:priced(qty,price),basis});};
 const ins=(...args)=>add(internal,...args);
 const hard=(...args)=>add(hardware,...args);
 ins('pir50','50 mm PIR · cradles and ring-beam faces',pir50?.sheets??null,'sheets',m.pir50?.price_per_sheet,
  `${cradleM2.toFixed(2)} m² cradles + ${ringPirM2.toFixed(2)} m² ring-beams before waste.`);
 ins('pir100','100 mm PIR · net slabs',pir100?.sheets??null,'sheets',resolvePir100SheetRate(m).sheetPrice,
  `${slabM2.toFixed(2)} m² installed. Frame-line slope area less roof openings and timber footprint.`);
 ins('quilt12','SuperQuilt · 12 m² rolls',mix.rolls12,'roll equivalents',price12,`${review.netM2.toFixed(2)} m² installed across all quilt sizes; ${quiltArea.toFixed(2)} m² required with overlap and waste.`);
 ins('quilt15','SuperQuilt · 15 m² rolls',mix.rolls15,'roll equivalents',price15,'Shared Timberlite full/half-roll supply.');
 ins('membrane','Breather membrane',packs(tiling.grossM2,rollArea),'rolls',m.breather_roll_price_each??m.breatherMembrane?.price_per_roll,
  `${tiling.grossM2.toFixed(2)} m² gross external covering area.`);
 ins('internal-lath','Internal fixing laths',lathM,'m',m.lath25x50?.price_per_m,'Up to 400 mm on slope, with cuts at glazing openings.');

 const steel=productId==='britmetShingle'||productId==='metrotileShingle';
 const purchasedStarter=Number(m.eaves_guard_piece_cover_mm??m.eavesGuard?.effective_cover_mm??3000)/1000;
 hard('starter','Tile starter · all eaves',perimeter.totalRunM,'m charged',per(
  m.tile_starter_price_each??m.metal?.tile_starter?.price_each??m.eaves_guard_price_each??m.eavesGuard?.price_per_piece,purchasedStarter),
  stock(purchasedStarter)?`${packs(perimeter.totalRunM,purchasedStarter)} × ${purchasedStarter} m supplied.`:'Check stock coverage.');
 const watercourse=buildWatercourseWallbarRequirement({
  leftExternalWallBarSlopeMM:mainWallbarM*1000,rightExternalWallBarSlopeMM:rightWallbarM*1000,
 },m);
 hardware.push({...watercourse,unit:'2.5 m lengths',basis:`${watercourse.usedM.toFixed(2)} m installed, 50 mm overlaps and shared stock.`});
 if(roof.tailEnd==='open'){
  const vergeRun=(roof.tailProjectionMM+roof.eavesBaseMM.tail)/Math.cos(roof.tailPitchDeg*rad);
  const cover=Number(steel?m.verge_trim_piece_cover_mm??1150:m.dry_verge_piece_cover_mm??2000);
  const qty=stock(cover)?Math.ceil(vergeRun/cover*(steel?2:1))/(steel?2:1):null;
  const price=steel?(productId==='metrotileShingle'?m.metrotile_verge_trim_price_each:m.verge_trim_price_each):
   productId==='tapcoSlate'?m.tapco_dry_verge_price_each:m.liteslate_dry_verge_2m_price??m.liteslate_dry_verge_price_each;
  hard('verge',steel?'Two-part barge · includes watercourse':'Dry verge · open tail',qty,'pieces',price,'Open tail edge only.');
 }
 if(steel)hard('touch-up','Steel tile touch-up kit',1,'kit',productId==='metrotileShingle'?m.metrotile_touchup_kit_price_each:
  m.touchup_kit_britmet_price_each??m.touchUpKitBritmet?.price_each,'Loose supply.');
 const jackReview=buildVictorianPShapeJackReview(roof,review.framing);
 const jacks=jackReview.hipRows.length;
 const hangers=review.framing.filter(member=>member.group==='Lean-to tail'&&
  [member.start,member.end].some(point=>Math.abs(point.yMM)<0.01)).length;
 const bosses=1+Number(roof.tailEnd==='hip');
 const sparPairs=roof.hips.length+review.framing.filter(member=>member.connection==='front-boss').length;
 const sparHooks=(sparPairs+1)*2;
 hard('hanger','Joist hangers · tail wallplate',hangers,'each',m.joist_hanger_price_each??m.metal?.joist_hanger?.price_each,'One per tail rafter bearing at the house wall, including valley-interrupted rafters.');
 hard('jack-hooks','Jack rafter hooks',jacks,'each',m.jack_rafter_hook_price_each??m.metal?.jack_rafter_hook?.price_each,'Hip-connected jacks from the current framing.');
 hard('jack-brackets','Jack rafter brackets',jacks,'each',m.jack_rafter_bracket_price_each??m.metal?.jack_rafter_bracket?.price_each,'Hip-connected jacks from the current framing.');
 hard('boss','Boss / rafter terminals',bosses,'each',m.boss_rafter_terminal_price_each??m.boss_price_each??m.metal?.boss_rafter_terminal?.price_each,'Main boss and hipped tail head where fitted.');
 hard('spar-hooks','Spar hooks',sparHooks,'each',m.spar_hook_price_each??m.metal?.spar_hook?.price_each,'Two per hip, front boss connection and V1 valley hip.');
 hardware.push(buildRingbeamCornerBraceRequirement(roof.hips.length+1,m));
 const seatCount=workshop.beams.reduce((sum,beam)=>sum+beam.seats.length,0);
 hard('eaves-screws','Rafter / eaves fixing screws',packs(seatCount*2,m.rafterEavesScrews?.units_per_box??200),'boxes',
  m.screws_3x10_price_per_box??m.rafterEavesScrews?.price_per_box,'Two per scheduled eave seat; confirm at set-out.');
 const rowFixings=mm=>mm>0?Math.ceil(mm/665)+1:0;
 if(covering?.valid){
  const lathSupply=lathFixingSupply({
   internalScrews:internalRows.reduce((sum,row)=>sum+rowFixings(row.widthMM),0),
   externalRowScrews:tiling.facets.reduce((sum,facet)=>sum+facet.laths.reduce((n,row)=>n+rowFixings(row.widthMM),0),0),
   supportScrews:steel?covering.ordered.reduce((sum,edge)=>sum+2*(Math.ceil(edge.lengthMM/500)+1),0):0,
  });
  const price=m.screws_2x8_price_per_box??m.lathFixings?.price_per_box;
  hard('internal-lath-screws','Internal lath fixing screws',lathSupply.internalBoxes,'boxes',price,`${lathSupply.internalScrews} screws.`);
  hard('external-lath-screws','External field and support lath fixing screws',lathSupply.externalBoxes,'boxes',price,`${lathSupply.externalScrews} screws; tile fixings appear under coverings.`);
 }
 const concrete=concreteScrewAllowance(m);
 hard('concrete','150 mm concrete screws',concrete.qty,'screws',concrete.unitPrice,'Standard allowance.');
 hard('foam','Expanding foam',2,'cans',m.expanding_foam_can_price_each??m.expandingFoam?.price_each,'Standard allowance.');
 hard('foil-tape','Aluminium tape',1,'50 m roll',m.aluminium_tape_roll_price_each??m.aluRollTape?.price_each,'Standard allowance.');
 hard('glue','D4 glue',1,'tub',m.d4_glue_price_per_tub,'Factory allowance.');
 if(roof.valley.takeoff?.osb){
  const osb=roof.valley.takeoff.osb;
  hard('valley-osb','18 mm valley OSB strips',osb.installedAreaM2,'m²',per(m.osb18_sheet_price,2.88),'Two 100 mm strips. Dry Valley kit appears separately.');
 }
 hard('factory-screws','1½-inch × 10 factory screws',sparPairs*14+jacks*10+bosses*6,'consumed',
  per(m.screws_1_5x10_price_per_box,m.screws_1_5x10_units_per_box??200),'Existing factory allowance per connection.');
 hard('rivets','Spar-hook factory rivets',sparHooks*2,'consumed',
  per(m.spar_hook_rivets_price_per_box,m.spar_hook_rivets_units_per_box??500),'Two rivets per spar hook.');
 hard('drywall','32 mm factory drywall screws',hangers*28,'consumed',
  per(m.drywall_screws_32mm_price_per_box,m.drywall_screws_32mm_units_per_box),'28 per hanger.');
 const wallplate=estimatePShapeWallplate({...roof,edwardianWidthMM:roof.mainWidthMM,tailHipRunMM:roof.mainWidthMM/2},roof.tailEnd==='hip');
 const outerTrusses=review.framing.filter(member=>member.group==='Victorian outer slope'&&[member.start,member.end]
  .some(point=>Math.abs(point.xMM-roof.ridge.start.xMM)<0.01&&point.yMM>31.51&&point.yMM<roof.ridge.end.yMM)).length;
 const staples=buildFactoryStapleAllowance({trussCount:outerTrusses,ringBeamLengthM:perimeter.totalRunM,
  wallplateLengthM:wallplate.steico?.manufacture,materials:m});
 if(staples.valid)hardware.push(staples);
 const lines=[...internal,...hardware];
 return {valid:true,internal,hardware,frameAreaM2,clearBeamM,cradleM2,ringPirM2,slabM2,
  knownCost:lines.reduce((sum,line)=>sum+(line.cost??0),0),missing:lines.filter(line=>line.cost===null).length,
  pending:['Confirm the screw detail for the valley-connected jacks before final pricing.',
   ...(jackReview.unresolved.length?['Some member connections still need workshop confirmation.']:[]),
   ...(!staples.valid?['Confirm the factory staple allowance.']:[])]};
}
