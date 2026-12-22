import React,{useState} from 'react';

export default function VictorianFrontWidthReview({widthMM,reviewed,onAccept,onApply,collapseOnReview=false,standardAngle=135,assumed=false}){
  const [draft,setDraft]=useState('');
  const [error,setError]=useState('');
  const [editing,setEditing]=useState(false);
  const apply=()=>{
    const width=Number(draft);
    if(!Number.isFinite(width)||width<=0){setError('Enter a positive front facet width in millimetres.');return;}
    const message=onApply(width);
    setError(message??'');
    if(!message){setDraft('');setEditing(false);}
  };
  if(collapseOnReview&&reviewed&&!editing)return <div style={{marginBottom:12}}><button type="button"
    style={{margin:'0 0 12px',padding:'6px 10px',background:'#fff',border:'1px solid #cbd5e1',borderRadius:6}}
    onClick={()=>setEditing(true)}>Edit front facet width · {Number(widthMM.toFixed(1)).toLocaleString('en-GB')} mm</button>
    {assumed&&<p role="status">Assumed {standardAngle}° corners. Check against survey or contact the office for assistance.</p>}
  </div>;
  return <section aria-label="Front facet width" style={{border:'1px solid #cbd5e1',borderRadius:8,padding:12,margin:'12px 0'}}>
    <p role={reviewed?undefined:'status'} style={{margin:'0 0 8px'}}>
      <strong>Internal front facet width · {Number(widthMM.toFixed(1)).toLocaleString('en-GB')} mm</strong>
      {' '}{reviewed?'· Confirmed':'· Check against the survey. You can continue with this width or enter a measured width.'}
    </p>
    <p>Applying a measured width assumes {standardAngle}° corners. Check the resulting facet lengths against your survey or contact the office for assistance.</p>
    <div style={{display:'flex',gap:8,flexWrap:'wrap',alignItems:'end'}}>
      <button type="button" onClick={()=>{onAccept();setError('');setDraft('');setEditing(false);}}>Accept width</button>
      <label>Measured front width (mm)<br/>
        <input type="number" min="0" step="any" value={draft} onChange={event=>setDraft(event.target.value)}/>
      </label>
      <button type="button" onClick={apply}>Apply width</button>
    </div>
    {error&&<p role="alert">{error}</p>}
  </section>;
}
