import React, { useEffect, useState } from 'react';
import { ActivityIndicator, View, Text, ScrollView, Pressable, StyleSheet } from 'react-native';
import { api } from '../lib/api';

type Summary = { id: string; name: string; country: string; subjects: number; content_units: number };
type Pack = { name: string; subjects: { id: string; name: string; units: { name: string; topics: string[] }[] }[] };

export default function CurriculumScreen() {
  const [packs, setPacks] = useState<Summary[]>([]);
  const [id, setId] = useState('');
  const [detail, setDetail] = useState<Pack | null>(null);
  const [pending, setPending] = useState(true);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setPending(true);
    setError('');
    setDetail(null);
    const url = '/api/curriculum/packs' + (id ? '/' + encodeURIComponent(id) : '');
    api(url).then(data => {
      if (cancelled) return;
      if (id) {
        if (!Array.isArray(data?.subjects) || !data.subjects.every((s: any) =>
          Array.isArray(s?.units) && s.units.every((u: any) => Array.isArray(u?.topics))
        )) throw new Error('Invalid curriculum pack');
        setDetail(data);
      } else {
        const summaries = Array.isArray(data) ? data : data?.packs;
        if (!Array.isArray(summaries)) throw new Error('Invalid catalog');
        setPacks(summaries);
      }
    }).catch(() => {
      if (!cancelled) setError('Could not load the curriculum. Check your connection and try again.');
    }).finally(() => { if (!cancelled) setPending(false); });
    return () => { cancelled = true; };
  }, [id, retry]);

  return <ScrollView style={s.bg} contentContainerStyle={s.pad}>
    <Text style={s.h1}>Curriculum</Text>
    {!!id && <Pressable onPress={() => setId('')}><Text style={s.link}>← All packs</Text></Pressable>}
    {pending ? <ActivityIndicator accessibilityLabel="Loading curriculum" /> : error ? (
      <View><Text>{error}</Text><Pressable onPress={() => setRetry(n => n + 1)}><Text style={s.link}>Retry</Text></Pressable></View>
    ) : !id ? (
      packs.length ? packs.map(p => <Pressable style={s.item} key={p.id} onPress={() => setId(p.id)}>
        <Text style={s.bold}>{p.name}</Text>
        <Text style={s.muted}>{p.country} · {p.subjects} subjects · {p.content_units} units</Text>
      </Pressable>) : <Text>No curriculum packs yet.</Text>
    ) : detail && <>
      <Text style={s.h2}>{detail.name}</Text>
      {detail.subjects.map(sub => <View style={s.block} key={sub.id}>
        <Text style={s.bold}>{sub.name}</Text>
        {sub.units.map(u => <View key={u.name} style={s.unit}>
          <Text style={s.bold}>{u.name}</Text>
          {u.topics.map(t => <Text style={s.muted} key={t}>• {t}</Text>)}
        </View>)}
      </View>)}
    </>}
  </ScrollView>;
}

const s=StyleSheet.create({bg:{flex:1,backgroundColor:'#f5f7fb'},pad:{padding:20,paddingBottom:40},h1:{fontSize:28,fontWeight:'900',marginBottom:15},h2:{fontSize:22,fontWeight:'900',marginVertical:15},item:{backgroundColor:'#fff',padding:16,borderRadius:14,marginBottom:9,borderWidth:1,borderColor:'#e2e7ef'},block:{backgroundColor:'#fff',padding:16,borderRadius:14,marginBottom:10},unit:{paddingTop:10,borderTopWidth:1,borderTopColor:'#edf0f4',marginTop:10},bold:{fontWeight:'800'},muted:{color:'#6d788b',marginTop:4},link:{color:'#5b4df7',fontWeight:'800'}});
