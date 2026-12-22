import {apportionInstalledWeight,coveringWeightRates} from './installedCoveringWeights';
import {getSlatePitchRule} from './tileProductConfig';
import {getFixedProductWeightKg} from '../utils/weights';

const rate=(...values)=>values.map(value=>value==null||String(value).trim()===''?NaN:Number(value))
  .find(value=>Number.isFinite(value)&&value>=0);
const weight=(quantity,...rates)=>{
  if(quantity===0)return 0;
  const kg=rate(...rates);
  return Number.isFinite(quantity)&&quantity>0&&kg!==undefined?quantity*kg:null;
};
const sum=(items,value)=>items.reduce((total,item)=>total+value(item),0);

export function buildHippedBackVictorianInstalledWeights(review,materials,inputs,sections){
  const m=materials;
  const q=review.quantities;
  const covering=review.covering;
  const perimeter=review.perimeter;
  const tiling=review.externalTiling;
  const product=tiling.product?.id;
  const prefix={britmetShingle:'britmet',metrotileShingle:'metrotile',liteSlate:'liteslate',tapcoSlate:'tapco'}[product];
  const band=(inputs.fasciaColour??'White')==='White'?'white':'foiled';
  const profile=inputs.gutterProfile||'square';
  const tiledArea=Number.isFinite(q.membraneM2)
    ?Math.max(0,q.membraneM2-sum(tiling.tiling.facets,facet=>facet.untiledAreaM2??0)):null;
  const density=tiling.valid?(tiling.steel?m[`tile_${prefix}_tiles_per_m2`]??3.2:getSlatePitchRule(product,Number(inputs.pitchDeg)).slatesPerM2):null;
  const {superQuiltKgPerM2,membraneKgPerM2}=coveringWeightRates(m);
  const insulationRows=q.insulation.filter(([label])=>label.startsWith('SuperQuilt'));
  const quiltWeights=superQuiltKgPerM2>0&&Number.isFinite(q.ceilingM2)
    ?apportionInstalledWeight(q.ceilingM2,superQuiltKgPerM2,insulationRows.map(([label,qty])=>qty*Number(label.match(/\d+/)[0]))):[];
  const units={
    '220 mm joist total':[m.steico?.weight_kg_per_m],
    'Ringbeam PSE':[m.pse30x90?.weight_kg_per_m],
    'Ringbeam ply bases':[m.ply9mm?.weight_kg_per_m2],
    '9 mm ringbeam upstands':[m.ply9mm?.weight_kg_per_m2],
    '9 mm truss gussets':[m.ply9mm?.weight_kg_per_m2],
    '9 mm rear valley plate face and packers':[m.ply9mm?.weight_kg_per_m2],
    '18 mm truss chevrons':[m.ply18mm?.weight_kg_per_m2],
    '18 mm rear valley plate web infill':[m.ply18mm?.weight_kg_per_m2],
    'Truss closures':[m.truss_closure_45x45_weight_kg_per_m],
    'Hip and ridge tiles':[getFixedProductWeightKg('hip_ridge')],
    '90° rear hip end caps':[getFixedProductWeightKg('hip_end_cap_90')],
    '135° front hip end caps':[getFixedProductWeightKg('hip_end_cap_135')],
    'Universal ridge/hip adaptor':[m.britmet_universal_ridge_adaptor_weight_kg_each,m.britmet_universal_ridge_adaptor_weight_kg,m.universal_ridge_adaptor_weight_kg],
    'Ridge ventilation strips':[m.vent_strip_weight_kg],
    'Rear hip hangers':[m.hip_hanger_weight_kg_each],
    'Variable joist hangers':[m.joist_hanger_variable_weight_kg_each,m.variable_joist_hanger_weight_kg_each],
    'Boss / rafter terminals':[getFixedProductWeightKg('boss_rafter_terminal')],
    'Spar hooks':[getFixedProductWeightKg('spar_hook')],
    'Jack rafter hooks':[getFixedProductWeightKg('jack_rafter_hook')],
    'Jack rafter brackets':[getFixedProductWeightKg('jack_rafter_bracket')],
    'Ringbeam corner braces':[m.ringbeam_corner_brace_weight_kg_each],
    '135° fascia corners':[m.fascia_corner_weight_kg_each],
    'Fascia straight joints':[m.fascia_joint_weight_kg_each],
    'Gutter unions':[m.gutter_union_weight_kg,m.gutter_union_weight_kg_each],
    'Gutter brackets':[m.gutter_bracket_weight_kg,m.gutter_bracket_weight_kg_each],
    '135° external gutter corners':[m[`gutter_${profile}_corner_135_ext_weight_kg`],m.gutter_corner_weight_kg],
    'Stop ends':[m.gutter_stop_end_weight_kg,m.stop_end_weight_kg_each],
    'Running outlet':[m.gutter_outlet_weight_kg,m.running_outlet_weight_kg_each],
    'Round downpipe':[m.dp_length_weight_kg_each,m.downpipe_length_weight_kg],
    'Round downpipe offset bends':[m.downpipe_bend_weight_kg,m.dp_bend_weight_kg_each],
    'Downpipe clips':[m.downpipe_clip_weight_kg,m.dp_clip_weight_kg_each],
    'Downpipe shoe':[m.downpipe_shoe_weight_kg,m.dp_shoe_weight_kg_each],
    'Square/ogee to round adaptor':[m.downpipe_adaptor_weight_kg,m.dp_adaptor_weight_kg_each],
    'Eaves ventilation':[0],
    'Steel tile touch-up kit':[0],
    'Metrotile supplier carriage':[0],
  };
  const measured={
    '25 × 50 lath stock':weight(q.lathM,m.lath25x50?.weight_kg_per_m,m.chamferLath?.weight_kg_per_m),
    'Field tiles':weight(tiledArea==null?null:tiledArea*density,
      m[`tile_${prefix}_weight_kg`],m[`${prefix}_tile_weight_kg_each`],m[`${prefix}_tile_weight_kg`],m[product]?.weight_kg_per_tile),
    'Standard tile starter':weight(covering?.starterM/3,m.eaves_guard_weight_kg,m.tile_starter_weight_kg_each),
    '150 mm rear valley starter':weight(covering?.rearStarterM/3,m.valley_tile_starter_weight_kg_each,1.5),
    'Rear valley ventilation strip':weight(covering?.rearStarterM/3,m.valley_vent_poly_weight_kg_per_strip),
    'Expanding foam tape':weight(covering?.tapeM/5.6,m.expanding_foam_roll_weight_kg_each),
    'Gutter lengths':weight(perimeter?.totalRunM,m[`gutter_${profile}_weight_kg_per_m`]),
    'Soffit J-section':weight(perimeter?.jRunM==null?null:perimeter.jRunM/5,m[`j_section_weight_kg_each_${band}`]),
    'Soffit H-section':weight(perimeter?.rows?.find(([label])=>label==='Soffit H-section')?.[1]/5,m[`h_section_weight_kg_each_${band}`]),
    '50 mm PIR':weight(q.pir50M2,m.pir50?.weight_kg_per_m2),
    '100 mm PIR':weight(q.pir100M2,m.pir100_weight_kg_per_m2,m.pir100?.weight_kg_per_m2,
      Number(m.pir100_weight_kg_per_pack??m.slab100?.weight_kg_per_pack)/Number(m.pir100_pack_coverage_m2??m.slab100?.pack_coverage_m2)),
    'Breather membrane':weight(q.membraneM2,membraneKgPerM2||undefined),
    ...Object.fromEntries(insulationRows.map(([label],index)=>[label,quiltWeights[index]??null])),
  };
  return Object.fromEntries(sections.flatMap(([,rows])=>rows.map(({label,qty})=>{
    const width=Number(label.match(/^\d+/)?.[0]);
    const plastics=perimeter?.plastics;
    if(label.endsWith('fascia reveal liner')&&plastics){
      const length=sum(plastics.fasciaPlan.boards.filter(board=>board.widthMM===width),board=>sum(board.pieces,piece=>piece.lengthM));
      return [label,weight(length,m[`fascia_weight_kg_per_m_${band}`])];
    }
    if(label.endsWith('soffit board')&&plastics){
      const length=sum(plastics.soffitPlan.boards.filter(board=>board.widthMM===width),
        board=>sum(board.strips,strip=>sum(strip.pieces,piece=>piece.lengthM)));
      return [label,weight(length,m[`soffit_weight_kg_per_m_${band}`])];
    }
    return [label,Object.hasOwn(measured,label)?measured[label]:weight(qty,...(units[label]??[]))];
  })));
}
