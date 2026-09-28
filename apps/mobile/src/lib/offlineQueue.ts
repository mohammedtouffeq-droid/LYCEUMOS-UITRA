import * as SecureStore from "expo-secure-store";
const KEY="lyceum_mobile_offline_ops_v23";
export type OfflineOperation={op_id:string;entity:string;entity_id:string;field:string;value:any;logical_clock:number;created_at:number};
async function read():Promise<OfflineOperation[]>{const raw=await SecureStore.getItemAsync(KEY);try{return raw?JSON.parse(raw):[];}catch{return [];}}
async function write(items:OfflineOperation[]){await SecureStore.setItemAsync(KEY,JSON.stringify(items.slice(-200)));}
export async function queueOfflineOperation(op:OfflineOperation){const items=await read();if(!items.some(x=>x.op_id===op.op_id)){items.push(op);await write(items);}}
export async function pendingOfflineOperations(){return read();}
export async function clearOfflineOperations(opIds:string[]){const ids=new Set(opIds);await write((await read()).filter(x=>!ids.has(x.op_id)));}
