import {solveFacetEavesGeometry} from './facetEavesGeometry';
import {alignChamferedLathEaves} from './alignChamferedLathEaves';
import {calculateEdgeExternalAllowanceMM,resolveEdgeSupport} from './supportGeometry';
import {calculateHipManufactureGeometryV2} from './hipManufactureGeometryV2';
import {buildEdwardianPShapeFraming} from './edwardianPShapeFraming';
import {buildDryValleyTakeoff} from '../Calculations/dryValleyTakeoff';
import {getTileProduct} from '../Calculations/tileProductConfig';

const radians=angle=>angle*Math.PI/180;
const degrees=angle=>angle*180/Math.PI;
const point=(xMM,yMM,zMM=0)=>({xMM,yMM,zMM});

function facet(id,outline,pitchDeg){
 const twiceArea=outline.reduce((sum,a,i)=>{
  const b=outline[(i+1)%outline.length];
  return sum+a.xMM*b.yMM-b.xMM*a.yMM;
 },0);
 const planAreaMM2=Math.abs(twiceArea)/2;
 return {id,outline,pitchDeg,planAreaMM2,slopeAreaM2:planAreaMM2/Math.cos(radians(pitchDeg))/1e6};
}

export function buildEdwardianPShapeGeometry({
 overallWidthMM,overallProjectionMM,edwardianWidthMM,edwardianProjectionMM,tailWidthMM,tailProjectionMM,
 externalValleyLengthMM,tailEavesExtensionMM=220,returnBaseWidthMM=220,tailBaseWidthMM=220,soffitMode,soffitMM,soffitDepthMM,materials={},pitchDeg,tailPitchOverrideDeg,tailHipPitchOverrideDeg,maxFinishedHeightMM,tileProductId='britmetShingle',tailSide='right',tailHip=false,tailAgainstWall=false,tailEndOverhangMM=0,removedRafterIds=[],stationOffsets={},
}={}){
 const tailWidth=Number(tailWidthMM),tailProjection=Number(tailProjectionMM);
 const totalWidth=overallWidthMM==null?Number(edwardianWidthMM)+tailWidth:Number(overallWidthMM);
 const width=totalWidth-tailWidth,projection=Number(overallProjectionMM??edwardianProjectionMM);
 const tailDrivesPitch=tailPitchOverrideDeg!=null&&tailPitchOverrideDeg!=='';
 const mainPitchRequest=pitchDeg==null||pitchDeg===''?25:pitchDeg;
 const requestedPitchDeg=Number(tailDrivesPitch?tailPitchOverrideDeg:mainPitchRequest);
 const invalid=message=>({valid:false,errors:[message]});
 if(![totalWidth,projection,tailWidth,tailProjection].every(value=>Number.isFinite(value)&&value>0))
  return invalid('Enter all four internal dimensions in millimetres.');
 if(tailWidth>=totalWidth)return invalid('Tail width must be smaller than overall width.');
 if(tailProjection>=projection)return invalid('Tail projection must be smaller than overall projection.');
 if(!['left','right'].includes(tailSide))return invalid('Choose the side for the lean-to tail.');
 const half=width/2,ridgeY=projection-half;
 if(ridgeY<=0)return invalid('Overall projection must be greater than half the Edwardian width.');
 const tile=getTileProduct(tileProductId);
 if(!tile)return invalid('Choose a valid tile system.');
 if(!Number.isFinite(requestedPitchDeg)||requestedPitchDeg<=0||requestedPitchDeg>=90)
  return invalid(`Enter a ${tailDrivesPitch?'lean-to':'main'} pitch between 0 and 90 degrees.`);
 const overhang=Number(tailEndOverhangMM);
 if(!tailHip&&!tailAgainstWall&&(!Number.isFinite(overhang)||overhang<0))
  return invalid('Enter a non-negative tail end overhang.');
 const tailOverhangMM=!tailHip&&!tailAgainstWall?overhang:0;
 const openTailAllowanceMM=tailHip?0:calculateEdgeExternalAllowanceMM({
  support:resolveEdgeSupport({type:tailAgainstWall?'wall':'frame',defaultDepthMM:materials.side_frame_thickness_mm??70}),
  overhangMM:overhang,fasciaLipMM:materials.fascia_lip_mm??25,
 });
 const minSlope=Math.tan(radians(tile.minimumPitchDeg));
 const minimumRise=Math.max(half,tailProjection)*minSlope;
 const heightAt=rise=>Number(materials.ring_beam_height_mm??40)+rise+
  (Number(materials.rafter_depth_mm??220)+28)*Math.hypot(1,rise/Math.min(half,tailProjection));
 const requestedRise=(tailDrivesPitch?tailProjection:half)*Math.tan(radians(requestedPitchDeg));
 const pitchRaised=minimumRise-requestedRise>1e-8;
 let riseMM=Math.max(requestedRise,minimumRise);
 let pitchLimitedByHeight=false;
 if(maxFinishedHeightMM!=null&&maxFinishedHeightMM!==''){
  const limit=Number(maxFinishedHeightMM)-5;
  if(!Number.isFinite(limit)||heightAt(minimumRise)>limit)
   return invalid('Maximum finished height is too low for the minimum tile pitches.');
  if(heightAt(riseMM)>limit){
   let low=minimumRise,high=riseMM;
   for(let i=0;i<48;i++){
    const middle=(low+high)/2;
    if(heightAt(middle)<=limit)low=middle;
    else high=middle;
   }
   riseMM=low;
   pitchLimitedByHeight=true;
  }
 }
 const edwardianPitchDeg=Math.max(tile.minimumPitchDeg,degrees(Math.atan(riseMM/half)));
 const tailPitchDeg=Math.max(tile.minimumPitchDeg,degrees(Math.atan(riseMM/tailProjection)));
 if(edwardianPitchDeg>=tile.maximumPitchDeg||tailPitchDeg>=tile.maximumPitchDeg)
  return invalid('The shared boss height exceeds the tile pitch range on one of the roof sections.');
 const hasTailHipOverride=tailHip&&tailHipPitchOverrideDeg!=null&&tailHipPitchOverrideDeg!=='';
 const tailHipPitchDeg=hasTailHipOverride?Number(tailHipPitchOverrideDeg):edwardianPitchDeg;
 const tailHipRunMM=tailHip?(hasTailHipOverride?riseMM/Math.tan(radians(tailHipPitchDeg)):half):0;
 if(hasTailHipOverride&&(!Number.isFinite(tailHipPitchDeg)||tailHipPitchDeg<tile.minimumPitchDeg||
    tailHipPitchDeg>=tile.maximumPitchDeg||tailHipRunMM>=tailWidth+half))
  return invalid('Choose a tail side pitch within the tile range that keeps the hip behind the lean-to facet.');
 const independentTailHip=hasTailHipOverride&&Math.abs(tailHipPitchDeg-edwardianPitchDeg)>1e-7;
 const edwardianSoffitControls=soffitMode==='automatic'||soffitMode==='custom';
 const requestedSoffit=Number(soffitMode==='automatic'?150:soffitMode==='custom'?soffitMM??soffitDepthMM:soffitDepthMM??150);
 let eaves=null;
 if(soffitMode!=='none'&&(soffitMode||soffitDepthMM!=null)){
  if(!Number.isFinite(requestedSoffit)||requestedSoffit<0)return invalid('Enter a non-negative custom soffit depth.');
  if(requestedSoffit>0||edwardianSoffitControls){
   const solveEaves=(mainIsReference,referenceSoffitMM)=>alignChamferedLathEaves(solveFacetEavesGeometry({
    requestedReferenceSoffitMM:referenceSoffitMM,referencePitchDeg:mainIsReference?edwardianPitchDeg:tailPitchDeg,
    leftPitchDeg:mainIsReference?tailPitchDeg:edwardianPitchDeg,hasLeftFacet:true,
    rightPitchDeg:tailHipPitchDeg,hasRightFacet:independentTailHip,materials,
    fasciaThicknessMM:Number(materials.fascia_thickness_mm??10),
    plyProjectionAllowanceMM:Number(materials.ply_projection_allowance_mm??5),
    fasciaLipMM:Number(materials.fascia_lip_mm??25),
   }));
   const maximumTailSoffitMM=200;
   let mainIsReference=edwardianSoffitControls;
   let aligned=solveEaves(mainIsReference,requestedSoffit);
   const tailSoffitCapped=mainIsReference&&aligned.solutionValid&&aligned.left.manufacturedSoffitMM>maximumTailSoffitMM;
   if(tailSoffitCapped){
    mainIsReference=false;
    aligned=solveEaves(false,maximumTailSoffitMM);
    if(!aligned.solutionValid||aligned.referenceSoffitAdjusted||aligned.left.manufacturedSoffitMM>requestedSoffit)
     return invalid('The fascia cannot be aligned within the 200 mm lean-to soffit limit at these pitches.');
   }
   if(!aligned.solutionValid)return invalid('The eaves solver cannot align the fascia at these pitches and soffit depths.');
   if(mainIsReference&&aligned.referenceSoffitAdjusted)
    return invalid('The fascia cannot be aligned at the requested Edwardian soffit depth.');
   const profile=(geometry,base,soffit)=>({base,soffit,
    vfc:geometry.raw.manufacturedPlumbCutHeightMM,hfc:geometry.raw.manufacturedHorizontalFootCutMM});
   const referenceBase=tailSoffitCapped?aligned.frameThicknessMM+maximumTailSoffitMM:aligned.referenceBaseWidthMM;
   const reference=profile(aligned.referenceGeometry,referenceBase,aligned.effectiveReferenceSoffitMM);
   const matched=profile(aligned.left.geometry,aligned.left.manufacturedHorizontalFootRunMM,aligned.left.manufacturedSoffitMM);
   eaves={
    main:mainIsReference?reference:matched,
    tail:mainIsReference?matched:reference,
    ...(independentTailHip?{tailEnd:profile(aligned.right.geometry,aligned.right.manufacturedHorizontalFootRunMM,aligned.right.manufacturedSoffitMM)}:{}),
    tailSoffitCapped,
    fasciaHeightMM:aligned.chamferedLathAlignment.rows[0].candidateFinishedHeightMM+
     Number(materials.ring_beam_height_mm??40)+Number(materials.soffit_thickness_mm??9),
   };
  }
 }
 const orient=p=>tailSide==='left'?{...p,xMM:totalWidth-p.xMM}:p;
 const boss=point(half,0,riseMM),ridgeEnd=point(half,ridgeY,riseMM);
 const inside=point(width,tailProjection),frontLeft=point(0,projection),frontRight=point(width,projection);
 const tailFront=point(totalWidth,tailProjection),tailRear=point(totalWidth,0);
 const tailHipHead=tailHip?point(totalWidth-tailHipRunMM,0,riseMM):null;
 const valleyPlanLengthMM=Math.hypot(half,tailProjection);
 const valleyLengthToInternalCornerMM=Math.hypot(valleyPlanLengthMM,riseMM);
 const eavesExtension=Number(eaves?.tail.base??tailEavesExtensionMM);
 if(externalValleyLengthMM==null&&
    ((!eaves&&tailEavesExtensionMM==='')||!Number.isFinite(eavesExtension)||eavesExtension<0))
  return invalid('Enter a non-negative tail eaves extension.');
 // Extend the common roof-plane intersection to the tail's external eaves line.
 const requestedLength=externalValleyLengthMM??valleyLengthToInternalCornerMM*(1+eavesExtension/tailProjection);
 const valleyTakeoff=buildDryValleyTakeoff({externalValleyLengthMM:requestedLength,materials});
 if(valleyTakeoff?.error)return invalid(valleyTakeoff.error);
 if(!valleyTakeoff||valleyTakeoff.installedLengthMM<valleyLengthToInternalCornerMM)
  return invalid('The external valley length must reach the internal corner.');
 const externalScale=valleyTakeoff.installedLengthMM/valleyLengthToInternalCornerMM;
 const externalFoot=point(half+half*externalScale,tailProjection*externalScale,riseMM*(1-externalScale));
 const outline=[point(0,0),frontLeft,frontRight,inside,tailFront,tailRear].map(orient);
 const roofFacets=[
  facet('edwardian-outer-side',[point(0,0),frontLeft,ridgeEnd,boss],edwardianPitchDeg),
  facet('edwardian-front',[frontLeft,frontRight,ridgeEnd],edwardianPitchDeg),
  facet('edwardian-valley-side',[boss,ridgeEnd,frontRight,inside],edwardianPitchDeg),
  facet('tail-front',[boss,inside,tailFront,tailHipHead??point(totalWidth,0,riseMM)],tailPitchDeg),
 ];
 if(tailHipHead)roofFacets.push(facet('tail-end',[tailHipHead,tailFront,tailRear],tailHipPitchDeg));
 const framing=buildEdwardianPShapeFraming({width,projection,tailWidth,tailProjection,riseMM,tailHipHead,orient,removedRafterIds,stationOffsets});
 const line=(start,end)=>({start:orient(start),end:orient(end)});
 // The mitre seat is the internal frame corner. The shared hip profile
 // then locates the timber toe against the two actual base faces.
 const valleyHip=calculateHipManufactureGeometryV2({
  hipWidthMM:half,effectivePitchRunMM:tailProjection,frontPitchDeg:tailPitchDeg,
  sideBaseWidthMM:Number(eaves?.main.base??returnBaseWidthMM),frontBaseWidthMM:Number(eaves?.tail.base??tailBaseWidthMM),
  hipTimberWidthMM:47,reentrant:true,
 });
 const valley={hip:valleyHip,...line(boss,inside),externalFoot:orient(externalFoot),externalLengthMM:valleyTakeoff.installedLengthMM,planLengthMM:valleyPlanLengthMM,lengthToInternalCornerMM:valleyLengthToInternalCornerMM,
   timberCount:1,bossSparHookCount:1,rafterConnection:'screwed',
   osb:{stripCount:2,stripWidthMM:100},covering:{kit:'Dry Valley',supplier:'Metrotile'},takeoff:valleyTakeoff};
 const materialsTakeoff={
  rafters:{
   quantity:framing.members.length,
   centrelineLengthMM:framing.members.reduce((sum,member)=>sum+member.centrelineLengthMM,0),
  },
  screwedValleyConnections:framing.valleyMembers.length,
  valleyTimberCount:valley.timberCount,
  bossSparHookCount:valley.bossSparHookCount,
  osb:valleyTakeoff.osb,
  dryValley:valleyTakeoff.kit,
 };
 return {valid:true,errors:[],widthMM:totalWidth,projectionMM:projection,tailSide,edwardianWidthMM:width,tailWidthMM:tailWidth,tailProjectionMM:tailProjection,returnMM:projection-tailProjection,riseMM,requestedPitchDeg,finishedHeightMM:heightAt(riseMM),
  edwardianPitchDeg,tailPitchDeg,tailHipPitchDeg,tailHipRunMM,independentTailHip,openTailAllowanceMM,tailOverhangMM,minimumPitchDeg:tile.minimumPitchDeg,
  pitchRaised,pitchLimitedByHeight,eaves,outline,framing,
  facets:roofFacets.map(f=>({...f,outline:f.outline.map(orient)})),
  wallplate:line(point(0,0,riseMM),point(totalWidth+tailOverhangMM,0,riseMM)),
  ridge:line(boss,ridgeEnd),hips:[line(ridgeEnd,frontLeft),line(ridgeEnd,frontRight),...(tailHipHead?[line(tailHipHead,tailFront)]:[])],
  valley,materialsTakeoff,wallplateThicknessMM:Number(materials.wallplate_thickness_mm??63),
 };
}
