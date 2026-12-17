import React from 'react';
import NavTabs from '../../components/NavTabs';
export default function VictorianNavigation({five=false}={}){
 return <NavTabs family={five?'victorian-five':'victorian'}/>;
}
