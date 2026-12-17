import {restoreVictorianPShapeDraft} from '../victorian-p/victorianPShapeQuoteRecord';
import {designFamily} from '../../lib/activeDesignRecord';

export function openEdwardianPShape(record,navigate){
 const family=designFamily(record);
 if(family==='victorian-p'){
  restoreVictorianPShapeDraft(record,sessionStorage);
  navigate('/quote/victorian-p');
  return true;
 }
 if(family!=='edwardian-p')return false;
 sessionStorage.removeItem('edwardianPShapeBetaDraft');
 sessionStorage.removeItem('edwardianPShapeItemisedEstimateDraft');
 navigate('/quote/edwardian-p');
 return true;
}
