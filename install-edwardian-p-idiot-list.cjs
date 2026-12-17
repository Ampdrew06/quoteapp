const fs=require('node:fs');
const path=require('node:path');
const file=path.join(__dirname,'src/app/routes.js');
const target='/quote/edwardian-p/idiot-list';
try{
 const source=fs.readFileSync(file,'utf8');
 if(!source.includes(target)){
  const route=/^([ \t]*)<Route\s+path=["']\/quote\/edwardian-p["'][^\n]*$/m;
  if(!route.test(source))throw new Error('The Edwardian P-Shape design route could not be found.');
  fs.writeFileSync(file,source.replace(route,(line,indent)=>line+'\n'+indent+
   '<Route path="'+target+'" element={<EdwardianPShapeDesign checklist />} />'));
 }
 console.log('Edwardian P-Shape Idiot List route is ready.');
}catch(error){
 console.error(error.message);
 process.exitCode=1;
}
