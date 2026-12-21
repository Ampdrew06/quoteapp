import {buildRingBeamPlanSetout,buildVictorianHipProfile,victorianPShapeOffsetOutline} from './victorianPShapeWorkshop';
import {buildDoubleEdwardianMemberReview} from './doubleEdwardianMemberReview';
import {EDWARDIAN_BOSS_LOWER_GAP_MM, EDWARDIAN_TERMINAL_TRUSS_ASSEMBLY_MM} from '../Calculations/edwardianMemberAudit';
import {solveFacetEavesGeometry} from '../geometry/facetEavesGeometry';
import {alignChamferedLathEaves} from '../geometry/alignChamferedLathEaves';
import {calculateJackRafterManufactureGeometry} from '../geometry/jackRafterManufactureGeometry';
import {calculateJackHipSetback,calculateSparHookEnd} from '../geometry/hipPerimeterIntersection';

const radians = pitch => pitch*Math.PI/180;
const point = (xMM,yMM) => ({xMM,yMM});
const depthMM = 220;
const bossContinuationMM = 160;

export function buildHippedBackVictorianHipReview(geometry) {
  const positions=['Rear left','Rear right','Right shoulder','Right front','Left front','Left shoulder'];
  const rows=geometry.hips.map(([corner,boss],index)=>{
    const rear=index<2;
    const planRunMM=Math.hypot(boss.x-corner.x,boss.y-corner.y);
    const pitch=Math.atan2(geometry.riseMM,planRunMM);
    // The rear hips run at 45° in plan. Move both coordinates in from
    // the internal corner to the roof-facing side of the valley plate.
    const plateRunMM=rear?(boss.y-geometry.plateThicknessMM)*Math.SQRT2:null;
    return {id:`H${index+1}`,position:positions[index],rear,planRunMM,
      pitchDeg:pitch*180/Math.PI,slopeToCornerMM:Math.hypot(planRunMM,geometry.riseMM),
      slopeToPlateMM:rear?plateRunMM/Math.cos(pitch):null};
  });
  const rearReview=buildDoubleEdwardianMemberReview({
    widthMM:geometry.widthMM,projectionMM:geometry.projectionMM,pitchDeg:geometry.facets[0].pitchDeg,
    layout:{ridge:geometry.ridge},
  },rows.filter(row=>row.rear).map(row=>({id:row.id,kind:'Hip',lengthMM:row.slopeToPlateMM,rearSupport:true})));
  const lengths=new Map(rearReview.map(row=>[row.id,row.reviewLengthMM]));
  return rows.map(row=>({...row,reviewLengthMM:lengths.get(row.id)}));
}

export function buildHippedBackVictorianValleySetout(geometry) {
  const {widthMM,plateThicknessMM,frameMM,soffitMM}=geometry;
  // Match the Double Hipped Edwardian valley allowance. Station zero for
  // the internal measurements is the left internal frame line.
  const endAllowanceMM=frameMM+soffitMM;
  const rearHips=geometry.hips.slice(0,2).map(([corner,boss],index)=>({
    ref:`H${index+1}`,kind:'Rear hip',hanger:'Hip hanger',
    internalStationMM:corner.x+(boss.x-corner.x)*plateThicknessMM/boss.y,
  }));
  const rafters=geometry.members.filter(member=>member.facet==='Rear / valley').map(member=>({
    ref:member.id,kind:member.kind,hanger:member.rearSupport,internalStationMM:member.start.x,
  }));
  const stations=[...rearHips,...rafters].sort((a,b)=>a.internalStationMM-b.internalStationMM)
    .map(row=>({...row,plateStationMM:row.internalStationMM+endAllowanceMM}));
  const plateLengthMM=widthMM+2*endAllowanceMM;
  const pitchDeg=geometry.facets[0].pitchDeg;
  // The existing side-foot detail slopes down from the internal frame
  // line. Hold the plate end locations and use the side facet pitch.
  const endDropMM=endAllowanceMM*Math.tan(radians(pitchDeg));
  const ends=[
    {ref:'RB5',label:'Left',toeMM:0,shoulderMM:endAllowanceMM,pitchDeg,endDropMM},
    {ref:'RB1',label:'Right',toeMM:plateLengthMM,shoulderMM:plateLengthMM-endAllowanceMM,pitchDeg,endDropMM},
  ];
  return {widthMM,plateThicknessMM,endAllowanceMM,plateLengthMM,stations,ends};
}

function reviewRingBeams(geometry,aligned) {
  const main=aligned.referenceBaseWidthMM;
  const chamfer=aligned.left.manufacturedHorizontalFootRunMM;
  if (![main,chamfer].every(width=>Number.isFinite(width)&&width>=95)) return [];
  const members=geometry.members.filter(member=>member.facet!=='Rear / valley')
    .map(member=>({ref:member.id,start:point(member.start.x,member.start.y),end:{...point(member.end.x,member.end.y),zMM:1}}));
  geometry.hips.slice(2).forEach(([toe,boss],index)=>members.push({
    ref:`H${index+3}`,start:point(toe.x,toe.y),end:{...point(boss.x,boss.y),zMM:1},
  }));
  const beams=buildRingBeamPlanSetout({
    outline:geometry.outline.map(({x,y})=>point(x,y)),baseWidthsMM:[0,main,chamfer,main,chamfer,main],
    members,eaveIndexes:[1,2,3,4,5],
  });
  const finishedFasciaHeightMM=aligned.chamferedLathAlignment.rows[0]?.candidateFinishedHeightMM+40+9;
  return beams.map((beam,index)=>{
    const isChamfer=index===1||index===3;
    const profile=isChamfer?aligned.left.geometry:aligned.referenceGeometry;
    return {...beam,label:geometry.facets[index+1].name,eavesGeometry:{
      soffitDepthMM:isChamfer?aligned.left.manufacturedSoffitMM:aligned.effectiveReferenceSoffitMM,
      plumbCutHeightMM:profile.raw.manufacturedPlumbCutHeightMM,
      finishedFasciaHeightMM,
    }};
  });
}

function reviewFrontHips(geometry,aligned) {
  const mainHfc=aligned.referenceGeometry.raw.manufacturedHorizontalFootCutMM;
  const chamferHfc=aligned.left.geometry.raw.manufacturedHorizontalFootCutMM;
  if (![mainHfc,chamferHfc].every(value=>Number.isFinite(value)&&value>0)) return [];
  const outline=geometry.outline.map(({x,y})=>point(x,y));
  // Eave order: rear wall, right side, right chamfer, centre front, left chamfer, left side.
  const outside=victorianPShapeOffsetOutline({outline},[0,mainHfc,chamferHfc,mainHfc,chamferHfc,mainHfc]);
  if (!outside.every(Boolean)) return [];
  return geometry.hips.slice(2).map(([corner,boss],index)=>buildVictorianHipProfile({
    start:{...point(boss.x,boss.y),zMM:geometry.riseMM},
    end:{...point(corner.x,corner.y),zMM:0},
  },outside,index+2)).filter(profile=>profile.outline);
}

function reviewJackRafters(geometry,aligned) {
  const groups=new Map();
  for (const member of geometry.members.filter(row=>row.kind==='Jack rafter')) {
    const rear=member.facet==='Rear / valley';
    const foot=member.facet.endsWith('chamfer')?aligned.left?.geometry?.raw:aligned.referenceGeometry.raw;
    if (!rear&&!foot) continue;
    const {start,end,planRunMM,pitchDeg}=member;
    const dx=(end.x-start.x)/planRunMM,dy=(end.y-start.y)/planRunMM;
    const hip=geometry.hips.find(([a,b])=>{
      const x=b.x-a.x,y=b.y-a.y,u=end.x-a.x,v=end.y-a.y;
      const position=(u*x+v*y)/(x*x+y*y);
      return position>0&&position<1&&Math.abs(u*y-v*x)/Math.hypot(x,y)<1e-5;
    });
    if (!hip) continue;
    const [a,b]=hip,x=b.x-a.x,y=b.y-a.y;
    const connection=calculateJackHipSetback({
      hipWidthRunMM:Math.abs(dx*y-dy*x),
      hipProjectionRunMM:Math.abs(dx*x+dy*y),facet:'front',
    });
    if (!connection.valid) continue;
    const profile=calculateJackRafterManufactureGeometry({
      facetPitchDeg:pitchDeg,hipCentrelinePlanRunMM:planRunMM,hipCentrelineSetbackMM:connection.hipCentrelineSetbackMM,
      horizontalFootCutMM:rear?0:foot.manufacturedHorizontalFootCutMM,
      verticalFootCutMM:rear?depthMM/Math.cos(radians(pitchDeg)):foot.manufacturedPlumbCutHeightMM,
      timberDepthMM:depthMM,
    });
    if (!profile.valid) continue;
    const row={lowerSupport:rear?'Valley plate face':'Ringbeam',
      topMM:profile.externalSlopeLengthMM,bottomMM:profile.internalSlopeLengthMM,
      seatMM:profile.horizontalFootCutMM,footCutMM:profile.verticalFootCutMM,setbackMM:profile.hipCentrelineSetbackMM};
    const key=JSON.stringify([row.lowerSupport,pitchDeg,...Object.values(row).slice(1).map(value=>value.toFixed(6))]);
    if (!groups.has(key)) groups.set(key,{...row,refs:[]});
    groups.get(key).refs.push(member.id);
  }
  return [...groups.values()];
}

function terminalFrontLeg(geometry,boss){
  return geometry.members.filter(member=>member.facet==='Centre front'&&member.kind==='Rafter / truss leg')
    .reduce((nearest,member)=>!nearest||Math.abs(member.end.x-boss.x)<Math.abs(nearest.end.x-boss.x)?member:nearest,null);
}

export function buildHippedBackVictorianRidgeEndSetout(geometry){
  const hipRows=buildHippedBackVictorianHipReview(geometry);
  const samePoint=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)<1e-6;
  const [left,right]=geometry.ridge;
  return geometry.ridge.map((boss,index)=>{
    const direction=index===0?1:-1;
    const front=terminalFrontLeg(geometry,boss);
    const rear=front&&geometry.members.find(member=>member.facet==='Rear / valley'&&
      member.kind==='Rafter / truss leg'&&samePoint(member.end,front.end));
    const terminalOffsetMM=rear?Math.abs(front.end.x-boss.x):null;
    const sideStopMM=terminalOffsetMM==null?null:
      EDWARDIAN_BOSS_LOWER_GAP_MM+EDWARDIAN_TERMINAL_TRUSS_ASSEMBLY_MM/2-terminalOffsetMM;
    const hips=geometry.hips.flatMap(([corner,head],number)=>{
      if(!samePoint(head,boss))return [];
      const hip=hipRows[number];
      return [{ref:hip.id,kind:hip.rear?'Rear hip':'Victorian front hip',start:corner,end:head,
        stopMM:hip.rear?null:bossContinuationMM*Math.cos(radians(hip.pitchDeg)),
        datum:hip.rear?'Double Hipped Edwardian upper cut':`${bossContinuationMM} mm along the top edge`}];
    });
    const rafters=geometry.members.filter(member=>member.kind==='Boss rafter'&&samePoint(member.end,boss))
      .map(member=>{
        const chamfer=member.facet.endsWith('chamfer');
        return {ref:member.id,kind:chamfer?'Chamfer boss rafter':'Side boss rafter',start:member.start,end:member.end,
          stopMM:chamfer?bossContinuationMM*Math.cos(radians(member.pitchDeg)):sideStopMM,
          datum:chamfer?`${bossContinuationMM} mm along the top edge`:'Lower edge · 118 mm from terminal truss face'};
      });
    return {label:index===0?'Left ridge end':'Right ridge end',boss,direction,terminalOffsetMM,
      terminalAssemblyMM:EDWARDIAN_TERMINAL_TRUSS_ASSEMBLY_MM,
      ridgeLengthMM:right.x-left.x,approaches:[...hips,...rafters],terminalLegs:rear?[rear,front]:[]};
  });
}

function sideBossProfile(geometry,aligned) {
  const members=geometry.members.filter(member=>member.facet.endsWith(' side')&&member.kind==='Boss rafter');
  if (!members.length) return null;
  const member=members[0], pitch=radians(member.pitchDeg);
  const cos=Math.cos(pitch), sin=Math.sin(pitch);
  const {manufacturedHorizontalFootCutMM:hfc,manufacturedPlumbCutHeightMM:vfc}=aligned.referenceGeometry.raw;
  const hook=calculateSparHookEnd({pitchDeg:member.pitchDeg,depthMM});
  const boss=geometry.ridge[0],terminal=terminalFrontLeg(geometry,boss);
  const trussOffset=terminal?Math.abs(terminal.end.x-boss.x):Infinity;
  const lowerRun=member.planRunMM-(EDWARDIAN_BOSS_LOWER_GAP_MM+EDWARDIAN_TERMINAL_TRUSS_ASSEMBLY_MM/2-trussOffset);
  if (!Number.isFinite(trussOffset)||trussOffset>=EDWARDIAN_TERMINAL_TRUSS_ASSEMBLY_MM/2+EDWARDIAN_BOSS_LOWER_GAP_MM||
      ![lowerRun,hfc,vfc].every(value=>Number.isFinite(value)&&value>0)) return null;
  const lower=point(lowerRun,lowerRun*Math.tan(pitch));
  const angle=radians(hook.topCutOffSquareDeg);
  const upper=point(lower.xMM+depthMM*(-sin+cos*Math.tan(angle)),lower.yMM+depthMM*(cos+sin*Math.tan(angle)));
  const topMM=Math.hypot(upper.xMM+hfc,upper.yMM-vfc);
  return {title:'Side boss rafters',refs:members.map(row=>row.id),pitchDeg:member.pitchDeg,
    topMM,bottomMM:lowerRun/cos,upperAngleDeg:hook.topCutOffSquareDeg,upperCutMM:hook.topCutLengthMM,
    footCutMM:vfc,seatMM:hfc,
    detail:'Ringbeam foot and Edwardian spar-hook cut. The lower edge at the boss uses the working 118 mm gap from the terminal truss face.',
    points:[point(0,0),lower,upper,point(-hfc,vfc),point(-hfc,0)]};
}

export function buildHippedBackVictorianWorkshop(geometry) {
  const rearLegs=geometry.members.filter(member=>member.facet==='Rear / valley'&&member.kind==='Rafter / truss leg');
  const chamferRafters=geometry.members.filter(member=>member.facet.endsWith('chamfer')&&member.kind==='Boss rafter');
  const frontLegs=geometry.members.filter(member=>member.facet==='Centre front'&&member.kind==='Rafter / truss leg');
  const rear=rearLegs[0];
  const front=frontLegs[0];
  const chamfer=chamferRafters[0];
  const examples=[];
  if (rear) {
    const pitch=radians(rear.pitchDeg), rise=rear.planRunMM*Math.tan(pitch);
    const face=depthMM/Math.cos(pitch);
    examples.push({
      title:'Rear valley truss legs',refs:rearLegs.map(member=>member.id),pitchDeg:rear.pitchDeg,
      topMM:rear.slopeMM,bottomMM:rear.slopeMM,upperAngleDeg:rear.pitchDeg,upperCutMM:face,
      footCutMM:face,
      detail:'Plumb ends at the truss apex and the valley plate face. The lower end seats in the valley hanger with no ringbeam notch.',
      points:[point(0,0),point(rear.planRunMM,rise),point(rear.planRunMM,rise+face),point(0,face)],
    });
  }
  const aligned=alignChamferedLathEaves(solveFacetEavesGeometry({
    requestedReferenceSoffitMM:geometry.soffitMM,referencePitchDeg:geometry.facets[0].pitchDeg,
    leftPitchDeg:geometry.chamferPitchDeg,hasLeftFacet:true,
    materials:{side_frame_thickness_mm:geometry.frameMM,rafter_depth_mm:depthMM},
  }));
  if (!aligned?.solutionValid) return {examples,message:'The main and chamfer eaves could not be aligned for this layout.'};
  const jacks=reviewJackRafters(geometry,aligned);
  const frontHips=reviewFrontHips(geometry,aligned);
  const ringBeams=reviewRingBeams(geometry,aligned);
  if (front) {
    const pitch=radians(front.pitchDeg), cos=Math.cos(pitch);
    const {manufacturedHorizontalFootCutMM:hfc,manufacturedPlumbCutHeightMM:vfc}=aligned.referenceGeometry.raw;
    const upperCutMM=depthMM/cos;
    const rise=front.planRunMM*Math.tan(pitch);
    if ([hfc,vfc,upperCutMM,rise].every(value=>Number.isFinite(value)&&value>0)) {
      examples.push({
        title:'Centre-front truss legs',refs:frontLegs.map(member=>member.id),pitchDeg:front.pitchDeg,
        topMM:(front.planRunMM+hfc)/cos,bottomMM:front.slopeMM,upperAngleDeg:front.pitchDeg,
        upperCutMM,footCutMM:vfc,seatMM:hfc,
        detail:'Plumb apex cut. The lower end uses the main roof eaves foot and bears on the front ringbeam.',
        points:[point(0,0),point(front.planRunMM,rise),point(front.planRunMM,rise+upperCutMM),
          point(-hfc,vfc),point(-hfc,0)],
      });
    }
  }
  const sideBoss=sideBossProfile(geometry,aligned);
  if (sideBoss) examples.push(sideBoss);
  if (!chamfer) return {examples,jacks,frontHips,ringBeams, message:'This layout has no chamfer boss rafters to preview.'};

  const pitch=radians(chamfer.pitchDeg), cos=Math.cos(pitch), sin=Math.sin(pitch);
  const {manufacturedHorizontalFootCutMM:hfc,manufacturedPlumbCutHeightMM:vfc}=aligned.left.geometry.raw;
  const hook=calculateSparHookEnd({pitchDeg:chamfer.pitchDeg,depthMM});
  const cutAngle=radians(hook.topCutOffSquareDeg);
  const topMM=(chamfer.planRunMM+hfc)/cos-bossContinuationMM;
  const upper=point(-hfc+topMM*cos,vfc+topMM*sin);
  const lower=point(upper.xMM-depthMM*(-sin+cos*Math.tan(cutAngle)),
    upper.yMM-depthMM*(cos+sin*Math.tan(cutAngle)));
  const bottomMM=Math.hypot(lower.xMM,lower.yMM);
  if (![hfc,vfc,topMM,bottomMM].every(value=>Number.isFinite(value)&&value>0)||lower.xMM<=0) {
    return {examples,jacks,frontHips,ringBeams,message:'The chamfer does not leave room for the working boss and eaves allowances.'};
  }
  examples.push({
    title:'Victorian chamfer boss rafters',refs:chamferRafters.map(member=>member.id),pitchDeg:chamfer.pitchDeg,
    topMM,bottomMM,upperAngleDeg:hook.topCutOffSquareDeg,upperCutMM:hook.topCutLengthMM,
    footCutMM:vfc,seatMM:hfc,
    detail:'Eaves foot aligned to the main roof. Upper end uses the Victorian spar-hook cut and the working 160 mm sloping boss allowance.',
    points:[point(0,0),lower,upper,point(-hfc,vfc),point(-hfc,0)],
  });
  return {examples,jacks,frontHips,ringBeams};
}
