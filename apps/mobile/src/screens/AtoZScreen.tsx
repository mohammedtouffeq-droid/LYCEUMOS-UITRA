import React,{useEffect,useState} from 'react';
import {ScrollView,View,Text,Pressable,StyleSheet} from 'react-native';
import {api} from '../lib/api';

type Mountain={id:number;title:string;slug:string;features?:string[];route:string};
export default function AtoZScreen(){
 const [mountains,setMountains]=useState<Mountain[]>([]); const [audit,setAudit]=useState<any>(null); const [busy,setBusy]=useState(false);
 async function load(){setBusy(true);try{const [m,a]=await Promise.all([api<any>('/api/completion/manifest'),api<any>('/api/product/audit/flows')]);setMountains(m.mountains);setAudit(a)}finally{setBusy(false)}}
 useEffect(()=>{load()},[]);
 return <ScrollView style={s.bg} contentContainerStyle={s.pad}>
  <Text style={s.h1}>Lyceum A → Z</Text>
  <Text style={s.muted}>18 connected learning mountains backed by the same API and offline-sync contract.</Text>
  <View style={s.audit}><Text style={s.title}>{audit?.status==='pass'?'✓ All flow contracts registered':'Checking flow registry…'}</Text><Text style={s.muted}>{audit?`${audit.registered_contracts}/${audit.total_contracts} flow contracts`:''}</Text></View>
  {mountains.map(m=><View key={m.id} style={s.card}><View style={s.row}><Text style={s.num}>{String(m.id).padStart(2,'0')}</Text><View style={{flex:1}}><Text style={s.title}>{m.title}</Text><Text style={s.muted}>{m.features?.length||0} mapped capabilities</Text></View></View></View>)}
  <Pressable style={s.btn} onPress={load} disabled={busy}><Text style={s.btnText}>{busy?'Verifying…':'Re-run verification'}</Text></Pressable>
 </ScrollView>
}
const s=StyleSheet.create({bg:{flex:1,backgroundColor:'#f5f7fb'},pad:{padding:20},h1:{fontSize:28,fontWeight:'900',marginBottom:6},muted:{color:'#6d788b',lineHeight:20},audit:{backgroundColor:'#fff',padding:16,borderRadius:14,marginVertical:14},card:{backgroundColor:'#fff',padding:15,borderRadius:14,marginVertical:6},row:{flexDirection:'row',alignItems:'center',gap:12},num:{fontSize:18,fontWeight:'900',width:36},title:{fontWeight:'900',fontSize:17},btn:{backgroundColor:'#5b4df7',padding:14,borderRadius:11,marginTop:12},btnText:{color:'#fff',fontWeight:'900',textAlign:'center'}});
