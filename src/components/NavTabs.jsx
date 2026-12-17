import React from 'react';
import {NavLink,useLocation} from 'react-router-dom';
import {isAdminUser,isTradeUser} from '../lib/userRole';
import {readRoofNavigation,roofFamilyFromPath,useRememberRoofNavigation} from '../lib/roofNavigation';
import './AppPageLayout.css';
import './UnifiedRoofNavigation.css';

const sharedPaths=['/quotes','/jobs','/schedule','/customers','/materials','/my-quotes','/tiles-laths','/idiot-list','/summary'];
const universalTabs=[['/schedule','Schedule'],['/customers','Customers'],['/materials','Materials']];
const className=({isActive})=>'nav-tab'+(isActive?' nav-tab-active':'');

export function roofTabs(family,{admin,trade}){
 const base='/quote/'+family;
 const lean=family==='lean-to';
 const tabs=[['/quote','Home'],[base,'Design/Options']];
 if(family==='gable')tabs.push([base+'/a-frame','A-Frame']);
 if(!admin)return trade?[...tabs,['/my-quotes','My Quotes']]:tabs;
 return [...tabs,
  [base+'/plan-manufacture','Manufacture Book'],
  [base+'/technical','Technical'],
  [lean?'/tiles-laths?mode=auto':base+'/tiles-laths','Tiles/Laths'],
  [lean?'/idiot-list':base+'/idiot-list','Idiot List'],
  [lean?'/summary':base+'/summary','Summary'],
  [base+'/quotation','Quotation'],
  ['/quotes','Quotes'],['/jobs','Jobs'],
 ];
}

export default function NavTabs({family:explicitFamily,onPrint,printDisabled=false}={}){
 const {pathname}=useLocation();
 const routeFamily=explicitFamily??roofFamilyFromPath(pathname);
 useRememberRoofNavigation(routeFamily);
 const shared=sharedPaths.some(path=>pathname===path||pathname.startsWith(path+'/'));
 const leanTool=['/tiles-laths','/idiot-list','/summary'].includes(pathname);
 const family=routeFamily??(shared&&!leanTool?readRoofNavigation():'lean-to');
 const admin=isAdminUser();
 const tabs=roofTabs(family,{admin,trade:isTradeUser()});
 return <nav className="unified-roof-nav nav-strip print:hidden" aria-label="Roof navigation">
  <div className="nav-inner">
   <div className="nav-tabs-left">
    {tabs.map(([to,label])=>
     <NavLink key={label} to={to} end className={label==='Quotation'&&pathname===`/quote/${family}/order-form`?'nav-tab nav-tab-active':className}>{label}</NavLink>)}
   </div>
   {admin&&<div className="nav-tabs-right">
    <button type="button" className="nav-tab nav-tab-ghost" disabled={printDisabled} onClick={onPrint??(()=>window.print())}>Print</button>
    {universalTabs.map(([to,label])=><NavLink key={label} to={to} end className={className}>{label}</NavLink>)}
   </div>}
  </div>
 </nav>;
}
