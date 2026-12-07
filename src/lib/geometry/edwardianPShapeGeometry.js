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
 externalValleyLengthMM,materials={},pitchDeg=25,tileProductId='britmetShingle',tailSide='right',tailHip=false,
}={}){
 const tailWidth=Number(tailWidthMM),tailProjection=Number(tailProjectionMM);
 const totalWidth=overallWidthMM==null?Number(edwardianWidthMM)+tailWidth:Number(overallWidthMM);
 const width=totalWidth-tailWidth,projection=Number(overallProjectionMM??edwardianProjectionMM);
 const requestedPitchDeg=Number(pitchDeg);
 const invalid=message=>({valid:false,errors:[message]});
 if(![totalWidth,projection,tailWidth,tailProjection].every(value=>Number.isFinite(value)&&value>0))
  return invalid('Enter all four internal dimensions in millimetres.');
 if(tailWidth>=totalWidth)return invalid('Tail width must be smaller than overall width.');
 if(tailProjection>=projection)return invalid('Tail projection must be smaller than overall projection.');
 if(!['left','right'].includes(tailSide))return invalid('Choose the side for the lean-to tail.');
 const half=width/2,ridgeY=projection-half;
 if(ridgeY<=0||tailProjection>=ridgeY)return invalid('This layout requires the inside corner to sit behind the Edwardian front hips.');
 if(tailHip&&tailWidth+half<=tailProjection)return invalid('The equal-pitch tail hip would meet the valley before the rear wall. That junction needs a separate layout.');
 const tile=getTileProduct(tileProductId);
 if(!tile)return invalid('Choose a valid tile system.');
 if(!Number.isFinite(requestedPitchDeg)||requestedPitchDeg<=0||requestedPitchDeg>=90)
  return invalid('Enter an Edwardian pitch between 0 and 90 degrees.');
 const minSlope=Math.tan(radians(tile.minimumPitchDeg));
 const riseMM=Math.max(half*Math.tan(radians(requestedPitchDeg)),half*minSlope,tailProjection*minSlope);
 const edwardianPitchDeg=Math.max(tile.minimumPitchDeg,degrees(Math.atan(riseMM/half)));
 const tailPitchDeg=Math.max(tile.minimumPitchDeg,degrees(Math.atan(riseMM/tailProjection)));
 if(edwardianPitchDeg>=tile.maximumPitchDeg||tailPitchDeg>=tile.maximumPitchDeg)
  return invalid('The shared boss height exceeds the tile pitch range on one of the roof sections.');
 const orient=p=>tailSide==='left'?{...p,xMM:totalWidth-p.xMM}:p;
 const boss=point(half,0,riseMM),ridgeEnd=point(half,ridgeY,riseMM);
 const inside=point(width,tailProjection),frontLeft=point(0,projection),frontRight=point(width,projection);
 const tailFront=point(totalWidth,tailProjection),tailRear=point(totalWidth,0);
 const tailHipHead=tailHip?point(totalWidth-tailProjection,0,riseMM):null;
 const valleyPlanLengthMM=Math.hypot(half,tailProjection);
 const valleyLengthToInternalCornerMM=Math.hypot(valleyPlanLengthMM,riseMM);
 const valleyTakeoff=buildDryValleyTakeoff({externalValleyLengthMM,materials});
 if(valleyTakeoff?.error)return invalid(valleyTakeoff.error);
 if(valleyTakeoff&&valleyTakeoff.installedLengthMM<valleyLengthToInternalCornerMM)
  return invalid('The external valley length must reach beyond the internal corner.');
 const outline=[point(0,0),frontLeft,frontRight,inside,tailFront,tailRear].map(orient);
 const roofFacets=[
  facet('edwardian-outer-side',[point(0,0),frontLeft,ridgeEnd,boss],edwardianPitchDeg),
  facet('edwardian-front',[frontLeft,frontRight,ridgeEnd],edwardianPitchDeg),
  facet('edwardian-valley-side',[boss,ridgeEnd,frontRight,inside],edwardianPitchDeg),
  facet('tail-front',[boss,inside,tailFront,tailHipHead??point(totalWidth,0,riseMM)],tailPitchDeg),
 ];
 if(tailHipHead)roofFacets.push(facet('tail-end',[tailHipHead,tailFront,tailRear],tailPitchDeg));
 const line=(start,end)=>({start:orient(start),end:orient(end)});
 return {valid:true,errors:[],widthMM:totalWidth,projectionMM:projection,tailSide,edwardianWidthMM:width,tailWidthMM:tailWidth,tailProjectionMM:tailProjection,returnMM:projection-tailProjection,riseMM,requestedPitchDeg,
  edwardianPitchDeg,tailPitchDeg,minimumPitchDeg:tile.minimumPitchDeg,
  pitchRaised:edwardianPitchDeg-requestedPitchDeg>1e-8,outline,
  facets:roofFacets.map(f=>({...f,outline:f.outline.map(orient)})),
  wallplate:line(point(0,0,riseMM),point(totalWidth,0,riseMM)),
  ridge:line(boss,ridgeEnd),hips:[line(ridgeEnd,frontLeft),line(ridgeEnd,frontRight),...(tailHipHead?[line(tailHipHead,tailFront)]:[])],
  valley:{...line(boss,inside),planLengthMM:valleyPlanLengthMM,lengthToInternalCornerMM:valleyLengthToInternalCornerMM,
   timberCount:1,bossSparHookCount:1,rafterConnection:'screwed',
   osb:{stripCount:2,stripWidthMM:100},covering:{kit:'Dry Valley',supplier:'Metrotile'},takeoff:valleyTakeoff},
 };
}
