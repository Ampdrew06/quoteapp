import React,{useId} from 'react';

const mm=value=>Math.round(value).toLocaleString('en-GB');

export default function ExternalTilingFacetDrawing({facet,result}){
  const clipId=useId();
  const outline=facet.outline;
  const left=Math.min(...outline.map(point=>point.xMM));
  const right=Math.max(...outline.map(point=>point.xMM));
  const width=right-left;
  const scale=Math.min(310/width,145/facet.heightMM);
  const x=value=>185+(value-(left+right)/2)*scale;
  const y=value=>169-value*scale;
  const points=outline.map(point=>[x(point.xMM),y(point.yMM)].join(',')).join(' ');
  const omittedEnd=result.courses[0]?.startYMM??facet.heightMM;
  const omittedStart=result.lathRows[0]?.yMM??0;
  return <figure className="hbv-tiling-facet">
    <figcaption><strong>{facet.label}</strong> · {facet.pitchDeg.toFixed(1)}°</figcaption>
    <svg viewBox="0 0 370 195" role="img" aria-label={facet.label+' developed external tiling facet'}>
      <defs><clipPath id={clipId}><polygon points={points}/></clipPath></defs>
      <polygon points={points} fill="#f1f5f9"/>
      <g clipPath={`url(#${clipId})`}>
        {result.courses.map((course,index)=><rect key={course.index}
          x={x(left)} y={y(course.endYMM)} width={width*scale}
          height={(course.endYMM-course.startYMM)*scale} fill={index%2?'#dbeafe':'#eff6ff'}/>)}
        {facet.omitLowestCourse&&omittedEnd>omittedStart&&<rect
          x={x(left)} y={y(omittedEnd)} width={width*scale}
          height={(omittedEnd-omittedStart)*scale} fill="#fde68a"/>}
        {result.lathRows.filter(row=>row.widthMM>0).map(row=><line key={row.index}
          x1={x(left)} x2={x(right)} y1={y(row.yMM)} y2={y(row.yMM)}
          stroke="#176b61" strokeDasharray="4 2"/>)}
      </g>
      <polygon points={points} fill="none" stroke="#243746" strokeWidth="1.4"/>
      {facet.topEdgeType==='ridge'&&<text x="185" y={y(facet.heightMM)-6} textAnchor="middle" fontSize="11">Ridge</text>}
      <text x="185" y="187" textAnchor="middle" fontSize="11">{facet.omitLowestCourse?'Rear valley':'Eaves'} · {mm(facet.baseWidthMM)} mm</text>
    </svg>
    <div>{mm(facet.heightMM)} mm on slope · {result.courses.length} field courses</div>
  </figure>;
}
