import {buildCentralBossTrussAudit} from '../geometry/centralBossTrussAudit';
import {buildHippedBackVictorianQuantityReview} from './hippedBackVictorianQuantityReview';
import {buildHippedBackVictorianPerimeterReview} from './hippedBackVictorianPerimeterReview';
import {buildHippedBackVictorianCoveringReview} from './hippedBackVictorianCoveringReview';
import {buildHippedBackVictorianTilingReview} from './hippedBackVictorianTilingReview';
import {
  buildHippedBackVictorianHipReview,
  buildHippedBackVictorianValleySetout,
  buildHippedBackVictorianWorkshop,
} from '../Manufacturing/hippedBackVictorianWorkshop';

const sum=(rows,value)=>rows.reduce((total,row)=>total+value(row),0);
const areaMM2=points=>Math.abs(points.reduce((total,a,index)=>{
  const b=points[(index+1)%points.length];
  return total+a.x*b.y-b.x*a.y;
},0))/2;

export function buildHippedBackVictorianMaterialReview(geometry,{valleySurface='wall',valleyFinish='epdm',valleyOutlets,tileProductId='britmetShingle',gutterProfile='square',fasciaColour='White'}={}) {
  const {examples,jacks=[],frontHips=[],ringBeams=[]}=buildHippedBackVictorianWorkshop(geometry);
  const valley=buildHippedBackVictorianValleySetout(geometry);
  const rafterGroups=[...examples,...jacks];
  const rafterRefs=new Set(rafterGroups.flatMap(group=>group.refs));
  const rearHips=buildHippedBackVictorianHipReview(geometry).filter(hip=>hip.rear&&Number.isFinite(hip.reviewLengthMM));
  const completeRafters=geometry.members.every(member=>rafterRefs.has(member.id));
  const completeBeams=ringBeams.length===5&&ringBeams.every(beam=>beam.layers.every(Boolean));
  const [pse,ply,lath]=completeBeams?[0,1,2].map(index=>ringBeams.map(beam=>beam.layers[index])):[[],[],[]];
  const totalM=rows=>sum(rows,layer=>Math.max(layer.innerMM,layer.outerMM))/1000;
  const frontJoistMM=sum(frontHips,hip=>Math.max(hip.topEdgeMM,hip.bottomEdgeMM));
  const rearJoistMM=sum(rearHips,hip=>hip.reviewLengthMM);
  const rafterMM=sum(rafterGroups,group=>group.refs.length*Math.max(group.topMM,group.bottomMM));
  // Match the Double Hipped Edwardian rear plate construction.
  const rearPackerCount=Math.ceil(valley.plateLengthMM/800);
  const faceAndPackersM2=(valley.plateLengthMM+rearPackerCount*75)*220/1e6;
  const webInfillM2=valley.plateLengthMM*143/1e6;
  const valleyPlywood=[
    ['9 mm rear valley plate face and packers',faceAndPackersM2,'m²',
      `220 mm-high face plus ${rearPackerCount} packers at 75 × 220 mm`],
    ['18 mm rear valley plate web infill',webInfillM2,'m²','143 mm-high infill along the plate'],
  ];
  const trussCount=geometry.members.filter(member=>
    member.facet==='Centre front'&&member.kind==='Rafter / truss leg').length;
  const mainPitch=geometry.facets[0].pitchDeg;
  const truss=buildCentralBossTrussAudit({
    widthMM:geometry.projectionMM,projectionMM:geometry.projectionMM/2,
    frontPitchDeg:mainPitch,trussPitchDeg:mainPitch,sideHfcMM:examples.find(group=>group.title==='Centre-front truss legs')?.seatMM??NaN,
  });
  const upstandM2=completeBeams?sum(ringBeams,beam=>sum(beam.upstands,bay=>bay.widthMM))*195/1e6:null;
  const assemblyTimber=[
    ['9 mm ringbeam upstands',upstandM2,'m²','Scheduled clear bays at 195 mm high'],
    ['9 mm truss gussets',truss.valid?2*trussCount*truss.gusset.areaEachM2:null,'m²',`Two faces on each of ${trussCount} paired trusses`],
    ['18 mm truss chevrons',truss.valid?2*trussCount*truss.chevron.areaEachM2:null,'m²',`Two faces on each of ${trussCount} paired trusses`],
    ['Truss closures',truss.valid?trussCount*truss.closure.cutLengthMM/1000:null,'m','Working Double Hipped Edwardian detail, assembled from offcuts'],
  ];
  const rows=[
    ['Rafter and truss-leg timber',rafterRefs.size,rafterMM/1000,'m',
      completeRafters?'Longest modelled edge per member':'Partial · some cut reviews are pending'],
    ['Front hip timber',frontHips.length,frontJoistMM/1000,'m',
      frontHips.length===4?'Square-toe blanks; provisional boss allowance':'Partial · front hip blanks pending'],
    ['Rear hip timber',rearHips.length,rearJoistMM/1000,'m','Upper cut to valley-plate long point'],
    ['Rear valley plate',1,valley.plateLengthMM/1000,'m','Overall plate set-out, once per roof'],
    ['Ringbeam PSE',ringBeams.length,completeBeams?totalM(pse):null,'m','Longest plan edge per run'],
    ['Ringbeam ply bases',ringBeams.length,completeBeams?sum(ply,layer=>(layer.innerMM+layer.outerMM)*layer.widthMM/2)/1e6:null,'m²','Net area of mitred profiles'],
    ['Outer ringbeam lath',ringBeams.length,completeBeams?totalM(lath):null,'m','Longest plan edge per run'],
    ['Rear hip hangers',null,valley.stations.filter(row=>row.kind==='Rear hip').length,'each','From the valley plate set-out'],
    ['Variable joist hangers',null,valley.stations.filter(row=>row.hanger==='Variable Joist Hanger').length,'each','Rear rafters and truss legs'],
  ];
  const facets=geometry.facets.map(facet=>{
    const planM2=areaMM2(facet.vertices)/1e6;
    return {name:facet.name,planM2,slopeM2:planM2/Math.cos(facet.pitchDeg*Math.PI/180)};
  });
  const externalTiling=buildHippedBackVictorianTilingReview(geometry,ply[0]?.widthMM,tileProductId);
  const covering=buildHippedBackVictorianCoveringReview({tiling:externalTiling,ringBeams,valleyPlate:valley,valleySurface,valleyFinish});
  const perimeter=buildHippedBackVictorianPerimeterReview(geometry,ringBeams,gutterProfile,fasciaColour,valleyOutlets);
  const quantities=buildHippedBackVictorianQuantityReview(geometry,{ringBeams,externalTiling,valley});
  return {rows,nonStandardCorners:Math.abs(geometry.sideCornerDeg-135)>0.01,valleyPlywood,assemblyTimber,assemblyErrors:truss.valid?[]:truss.errors,facets,externalTiling,covering,perimeter,quantities,planM2:sum(facets,facet=>facet.planM2),
    slopeM2:sum(facets,facet=>facet.slopeM2),
    joistM:completeRafters&&frontHips.length===4&&rearHips.length===2?
      (rafterMM+frontJoistMM+rearJoistMM+valley.plateLengthMM)/1000:null};
}
