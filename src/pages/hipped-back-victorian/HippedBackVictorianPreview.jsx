import './hippedBackVictorianHome.css';
import ManufactureBookFront from '../../components/ManufactureBookFront';
import ExternalTilingFacetDrawing from '../../components/ExternalTilingFacetDrawing';
import {getMaterials} from '../../lib/materials';
import {computePricing,getLabourPricingConfig,getMarkupPricingConfig} from '../../lib/pricing';
import {buildHippedBackVictorianTrialMaterials} from '../../lib/Calculations/hippedBackVictorianTrialPricing';
import {valleySurfaces} from '../../lib/Calculations/doubleEdwardianValleyOrder';
import {buildHippedBackVictorianMaterialReview} from '../../lib/Calculations/hippedBackVictorianMaterialReview';
import ManufacturePlanPage from '../../components/ManufacturePlanPage';
import React, {useEffect,useState} from 'react';
import {Link, NavLink, Navigate,useLocation} from 'react-router-dom';
import {buildHippedBackVictorianHipReview,buildHippedBackVictorianRidgeEndSetout,buildHippedBackVictorianValleySetout,buildHippedBackVictorianWorkshop} from '../../lib/Manufacturing/hippedBackVictorianWorkshop';
import {isAdminUser} from '../../lib/userRole';
import {buildHippedBackVictorianGeometry} from '../../lib/geometry/hippedBackVictorianGeometry';

const reference = {widthMM: 5000, projMM: 3000, pitchDeg: 25, chamferMM: 1000};
const referenceTeamDays=3;
const roofPath='/quote/hipped-back-victorian';
const draftKey='hippedBackVictorianGeometryDraft';
const roofTabs=[
  ['design','Design/Options',roofPath],
  ['summary','Summary',roofPath+'?view=summary'],
  ['manufacture','Manufacture',roofPath+'?view=manufacture'],
  ['technical','Technical',roofPath+'?view=technical'],
];

function resolveRoofView(pathname,search){
  const path=pathname.replace(/\/+$/,'');
  const requested=path===roofPath
    ? new URLSearchParams(search).get('view')
    : path.slice(roofPath.length+1);
  return ['summary','manufacture','technical'].includes(requested)?requested:'design';
}
const fields = [
  ['widthMM', 'Internal width (mm)'], ['projMM', 'Internal projection (mm)'],
  ['pitchDeg', 'Main pitch (°)'], ['chamferMM', 'Chamfer setback (mm)'],
];
const mm = value => Math.round(value).toLocaleString('en-GB');

function RoofPlan({geometry:g,showMembers,showReferences=false}) {
  const scale = Math.min(650/g.widthMM, 360/g.projectionMM);
  const x = point => 75 + point.x * scale;
  const y = point => 94 + point.y * scale;
  const path = vertices => vertices.map(point => [x(point),y(point)].join(',')).join(' ');
  const line = ([a,b], props) => <line x1={x(a)} y1={y(a)} x2={x(b)} y2={y(b)} {...props}/>;
  const right = 75 + g.widthMM*scale, bottom = 94 + g.projectionMM*scale;
  const centre = (75+right)/2;
  return <svg viewBox="0 0 820 508" aria-label="Hipped Back Victorian plan with six hips" role="img"
    style={{width:'100%',display:'block',background:'#f8fafb',border:'1px solid #d9e4e8',borderRadius:8}}>
    <text x={centre} y="29" textAnchor="middle" fontSize="16">Rear / valley side</text>
    <line x1="75" y1="61" x2={right} y2="61" stroke="#52616b"/>
    <text x={centre} y="56" textAnchor="middle" fontSize="14">{mm(g.widthMM)} int</text>
    <line x1={right+30} y1="94" x2={right+30} y2={bottom} stroke="#52616b"/>
    <text transform={`translate(${right+49} ${(bottom+94)/2}) rotate(-90)`} textAnchor="middle" fontSize="14">{mm(g.projectionMM)} int</text>
    <rect x="75" y="73" width={right-75} height="21" fill="#dceeea" stroke="#13716a"/>
    {g.facets.map((facet,index)=><polygon key={facet.name} points={path(facet.vertices)} fill={index%2?'#edf3f8':'#e4eef5'}/>)}
    <polygon points={path(g.outline)} fill="none" stroke="#293c48" strokeWidth="2"/>
    {g.hips.map((hip,index)=>line(hip,{key:index,stroke:index<2?'#2a4656':'#156b78',strokeWidth:2.2}))}
    {line(g.ridge,{stroke:'#152e40',strokeWidth:3})}
    {g.hips.map(([corner,boss],index)=><text key={index}
      x={x(corner)*0.67+x(boss)*0.33+7} y={y(corner)*0.67+y(boss)*0.33-8}
      fontSize="12" fill="#245064">H{index+1}</text>)}
    {showMembers&&g.members.map(member=>line([member.start,member.end],{
      key:member.id,stroke:'#216caa',strokeWidth:1.4,
    }))}
    {showMembers&&showReferences&&g.members.map(member=>{
      const label={x:0.85*member.start.x+0.15*member.end.x,y:0.85*member.start.y+0.15*member.end.y};
      return <text key={member.id} x={x(label)+3} y={y(label)-3} fontSize="10" fill="#174977"
        style={{paintOrder:'stroke',stroke:'#f8fafb',strokeWidth:2}}>{member.id}</text>;
    })}
    {g.facets.map(facet=>{
      const n=facet.vertices.length;
      const position=facet.vertices.reduce((point,p)=>({x:point.x+p.x/n,y:point.y+p.y/n}),{x:0,y:0});
      return <text key={facet.name} x={x(position)} y={y(position)} textAnchor="middle" fontSize="15" fill="#152e40">{facet.pitchDeg.toFixed(1)}°</text>;
    })}
    <text x={centre} y={bottom+30} textAnchor="middle" fontSize="14">{mm(g.frontMM)} straight front</text>
  </svg>;
}

function WorkshopSection({book,title,children}) {
  if (book) return <section className="hbv-book-chapter"><h2>{title}</h2>{children}</section>;
  return <details><summary>{title}</summary>{children}</details>;
}

function WorkshopProfile({example}) {
  const {points,title}=example;
  const minX=Math.min(...points.map(point=>point.xMM));
  const maxX=Math.max(...points.map(point=>point.xMM));
  const maxY=Math.max(...points.map(point=>point.yMM));
  const scale=Math.min(600/(maxX-minX),140/maxY);
  const outline=points.map(point=>[30+(point.xMM-minX)*scale,165-point.yMM*scale].join(',')).join(' ');
  return <svg viewBox="0 0 660 185" role="img" aria-label={title+' side profile'}
    style={{display:'block',width:'100%',maxWidth:660}}>
    <polygon points={outline} fill="#eaf1f6" stroke="#203645" strokeWidth="2"/>
  </svg>;
}

const hipDimension=value=>Number.isFinite(value)?value.toFixed(1):'—';

function HipChecks({geometry,frontHips,book}) {
  const rows=buildHippedBackVictorianHipReview(geometry);
  return <section className={book?'hbv-book-chapter':undefined} aria-label="Hip set-out checks">
    <h3>Hip set-out checks</h3>
    <p>The rear timber check runs from the square upper cut to the long point at the valley plate. The set-out table gives the slope to each internal corner before the toe and upper cut allowances.</p>
    <div style={{overflowX:'auto'}}><table cellPadding="6" style={{textAlign:'left',width:'100%'}}>
      <thead><tr><th>Ref</th><th>Position</th><th>Hip pitch</th><th>Plan to corner (mm)</th><th>Slope to corner (mm)</th><th>Slope to plate face (mm)</th><th>Rear timber review (mm)</th></tr></thead>
      <tbody>{rows.map(row=><tr key={row.id}>
        <td>{row.id}</td><td>{row.position}</td><td>{row.pitchDeg.toFixed(1)}°</td>
        <td>{hipDimension(row.planRunMM)}</td><td>{hipDimension(row.slopeToCornerMM)}</td>
        <td>{hipDimension(row.slopeToPlateMM)}</td><td>{hipDimension(row.reviewLengthMM)}</td>
      </tr>)}</tbody>
    </table></div>
    {frontHips.length>0&&<>
      <h3>Front Victorian hip blanks</h3>
      <p>Working 220 mm depth and 45 mm plan width. The square toe extends to the longest point across the blank. Trim to the eaves mitre after assembly. Confirm the 160 mm sloping boss allowance before cutting.</p>
      <div style={{overflowX:'auto'}}><table cellPadding="6" style={{textAlign:'left',width:'100%'}}>
        <thead><tr><th>Ref</th><th>Top edge (mm)</th><th>Bottom edge (mm)</th><th>Toe extension in plan (mm)</th><th>Toe trim range in plan (mm)</th><th>Foot height (mm)</th><th>Upper cut off square</th></tr></thead>
        <tbody>{frontHips.map(hip=><tr key={hip.ref}>
          <td>{hip.ref}</td><td>{hipDimension(hip.topEdgeMM)}</td><td>{hipDimension(hip.bottomEdgeMM)}</td>
          <td>{hipDimension(hip.footRunMM)}</td><td>{hipDimension(hip.trimMM)}–{hipDimension(hip.footRunMM)}</td>
          <td>{hipDimension(hip.footRiseMM)}</td><td>{hip.topCutDeg.toFixed(1)}°</td>
        </tr>)}</tbody>
      </table></div>
      <details open={book||undefined}>
        <summary>Shoulder and front hip profiles</summary>
        {frontHips.filter(hip=>hip.ref==='H3'||hip.ref==='H4').map(hip=><article key={hip.ref}>
          <h4>{hip.ref} · {hip.ref==='H3'?'Shoulder hip':'Front hip'}</h4>
          <WorkshopProfile example={{title:hip.ref,points:hip.outline}}/>
        </article>)}
      </details>
    </>}
  </section>;
}

function RidgeEndDiagram({joint}) {
  const scale=0.32;
  const position=({x,y})=>({x:250+(x-joint.boss.x)*scale,y:175+(y-joint.boss.y)*scale});
  const origin=position(joint.boss);
  const ray=(member,index,isTruss=false)=>{
    const dx=member.start.x-member.end.x,dy=member.start.y-member.end.y;
    const run=Math.hypot(dx,dy);
    const at=distance=>position({x:member.end.x+dx*distance/run,y:member.end.y+dy*distance/run});
    const end=at(Math.min(385,run));
    const stop=member.stopMM;
    const hasStop=Number.isFinite(stop)&&stop>=0&&stop<Math.min(385,run);
    const start=hasStop?at(stop):position(member.end);
    const color=isTruss?'#7891a3':member.kind.includes('hip')?'#246274':'#2365a0';
    return <g key={member.ref||member.id}>
      {hasStop&&<line x1={origin.x} y1={origin.y} x2={start.x} y2={start.y} stroke={color} strokeDasharray="4 3"/>}
      <line x1={start.x} y1={start.y} x2={end.x} y2={end.y} stroke={color} strokeWidth={isTruss?1.5:2}/>
      {hasStop&&<circle cx={start.x} cy={start.y} r="3" fill={color}/>}
      <text x={end.x+(dx<0?-8:8)} y={end.y+(index%2?10:-3)} textAnchor={dx<0?'end':'start'} fontSize="12">{member.ref||member.id}</text>
    </g>;
  };
  return <svg viewBox="0 0 500 350" role="img" aria-label={joint.label+' approach and cut datum plan'}
    style={{display:'block',width:'100%',maxWidth:560,background:'#f8fafb'}}>
    <line x1={origin.x} y1={origin.y} x2={origin.x+joint.direction*Math.min(430,joint.ridgeLengthMM)*scale}
      y2={origin.y} stroke="#324657" strokeDasharray="6 4"/>
    {joint.terminalLegs.map((member,index)=>ray(member,index,true))}
    {joint.approaches.map((member,index)=>ray(member,index))}
    <circle cx={origin.x} cy={origin.y} r="4" fill="#172e40"/>
    <text x={origin.x+17*joint.direction} y={origin.y-13} textAnchor={joint.direction===1?'start':'end'} fontSize="12">Ridge datum</text>
  </svg>;
}

function RidgeEndChecks({geometry,book}) {
  const joints=buildHippedBackVictorianRidgeEndSetout(geometry);
  return <WorkshopSection book={book} title="Ridge-end boss set-out">
    <p>Dots identify the projected stopping points using the working connection allowances. Dashed lines continue to the geometric ridge end. The plan shows member centrelines for checking the assembly.</p>
    {joints.map(joint=><article key={joint.label}>
      <h4>{joint.label}</h4>
      {joint.terminalLegs.length>0?<p>Nearest paired truss {joint.terminalLegs.map(member=>member.id).join(' / ')} · centre {hipDimension(joint.terminalOffsetMM)} mm from ridge end · {joint.terminalAssemblyMM} mm assembly.</p>:
        <p>Paired terminal truss position requires workshop review.</p>}
      <RidgeEndDiagram joint={joint}/>
      <div style={{overflowX:'auto'}}><table cellPadding="6" style={{textAlign:'left',width:'100%'}}>
        <thead><tr><th>Ref</th><th>Member</th><th>Plan setback from ridge end (mm)</th><th>Cut datum</th></tr></thead>
        <tbody>{joint.approaches.map(member=><tr key={member.ref}>
          <td>{member.ref}</td><td>{member.kind}</td><td>{hipDimension(member.stopMM??undefined)}</td><td>{member.datum}</td>
        </tr>)}</tbody>
      </table></div>
    </article>)}
    <p>Confirm the 160 mm Victorian allowance and connector clearances at both ridge ends before fabrication.</p>
  </WorkshopSection>;
}

function ValleyEndCuts({plate}) {
  return <section aria-label="Valley plate end cuts and seating">
    <h4>Rear elevation · end cuts and seating</h4>
    <p>Left and right are oriented as on the plan above. The profile follows the adjoining side pitch down from each internal frame line to the outer end. Confirm the working end heights against the actual side rafter feet before cutting.</p>
    <div style={{display:'flex',gap:18,flexWrap:'wrap'}}>
      {plate.ends.map(end=>{
        const left=end.label==='Left';
        const toeX=left?28:272, shoulderX=left?178:122;
        const continuationX=left?282:18;
        const shape=`${toeX},110 ${toeX},78 ${shoulderX},40 ${continuationX},40 ${continuationX},110`;
        return <figure key={end.ref} style={{margin:0,width:'min(100%, 315px)'}}>
          <figcaption><strong>{end.label} end · seats on {end.ref}</strong></figcaption>
          <svg viewBox="0 0 300 148" role="img" aria-label={end.label+' valley plate end profile, schematic'}
            style={{display:'block',width:'100%',background:'#f8fafb'}}>
            <rect x={Math.min(toeX,shoulderX)} y="110" width={Math.abs(shoulderX-toeX)} height="22" fill="#e5edf2" stroke="#728a98"/>
            <polygon points={shape} fill="#dceeea" stroke="#176d65"/>
            <line x1={shoulderX} x2={shoulderX} y1="28" y2="134" stroke="#52616b" strokeDasharray="4 3"/>
            <text x={shoulderX} y="21" textAnchor="middle" fontSize="11">Internal frame line</text>
            <text x={toeX} y="97" textAnchor={left?'start':'end'} fontSize="11" dx={left?5:-5}>Plate end</text>
            <text x={(toeX+shoulderX)/2} y="125" textAnchor="middle" fontSize="11">{end.ref} seat</text>
          </svg>
        </figure>;
      })}
    </div>
    <div style={{overflowX:'auto'}}><table cellPadding="6" style={{textAlign:'left',width:'100%'}}>
      <thead><tr><th>End</th><th>Plate end station (mm)</th><th>Frame line station (mm)</th><th>Side pitch</th><th>Working drop to end (mm)</th></tr></thead>
      <tbody>{plate.ends.map(end=><tr key={end.ref}>
        <td>{end.label} · {end.ref}</td><td>{hipDimension(end.toeMM)}</td><td>{hipDimension(end.shoulderMM)}</td>
        <td>{end.pitchDeg.toFixed(1)}°</td><td>{hipDimension(end.endDropMM)}</td>
      </tr>)}</tbody>
    </table></div>
    <p>Stations are from the left plate end. Elevations are schematic. The table gives a relative drop, with the final plate height and bearing to be checked at the bench.</p>
  </section>;
}

function ValleyPlateChecks({geometry,book}) {
  const plate=buildHippedBackVictorianValleySetout(geometry);
  const x=station=>45+station/plate.plateLengthMM*660;
  const frameLeft=x(plate.endAllowanceMM), frameRight=x(plate.endAllowanceMM+plate.widthMM);
  return <WorkshopSection book={book} title="Rear valley plate and hanger set-out">
    <p>The {mm(plate.plateThicknessMM)} mm plate sits on the square rear ends of RB5 and RB1 at the house wall. The plate has a {mm(plate.endAllowanceMM)} mm allowance beyond each internal frame line, giving a {mm(plate.plateLengthMM)} mm overall set-out.</p>
    <svg viewBox="0 0 750 150" role="img" aria-label="Rear valley plate and hanger centres, viewed from above"
      style={{display:'block',width:'100%',maxWidth:750}}>
      <text x="375" y="18" textAnchor="middle" fontSize="13">House wall · rear face of plate</text>
      <rect x="45" y="43" width={frameLeft-45} height="57" fill="#e5edf2" stroke="#728a98"/>
      <rect x={frameRight} y="43" width={705-frameRight} height="57" fill="#e5edf2" stroke="#728a98"/>
      <rect x="45" y="43" width="660" height="30" fill="#dceeea" stroke="#176d65"/>
      {[frameLeft,frameRight].map((position,index)=><line key={index} x1={position} x2={position} y1="33" y2="101" stroke="#52616b" strokeDasharray="4 3"/>)}
      {plate.stations.map((row,index)=>{
        const position=x(row.plateStationMM), labelY=index%2?123:108;
        return <g key={row.ref}>
          <line x1={position} x2={position} y1="73" y2={labelY-12} stroke="#78909c"/>
          <circle cx={position} cy="73" r="3" fill={row.kind==='Rear hip'?'#176d65':'#216caa'}/>
          <text x={position} y={labelY} textAnchor="middle" fontSize="11">{row.ref}</text>
        </g>;
      })}
      <text x="45" y="144" fontSize="12">RB5 · left</text><text x="705" y="144" textAnchor="end" fontSize="12">RB1 · right</text>
    </svg>
    <p>Plan view with the plate thickness exaggerated. Hips and rafters are marked at the roof-facing side of the plate. </p>
    <div style={{overflowX:'auto'}}><table cellPadding="6" style={{textAlign:'left',width:'100%'}}>
      <thead><tr><th>Ref</th><th>Member</th><th>Hanger</th><th>From left internal frame (mm)</th><th>From left plate end (mm)</th></tr></thead>
      <tbody>{plate.stations.map(row=><tr key={row.ref}>
        <td>{row.ref}</td><td>{row.kind}</td><td>{row.hanger}</td>
        <td>{hipDimension(row.internalStationMM)}</td><td>{hipDimension(row.plateStationMM)}</td>
      </tr>)}</tbody>
    </table></div>
    <ValleyEndCuts plate={plate}/>
  </WorkshopSection>;
}

function RingBeamChecks({beams,book}) {
  return <WorkshopSection book={book} title={`Ringbeam set-out · ${beams.length} runs`}>
    <p>Runs start at the rear right and follow the front perimeter to the rear left. The four plan corners are 135°. Cut angles in the table are measured off square for each layer, allowing for the different ply widths at the chamfers.</p>
    {beams.map(beam=><article key={beam.ref} style={{border:'1px solid #d9e4e8',borderRadius:8,padding:12,marginBottom:12}}>
      <h4>{beam.ref} · {beam.label}</h4>
      <div style={{overflowX:'auto'}}><table cellPadding="6" style={{textAlign:'left',width:'100%'}}>
        <thead><tr><th>Layer</th><th>Width (mm)</th><th>Inside edge (mm)</th><th>Outside edge (mm)</th><th>Start off square</th><th>End off square</th></tr></thead>
        <tbody>{beam.layers.map((layer,index)=>layer?<tr key={layer.label}>
          <td>{layer.label}</td><td>{hipDimension(layer.widthMM)}</td>
          <td>{hipDimension(layer.innerMM)}</td><td>{hipDimension(layer.outerMM)}</td>
          <td>{Math.abs(layer.startAngle).toFixed(1)}°</td><td>{Math.abs(layer.endAngle).toFixed(1)}°</td>
        </tr>:<tr key={index}><td colSpan={6}>Layer requires workshop review.</td></tr>)}</tbody>
      </table></div>
      <p><strong>Seat slots from run start</strong> · {beam.seats.map(seat=>`${seat.refs.join(' / ')} ${hipDimension(seat.from)}–${hipDimension(seat.to)} mm`).join(' · ')||'None'}</p>
      {beam.upstands.length>0&&<p><strong>Clear upstand bays</strong> · {beam.upstands.map(bay=>hipDimension(bay.widthMM)+' mm').join(' · ')}</p>}
      {beam.overlaps&&<p role="status">Some seats overlap. Check the combined slot before cutting.</p>}
    </article>)}
  </WorkshopSection>;
}

function WorkshopExamples({geometry,book}) {
  const {examples,jacks=[],frontHips=[],ringBeams=[],message}=buildHippedBackVictorianWorkshop(geometry);
  const profiledRefs=new Set([...examples,...jacks].flatMap(example=>example.refs));
  const pending=geometry.members.filter(member=>!profiledRefs.has(member.id));
  const content=<>
    {book&&<h2>Rafter cut checks</h2>}
    <p>Provisional cut profiles. Confirm the rear seat and the 160 mm boss allowance before releasing these cuts.</p>
    {examples.map(example=><article key={example.title} style={{border:'1px solid #d9e4e8',borderRadius:8,padding:12,marginBottom:12}}>
      <h3>{example.title} · ×{example.refs.length}</h3>
      <p>{example.refs.join(' · ')}</p>
      <p>{example.detail}</p>
      <WorkshopProfile example={example}/>
      <dl style={{display:'grid',gridTemplateColumns:'max-content auto',gap:'4px 16px'}}>
        <dt>Top edge</dt><dd style={{margin:0}}>{example.topMM.toFixed(1)} mm</dd>
        <dt>Bottom edge</dt><dd style={{margin:0}}>{example.bottomMM.toFixed(1)} mm</dd>
        <dt>Upper cut</dt><dd style={{margin:0}}>{example.upperCutMM.toFixed(1)} mm at {example.upperAngleDeg.toFixed(1)}° off square</dd>
        <dt>Lower cut</dt><dd style={{margin:0}}>{example.footCutMM.toFixed(1)} mm</dd>
        {example.seatMM!=null&&<><dt>Horizontal foot cut</dt><dd style={{margin:0}}>{example.seatMM.toFixed(1)} mm</dd></>}
      </dl>
    </article>)}
    {jacks.length>0&&<section aria-label="Jack rafter checks">
      <h3>Jack rafter length checks</h3>
      <p>Working lengths allow for clearance at the hip bracket. Rear jacks terminate at the valley plate face. Side jacks include the ringbeam foot cut.</p>
      <div style={{overflowX:'auto'}}><table cellPadding="6" style={{textAlign:'left',width:'100%'}}>
        <thead><tr><th>Members</th><th>Lower support</th><th>Hip setback (mm)</th><th>Top edge (mm)</th><th>Bottom edge (mm)</th><th>Horizontal foot cut (mm)</th><th>Lower cut (mm)</th></tr></thead>
        <tbody>{jacks.map(row=><tr key={row.refs[0]}>
          <td>{row.refs.join(' · ')}</td><td>{row.lowerSupport}</td><td>{row.setbackMM.toFixed(1)}</td>
          <td>{row.topMM.toFixed(1)}</td><td>{row.bottomMM.toFixed(1)}</td>
          <td>{row.seatMM?row.seatMM.toFixed(1):'—'}</td><td>{row.footCutMM.toFixed(1)}</td>
        </tr>)}</tbody>
      </table></div>
    </section>}
    {message&&<p role="status">{message}</p>}
    <HipChecks geometry={geometry} frontHips={frontHips} book={book}/>
    {ringBeams.length>0&&<RingBeamChecks beams={ringBeams} book={book}/>}
    <ValleyPlateChecks geometry={geometry} book={book}/>
    <RidgeEndChecks geometry={geometry} book={book}/>
    <h3>Cut details still to check</h3>
    <ul>
      {pending.length>0&&<li>{pending.length} rafters · {pending.map(member=>member.id).join(', ')}</li>}
      <li>{frontHips.length===4?'Rear hip cut drawings and factory confirmation of the front toes and boss cuts':'Hip cut profiles and factory set-out'}</li>
      <li>Ridge-end connector clearances and factory confirmation of the valley plate end cuts{ringBeams.length<5?' · ringbeam set-out also pending':''}</li>
    </ul>
  </>;
  return book?content:<details>
    <summary>Workshop check · {profiledRefs.size} of {geometry.members.length} rafter checks</summary>
    {content}
  </details>;
}

function RafterSetout({geometry,book}) {
  return <WorkshopSection book={book} title={`Rafter set-out · ${geometry.members.length} members`}>
        <p>Lengths are between the modelled connection points. Rear rafters start on the roof face of the valley plate.</p>
        <div style={{overflowX:'auto'}}><table cellPadding="6" style={{textAlign:'left',width:'100%'}}>
          <thead><tr><th>Ref</th><th>Facet</th><th>Member</th><th>Pitch</th><th>Plan run (mm)</th><th>Slope length (mm)</th><th>Connection</th></tr></thead>
          <tbody>{geometry.members.map(member=><tr key={member.id}>
            <td>{member.id}</td><td>{member.facet}</td><td>{member.kind}</td><td>{member.pitchDeg.toFixed(1)}°</td>
            <td>{mm(member.planRunMM)}</td><td>{mm(member.slopeMM)}</td><td>{member.support}</td>
          </tr>)}</tbody>
        </table></div>
      </WorkshopSection>;
}

function DraftManufactureBook({geometry,inputs,onSave}) {
  const [details,setDetails]=useState(inputs.bookDetails??{});
  const [message,setMessage]=useState('');
  const roof={
    style:'Hipped Back Victorian',customerName:inputs.customerName,reference:inputs.customerReference,
    pitch:`${geometry.facets[0].pitchDeg.toFixed(1)}°`,frame:`${mm(geometry.frameMM)} mm`,
    tileType:'Britmet Shingle',fasciaColour:'White',gutters:'Square',downpipes:'Round',
    boxGutters:`Rear valley · ${valleySurfaces[inputs.valleySurface]}`,
  };
  const size=`${mm(geometry.widthMM)} × ${mm(geometry.projectionMM)} mm internal`;
  return <main className="hbv-draft-book">
    <nav className="hbv-book-actions" aria-label="Manufacture book actions">
      <NavLink to={roofPath}>Back to Design/Options</NavLink>{' '}
      <button type="button" onClick={()=>window.print()}>Print / Save PDF</button>
    </nav>
    <div className="hbv-standard-cover">
      <ManufactureBookFront roof={roof} details={details} onChange={setDetails}
        onSave={()=>{onSave(details);setMessage('Saved to this draft');}} message={message}/>
    </div>
    <ManufacturePlanPage details={{roof:'Hipped Back Victorian',frame:`${mm(geometry.frameMM)} mm`,reference:'Workshop draft'}}
      facets={geometry.facets.map(facet=>({label:facet.name,pitch:`${facet.pitchDeg.toFixed(1)}°`}))}
      notes={`${size} · Ridge ${mm(geometry.ridgeLengthMM)} mm long, ${mm(geometry.ridge[0].y)} mm from rear.`}>
      <RoofPlan geometry={geometry} showMembers showReferences/>
    </ManufacturePlanPage>
    <section className="hbv-book-cover">
      <h2>Workshop review · Hipped Back Victorian</h2>
      <p><strong>Draft · Workshop review</strong></p>
      <table><tbody>
        <tr><th>Internal frame</th><td>{size}</td></tr>
        <tr><th>Main pitch</th><td>{geometry.facets[0].pitchDeg.toFixed(1)}°</td></tr>
        <tr><th>Frame thickness</th><td>{mm(geometry.frameMM)} mm</td></tr>
        <tr><th>Front</th><td>Three facets · {mm(geometry.frontMM)} mm straight front</td></tr>
        <tr><th>Rear valley plate</th><td>{mm(geometry.plateThicknessMM)} mm thick</td></tr>
      </tbody></table>
      <h3>Workshop confirmation</h3>
      <ul>
        <li>Check the 160 mm Victorian boss allowance and ridge-end connector clearances.</li>
        <li>Check the rear seat, valley plate end heights and bearing against the side rafter feet.</li>
        <li>Check front hip toes and rear hip cuts before releasing the book for fabrication.</li>
      </ul>
      <p>Contents: roof plan, rafter set-out and cut checks, hips, ringbeams, rear valley plate and ridge ends.</p>
    </section>
    <RafterSetout geometry={geometry} book/>
    <WorkshopExamples geometry={geometry} book/>
    <style>{`
      .hbv-draft-book{max-width:194mm;margin:24px auto;padding:0 6px;font:14px Arial,sans-serif;color:#172633}
      .hbv-book-actions{margin:0 0 16px}
      .hbv-book-cover{border:1px solid #9aaebb;padding:24px;min-height:110mm}
      .hbv-book-cover h1{margin-top:0}
      .hbv-draft-book table{width:100%;border-collapse:collapse}
      .hbv-draft-book td,.hbv-draft-book th{border:1px solid #bdcbd3;text-align:left;padding:5px}
      .hbv-book-chapter{margin-top:24px}
      @media print{
        @page{size:A4;margin:9mm}
        .hbv-draft-book{max-width:none;margin:0;padding:0;font-size:10px;print-color-adjust:exact}
        .hbv-book-actions{display:none!important}
        .hbv-book-cover{break-after:page;min-height:150mm}
        .hbv-book-chapter{break-before:page;margin-top:0}
        .hbv-standard-cover{break-after:page;page-break-after:always}
        .hbv-draft-book article{break-inside:avoid}
        .hbv-draft-book thead{display:table-header-group}
        .hbv-draft-book tr{break-inside:avoid}
        .hbv-draft-book svg{max-height:120mm}
        .hbv-draft-book .mpp-page{height:270mm;min-height:270mm;width:auto;break-after:auto;page-break-after:auto}
      }
    `}</style>
  </main>;
}

function ExternalTilingReview({review,showDrawings=false}) {
  if (!review.valid) return <p role="status">{review.errors.join(' ')}</p>;
  const {tiling,facets,edges}=review;
  const quantities=tiling.facets;
  const hipRidgeTiles=edges.reduce((sum,edge)=>sum+edge.tileQty,0);
  return <section aria-label="External tiling take-off">
    <h3>External tiling check · Britmet Shingle</h3>
    <p>The rear facet uses the Double Hipped Edwardian valley set-out with its lowest field course omitted. Hip and ridge tiles use shared stock allocation.</p>
    {showDrawings&&<>
      <p>Blue bands show field courses, dashed lines show fixing laths, and the amber band marks the omitted course at the rear valley starter. Sloping side outlines follow the hip edges where they meet the facet. Drawings are scaled individually.</p>
      <div className="hbv-tiling-grid">{facets.map((facet,index)=>
        <ExternalTilingFacetDrawing key={facet.id} facet={facet} result={quantities[index]}/>
      )}</div>
    </>}
    <div style={{overflowX:'auto'}}><table cellPadding="6" style={{textAlign:'left',width:'100%'}}>
      <thead><tr><th>Facet</th><th>External slope area (m²)</th><th>Field courses</th><th>Field tile estimate</th><th>Field laths (m)</th></tr></thead>
      <tbody>{quantities.map((row,index)=><tr key={facets[index].id}>
        <td>{facets[index].label}</td><td>{row.grossFacetAreaM2.toFixed(2)}</td><td>{row.courses.length}</td>
        <td>{row.tileQuantityRaw.toFixed(2)}</td><td>{(row.lathLengthMM/1000).toFixed(2)}</td>
      </tr>)}</tbody>
    </table></div>
    <p><strong>{tiling.tileQuantityOrdered} field tiles to order</strong> · {(tiling.lathLengthMM/1000).toFixed(2)} m field laths · <strong>{hipRidgeTiles} hip and ridge tiles</strong></p>

  </section>;
}

const gbp=new Intl.NumberFormat('en-GB',{style:'currency',currency:'GBP'});
function MaterialsReview({review,trialDays,onTrialDays}) {
  const [materials,setMaterials]=useState(getMaterials);
  useEffect(()=>{
    const refresh=()=>setMaterials(getMaterials());
    window.addEventListener('materials_updated',refresh);
    return ()=>window.removeEventListener('materials_updated',refresh);
  },[]);
  const quantity=value=>Number.isFinite(value)?Number(value.toFixed(2)):'Pending';
  const [rafters,frontHips,rearHips,plate,pse,ply,lath,...hangers]=review.rows;
  const timber=[rafters,frontHips,rearHips,plate,pse,ply,lath].map(([label,,qty,unit,note])=>[label,qty,unit,note]);
  const covering=review.covering?.rows??[];
  const tileLabels=new Set(['90° rear hip end caps','135° front hip end caps','Universal ridge/hip adaptor','Steel tile touch-up kit']);
  const metalLabels=new Set(['Standard tile starter','150 mm rear valley starter']);
  const timberLabels=new Set(['18 mm valley OSB','25 × 50 hip and ridge support laths']);
  const perimeter=review.perimeter?.rows??[];
  const plasticsLabels=/fascia|soffit|eaves ventilation|polytop/i;
  const tiling=review.externalTiling;
  const tiles=tiling.valid?[
    ['Britmet field tiles',tiling.tiling.tileQuantityOrdered,'each','Roof-wide order quantity'],
    ['Hip and ridge tiles',tiling.edges.reduce((total,edge)=>total+edge.tileQty,0),'each','Shared hip and ridge stock'],
  ]:[];
  const sections=[
    ['Timber Elements',[
      ['220 mm joist total',review.joistM,'m','Includes the rear valley plate. Member quantities below show the breakdown.'],
      ...timber,...review.assemblyTimber,...review.valleyPlywood,...covering.filter(([label])=>timberLabels.has(label)),
      ...review.quantities.insulation.filter(([label])=>label.startsWith('25 × 50')),
    ]],
    ['Tile Elements',[...tiles,...covering.filter(([label])=>tileLabels.has(label))]],
    ['Plastics Elements',perimeter.filter(([label])=>plasticsLabels.test(label))],
    ['Metal Elements',[
      ...hangers.map(([label,,qty,unit,note])=>[label,qty,unit,note]),
      ...covering.filter(([label])=>metalLabels.has(label)),
      ...review.quantities.fixings.slice(0,5),
    ]],
    ['Guttering Elements',perimeter.filter(([label])=>!plasticsLabels.test(label))],
    ['Miscellaneous',[
      ...review.quantities.insulation.filter(([label])=>!label.startsWith('25 × 50')),
      ...covering.filter(([label])=>![tileLabels,metalLabels,timberLabels].some(group=>group.has(label))),
      ...review.quantities.fixings.slice(5),
    ]],
  ];
  const errors=[...(tiling.errors??[]),...(review.perimeter?.errors??[]),...review.quantities.errors,...review.assemblyErrors,
    ...(review.covering?.valley?.error?[review.covering.valley.error]:[])];
  const estimate=buildHippedBackVictorianTrialMaterials(sections,materials);
  const dayRate=Number(getLabourPricingConfig().dayRate);
  const profitPct=Number(getMarkupPricingConfig().profitPct??materials.profit_pct??50);
  const labourDays=Number(trialDays);
  const labourCost=labourDays*dayRate;
  const labourReady=labourDays>0&&Number.isFinite(labourCost)&&dayRate>0;
  const trialReady=errors.length===0&&estimate.missing.length===0&&review.perimeter&&review.covering&&
    labourReady&&Number.isFinite(profitPct);
  const price=trialReady?computePricing(estimate.materialsCost,{...materials,profit_pct:profitPct},
    {labourCost,deliveryCost:0,discountPct:0}):null;
  return <>
    <h1>Summary</h1>
    <section className="hbv-panel" aria-labelledby="hbv-trial-price">
      <h2 id="hbv-trial-price">Admin trial price</h2>
      <p><strong>{estimate.missing.length||errors.length?'Priced materials subtotal':'Trial materials subtotal'}</strong> {gbp.format(estimate.materialsCost)}</p>
      <label>Labour allowance (team-days) <input type="number" min="0" step="any" value={trialDays??''}
        onChange={event=>onTrialDays(event.target.value)}/></label>
      <p>Labour at {gbp.format(dayRate)} per team-day. Retail markup {profitPct}%.</p>
      {labourReady&&<p><strong>Trial labour cost</strong> {gbp.format(labourCost)}</p>}
      {estimate.missing.length>0&&<p role="status">Check Materials rates or quantities for {Array.from(new Set(estimate.missing)).join(', ')}.</p>}
      {price?<p><strong>Trial retail price including VAT</strong> {gbp.format(price.gross)}</p>:
        <p>Complete the material lines and enter trial labour days to show a retail estimate.</p>}
      <p>The estimate excludes delivery and site-specific valley work. Workshop allowances and installed weights still need reconciliation before quote issue.</p>
    </section>
    {errors.map((error,index)=><p role="status" key={index}>{error}</p>)}
    {estimate.sections.map(([title,rows])=><section key={title} className="hbv-summary-section" aria-label={title}>
      <h2>{title}</h2>
      {rows.length?<div className="hbv-table"><table>
        <thead><tr><th scope="col">Item</th><th scope="col">Quantity</th><th scope="col">Unit</th><th scope="col">Basis</th><th scope="col">Trial cost</th></tr></thead>
        <tbody>{rows.map(({label,qty,unit,note,reference,cost})=><tr key={label+unit}>
          <td>{label}</td><td>{quantity(qty)}</td><td>{unit}</td><td>{note}</td>
          <td>{reference?'Reference':cost===null?'Pending':gbp.format(cost)}</td>
        </tr>)}</tbody>
      </table></div>:<p>Quantities pending.</p>}
    </section>)}
    <details><summary>External tiling set-out</summary><ExternalTilingReview review={tiling}/></details>
    <p>The 595 mm ceiling closure and variable joist hanger screw allowance are provisional. Rear hip weathering and site-specific valley fixings still need confirmation.</p>
  </>;
}

function readDraft(){
  try {
    const saved=JSON.parse(localStorage.getItem(draftKey));
    return {...reference,valleySurface:'wall',trialDays:referenceTeamDays,...saved};
  } catch {
    return {...reference,valleySurface:'wall',trialDays:referenceTeamDays};
  }
}

export function HippedBackVictorianHomeCard(){
  const roof=buildHippedBackVictorianGeometry(reference);
  const xy=({x,y})=>[15+x*.054,52+y*.054].join(',');
  return <NavLink to={roofPath} className="th-roof-card hbv-home-card" style={{textDecoration:'none',color:'inherit'}}>
    <div className="th-roof-diagram">
      <svg className="th-plan" viewBox="0 0 300 260" aria-hidden="true">
        <polygon className="th-plane" points={roof.outline.map(xy).join(' ')}/>
        {roof.members.map(member=><polyline key={member.id} className="th-rafter" points={[member.start,member.end].map(xy).join(' ')}/>)}
        {roof.hips.map((hip,index)=><polyline key={index} className="th-member" points={hip.map(xy).join(' ')}/>)}
        <polyline className="th-member" points={roof.ridge.map(xy).join(' ')}/>
      </svg>
    </div>
    <strong>Hipped Back Victorian</strong>
  </NavLink>;
}

export default function HippedBackVictorianPreview(){
  const {pathname,search}=useLocation();
  const [inputs,setInputs]=useState(readDraft);
  const [showMembers,setShowMembers]=useState(true);
  if(!isAdminUser())return <Navigate to="/quote" replace/>;
  const view=resolveRoofView(pathname,search);
  const geometry=buildHippedBackVictorianGeometry(inputs);
  const changeInputs=values=>{
    localStorage.setItem(draftKey,JSON.stringify(values));
    setInputs(values);
  };
  const summary=view==='summary';
  const manufacture=view==='manufacture';
  const technical=view==='technical';
  return <>
    <nav className="print:hidden nav-strip" aria-label="Hipped Back Victorian navigation">
      <div className="nav-inner"><div className="nav-tabs-left">
        <Link to="/quote" className="nav-tab">Home</Link>
        {roofTabs.map(([tab,label,to])=><Link key={tab} to={to}
          aria-current={tab===view?'page':undefined}
          className={'nav-tab'+(tab===view?' nav-tab-active':'')}>{label}</Link>)}
      </div></div>
    </nav>
    {manufacture&&geometry.valid?<DraftManufactureBook geometry={geometry} inputs={inputs} onSave={bookDetails=>changeInputs({...inputs,bookDetails})}/>:<main className="hbv-workflow">
      {technical&&geometry.valid?<><h1>Technical</h1>
        <ExternalTilingReview review={buildHippedBackVictorianMaterialReview(geometry,inputs).externalTiling} showDrawings/>
      </>:summary&&geometry.valid?<MaterialsReview review={buildHippedBackVictorianMaterialReview(geometry,inputs)}
        trialDays={inputs.trialDays} onTrialDays={trialDays=>changeInputs({...inputs,trialDays})}/>:<>
        {(summary||manufacture||technical)?<>
          <h1>{roofTabs.find(([tab])=>tab===view)?.[1]}</h1>
          <p role="status">{geometry.error} <NavLink to={roofPath}>Return to Design/Options</NavLink></p>
        </>:<>
          <h1>Timberlite Hipped Back Victorian</h1>
          <section className="hbv-panel" aria-labelledby="hbv-design">
            <h2 id="hbv-design">Design/Options</h2>
            <div className="hbv-fields">
              {fields.map(([key,label])=><label key={key}>{label}
                <input type="number" min="0" step="any" value={inputs[key]} onChange={event=>changeInputs({...inputs,[key]:event.target.value})}/>
              </label>)}
              <label>Customer name
                <input value={inputs.customerName??''} onChange={event=>changeInputs({...inputs,customerName:event.target.value})}/>
              </label>
              <label>Customer reference
                <input value={inputs.customerReference??''} onChange={event=>changeInputs({...inputs,customerReference:event.target.value})}/>
              </label>
              <label>EPDM valley abutment
                <select value={inputs.valleySurface} onChange={event=>changeInputs({...inputs,valleySurface:event.target.value})}>
                  {Object.entries(valleySurfaces).map(([key,label])=><option key={key} value={key}>{label}</option>)}
                </select>
              </label>
            </div>
            <button type="button" onClick={()=>changeInputs({...inputs,...reference,valleySurface:'wall',trialDays:referenceTeamDays})}>Restore reference roof</button>
          </section>
          {geometry.valid?<section className="hbv-panel" aria-labelledby="hbv-plan">
            <h2 id="hbv-plan">Plan preview</h2>
            <label><input type="checkbox" checked={showMembers} onChange={event=>setShowMembers(event.target.checked)}/> Show rafters</label>
            <RoofPlan geometry={geometry} showMembers={showMembers}/>
            <p><strong>Ridge</strong> {mm(geometry.ridgeLengthMM)} mm long · {mm(geometry.ridge[0].y)} mm from rear · {mm(geometry.riseMM)} mm rise above internal eaves</p>
            <p><strong>Front</strong> {mm(geometry.frontMM)} mm centre · {mm(geometry.diagonalMM)} mm each chamfer · 135° corners</p>
            <p><strong>Rear valley plate</strong> {mm(geometry.plateThicknessMM)} mm within the internal projection</p>
            <RafterSetout geometry={geometry}/>
            <WorkshopExamples geometry={geometry}/>
          </section>:<p role="status">{geometry.error}</p>}
        </>}
      </>}
    </main>}
    <style>{`
      .hbv-workflow{max-width:1100px;margin:0 auto;padding:16px;font:14px Inter,system-ui,Arial;color:#111827}
      .hbv-workflow h1{font-size:24px;margin:8px 0 12px}
      .hbv-workflow h2{font-size:18px;margin:0 0 10px}
      .hbv-panel{border:1px solid #d1d5db;border-radius:8px;padding:14px;margin:0 0 14px}
      .hbv-fields{display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:10px;margin-bottom:12px}
      .hbv-fields input,.hbv-fields select{display:block;width:100%;box-sizing:border-box;margin-top:4px;padding:7px;border:1px solid #aeb7c3;border-radius:5px;background:white;font:inherit}
      .hbv-tiling-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,285px),1fr));gap:12px;margin:14px 0}
      .hbv-tiling-facet{margin:0;padding:10px;border:1px solid #d1d5db;border-radius:8px;break-inside:avoid}
      .hbv-tiling-facet svg{display:block;width:100%;height:auto}
      .hbv-summary-section{margin:16px 0}
      .hbv-table{overflow:auto}
      .hbv-table table{width:100%;border-collapse:collapse}
      .hbv-table th,.hbv-table td{border:1px solid #d1d5db;padding:5px 7px;text-align:left}
      .hbv-table th{background:#f3f4f6}
      @media print{body:has(.hbv-workflow,.hbv-draft-book) .nav-strip{display:none!important}.hbv-table{overflow:visible}.hbv-table tr{break-inside:avoid}}
    `}</style>
  </>;
}
