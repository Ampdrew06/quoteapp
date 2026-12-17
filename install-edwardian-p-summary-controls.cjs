const fs=require('node:fs');
const path=require('node:path');
const file=path.join(__dirname,'src/components/SummaryTemplate.jsx');
const marker='// Edwardian P-Shape Summary controls';
try{
 let source=fs.readFileSync(file,'utf8');
 if(!source.includes(marker)){
  const changes=[
   ['showWeightDetails=true,children})','showWeightDetails=true,deliveryFields,labourFields,children})'],
   ["{field('Markup (%)'", "{labourFields}{field('Markup (%)'"],
   ["<h3>Delivery</h3>{field('Hourly Rate (£)'","<h3>Delivery</h3>{deliveryFields}{field('Hourly Rate (£)'"],
   ['<div className="sfo-delivery"><b>Delivery:', '{(!deliveryFields||delivery.oneWayMiles!=null)&&<div className="sfo-delivery"><b>Delivery:'],
   ['before VAT.</div></div></div></section>', 'before VAT.</div></div>}</div></section>'],
  ];
  for(const [before,after] of changes){
   if(!source.includes(before))throw new Error('Install the previous Edwardian P-Shape Summary Layout update before adding the controls.');
   source=source.replace(before,after);
  }
  fs.writeFileSync(file,marker+'\n'+source);
 }
 console.log('Edwardian P-Shape Summary controls are ready.');
}catch(error){
 console.error(error.message);
 process.exitCode=1;
}
