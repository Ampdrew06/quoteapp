import {buildFactoryStapleAllowance} from './factoryStapleAllowance';
import {buildRingbeamCornerBraceRequirement,buildWatercourseWallbarRequirement} from './metalIntegrationAudit';
import {concreteScrewAllowance,lathFixingSupply} from './roofFixingAllowances';
import {estimatePShapeWallplate} from './edwardianPShapePerimeter';

const rate=value=>value==null||String(value).trim()===''||!Number.isFinite(Number(value))||Number(value)<0?null:Number(value);
const packSize=value=>Number.isInteger(Number(value))&&Number(value)>0?Number(value):null;
const slope=(run,pitch)=>run/Math.cos(pitch*Math.PI/180);
const lathFixings=lengthMM=>lengthMM>0?Math.ceil(lengthMM/665)+1:0;

export function buildEdwardianPShapeInstallationMaterials({roof,inputs,materials:m,perimeter,internal,tiling,covering}){
 const lines=[];
 const add=(label,qty,unit,value)=>{
  if(qty===0)return;
  const price=rate(value);
  lines.push({label,qty,unit,cost:qty===null||price===null?null:qty*price});
 };
 const perUnit=(value,pack)=>{
  const price=rate(value),size=packSize(pack);
  return price===null||size===null?null:price/size;
 };
 const steel=['britmetShingle','metrotileShingle'].includes(inputs.tileProductId);
 const metrotile=inputs.tileProductId==='metrotileShingle';
 const tapco=inputs.tileProductId==='tapcoSlate';
 const tailBase=Number(roof.eaves?.tail.base??inputs.tailBaseWidthMM??inputs.tailEavesExtensionMM??220);
 const sideBase=Number(roof.eaves?.main.base??inputs.returnBaseWidthMM??tailBase);
 const tailAgainstWall=Boolean(inputs.tailAgainstWall)&&!inputs.tailHip;
 if(!inputs.tailHip&&!tailAgainstWall){
  const cover=Number(steel?m.verge_trim_piece_cover_mm??1150:m.dry_verge_piece_cover_mm??2000);
  const length=slope(roof.tailProjectionMM+tailBase,roof.tailPitchDeg);
  const qty=Number.isFinite(cover)&&cover>0?Math.ceil(length/cover*(steel?2:1))/(steel?2:1):null;
  const price=steel?(metrotile?m.metrotile_verge_trim_price_each:m.verge_trim_price_each):
   tapco?m.tapco_dry_verge_price_each:m.liteslate_dry_verge_2m_price??m.liteslate_dry_verge_price_each;
  add(steel?'Two-part barge · open tail, includes watercourse':'Dry verge · open tail',qty,'pieces',price);
 }
 if(steel)add('Tile touch-up kit',1,'kit',metrotile?m.metrotile_touchup_kit_price_each:
  m.touchup_kit_britmet_price_each??m.touchUpKitBritmet?.price_each);

 if(perimeter.valid){
  const starterM=perimeter.runs.reduce((sum,run)=>sum+run.outside,0)/1000;
  const stockM=Number(m.eaves_guard_piece_cover_mm??m.eavesGuard?.effective_cover_mm??3000)/1000;
  const price=rate(m.tile_starter_price_each??m.metal?.tile_starter?.price_each??m.eaves_guard_price_each??m.eavesGuard?.price_per_piece);
  add('Tile starter · all eaves',starterM,stockM>0&&Number.isFinite(stockM)?
   `m used / ${Math.ceil(starterM/stockM-1e-9)} × ${stockM} m stock`:'m used',
   price!==null&&stockM>0&&Number.isFinite(stockM)?price/stockM:null);
 }else add('Tile starter · all eaves',null,'m used',null);
 const watercourse=buildWatercourseWallbarRequirement({
  leftExternalWallBarSlopeMM:slope(roof.edwardianWidthMM/2+sideBase,roof.edwardianPitchDeg),
  rightExternalWallBarSlopeMM:inputs.tailHip?slope(roof.tailHipRunMM+(roof.eaves?.tailEnd?.base??sideBase),roof.tailHipPitchDeg):tailAgainstWall?slope(roof.tailProjectionMM+tailBase,roof.tailPitchDeg):0,
 },m);
 add('Aluminium watercourse · sloping wallbars',watercourse.qty,'2.5 m lengths',
  m.watercourse_price_each??m.metal?.watercourse?.price_per_piece);

 const members=roof.framing.members;
 const jacks=members.filter(member=>[member.connection,member.startConnection].some(joint=>joint==='front-hip'||joint==='tail-hip')).length;
 const hangers=members.filter(member=>member.connection==='wallplate'||member.startConnection==='wallplate').length;
 const frontBoss=members.some(member=>member.connection==='front-boss');
 const bosses=1+Number(Boolean(inputs.tailHip));
 const sparPairs=roof.hips.length+Number(frontBoss);
 const valleyHooks=roof.materialsTakeoff.bossSparHookCount;
 add('Joist hangers · tail wallplate',hangers,'each',m.joist_hanger_price_each??m.metal?.joist_hanger?.price_each);
 add('Jack rafter hooks',jacks,'each',m.jack_rafter_hook_price_each??m.metal?.jack_rafter_hook?.price_each);
 add('Jack rafter brackets',jacks,'each',m.jack_rafter_bracket_price_each??m.metal?.jack_rafter_bracket?.price_each);
 add('Boss / rafter terminals',bosses,'each',m.boss_rafter_terminal_price_each??m.boss_price_each??m.metal?.boss_rafter_terminal?.price_each);
 add('Spar hooks · standard hips and front boss',sparPairs*2,'each',m.spar_hook_price_each??m.metal?.spar_hook?.price_each);
 lines.push(buildRingbeamCornerBraceRequirement(roof.hips.length+1,m));

 const feet=members.filter(member=>member.group.startsWith('Lean-to')?member.connection!=='valley-screwed':
  !member.startConnection).length+roof.hips.length+1;
 const eavesPack=packSize(m.rafterEavesScrews?.units_per_box??200);
 add('Rafter / eaves fixing screws',eavesPack===null?null:Math.ceil(feet*2/eavesPack),'boxes',
  m.screws_3x10_price_per_box??m.rafterEavesScrews?.price_per_box);
 const lathPrice=m.screws_2x8_price_per_box??m.lathFixings?.price_per_box;
 if(internal.valid&&tiling.valid&&covering.valid){
  const supply=lathFixingSupply({
   internalScrews:internal.laths.rows.reduce((sum,row)=>sum+lathFixings(row.lengthMM),0),
   externalRowScrews:tiling.facets.reduce((sum,facet)=>sum+facet.lathRows.reduce((n,row)=>n+lathFixings(row.widthMM),0),0),
   supportScrews:steel?covering.edges.reduce((sum,edge)=>sum+2*(Math.ceil(edge.lengthMM/500)+1),0):0,
  });
  add('Internal lath fixing screws',supply.internalBoxes,'boxes',lathPrice);
  add('External lath fixing screws',supply.externalBoxes,'boxes',lathPrice);
 }else{
  add('Internal lath fixing screws',null,'boxes',lathPrice);
  add('External lath fixing screws',null,'boxes',lathPrice);
 }
 const concrete=concreteScrewAllowance(m);
 add('150 mm concrete screws',concrete.qty,'screws',concrete.unitPrice);
 add('Expanding foam',2,'cans',m.expanding_foam_can_price_each??m.expandingFoam?.price_each);
 add('Aluminium tape',1,'50 m roll',m.aluminium_tape_roll_price_each??m.aluRollTape?.price_each);
 add('D4 glue · factory allowance',1,'tub',m.d4_glue_price_per_tub);
 add('1½-inch × 10 factory screws',sparPairs*14+jacks*10+bosses*6,
  'screws consumed',perUnit(m.screws_1_5x10_price_per_box,m.screws_1_5x10_units_per_box??200));
 add('Spar-hook factory rivets',sparPairs*4+valleyHooks*2,
  'rivets consumed',perUnit(m.spar_hook_rivets_price_per_box,m.spar_hook_rivets_units_per_box??500));
 add('32 mm factory drywall screws',hangers*28,
  'screws consumed',perUnit(m.drywall_screws_32mm_price_per_box,m.drywall_screws_32mm_units_per_box));
 const staples=buildFactoryStapleAllowance({
  trussCount:members.filter(member=>member.group==='Edwardian outer slope'&&member.connection==='ridge'&&member.trussStationMM!==roof.framing.rearDatumMM).length,
  ringBeamLengthM:perimeter.valid?perimeter.runs.reduce((sum,run)=>sum+run.outside,0)/1000:NaN,
  wallplateLengthM:estimatePShapeWallplate(roof,inputs.tailHip).steico?.manufacture,
  materials:m,
 });
 lines.push(staples.valid?staples:{label:'32 mm factory staples',qty:null,unit:'staples consumed',cost:null});
 return lines;
}
