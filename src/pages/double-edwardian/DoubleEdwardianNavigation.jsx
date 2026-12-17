import React from 'react';
import NavTabs from '../../components/NavTabs';
import {isAdminUser} from '../../lib/userRole';

export default function DoubleEdwardianNavigation({showScope=true}={}){
 return <>
  <NavTabs family="double-edwardian"/>
  {isAdminUser()&&showScope&&<p className="double-edwardian-scope app-page-content"><strong>Provisional roof package:</strong> valley material allowances are included as selected; fitting and manufacture cutting details remain pending.</p>}
 </>;
}
