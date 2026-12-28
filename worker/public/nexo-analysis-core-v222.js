import {analyze221} from './nexo-analysis-core-v221.js?v=222';
import {jointObserver222} from './nexo-analysis-white-v222.js?v=222';
export function analyze222(days,gaps=[]){
 const r=analyze221(days,gaps,{observe:jointObserver222,colorTargets:[0,1,2],strict:true});
 if(!r)return null;
 return {...r,version:222,baseVersion:221};
}
