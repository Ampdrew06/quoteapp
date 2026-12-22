import {valleyOutletCount} from './doubleEdwardianValleyOrder';
import {buildHippedGutteringIntegrationAudit} from './gutteringIntegrationAudit';
import {buildHippedPlasticsIntegrationAudit} from './plasticsIntegrationAudit';
import {victorianPShapeOffsetOutline} from '../Manufacturing/victorianPShapeWorkshop';

export function buildHippedBackVictorianPerimeterReview(geometry, beams, profile='square', plasticsColor='White', valleyOutlets='left') {
  if (beams.length !== 5 || beams.some(beam => !beam.layers[1])) return null;

  const edges=beams.map((beam,index)=>({
    id:beam.label, side:['right','right-chamfer','front','left-chamfer','left'][index],
    kind:'eaves', lengthMM:beam.layers[1].outerMM, facetIds:[beam.label],
  }));
  const edgeModel={valid:true,edges};
  const plastics=buildHippedPlasticsIntegrationAudit({edgeModel,plasticsColor,geometry:{
    facets:beams.map(beam=>({id:beam.label,ringBeam:beam})),
  }});
  const gutter=buildHippedGutteringIntegrationAudit({edgeModel,profile});
  const fasciaWidths=new Map();
  for (const board of plastics.fasciaPlan.boards) {
    fasciaWidths.set(board.widthMM,(fasciaWidths.get(board.widthMM)??0)+1);
  }
  const cornerLocations=4;
  const outlets=valleyOutletCount({valleyOutlets});
  const rows=gutter.items.filter(item=>item.key!=='g_corner_90').map(item=>{
    const outletFitting=item.key==='g_outlet'||item.key.startsWith('dp_');
    return [item.label,outletFitting?item.qty*outlets:item.qty,item.unit,outletFitting?'Based on selected valley outlets':''];
  }).filter(([,qty])=>qty>0);
  rows.push(['135° external gutter corners',cornerLocations,'each','One at each front facet junction']);
  let jRunM=null;
  if (plastics.valid) {
    const outline={outline:geometry.outline.map(({x,y})=>({xMM:x,yMM:y}))};
    const baseWidths=beams.map(beam=>beam.layers[1].widthMM);
    const inner=victorianPShapeOffsetOutline(outline,[0,...beams.map(
      (beam,index)=>baseWidths[index]-beam.eavesGeometry.soffitDepthMM,
    )]);
    const outer=victorianPShapeOffsetOutline(outline,[0,...baseWidths]);
    const distance=(a,b)=>Math.hypot(b.xMM-a.xMM,b.yMM-a.yMM);
    const trimResolved=[...inner,...outer].every(Boolean);
    const jLengthMM=trimResolved?beams.reduce((total,_,index)=>
      total+distance(inner[index+1],inner[(index+2)%inner.length]),0):null;
    const hMitresMM=trimResolved?[2,3,4,5].reduce((total,index)=>
      total+distance(inner[index],outer[index]),0):0;
    const hStraightMM=plastics.soffitPlan.runPieces.reduce((total,run)=>
      total+(run.lengthsM.length-1)*beams.find(beam=>beam.label===run.edgeId).eavesGeometry.soffitDepthMM,0);
    rows.unshift(
      ...Array.from(fasciaWidths,([width,qty])=>[`${width} mm fascia reveal liner`,qty,'5 m lengths','']),
      ...plastics.soffitPlan.order.map(({widthMM,qty})=>[`${widthMM} mm soffit board`,qty,'5 m lengths','']),
      ['135° fascia corners',cornerLocations,'each',''],
      ['Fascia straight joints',plastics.totals.straightJoints,'each',''],
      ['Polytop pins',plastics.accessories.lines.find(line=>line.key==='polytop_pins').qty,'pins','Standard allowance'],
      ['Eaves ventilation',plastics.totals.ventQtyM,'m','Five open eaves, rounded up'],
    );
    jRunM=trimResolved?jLengthMM/1000:null;
    if (trimResolved) rows.push(
      ['Soffit J-section',Math.ceil(jLengthMM/5000),'5 m lengths',`${(jLengthMM/1000).toFixed(2)} m along the frame`],
      ['Soffit H-section',(hMitresMM+hStraightMM)/1000,'m installed','Front mitres and straight soffit joints'],
    );
  }
  return {rows,errors:[...plastics.errors,...gutter.errors],totalRunM:gutter.totalRunM,plastics,jRunM};
}
