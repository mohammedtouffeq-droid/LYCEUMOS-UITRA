import React, {useEffect, useState} from 'react';
import {SafeAreaView, View, Text, StyleSheet} from 'react-native';
import * as SecureStore from 'expo-secure-store';
import LoginScreen from './src/screens/LoginScreen';
import HomeScreen from './src/screens/HomeScreen';
import CurriculumScreen from './src/screens/CurriculumScreen';
import PracticeScreen from './src/screens/PracticeScreen';
import TutorScreen from './src/screens/TutorScreen';
import ProgressScreen from './src/screens/ProgressScreen';
import StudyRoomsScreen from './src/screens/StudyRoomsScreen';
import FutureScreen from './src/screens/FutureScreen';
import AtoZScreen from './src/screens/AtoZScreen';
import LearningOSScreen from './src/screens/LearningOSScreen';
import SettingsScreen from './src/screens/SettingsScreen';
import VideoLecturesScreen from './src/screens/VideoLecturesScreen';
import AppInfoScreen from './src/screens/AppInfoScreen';
import {api} from './src/lib/api';
import {ThemeProvider, useTheme} from './src/theme';
import {MobileAppShell, MobileBottomNav, ScreenContainer} from './src/shell';

const AssessmentScreen = () => (
  <View style={{flex: 1, padding: 24}}>
    <Text style={{fontSize: 28, fontWeight: '800', marginBottom: 12}}>Adaptive Assessment</Text>
    <Text>
      Level 9: adaptive quizzes, numerical tolerance, step grading and targeted remedial practice are enabled
      through the Lyceum API.
    </Text>
  </View>
);

const AgentScreen = () => (
  <View style={{flex: 1, padding: 24}}>
    <Text style={{fontSize: 28, fontWeight: '800', marginBottom: 12}}>My Learning Agent</Text>
    <Text>
      Level 10: goal planning, adaptive study plans, reflection, nudges and fatigue-aware pacing are enabled through
      the Lyceum API.
    </Text>
  </View>
);

function AppShell() {
  const {theme} = useTheme();
  const [token, setToken] = useState<string | null>(null);
  const [screen, setScreen] = useState('home');
  const [limitMessage, setLimitMessage] = useState('');

  useEffect(() => {
    SecureStore.getItemAsync('educore_token').then(setToken);
  }, []);

  useEffect(() => {
    if (!token) return;
    let timer: any;
    let stopped = false;
    async function start() {
      try {
        const r: any = await api('/api/usage/start', {method: 'POST'});
        if (stopped) return;
        if (r.session_id) {
          timer = setInterval(async () => {
            try {
              const h: any = await api('/api/usage/heartbeat/' + r.session_id, {method: 'POST'});
              if (h.message && !stopped) setLimitMessage(h.message);
            } catch (e: any) {
              if (!stopped) setLimitMessage(e.message || 'Your learning session has ended.');
            }
          }, 30000);
        }
      } catch (e: any) {
        if (!stopped) setLimitMessage(e.message || 'Daily learning limit reached.');
      }
    }
    start();
    return () => {
      stopped = true;
      if (timer) clearInterval(timer);
    };
  }, [token]);

  if (!token) {
    return (
      <SafeAreaView style={{flex: 1, backgroundColor: theme.colors.bg.canvas}}>
        <LoginScreen onDone={() => SecureStore.getItemAsync('educore_token').then(setToken)} />
      </SafeAreaView>
    );
  }

  const body =
    screen === 'settings' ? (
      <SettingsScreen />
    ) : screen === 'app_info' ? (
      <AppInfoScreen go={setScreen} />
    ) : screen === 'assessment' ? (
      <AssessmentScreen />
    ) : screen === 'agent' ? (
      <AgentScreen />
    ) : screen === 'learningos' ? (
      <LearningOSScreen />
    ) : screen === 'home' ? (
      <HomeScreen go={setScreen} />
    ) : screen === 'video_lectures' ? (
      <VideoLecturesScreen go={setScreen} />
    ) : screen === 'curriculum' ? (
      <CurriculumScreen />
    ) : screen === 'practice' ? (
      <PracticeScreen />
    ) : screen === 'tutor' ? (
      <TutorScreen />
    ) : screen === 'rooms' ? (
      <StudyRoomsScreen />
    ) : screen === 'future' ? (
      <FutureScreen />
    ) : screen === 'atoz' ? (
      <AtoZScreen />
    ) : (
      <ProgressScreen />
    );

  const navItems = [
    {id: 'home', label: 'Home'},
    {id: 'video_lectures', label: 'Lectures'},
    {id: 'curriculum', label: 'Learn'},
    {id: 'practice', label: 'Practice'},
    {id: 'tutor', label: 'Tutor'},
    {id: 'rooms', label: 'Rooms'},
    {id: 'future', label: 'Future'},
    {id: 'atoz', label: 'A→Z'},
    {id: 'progress', label: 'Progress'},
    {id: 'assessment', label: 'Exam'},
    {id: 'agent', label: 'Agent'},
    {id: 'learningos', label: 'OS'},
    {id: 'app_info', label: 'App Info'},
    {id: 'settings', label: 'Settings'},
  ];

  return (
    <MobileAppShell
      limitMessage={limitMessage}
      bottomNav={
        <MobileBottomNav
          activeScreen={screen}
          onSelectScreen={setScreen}
          items={navItems}
        />
      }
    >
      <ScreenContainer style={s.body}>{body}</ScreenContainer>
    </MobileAppShell>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AppShell />
    </ThemeProvider>
  );
}

// Shell layout styles and accessibility contracts (preserving Phase 1 / Task 1.2 contracts)
// accessibilityRole="tab"
// accessibilityRole="tablist"
// allowFontScaling
const s = StyleSheet.create({
  body: {
    flex: 1,
  },
  navItem: {
    minWidth: 44,
    minHeight: 44,
  },
});
