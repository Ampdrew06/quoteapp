import React,{useState,useRef} from 'react';
import ManufactureBookFront from './ManufactureBookFront';
import {readActiveDesignRecord,rememberActiveDesignRecord,draftDesignIdentity} from '../lib/activeDesignRecord';
import {getQuoteById,updateQuote} from '../lib/quotes';

function bookDetails(record,postcode,draftKey){
 if(!record){
  try{
   const draft=JSON.parse(localStorage.getItem(draftKey)||'null');
   if(draft?.draftId===draftDesignIdentity())return draft.details;
  }catch{}
 }
 const address=record?.delivery_address_json;
 return {job_number:record?.job_number??'',requested_delivery_date:record?.requested_delivery_date??'',
  order_notes:record?.order_notes??'',delivery_address_json:{deliveryAddress:postcode||'',...address}};
}

export default function PShapeManufactureBookFront({spec,record,postcode,family,draftKey}){
 const [initial,setInitial]=useState(()=>bookDetails(record,postcode,draftKey));
 const [details,setDetails]=useState(initial);
 const [message,setMessage]=useState('');
 const [busy,setBusy]=useState(false);
 const saving=useRef(false);
 const save=async()=>{
  if(saving.current)return;
  saving.current=true;
  setBusy(true);
  try{
   if(record){
    const current=await getQuoteById(record.id);
    if(!current||readActiveDesignRecord(family)?.id!==record.id)throw new Error('Reopen the saved quote before updating book details.');
    const patch=Object.fromEntries(['job_number','requested_delivery_date','order_notes'].filter(key=>details[key]!==initial[key])
     .map(key=>[key,details[key]]));
    const addressChanges=Object.fromEntries(Object.entries(details.delivery_address_json).filter(([key,value])=>value!==initial.delivery_address_json[key]));
    if(Object.keys(addressChanges).length)patch.delivery_address_json={...current.delivery_address_json,...addressChanges};
    if(!Object.keys(patch).length){setMessage('Book details are up to date.');return;}
    const updated=await updateQuote(record.id,patch);
    if(!updated?.id)throw new Error('Book details could not be saved.');
    rememberActiveDesignRecord({...current,...patch,...updated});
    setInitial(details);
    setMessage('Book details saved to the quote.');
   }else{
    localStorage.setItem(draftKey,JSON.stringify({draftId:draftDesignIdentity(),details}));
    setMessage('Draft book details saved.');
   }
  }catch(error){setMessage(error.message||'Book details could not be saved.');}
  finally{saving.current=false;setBusy(false);}
 };
 return <div className="p-manufacture-front"><ManufactureBookFront roof={spec} job={record} details={details}
  onChange={setDetails} onSave={save} message={message} saving={busy}/></div>;
}
