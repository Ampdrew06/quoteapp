const fs=require('node:fs');
const path=require('node:path');

const homePath=path.join(__dirname,'src/pages/QuoteWizard.js');
const importLine="import {HippedBackVictorianHomeCard} from './hipped-back-victorian/HippedBackVictorianPreview';";
const oldLink='<Link to="/quote/hipped-back-victorian">Hipped Back Victorian (Preview)</Link>';
const oldCard='{isAdminUser()&&<HippedBackVictorianHomeCard/>}';
const callback=/(\.map\(\s*(\w+)\s*=>\s*)(<button\b(?=[^>]*\bkey=\{\2\.id\}))/;
const insertStyle="roofStyles.flatMap(roof=>isAdminUser()&&roof.id==='double-edwardian'?[roof,{id:'hipped-back-victorian'}]:[roof])";

try {
  const home=fs.readFileSync(homePath,'utf8');
  if(home.includes(insertStyle)){
    console.log('Hipped Back Victorian is already next to Double Hipped Edwardian.');
  }else{
    const gallery=home.match(/<div[^>]*\baria-label="Roof shapes"[^>]*>/);
    if(!gallery||!home.includes('isAdminUser'))throw new Error('Could not find the Home roof gallery.');
    const start=gallery.index+gallery[0].length;
    const tail=home.slice(start);
    const mapStart=/^(\s*)(?:\{isAdminUser\(\)&&<HippedBackVictorianHomeCard\/>\})?(\s*)\{roofStyles(?=\.)/;
    if(!mapStart.test(tail)||!callback.test(tail)){
      throw new Error('Could not locate the roof cards. Home was left unchanged.');
    }
    const updated=tail.replace(mapStart,(_match,first,second)=>first+second+'{'+insertStyle)
      .replace(callback,(_match,prefix,roof,button)=>
        prefix+`${roof}.id==='hipped-back-victorian'?<HippedBackVictorianHomeCard key={${roof}.id}/>:`+button);
    let next=(home.slice(0,start)+updated)
      .replace('{isAdminUser()&&'+oldLink+'}','')
      .replace('{admin&&'+oldLink+'}','')
      .replace(oldLink,'')
      .replace(oldCard,'');
    if(!next.includes(importLine))next=importLine+'\n'+next;
    fs.writeFileSync(homePath,next);
    console.log('Hipped Back Victorian is now beside Double Hipped Edwardian.');
  }
} catch(error){
  console.error(error.message);
  process.exitCode=1;
}
