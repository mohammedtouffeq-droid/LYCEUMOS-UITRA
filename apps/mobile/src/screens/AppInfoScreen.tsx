import React, { useEffect, useState } from 'react';
import { View, Text, Pressable, ScrollView, Image, StyleSheet, TextInput, Alert } from 'react-native';
import { api } from '../lib/api';

interface ReviewItem {
  id: number;
  rating: number;
  category: string;
  feedback: string;
  reviewer_name: string;
  created_at: string;
}

const FAQS = [
  {
    id: 'f1',
    category: 'System Architect',
    q: 'Who designed and engineered Lyceum Global Learning OS?',
    a: 'Lyceum was conceptualized, designed, and engineered by Lead Software Developer & System Architect Md Ahmed. Ahmed architected every layer—from high-throughput backend pipelines and automated oEmbed verification to fluid cross-platform UI shells.'
  },
  {
    id: 'f2',
    category: 'Core Mission',
    q: 'What is the vision behind Lyceum?',
    a: 'Providing 100% free, premier academic education to every learner globally across 53 languages, with zero-hallucination real educational videos and offline resilience.'
  },
  {
    id: 'f3',
    category: 'Video Quality',
    q: 'How does the Video Lecture Library ensure working links?',
    a: 'Every course series is ingested directly from authentic YouTube playlists and verified with automated oEmbed sweeps. Over 1,900 verified lectures across 30 course series are currently active.'
  },
  {
    id: 'f4',
    category: 'Curriculum',
    q: 'Which grades and subjects are available?',
    a: 'CBSE Classes 6 to 12 across Mathematics, Science, and Social Studies, alongside Computer Science (Python, Java, C++, Web Development, and Algorithms).'
  }
];

export default function AppInfoScreen({ go }: { go?: (x: string) => void }) {
  const [openFaq, setOpenFaq] = useState<string | null>('f1');
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [totalReviews, setTotalReviews] = useState<number>(0);
  const [avgRating, setAvgRating] = useState<number>(5.0);

  const [rating, setRating] = useState<number>(5);
  const [feedback, setFeedback] = useState<string>('');
  const [name, setName] = useState<string>('');
  const [submittedMessage, setSubmittedMessage] = useState<string | null>(null);

  const loadReviews = () => {
    api('/api/app-info/reviews')
      .then((data: any) => {
        if (data && data.reviews) {
          setReviews(data.reviews);
          setTotalReviews(data.total_reviews || 0);
          setAvgRating(data.average_rating || 5.0);
        }
      })
      .catch(() => {});
  };

  useEffect(() => {
    loadReviews();
  }, []);

  const submitReview = () => {
    if (!feedback.trim()) {
      Alert.alert('Feedback Required', 'Please enter your feedback or problem report.');
      return;
    }

    api('/api/app-info/reviews', {
      method: 'POST',
      body: JSON.stringify({
        rating,
        category: 'Praise & Appreciation',
        feedback: feedback.trim(),
        reviewer_name: name.trim() || 'Mobile Learner'
      })
    })
      .then((data: any) => {
        const msg = data.message || `Thank you! Your rating of ${rating} stars has been recorded for Software Developer Md Ahmed.`;
        setSubmittedMessage(msg);
        setFeedback('');
        setName('');
        loadReviews();
        Alert.alert('Feedback Recorded', msg);
      })
      .catch(() => {
        Alert.alert('Notice', `Thank you! Your ${rating}-star feedback has been noted for Md Ahmed.`);
      });
  };

  return (
    <ScrollView style={s.bg} contentContainerStyle={s.pad}>
      <Text style={s.kicker}>SYSTEM ARCHITECTURE & CREATOR</Text>
      <Text style={s.h1}>App Info & Developer Tribute</Text>

      {/* Developer Profile Card */}
      <View style={s.devCard}>
        <View style={s.photoBorder}>
          <View style={[s.photo, { backgroundColor: '#0f172a', alignItems: 'center', justifyContent: 'center' }]}>
            <Text style={{ fontSize: 48 }}>⚡</Text>
            <Text style={{ color: '#38bdf8', fontSize: 11, fontWeight: '800', letterSpacing: 1, marginTop: 4 }}>ARCHITECT</Text>
          </View>
        </View>

        <View style={s.badge}>
          <Text style={s.badgeText}>ARCHITECT & DEVELOPER</Text>
        </View>

        <Text style={s.devName}>Md Ahmed</Text>
        <Text style={s.devRole}>Lead Software Developer & System Architect</Text>

        <Text style={s.devBio}>
          Md Ahmed is a visionary Software Developer and Systems Architect who conceptualized and engineered the Lyceum Global Learning OS. Driven by a deep commitment to democratizing education, Ahmed built an extraordinary platform with zero-hallucination YouTube verification, 1,900+ real lectures, and 53 supported world languages.
        </Text>

        <Text style={s.devBio}>
          His architectural mastery bridges high-throughput asynchronous Python backends, resilient SQLite indexing, and fluid cross-platform responsive shells across Web and Mobile.
        </Text>

        <View style={s.quoteBox}>
          <Text style={s.quoteText}>
            “Building the future of global, democratized education with precision engineering and zero compromise on quality.”
          </Text>
          <Text style={s.quoteAuthor}>— Md Ahmed</Text>
        </View>
      </View>

      {/* Q&A Accordion */}
      <Text style={s.h2}>Architecture Q&A</Text>
      <Text style={s.sub}>Tap any arrow (▼) to expand detailed information.</Text>

      {FAQS.map(faq => {
        const isOpen = openFaq === faq.id;
        return (
          <View key={faq.id} style={[s.faqCard, isOpen && s.faqCardActive]}>
            <Pressable
              style={s.faqHeader}
              onPress={() => setOpenFaq(isOpen ? null : faq.id)}
            >
              <View style={{ flex: 1, marginRight: 8 }}>
                <Text style={s.faqCat}>{faq.category}</Text>
                <Text style={s.faqQ}>{faq.q}</Text>
              </View>
              <Text style={s.faqArrow}>{isOpen ? '▲' : '▼'}</Text>
            </Pressable>
            {isOpen && (
              <View style={s.faqBody}>
                <Text style={s.faqA}>{faq.a}</Text>
              </View>
            )}
          </View>
        );
      })}

      {/* Rating & Review Section */}
      <Text style={s.h2}>Community Reviews & Problem Reports</Text>
      <View style={s.ratingSummary}>
        <Text style={s.starLarge}>★ {avgRating.toFixed(1)}</Text>
        <Text style={s.ratingCount}>Based on {totalReviews} community submissions</Text>
      </View>

      {submittedMessage && (
        <View style={s.successBox}>
          <Text style={s.successText}>{submittedMessage}</Text>
        </View>
      )}

      {/* Rating Form */}
      <View style={s.formCard}>
        <Text style={s.formLabel}>Rate Platform & Developer (1–5 Stars):</Text>
        <View style={s.starsRow}>
          {[1, 2, 3, 4, 5].map(st => (
            <Pressable key={st} onPress={() => setRating(st)} style={s.starBtn}>
              <Text style={[s.starIcon, rating >= st ? s.starFilled : s.starEmpty]}>★</Text>
            </Pressable>
          ))}
          <Text style={s.starLabel}>{rating} Stars</Text>
        </View>

        <Text style={s.formLabel}>Your Name (Optional):</Text>
        <TextInput
          style={s.input}
          value={name}
          onChangeText={setName}
          placeholder="Learner name"
          placeholderTextColor="#64748b"
        />

        <Text style={s.formLabel}>Customized Feedback or Problem Report:</Text>
        <TextInput
          style={[s.input, s.textArea]}
          value={feedback}
          onChangeText={setFeedback}
          placeholder="Share your appreciation for Md Ahmed or report any issue..."
          placeholderTextColor="#64748b"
          multiline
          numberOfLines={4}
        />

        <Pressable style={s.submitBtn} onPress={submitReview}>
          <Text style={s.submitBtnText}>Submit Rating & Feedback</Text>
        </Pressable>
      </View>

      {/* Recent Reviews List */}
      <Text style={s.h3}>Recent Community Feedback</Text>
      {reviews.map(r => (
        <View key={r.id} style={s.reviewCard}>
          <View style={s.reviewRow}>
            <Text style={s.reviewStars}>{'★'.repeat(r.rating)}</Text>
            <Text style={s.reviewCat}>{r.category}</Text>
          </View>
          <Text style={s.reviewFeedback}>“{r.feedback}”</Text>
          <Text style={s.reviewAuthor}>— {r.reviewer_name}</Text>
        </View>
      ))}

      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

const s = StyleSheet.create({
  bg: { flex: 1, backgroundColor: '#090d16' },
  pad: { padding: 18 },
  kicker: { fontSize: 11, fontWeight: '800', color: '#38bdf8', letterSpacing: 1.5, marginBottom: 4 },
  h1: { fontSize: 24, fontWeight: '800', color: '#f8fafc', marginBottom: 16 },
  h2: { fontSize: 19, fontWeight: '700', color: '#f8fafc', marginTop: 26, marginBottom: 6 },
  h3: { fontSize: 16, fontWeight: '700', color: '#f8fafc', marginTop: 20, marginBottom: 10 },
  sub: { fontSize: 13, color: '#94a3b8', marginBottom: 14 },
  devCard: {
    backgroundColor: '#111827',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.4)',
    alignItems: 'center',
    marginBottom: 20
  },
  photoBorder: {
    width: 170,
    height: 220,
    borderRadius: 14,
    padding: 3,
    backgroundColor: '#38bdf8',
    marginBottom: 14
  },
  photo: { width: '100%', height: '100%', borderRadius: 12 },
  badge: {
    backgroundColor: '#0284c7',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    marginBottom: 8
  },
  badgeText: { color: '#ffffff', fontSize: 10, fontWeight: '800', letterSpacing: 1 },
  devName: { fontSize: 24, fontWeight: '800', color: '#ffffff', marginBottom: 2 },
  devRole: { fontSize: 13, fontWeight: '600', color: '#38bdf8', marginBottom: 14, textAlign: 'center' },
  devBio: { fontSize: 13, color: '#cbd5e1', lineHeight: 20, marginBottom: 10, textAlign: 'center' },
  quoteBox: {
    marginTop: 8,
    padding: 12,
    backgroundColor: 'rgba(56, 189, 248, 0.1)',
    borderLeftWidth: 3,
    borderLeftColor: '#38bdf8',
    borderRadius: 8,
    width: '100%'
  },
  quoteText: { color: '#e2e8f0', fontSize: 12, fontStyle: 'italic', lineHeight: 18 },
  quoteAuthor: { color: '#38bdf8', fontSize: 11, fontWeight: '700', marginTop: 4 },
  faqCard: {
    backgroundColor: '#111827',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    marginBottom: 10,
    overflow: 'hidden'
  },
  faqCardActive: { borderColor: '#38bdf8' },
  faqHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 14 },
  faqCat: { fontSize: 10, fontWeight: '700', color: '#38bdf8', textTransform: 'uppercase', marginBottom: 2 },
  faqQ: { fontSize: 14, fontWeight: '600', color: '#f8fafc' },
  faqArrow: { fontSize: 14, color: '#38bdf8', fontWeight: 'bold' },
  faqBody: { paddingHorizontal: 14, paddingBottom: 14, borderTopWidth: 1, borderTopColor: 'rgba(255, 255, 255, 0.06)' },
  faqA: { fontSize: 13, color: '#cbd5e1', lineHeight: 19, marginTop: 10 },
  ratingSummary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#111827',
    padding: 14,
    borderRadius: 12,
    marginBottom: 16
  },
  starLarge: { fontSize: 24, fontWeight: '800', color: '#fbbf24' },
  ratingCount: { fontSize: 12, color: '#94a3b8' },
  successBox: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    borderWidth: 1,
    borderColor: '#10b981',
    borderRadius: 10,
    padding: 12,
    marginBottom: 14
  },
  successText: { color: '#6ee7b7', fontSize: 13, fontWeight: '600' },
  formCard: {
    backgroundColor: '#111827',
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    marginBottom: 20
  },
  formLabel: { fontSize: 12, fontWeight: '600', color: '#cbd5e1', marginTop: 10, marginBottom: 6 },
  starsRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
  starBtn: { padding: 4 },
  starIcon: { fontSize: 28 },
  starFilled: { color: '#fbbf24' },
  starEmpty: { color: 'rgba(255, 255, 255, 0.2)' },
  starLabel: { marginLeft: 10, fontSize: 13, fontWeight: '700', color: '#38bdf8' },
  input: {
    backgroundColor: '#090d16',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: '#ffffff',
    fontSize: 13
  },
  textArea: { height: 80, textAlignVertical: 'top' },
  submitBtn: {
    backgroundColor: '#0284c7',
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 14
  },
  submitBtnText: { color: '#ffffff', fontSize: 14, fontWeight: '700' },
  reviewCard: {
    backgroundColor: '#111827',
    borderRadius: 10,
    padding: 14,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
    marginBottom: 10
  },
  reviewRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  reviewStars: { color: '#fbbf24', fontSize: 14 },
  reviewCat: { fontSize: 10, color: '#38bdf8', fontWeight: '700' },
  reviewFeedback: { fontSize: 13, color: '#e2e8f0', lineHeight: 18, marginBottom: 6 },
  reviewAuthor: { fontSize: 11, color: '#94a3b8' }
});
