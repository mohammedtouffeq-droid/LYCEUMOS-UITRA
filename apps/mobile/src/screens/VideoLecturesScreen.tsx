import React, { useEffect, useState } from 'react';
import { View, Text, Pressable, ScrollView, Image, StyleSheet, Linking } from 'react-native';
import { api } from '../lib/api';

export default function VideoLecturesScreen({ go }: { go?: (x: string) => void }) {
  const [languages, setLanguages] = useState<any[]>([]);
  const [selectedLang, setSelectedLang] = useState<string>('Hindi');
  const [lectures, setLectures] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    api('/api/video-lectures/languages')
      .then((data: any) => {
        if (data && data.languages) setLanguages(data.languages);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    api(`/api/video-lectures?language=${encodeURIComponent(selectedLang)}&limit=20`)
      .then((data: any) => {
        if (data && data.items) setLectures(data.items);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [selectedLang]);

  return (
    <ScrollView style={s.bg} contentContainerStyle={s.pad}>
      <Text style={s.kicker}>GLOBAL VIDEO LECTURES</Text>
      <Text style={s.h1}>Verified Educational Lectures</Text>
      <Text style={s.sub}>
        Thousands of curated YouTube lectures from verified educators. Original titles & creator attribution preserved.
      </Text>

      {/* Language Pills */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.langScroll}>
        {languages.map((l: any) => {
          const active = selectedLang === l.language;
          return (
            <Pressable
              key={l.language}
              style={[s.langPill, active && s.langPillActive]}
              onPress={() => setSelectedLang(l.language)}
            >
              <Text style={[s.langText, active && s.langTextActive]}>
                {l.language} ({l.count})
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Lecture List */}
      <Text style={s.h2}>Lectures in {selectedLang}</Text>
      {loading ? (
        <Text style={s.muted}>Loading verified lectures...</Text>
      ) : lectures.length === 0 ? (
        <Text style={s.muted}>No lectures found for this language.</Text>
      ) : (
        lectures.map((lec: any) => (
          <View style={s.card} key={lec.id}>
            <Image
              source={{ uri: lec.thumbnail_url || `https://i.ytimg.com/vi/${lec.youtube_video_id}/hqdefault.jpg` }}
              style={s.thumb}
            />
            <View style={s.cardBody}>
              <View style={s.row}>
                <Text style={s.channel}>{lec.channel_name || 'Verified Creator'}</Text>
                {lec.duration_formatted && <Text style={s.dur}>{lec.duration_formatted}</Text>}
              </View>
              <Text style={s.title} numberOfLines={2}>
                {lec.original_title}
              </Text>
              <Text style={s.meta}>
                {lec.subject} • {lec.chapter} {lec.grade ? `• Class ${lec.grade}` : ''}
              </Text>
              <Pressable
                style={s.btn}
                onPress={() => Linking.openURL(lec.youtube_url)}
              >
                <Text style={s.btnText}>▶ Watch on YouTube</Text>
              </Pressable>
            </View>
          </View>
        ))
      )}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  bg: { flex: 1, backgroundColor: '#0f172a' },
  pad: { padding: 18, paddingBottom: 40 },
  kicker: { fontSize: 11, fontWeight: '900', color: '#38bdf8', letterSpacing: 1 },
  h1: { fontSize: 24, fontWeight: '900', color: '#f8fafc', marginVertical: 6 },
  sub: { fontSize: 13, color: '#94a3b8', marginBottom: 16 },
  langScroll: { flexDirection: 'row', marginBottom: 20 },
  langPill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: '#1e293b',
    marginRight: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  langPillActive: { backgroundColor: '#2563eb', borderColor: '#3b82f6' },
  langText: { color: '#94a3b8', fontSize: 13, fontWeight: '600' },
  langTextActive: { color: '#fff' },
  h2: { fontSize: 18, fontWeight: '800', color: '#f8fafc', marginBottom: 12 },
  card: {
    backgroundColor: '#1e293b',
    borderRadius: 14,
    overflow: 'hidden',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  thumb: { width: '100%', height: 180, backgroundColor: '#000' },
  cardBody: { padding: 14 },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  channel: { fontSize: 12, fontWeight: '700', color: '#38bdf8' },
  dur: { fontSize: 11, color: '#94a3b8', fontWeight: '600' },
  title: { fontSize: 15, fontWeight: '700', color: '#f8fafc', lineHeight: 20, marginBottom: 8 },
  meta: { fontSize: 12, color: '#94a3b8', marginBottom: 12 },
  btn: {
    backgroundColor: '#2563eb',
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  btnText: { color: '#fff', fontSize: 13, fontWeight: '700' },
  muted: { color: '#64748b', fontSize: 14, marginVertical: 20, textAlign: 'center' },
});
