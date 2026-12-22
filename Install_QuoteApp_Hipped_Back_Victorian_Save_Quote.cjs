const fs=require('node:fs');
const path=require('node:path');

const file=path.join(__dirname,'src/pages/Quotes.jsx');
const openAnchor='activateDesignRecord(item);';
const jobGuard=/r\.status\s*!==\s*["']converted_to_job["']\s*&&\s*\(/;
const style="(item.inputs_json?.roofStyle||item.roof_style)==='hipped-back-victorian'";
try{
  const source=fs.readFileSync(file,'utf8');
  const oldDraft='savedTrial:{number:item.quote_number,pricing:item.pricing_json}';
  const trackedDraft='quoteId:item.id,quoteNumber:item.quote_number,savedTrial:{id:item.id,number:item.quote_number,pricing:item.pricing_json}';
  if(source.includes(style)&&source.includes(oldDraft)){
    fs.writeFileSync(file,source.replace(oldDraft,trackedDraft));
  }else if(!source.includes(style)){
    if(source.split(openAnchor).length!==2||!jobGuard.test(source)){
      throw new Error('Could not locate the quote opening and conversion controls. Quotes was left unchanged.');
    }
    const next=source.replace(openAnchor,`${openAnchor}
    if(${style}){
      const draft={...item.inputs_json,customerName:item.customer_name,previewReady:true,
        ${trackedDraft}};
      localStorage.setItem('hippedBackVictorianGeometryDraft',JSON.stringify(draft));
      nav('/quote/hipped-back-victorian?view=summary');
      return;
    }`).replace(jobGuard,`(r.inputs_json?.roofStyle||r.roof_style)!=='hipped-back-victorian' && $&`);
    fs.writeFileSync(file,next);
  }
  console.log('Hipped Back Victorian trial quotes can now reopen from Saved Quotes.');
}catch(error){
  console.error(error.message);
  process.exitCode=1;
}
