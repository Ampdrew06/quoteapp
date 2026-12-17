import {buildVictorianPShapeWorkshop} from '../Manufacturing/victorianPShapeWorkshop';
import {buildVictorianPShapeJackReview} from '../Manufacturing/victorianPShapeJacks';
import {estimatePShapeWallplate} from './edwardianPShapePerimeter';
import {buildCentralBossTrussAudit} from '../geometry/centralBossTrussAudit';

const rate=value=>value!=null&&String(value).trim()!==''&&Number.isFinite(Number(value))&&Number(value)>=0?Number(value):null;
const area=points=>Math.abs(points.reduce((sum,p,i)=>{
 const q=points[(i+1)%points.length];return sum+p.xMM*q.yMM-q.xMM*p.yMM;
},0))/2e6;
const sum=(list,value)=>list.reduce((total,item)=>total+value(item),0);

export function buildVictorianPShapeTimber({roof,review,materials:m}){
 const shop=buildVictorianPShapeWorkshop(roof,review.structure);
 const cuts=buildVictorianPShapeJackReview(roof,review.framing);
 const rows=[],notes=[];
 const add=(key,label,qty,unit,cfg,price,kg,basis)=>{
  if(qty===0)return;
  const waste=rate(cfg?.waste_percent??cfg?.waste_pct??m.global_waste_percent??10);
  const chargeQty=qty==null||waste==null?null:qty*(1+waste/100);
  const stock=unit==='m'?rate(cfg?.stock_len_m):rate(cfg?.sheet_w_m)*rate(cfg?.sheet_h_m);
  rows.push({key,label,qty,unit,orderQty:chargeQty!=null&&stock>0?Math.ceil(chargeQty/stock-1e-9):null,
   orderBasis:stock>0?`Pooled ${stock} ${unit} stock allowance with waste. Verify cutting yield.`:undefined,
   cost:chargeQty===null||rate(price)===null?null:Math.round(chargeQty*Number(price)*100)/100,
   weightKg:qty==null||rate(kg)===null?null:qty*Number(kg),basis});
 };
 const stock=m.steico;
 const joist=(key,label,qty,basis)=>add(key,label,qty,'m',stock,stock?.price_per_m,stock?.weight_kg_per_m,basis);
 const ply=(key,label,qty,cfg,basis)=>add(key,label,qty,'m²',cfg,cfg?.price_per_m2,cfg?.weight_kg_per_m2,basis);
 const ventNoggins=review.ventNoggins??[];
 const nogginJoistM=sum(ventNoggins,row=>row.quantity*row.lengthMM)/1000;
 const nogginPlyM2=sum(ventNoggins,row=>row.quantity*row.faceplatesPerNoggin*row.lengthMM*row.faceHeightMM)/1e6;
 const hipByRef=new Map(cuts.hipRows.map(row=>[row.ref,row.profile]));
 const valleyRefs=new Set(cuts.valleyRows.map(row=>row.ref));
 const jackMembers=review.framing.filter(member=>hipByRef.has(member.ref));
 const valleyMembers=review.framing.filter(member=>valleyRefs.has(member.ref));
 const otherMembers=review.framing.filter(member=>!hipByRef.has(member.ref)&&!valleyRefs.has(member.ref));
 joist('joists-general','220 mm I-joist · other rafter and truss members',sum(otherMembers,m=>m.lengthMM)/1000,
  'Working centrelines for plain, boss and truss members.');
 joist('joists-hips','220 mm I-joist · hips',sum(shop.hips,h=>h.topEdgeMM??h.centrelineMM)/1000,
  'Working hip top edges, or centreline where a profile is pending.');
 joist('joists-hip-jacks','220 mm I-joist · hip-connected jacks',sum(jackMembers,m=>hipByRef.get(m.ref)?.externalSlopeLengthMM??m.lengthMM)/1000,
  'Working top edges where resolved; other members use their centreline.');
 joist('joists-valley-jacks','220 mm I-joist · valley-connected members',sum(valleyMembers,m=>m.lengthMM)/1000,
  'Centreline allowance pending valley-face cuts.');
 joist('joist-valley','220 mm I-joist · V1 valley',shop.valleyBlank?.valid?shop.valleyBlank.externalSlopeLengthMM/1000:roof.valley.lengthToInternalCornerMM/1000,
  'Valley timber blank. On a hipped tail it matches the tail hip before trimming. Covering and OSB are scheduled separately.');
 joist('vent-noggin-joist','220 mm I-joist · roof vent noggins',nogginJoistM,
  'Two noggins per vent, cut to the clear distance between its rafters.');
 ply('vent-noggin-ply','9 mm ply · roof vent noggin faceplates',nogginPlyM2,m.ply9mm,
  'Two full-height faceplates per noggin.');
 const tailHip=roof.tailEnd==='hip';
 const wall=estimatePShapeWallplate({...roof,edwardianWidthMM:roof.mainWidthMM,tailHipRunMM:roof.mainWidthMM/2},tailHip);
 joist('joist-wallplate','I-joist · wallplate and sloping wallbars',wall.valid?wall.steico.manufacture:null,
  'P-Shape horizontal wallplate and sloping wallbar assembly.');
 if(roof.tailEnd==='wall')joist('joist-tail-wallbar','I-joist · wall-ended tail wallbar',
  (roof.tailProjectionMM+roof.eavesBaseMM.tail)/Math.cos(roof.tailPitchDeg*Math.PI/180)/1000,
  'Separate sloping tail wallbar allowance; confirm lining detail.');
 ply('wallplate-ply9','Wallplate · 9 mm faceplates and packers',wall.valid?wall.ply9.manufacture:null,m.ply9mm,'Shared P-Shape wallplate assembly allowance.');
 ply('wallplate-ply18','Wallplate · 18 mm infill and chevrons',wall.valid?wall.ply18.manufacture:null,m.ply18mm,'Shared P-Shape wallplate assembly allowance.');

 const fullPairStations=review.framing.flatMap(member=>{
  if(member.group!=='Victorian outer slope')return [];
  const end=[member.start,member.end].find(p=>Math.abs(p.xMM-roof.ridge.start.xMM)<0.01&&
   p.yMM>roof.tailProjectionMM+0.01&&p.yMM<=roof.bossTrussMM+0.01);
  return end?[end.yMM]:[];
 });
 const pairs=fullPairStations.length;
 const truss=pairs&&roof.footRunMM.main!=null?buildCentralBossTrussAudit({
  widthMM:roof.mainWidthMM,projectionMM:roof.projectionMM,frontPitchDeg:roof.mainPitchDeg,trussPitchDeg:roof.mainPitchDeg,
  sideHfcMM:roof.footRunMM.main,memberDepthMM:220,flangeWidthMM:45,ringBeamHeightMM:Number(m.ring_beam_height_mm??40),gussetWidthMM:595,
 }):null;
 if(pairs){
  ply('truss-gussets','9 mm truss gussets · both faces',truss?.valid?pairs*2*truss.gusset.areaEachM2:null,m.ply9mm,`${pairs} full paired trusses.`);
  ply('truss-chevrons','18 mm truss chevrons · both faces',truss?.valid?pairs*2*truss.chevron.areaEachM2:null,m.ply18mm,`${pairs} full paired trusses.`);
  add('truss-closures','Truss closures · offcut allowance',truss?.valid?pairs*truss.closure.cutLengthMM/1000:null,'m',{},
   m.truss_closure_45x45_price_per_m,m.truss_closure_45x45_weight_kg_per_m,`${pairs} full paired trusses.`);
 }
 const complete=shop.beams.every(beam=>beam.layers.length===3);
 const longest=layer=>Math.max(layer.innerMM,layer.outerMM)/1000;
 const clear=sum(shop.beams,beam=>sum(beam.upstands,bay=>bay.widthMM))/1000;
 add('rb-pse','Ring beams · 30 × 95 PSE',complete?sum(shop.beams,b=>longest(b.layers[0])):null,'m',m.pse30x90,
  m.ringbeam_pse90x30_per_m??m.pse30x90?.price_per_m,m.pse30x90?.weight_kg_per_m,'One mitred PSE section per beam, measured on its longest edge.');
 ply('rb-bases','Ring beams · 9 mm ply bases',complete?sum(shop.beams,b=>area(b.layers[1].outline)):null,m.ply9mm,'Net area of the mitred ply profiles.');
 ply('rb-upstands','Ring beams · 9 mm ply upstands',clear*0.195,m.ply9mm,'Clear seat-to-seat widths × 195 mm.');
 add('rb-outer-lath','Ring beams · 25 × 50 outer laths',complete?sum(shop.beams,b=>longest(b.layers[2])):null,'m',m.chamferLath,
  m.lath25x50?.price_per_m,m.chamferLath?.weight_kg_per_m,'One mitred outer lath per beam.');
 add('rb-finishing-lath','Ring beams · 25 × 50 finishing laths',clear,'m',m.lathFinish,
  m.lathFinish?.price_per_m,m.lathFinish?.weight_kg_per_m??m.chamferLath?.weight_kg_per_m,'One finishing lath per clear upstand bay.');
 notes.push('Timber lengths are working allowances. Confirm the valley-connected cuts and any gussets or closures for interrupted trusses before cut release.');
 if(shop.beams.some(beam=>beam.overlaps))notes.push('Overlapping seat slots need workshop review.');
 return {rows,notes,knownWeight:sum(rows,row=>row.weightKg??0),knownCost:sum(rows,row=>row.cost??0)};
}
