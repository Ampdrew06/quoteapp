import React from 'react';
import {EdwardianRingBeamCutPages,EdwardianTrussCutPage} from '../../components/EdwardianVisualCutPages';
import {WorkshopShape} from '../../components/ManufacturingGableTrussPage';
import TrussAssembly from '../../components/ManufacturingTrussAssembly';
import {buildDoubleEdwardianBookDrawings} from '../../lib/Manufacturing/doubleEdwardianBookDrawings';

const mm=n=>Number(n).toFixed(2).replace(/\.?0+$/,'');
const working='Working dimensions · check on the next roof.';

function ValleyMemberDetail({member}){
 const upper=member.kind==='Hip'||member.kind==='Jack rafter'?'Square upper cut':
  member.kind==='Boss rafter'?'Boss connection':'Truss apex';
 return <svg viewBox="0 0 360 112" role="img" aria-label={`${member.id} valley measurement datum`}>
  <path d="M45 49L305 27M45 49V77M305 27V55M45 77L305 55" fill="none" stroke="#111827" strokeWidth="2"/>
  <path d="M32 43L32 83M35 34L302 12" stroke="#64748b" strokeDasharray="4 3" fill="none"/>
  <circle cx="45" cy="49" r="3" fill="#111827"/><circle cx="305" cy="27" r="3" fill="#111827"/>
  <text x="180" y="56" textAnchor="middle" fontSize="14" fontWeight="bold">{Number.isFinite(member.reviewLengthMM)?mm(member.reviewLengthMM)+' mm':'Length pending'}</text>
  <text x="32" y="104" fontSize="11">{member.lowerEnd}</text>
  <text x="327" y="90" textAnchor="end" fontSize="11">{upper}</text>
 </svg>;
}

function MemberCard({rows}){
 const member=rows[0],profile=member.profile;
 return <article className="de-member-card">
  <h3>{rows.map(row=>row.id).join(' / ')} · {member.kind} · ×{rows.length}</h3>
  {profile?<WorkshopShape points={profile.points} title={`${member.id} working profile`}
   showAngles={false} cutPitch={profile.topAngle} footPitch={profile.pitchDeg} compact/>:
   <ValleyMemberDetail member={member}/>}
  <p><strong>{Number.isFinite(member.reviewLengthMM)?mm(member.reviewLengthMM)+' mm':'Length pending'}</strong>
   {' · '}{member.lowerEnd}{' · '}{member.basis}</p>
  {profile?<p>Connection left · eaves right · HFC {mm(profile.hfc)} mm · VFC {mm(profile.vfc)} mm.</p>:
   <p>Measurement datum sketch. {member.rearSupport?'See valley seating details.':'Confirm the connection and cut profile.'}</p>}
 </article>;
}

function ValleyTrussAssembly({assembly,truss,geometry}){
 const span=truss.widthMM,scale=740/span,rise=Math.tan(geometry.pitchDeg*Math.PI/180)*span/2*scale;
 const y=Math.min(355,65+rise);
 return <svg viewBox={`0 0 1000 ${y+60}`} role="img" aria-label="Working assembly with a valley-side truss leg">
  <path d={`M130 ${y} L500 65 L870 ${y}`} fill="none" stroke="#111827" strokeWidth="12"/>
  <rect x="117" y={y+7} width="50" height="11" fill="#fde68a" stroke="#334155"/>
  <rect x="833" y={y+7} width="50" height="11" fill="#cbd5e1" stroke="#334155"/>
  <text x="500" y="32" textAnchor="middle" fontSize="23">{assembly.id} · {assembly.members.map(member=>member.id).join(' / ')}</text>
  <text x="142" y={y+43} textAnchor="middle" fontSize="17">Valley plate</text>
  <text x="858" y={y+43} textAnchor="middle" fontSize="17">Open eaves</text>
  <text x="500" y={y+43} textAnchor="middle" fontSize="18">Assembly datum sketch · {mm(span)} mm internal span</text>
 </svg>;
}

export default function DoubleEdwardianBookDrawings({audits}){
 const schedule=buildDoubleEdwardianBookDrawings(audits);
 const groups=new Map();
 for(const member of schedule.members){
  // Keep opposite valley hips individually identifiable at the plate long point.
  const key=JSON.stringify([member.kind,member.lowerEnd,member.reviewLengthMM?.toFixed(2),member.profile?.hfc,
   member.kind==='Hip'&&member.rearSupport?member.id:null]);
  if(!groups.has(key))groups.set(key,[]);
  groups.get(key).push(member);
 }
 const cards=[...groups.values()],pages=[];
 for(let index=0;index<cards.length;index+=6)pages.push(cards.slice(index,index+6));
 const trusses=schedule.trusses,count=trusses.length,truss=schedule.truss;
 const valleyAssembly=trusses.find(row=>row.members.some(member=>member.rearSupport));
 const trussNote=`${working} ${trusses.map(row=>`${row.id} (${row.members.map(member=>member.id).join(' / ')})`).join(' · ')}`;
 return <>
  {count>0&&<EdwardianTrussCutPage
   schedule={{...schedule,counts:{trusses:count,chevrons:count*2,gussets:count*2,closures:count}}}
   note={trussNote}
   assembly={valleyAssembly?<ValleyTrussAssembly assembly={valleyAssembly} truss={truss} geometry={schedule.geometry}/>:
    <TrussAssembly truss={truss} count={count} styleName="Double Hipped Edwardian"/>}
   memberDetail={valleyAssembly?valleyAssembly.members.map(member=><div className="ev-card" key={member.id}>
    <h3>{member.id} · {member.lowerEnd}</h3>
    {member.rearSupport?<ValleyMemberDetail member={member}/>:<WorkshopShape points={truss.members[0].points}
     title={member.id+' open-eaves truss leg'} showAngles={false} cutPitch={schedule.geometry.pitchDeg}/>}
   </div>):undefined}
  />}
  {pages.map((rows,index)=><section className="em-page de-member-page" key={index}>
   <h2>Hips &amp; Rafters{index>0?' — continued':''}</h2>
   <p>{working}</p>
   {index===0&&count===0&&<p>Point apex: crossing assembly details await the next workshop check.</p>}
   <div className="de-member-grid">{rows.map(group=><MemberCard key={group[0].id} rows={group}/>)}</div>
  </section>)}
  <EdwardianRingBeamCutPages beams={schedule.ringBeams} note={working}/>
  <style>{`
   .de-book .em-page{box-sizing:border-box;width:min(100%,194mm);min-height:275mm;margin:18px auto;padding:4mm;border:1px solid #cbd5e1;font-family:Arial,sans-serif}
   .de-book .em-page h2{font-size:16px;margin:0 0 6px}.de-book .em-page p{font-size:11px;margin:4px 0;line-height:1.3}
   .de-book .em-page svg{display:block;width:100%}
   .de-member-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;align-items:start}
   .de-member-card{border:1px solid #cbd5e1;border-radius:6px;padding:8px;min-width:0;break-inside:avoid}
   .de-member-card h3{font-size:12px;margin:0 0 4px}.de-member-card svg{height:40mm}
   @media print{.de-book .em-page{width:100%;margin:0;border:0;break-after:page}.de-member-page{break-inside:avoid}}
  `}</style>
 </>;
}
