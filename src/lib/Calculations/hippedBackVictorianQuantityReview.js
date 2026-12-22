import {buildFactoryStapleAllowance} from './factoryStapleAllowance';
import {widthAtFacetPosition} from './facetTilingCalc';
import {chooseSuperQuiltMix} from './insulationIntegrationAudit';
import {planPlasticsStock} from './plasticsIntegrationAudit';
import {PIR_MEMBER_WIDTH_MM,pirBoardAllowance} from './pirInsulationRules';
import {buildRoofPlaneLathRows} from './roofPlaneLathRows';
import {concreteScrewAllowance,lathFixingSupply} from './roofFixingAllowances';
import {developHippedBackVictorianSurface} from './hippedBackVictorianTilingReview';

const sum=(rows,value)=>rows.reduce((total,row)=>total+value(row),0);
const area=points=>Math.abs(points.reduce((total,a,index)=>{
  const b=points[(index+1)%points.length];
  return total+a.xMM*b.yMM-b.xMM*a.yMM;
},0))/2e6;
const metres=value=>value.toFixed(2);
const radians=degrees=>degrees*Math.PI/180;
const closureWidthMM=595;

export function buildHippedBackVictorianQuantityReview(geometry,{ringBeams,externalTiling,valley}){
  const fail=message=>({errors:[message],insulation:[],fixings:[]});
  if(ringBeams.length!==5||!externalTiling.valid)return fail('Resolve the ringbeams and external facets before reviewing insulation and fixings.');
  const mainPitch=radians(geometry.facets[0].pitchDeg);
  const {frameMM}=geometry;
  const ceiling=developHippedBackVictorianSurface(geometry,{
    flatHeightMM:geometry.riseMM-closureWidthMM/2*Math.tan(mainPitch),
  });
  const frame=developHippedBackVictorianSurface(geometry,{mainEaveExtensionMM:frameMM});
  if(!ceiling||!frame||ceiling.flat.length<3)return fail('The ceiling closure or outside-frame surface could not be resolved.');
  const ceilingM2=sum(ceiling.facets,facet=>area(facet.outline))+area(ceiling.flat);
  const membraneM2=sum(externalTiling.facets,facet=>area(facet.outline));
  const flatStart=Math.min(...ceiling.flat.map(point=>point.yMM));
  const flatDepth=Math.max(...ceiling.flat.map(point=>point.yMM))-flatStart;
  const laths=buildRoofPlaneLathRows({facets:ceiling.facets});
  if(!laths.valid)return fail(laths.errors.join(' '));
  const flatLaths=[1,2].map(index=>({
    facetId:'flat',lengthMM:widthAtFacetPosition({outline:ceiling.flat,heightMM:flatStart+flatDepth},flatStart+flatDepth*index/3),
  }));
  const internal=[...laths.rows,...flatLaths];
  const external=externalTiling.tiling.facets.flatMap(facet=>facet.lathRows);
  const support=externalTiling.steel?externalTiling.edges.flatMap(edge=>[edge.lengthMM,edge.lengthMM]):[];
  const ringLaths=ringBeams.flatMap(beam=>[beam.layers[2].outerMM,...beam.upstands.map(bay=>bay.widthMM)]);
  const internalM=sum(internal,row=>row.lengthMM)/1000;
  const lathRuns=[...internal.map(row=>row.lengthMM),...external.map(row=>row.widthMM),...support,...ringLaths];
  const lathOrder=planPlasticsStock(lathRuns.map((length,index)=>({
    edgeId:index,runM:length/1000,widthMM:50,
  })),4.8);

  const members=geometry.members.map(member=>{
    const pitch=radians(member.pitchDeg);
    const rear=member.facet==='Rear / valley';
    const extension=rear?0:frameMM*Math.tan(mainPitch)/Math.tan(pitch);
    return {slopeMM:(member.planRunMM+extension)/Math.cos(pitch),
      cradleDeductionMM:member.kind==='Rafter / truss leg'?closureWidthMM/2/Math.cos(pitch):0};
  });
  geometry.hips.forEach(([toe,boss],index)=>{
    const outside=index<2?{xMM:toe.x,yMM:toe.y}:frame.outside[index];
    const extensionDrop=index<2?0:frame.dropMM;
    members.push({slopeMM:Math.hypot(boss.x-outside.xMM,boss.y-outside.yMM,geometry.riseMM+extensionDrop),
      cradleDeductionMM:0});
  });
  const clearBeamM=sum(ringBeams,beam=>sum(beam.upstands,bay=>bay.widthMM))/1000;
  const cradleM2=sum(members,member=>2*Math.max(0,member.slopeMM-member.cradleDeductionMM))*140/1e6;
  const ringPirM2=clearBeamM*0.185;
  const slabM2=Math.max(0,sum(frame.facets,facet=>area(facet.outline))-
    sum(members,member=>member.slopeMM)*PIR_MEMBER_WIDTH_MM/1e6);
  const pir50=pirBoardAllowance({areaM2:cradleM2+ringPirM2});
  const pir100=pirBoardAllowance({areaM2:slabM2});
  const quiltRequiredM2=ceilingM2*1.06/(1-50/1200);
  const quilt=chooseSuperQuiltMix({requiredNominalM2:quiltRequiredM2,price12:0,price15:0});
  const insulation=[
    ['50 mm PIR',pir50.sheets,'sheets',`${metres(cradleM2)} m² cradle strips + ${metres(ringPirM2)} m² ringbeam faces, before waste`],
    ['100 mm PIR',pir100.sheets,'sheets',`${metres(slabM2)} m² outside-frame slope area less timber, before waste`],
    ...[[12,quilt.rolls12],[15,quilt.rolls15]].filter(([,qty])=>qty>0).map(([size,qty])=>
      [`SuperQuilt · ${size} m²`,qty,'roll equivalents',`${metres(ceilingM2)} m² ceiling overall; ${metres(quiltRequiredM2)} m² with overlap and waste`]),
    ['Breather membrane',Math.ceil(membraneM2/50),'50 m² rolls',`${metres(membraneM2)} m² of external facets`],
    ['Plasterboard reference',Math.ceil(ceilingM2/2.88),'sheets','Buying guide only · customer supply'],
    ['25 × 50 internal fixing laths',internalM,'m installed',`${internal.length} rows, including two on the ceiling flat`],
    ['25 × 50 lath stock',lathOrder.qty,'4.8 m lengths','Pooled internal, external, hip/ridge support and ringbeam laths'],
  ];

  const rowFixings=length=>length>0?Math.ceil(length/665)+1:0;
  const lathFixings=lathFixingSupply({
    internalScrews:sum(internal,row=>rowFixings(row.lengthMM)),
    externalRowScrews:sum(external,row=>rowFixings(row.widthMM)),
    supportScrews:sum(support,length=>Math.ceil(length/500)+1),
  });
  const tileScrews=externalTiling.tiling.tileQuantityOrdered*(externalTiling.steel?3:2)+
    (externalTiling.steel?sum(externalTiling.edges,edge=>edge.tileQty)*4+geometry.hips.length*2:0)+
    (externalTiling.product.id==='britmetShingle'?10:0);
  const eaveScrews=sum(ringBeams,beam=>beam.seats.length)*2;
  const bosses=2;
  const sparPairs=geometry.hips.length+geometry.members.filter(member=>member.kind==='Boss rafter').length;
  const jacks=geometry.members.filter(member=>member.kind==='Jack rafter').length;
  const hipHangers=valley.stations.filter(row=>row.hanger==='Hip hanger').length;
  const variableJoistHangers=valley.stations.filter(row=>row.hanger==='Variable Joist Hanger').length;
  const trussCount=geometry.members.filter(member=>member.facet==='Centre front'&&member.kind==='Rafter / truss leg').length;
  const staples=buildFactoryStapleAllowance({trussCount,ringBeamLengthM:sum(ringBeams,beam=>beam.layers[1].outerMM)/1000});
  const fixings=[
    ['Boss / rafter terminals',bosses,'each','One at each ridge end'],
    ['Spar hooks',sparPairs*2,'each','Two per hip and boss rafter'],
    ['Jack rafter hooks',jacks,'each','One per jack at its hip connection'],
    ['Jack rafter brackets',jacks,'each','One per jack at its hip connection'],
    ['Ringbeam corner braces',4,'each','Four front mitres'],
    ['5 × 80 eave fixing screws',Math.ceil(eaveScrews/200),'boxes',`${eaveScrews} screws at two per scheduled eave seat`],
    ['Internal lath fixing screws',lathFixings.internalBoxes,'boxes',`${lathFixings.internalScrews} estimated screws`],
    ['External lath fixing screws',lathFixings.externalBoxes,'boxes',`${lathFixings.externalScrews} estimated screws, including hip/ridge support laths`],
    ['Tile fixing screws',Math.ceil(tileScrews/200),'boxes',`${tileScrews} screws · ${externalTiling.steel?'steel field and priced accessories':'field slates only'}`],
    ['150 mm concrete screws',concreteScrewAllowance().qty,'screws','Standard site allowance'],
    ['Expanding foam',2,'cans','Standard site allowance'],
    ['Aluminium tape',1,'50 m roll','Standard site allowance'],
    ['D4 glue',1,'tub','Factory allowance'],
    ['1½-inch × 10 factory screws',sparPairs*14+jacks*10+bosses*6,'consumed','Spar pairs, jack sets and bosses'],
    ['Spar-hook factory rivets',sparPairs*4,'consumed','Two per hook'],
    ['32 mm drywall screws · hip hangers',hipHangers*28,'consumed','28 per hip hanger, matching standard joist hangers'],
    ['32 mm drywall screws · variable joist hangers',variableJoistHangers*28,'consumed','Provisional allowance of 28 per variable joist hanger'],
  ];
  if(staples.valid)fixings.push([staples.label,staples.qty,staples.unit,'Factory allowance']);
  return {insulation,fixings,pir50M2:cradleM2+ringPirM2,pir100M2:slabM2,ceilingM2,membraneM2,lathM:sum(lathRuns,length=>length)/1000,errors:staples.valid?[]:staples.errors};
}
