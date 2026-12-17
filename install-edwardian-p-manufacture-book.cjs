const fs=require('node:fs');
const path=require('node:path');
const file=path.join(__dirname,'src/app/routes.js');
const routes=[
 ['/quote/edwardian-p/plan-manufacture','manufacture'],
 ['/quote/edwardian-p/idiot-list','checklist'],
];
try{
 const source=fs.readFileSync(file,'utf8');
 const missing=routes.filter(([url])=>!source.includes(url));
 if(missing.length){
  const route=/^([ \t]*)<Route\s+path=["']\/quote\/edwardian-p["'][^\n]*$/m;
  if(!route.test(source))throw new Error('The Edwardian P-Shape design route could not be found.');
  fs.writeFileSync(file,source.replace(route,(line,indent)=>line+
   missing.map(([url,view])=>'\n'+indent+'<Route path="'+url+'" element={<EdwardianPShapeDesign '+view+' />} />').join('')));
 }
 console.log('Edwardian P-Shape Manufacture Book route is ready.');
}catch(error){
 console.error(error.message);
 process.exitCode=1;
}
