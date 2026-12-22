import {DEFAULT_METROTILE_CARRIAGE_GBP} from '../doubleEdwardianTileOptions';
const readRate=(...values)=>{
  for(const value of values){
    if(value!=null&&String(value).trim()!==''&&Number.isFinite(Number(value))&&Number(value)>0)return Number(value);
  }
  return null;
};

export function buildHippedBackVictorianTrialMaterials(sections,m,{tileProductId='britmetShingle',gutterProfile='square',fasciaColour='White'}={}){
  const band=fasciaColour==='White'?'white':'foiled';
  const prefix={britmetShingle:'britmet',metrotileShingle:'metrotile',liteSlate:'liteslate',tapcoSlate:'tapco'}[tileProductId];
  const perPack=(price,units)=>readRate(price)===null||!(Number(units)>0)?null:Number(price)/Number(units);
  const timber=(price,waste)=>{
    const rate=readRate(price);
    return rate===null?null:rate*(1+(readRate(waste,m.global_waste_percent)??10)/100);
  };
  const drywall=perPack(m.drywall_screws_32mm_price_per_box,m.drywall_screws_32mm_units_per_box);
  const configuredValleyStarterRate=readRate(m.valley_tile_starter_price_each);
  const rates={
    '220 mm joist total':timber(readRate(m.steico220_per_m,m.steico?.price_per_m),m.steico?.waste_percent),
    'Ringbeam PSE':timber(readRate(m.ringbeam_pse90x30_per_m,m.pse30x90?.price_per_m),m.pse30x90?.waste_percent),
    'Ringbeam ply bases':timber(m.ply9mm?.price_per_m2,m.ply9mm?.waste_pct),
    '9 mm rear valley plate face and packers':timber(m.ply9mm?.price_per_m2,m.ply9mm?.waste_pct),
    '18 mm rear valley plate web infill':timber(m.ply18mm?.price_per_m2,m.ply18mm?.waste_pct),
    '25 × 50 lath stock':readRate(m.lath25x50?.price_per_m)===null?null:Number(m.lath25x50.price_per_m)*4.8,
    '9 mm ringbeam upstands':timber(m.ply9mm?.price_per_m2,m.ply9mm?.waste_pct),
    '9 mm truss gussets':timber(m.ply9mm?.price_per_m2,m.ply9mm?.waste_pct),
    '18 mm truss chevrons':timber(m.ply18mm?.price_per_m2,m.ply18mm?.waste_pct),
    'Truss closures':timber(m.truss_closure_45x45_price_per_m),
    '18 mm valley OSB':m.osb18_sheet_price,
    'Field tiles':readRate(m[`tile_${prefix}_price_each`],m[`${prefix}_tile_price_each`],m[tileProductId]?.price_each),
    'Hip and ridge tiles':m[`${prefix}_ridge_tile_price_each`],
    '90° rear hip end caps':readRate(m[`${prefix}_hip_end_cap_90_price_each`],m[`${prefix}_hip_end_cap_90_price`]),
    '135° front hip end caps':readRate(m[`${prefix}_hip_end_cap_135_price_each`],m[`${prefix}_hip_end_cap_135_price`]),
    'Universal ridge/hip adaptor':m.britmet_universal_ridge_adaptor_price_each,
    'Steel tile touch-up kit':prefix==='metrotile'?readRate(m.metrotile_touchup_kit_price_each,m.touchup_kit_metrotile_price_each):readRate(m.touchup_kit_britmet_price_each,m.touchUpKitBritmet?.price_each),
    'Metrotile supplier carriage':DEFAULT_METROTILE_CARRIAGE_GBP,
    'Ridge ventilation strips':m[`${prefix}_vent_strip_price_each`],
    'Standard tile starter':readRate(m.tile_starter_price_each,m.eaves_guard_price_each,m.metal?.tile_starter?.price_each),
    '150 mm rear valley starter':configuredValleyStarterRate??5.8,
    'Rear valley ventilation strip':m.valley_vent_poly_price_per_strip,
    'EPDM deck adhesive':m.deck_adhesive_2_5l_price_each,
    'EPDM bond adhesive':m.bond_adhesive_can_price_each,
    'Expanding foam tape':m.expanding_foam_roll_price_each,
    'Rear hip hangers':m.hip_hanger_price_each,
    'Variable joist hangers':readRate(m.joist_hanger_variable_price_each,m.variable_joist_hanger_price_each,m.metal?.joist_hanger_variable?.price_each),
    'Boss / rafter terminals':readRate(m.boss_rafter_terminal_price_each,m.boss_price_each,m.metal?.boss_rafter_terminal?.price_each),
    'Spar hooks':readRate(m.spar_hook_price_each,m.metal?.spar_hook?.price_each),
    'Jack rafter hooks':readRate(m.jack_rafter_hook_price_each,m.metal?.jack_rafter_hook?.price_each),
    'Jack rafter brackets':readRate(m.jack_rafter_bracket_price_each,m.metal?.jack_rafter_bracket?.price_each),
    'Ringbeam corner braces':m.ringbeam_corner_brace_price_each,
    '135° fascia corners':m[`fascia_corner_135_300_${band}_price`],
    'Fascia straight joints':readRate(m[`fascia_joint_300_${band}_price`],m[`fascia_joint_price_each_${band}`]),
    'Polytop pins':perPack(readRate(m.polytop_pins_price_per_box,m.polytopPins?.price_per_box),50),
    'Eaves ventilation':m.fascia_vent_price_per_m,
    'Soffit J-section':readRate(m[`fascia_j_section_${band}_price`],m[`j_section_price_each_${band}`]),
    'Soffit H-section':perPack(m[`fascia_h_section_${band}_price`],5),
    'Gutter lengths':m[`gutter_${gutterProfile}_length_4m_price`],
    'Gutter unions':m[`gutter_${gutterProfile}_union_price`],
    'Gutter brackets':m[`gutter_${gutterProfile}_bracket_price`],
    '135° external gutter corners':m[`gutter_${gutterProfile}_corner_135_ext_price`],
    'Stop ends':m[`gutter_${gutterProfile}_stop_end_price`],
    'Running outlet':m[`gutter_${gutterProfile}_running_outlet_price`],
    'Round downpipe':readRate(m.dp_length_2_5m_price,m.downpipe_length_2_5m_price,m.downpipe_length_price),
    'Round downpipe offset bends':readRate(m.dp_bend_price,m.downpipe_bend_price),
    'Downpipe clips':readRate(m.dp_clip_price,m.downpipe_clip_price),
    'Downpipe shoe':readRate(m.dp_shoe_price,m.downpipe_shoe_price),
    'Square/ogee to round adaptor':readRate(m.dp_adaptor_price,m.sq_to_round_adaptor_price),
    '50 mm PIR':m.pir50?.price_per_sheet,
    '100 mm PIR':readRate(m.pir100?.price_per_sheet,m.pir100_sheet_price),
    'Breather membrane':readRate(m.breather_roll_price_each,m.breatherMembrane?.price_per_roll),
    '5 × 80 eave fixing screws':readRate(m.screws_3x10_price_per_box,m.rafterEavesScrews?.price_per_box),
    'Internal lath fixing screws':readRate(m.screws_2x8_price_per_box,m.lathFixings?.price_per_box),
    'External lath fixing screws':readRate(m.screws_2x8_price_per_box,m.lathFixings?.price_per_box),
    'Tile fixing screws':readRate(m.screws_1x8_price_per_box,m.tileFixings?.price_per_box),
    '150 mm concrete screws':perPack(m.concrete_screws_price_per_box,m.concrete_screws_units_per_box??100),
    'Expanding foam':readRate(m.expanding_foam_can_price_each,m.expandingFoam?.price_each),
    'Aluminium tape':readRate(m.aluminium_tape_roll_price_each,m.aluRollTape?.price_each),
    'D4 glue':m.d4_glue_price_per_tub,
    '1½-inch × 10 factory screws':perPack(m.screws_1_5x10_price_per_box,m.screws_1_5x10_units_per_box),
    'Spar-hook factory rivets':perPack(m.spar_hook_rivets_price_per_box,m.spar_hook_rivets_units_per_box),
    '32 mm drywall screws · hip hangers':drywall,
    '32 mm drywall screws · variable joist hangers':drywall,
    '32mm staples — 14/32 NK HZ':perPack(m.factory_staples_32mm_price_per_box,m.factory_staples_32mm_units_per_box??10000),
  };
  const references=new Set([
    'Rafter and truss-leg timber','Front hip timber','Rear hip timber','Rear valley plate',
    'Outer ringbeam lath','25 × 50 hip and ridge support laths','25 × 50 internal fixing laths',
    'Plasterboard reference','Site-fabricated ridge-end cover',
  ]);
  const missing=[];
  let totalPence=0;
  const pricedSections=sections.map(([section,rows])=>[section,rows.map(([label,qty,unit,note])=>{
    if(references.has(label)||(label==='Truss closures'&&rates[label]===null&&Number.isFinite(qty)))return {label,qty,unit,note,reference:true};
    const width=Number(label.match(/^\d+/)?.[0]);
    let rate=readRate(rates[label]);
    if(label.endsWith('fascia reveal liner'))rate=readRate(m[`fascia_price_per_length_${band}_mm`]?.[width]);
    if(label.endsWith('soffit board'))rate=readRate(m[`soffit_price_per_length_${band}_mm`]?.[width]);
    if(label.startsWith('SuperQuilt')){
      const size=Number(label.match(/\d+/)?.[0]);
      rate=readRate(m[`superquilt_${size}m_price_each`],m.superquilt_options?.find(option=>Number(option.coverage_m2)===size)?.price_per_roll);
    }
    if(label==='Valley EPDM'){
      const length=Number(unit.match(/× ([\d.]+) m/)?.[1]);
      rate=perPack(m.epdm_rubber_price_per_m2,1/length);
    }
    const pence=qty===0?0:rate===null||!Number.isFinite(qty)?null:Math.round(qty*rate*100);
    if(pence===null)missing.push(label);
    else totalPence+=pence;
    const basis=label==='150 mm rear valley starter'&&configuredValleyStarterRate===null
      ? `${note} · Double Hipped Edwardian allowance of £5.80 per length`
      : note;
    return {label,qty,unit,note:basis,rate,cost:pence===null?null:pence/100};
  })]);
  return {sections:pricedSections,materialsCost:totalPence/100,missing};
}
