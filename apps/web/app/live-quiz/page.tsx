'use client';

import React, { useState, useEffect } from 'react';

interface Participant {
  student_id: string;
  nickname: string;
  avatar: string;
  score: number;
  streak: number;
}

interface RoomData {
  pin: string;
  title: string;
  status: 'lobby' | 'question_active' | 'question_result' | 'ended';
  current_question?: {
    index: number;
    total: number;
    question: string;
    options: string[];
    correct_index?: number;
    explanation?: string;
    time_limit: number;
  };
  current_question_index: number;
  total_questions: number;
  participant_count: number;
  leaderboard: Participant[];
}

export default function LiveQuizPage() {
  const [mode, setMode] = useState<'select' | 'host' | 'student'>('select');
  
  // Host state
  const [hostPin, setHostPin] = useState('');
  const [hostRoom, setHostRoom] = useState<RoomData | null>(null);
  const [topicInput, setTopicInput] = useState('Physics & Modern Mechanics');

  // Student state
  const [joinPin, setJoinPin] = useState('');
  const [nickname, setNickname] = useState('');
  const [avatar, setAvatar] = useState('🚀');
  const [studentId, setStudentId] = useState('');
  const [studentRoom, setStudentRoom] = useState<RoomData | null>(null);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [answerFeedback, setAnswerFeedback] = useState<any>(null);
  const [timeLeft, setTimeLeft] = useState(20);

  const cardColors = [
    { bg: '#ef4444', icon: '▲', label: 'A' },
    { bg: '#3b82f6', icon: '◆', label: 'B' },
    { bg: '#eab308', icon: '●', label: 'C' },
    { bg: '#22c55e', icon: '■', label: 'D' },
  ];

  // Host: Create Room
  async function createRoom() {
    try {
      const res = await fetch('http://127.0.0.1:8000/api/classroom-powerhouse/live-quiz/create-room', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'Live Lyceum Arena', topic: topicInput, host_id: 'teacher_host' })
      });
      const data = await res.json();
      setHostPin(data.pin);
      setMode('host');
    } catch (e) {
      console.error(e);
    }
  }

  // Student: Join Room
  async function joinRoom() {
    if (!joinPin || !nickname) return;
    try {
      const res = await fetch('http://127.0.0.1:8000/api/classroom-powerhouse/live-quiz/join-room', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin: joinPin, nickname, avatar })
      });
      const data = await res.json();
      if (res.ok) {
        setStudentId(data.student_id);
        setMode('student');
      } else {
        alert(data.detail || 'Failed to join');
      }
    } catch (e) {
      console.error(e);
    }
  }

  // Poll room status every 1.5s
  useEffect(() => {
    const activePin = mode === 'host' ? hostPin : mode === 'student' ? joinPin : null;
    if (!activePin) return;

    const interval = setInterval(async () => {
      try {
        const res = await fetch(`http://127.0.0.1:8000/api/classroom-powerhouse/live-quiz/room/${activePin}`);
        if (res.ok) {
          const data: RoomData = await res.json();
          if (mode === 'host') setHostRoom(data);
          if (mode === 'student') setStudentRoom(data);
        }
      } catch (e) {}
    }, 1500);

    return () => clearInterval(interval);
  }, [mode, hostPin, joinPin]);

  // Host Actions
  async function startQuiz() {
    await fetch('http://127.0.0.1:8000/api/classroom-powerhouse/live-quiz/host/start', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pin: hostPin })
    });
  }

  async function nextQuestion() {
    await fetch('http://127.0.0.1:8000/api/classroom-powerhouse/live-quiz/host/next', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pin: hostPin })
    });
    setSelectedOption(null);
    setAnswerFeedback(null);
  }

  // Student: Submit Answer
  async function submitAnswer(optionIndex: number) {
    if (selectedOption !== null || !studentId) return;
    setSelectedOption(optionIndex);
    try {
      const res = await fetch('http://127.0.0.1:8000/api/classroom-powerhouse/live-quiz/submit-answer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pin: joinPin,
          student_id: studentId,
          selected_option: optionIndex,
          time_taken_ms: (20 - timeLeft) * 1000
        })
      });
      const data = await res.json();
      setAnswerFeedback(data);
    } catch (e) {
      console.error(e);
    }
  }

  return (
    <div style={{ maxWidth: '1240px', margin: '0 auto', padding: '28px 16px', color: '#f8fafc' }}>
      {/* Top Banner */}
      <div style={{
        background: 'linear-gradient(135deg, rgba(245, 158, 11, 0.15) 0%, rgba(15, 23, 42, 0.95) 100%)',
        border: '1px solid rgba(245, 158, 11, 0.35)',
        borderRadius: '20px',
        padding: '28px',
        marginBottom: '28px',
        boxShadow: '0 12px 40px rgba(0, 0, 0, 0.4)'
      }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '4px 12px', background: 'rgba(245, 158, 11, 0.2)', border: '1px solid rgba(245, 158, 11, 0.4)', borderRadius: '999px', fontSize: '12px', fontWeight: 700, color: '#fbbf24', marginBottom: '12px' }}>
          <span>⚡</span> LIVE CLASSROOM MULTIPLAYER • REAL-TIME ARENA
        </div>
        <h1 style={{ fontSize: '32px', fontWeight: 800, margin: '0 0 8px 0', color: '#ffffff' }}>
          Live Classroom Quiz Arena
        </h1>
        <p style={{ fontSize: '15px', color: '#94a3b8', margin: 0, lineHeight: 1.5, maxWidth: '750px' }}>
          Join instantly with a 6-digit game PIN on any smartphone or tablet. Live synchronized question timers, 4-color Kahoot cards, streak bonus multipliers, and interactive podium celebrations.
        </p>

        {/* Mode Selector Tabs */}
        <div style={{ display: 'flex', gap: '12px', marginTop: '20px' }}>
          <button
            onClick={() => setMode('select')}
            style={{
              padding: '8px 16px',
              borderRadius: '8px',
              background: mode === 'select' ? 'rgba(245, 158, 11, 0.3)' : 'rgba(255, 255, 255, 0.05)',
              border: mode === 'select' ? '1px solid #f59e0b' : '1px solid rgba(255, 255, 255, 0.1)',
              color: '#ffffff',
              fontWeight: 600,
              fontSize: '13px',
              cursor: 'pointer'
            }}
          >
            🔄 Switch Mode
          </button>
        </div>
      </div>

      {/* Mode 1: Select Screen */}
      {mode === 'select' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '24px' }}>
          {/* Host Card */}
          <div style={{
            background: 'linear-gradient(135deg, rgba(30, 41, 59, 0.8) 0%, rgba(15, 23, 42, 0.9) 100%)',
            border: '1px solid rgba(245, 158, 11, 0.3)',
            borderRadius: '20px',
            padding: '32px',
            boxShadow: '0 10px 30px rgba(0,0,0,0.3)',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between'
          }}>
            <div>
              <span style={{ fontSize: '36px' }}>👩‍🏫</span>
              <h2 style={{ fontSize: '22px', fontWeight: 800, margin: '16px 0 8px 0', color: '#ffffff' }}>
                Host as Teacher
              </h2>
              <p style={{ fontSize: '14px', color: '#94a3b8', margin: '0 0 20px 0' }}>
                Launch a live quiz for your physical or remote classroom. Students join using the 6-digit game PIN displayed on your projector.
              </p>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#cbd5e1', marginBottom: '6px' }}>
                Quiz Topic / Subject
              </label>
              <input
                type="text"
                value={topicInput}
                onChange={e => setTopicInput(e.target.value)}
                style={{
                  width: '100%',
                  padding: '12px 14px',
                  borderRadius: '10px',
                  border: '1px solid rgba(255, 255, 255, 0.15)',
                  background: 'rgba(0, 0, 0, 0.3)',
                  color: '#ffffff',
                  fontSize: '14px',
                  marginBottom: '20px',
                  boxSizing: 'border-box'
                }}
              />
            </div>
            <button
              onClick={createRoom}
              style={{
                width: '100%',
                padding: '14px',
                background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
                color: '#ffffff',
                border: 'none',
                borderRadius: '12px',
                fontSize: '15px',
                fontWeight: 700,
                cursor: 'pointer',
                boxShadow: '0 4px 15px rgba(245, 158, 11, 0.4)'
              }}
            >
              👑 Create Live Game Room
            </button>
          </div>

          {/* Student Join Card */}
          <div style={{
            background: 'linear-gradient(135deg, rgba(30, 41, 59, 0.8) 0%, rgba(15, 23, 42, 0.9) 100%)',
            border: '1px solid rgba(59, 130, 246, 0.3)',
            borderRadius: '20px',
            padding: '32px',
            boxShadow: '0 10px 30px rgba(0,0,0,0.3)',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between'
          }}>
            <div>
              <span style={{ fontSize: '36px' }}>🧑‍🎓</span>
              <h2 style={{ fontSize: '22px', fontWeight: 800, margin: '16px 0 8px 0', color: '#ffffff' }}>
                Join as Student
              </h2>
              <p style={{ fontSize: '14px', color: '#94a3b8', margin: '0 0 20px 0' }}>
                Enter the Game PIN shown on your teacher\'s screen, pick your player avatar, and compete for the top podium rank!
              </p>

              <div style={{ marginBottom: '14px' }}>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#cbd5e1', marginBottom: '6px' }}>
                  Game PIN
                </label>
                <input
                  type="text"
                  placeholder="e.g. LYC-842"
                  value={joinPin}
                  onChange={e => setJoinPin(e.target.value.toUpperCase())}
                  style={{
                    width: '100%',
                    padding: '12px 14px',
                    borderRadius: '10px',
                    border: '1px solid rgba(255, 255, 255, 0.15)',
                    background: 'rgba(0, 0, 0, 0.3)',
                    color: '#ffffff',
                    fontSize: '16px',
                    fontWeight: 700,
                    letterSpacing: '2px',
                    boxSizing: 'border-box'
                  }}
                />
              </div>

              <div style={{ marginBottom: '14px' }}>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#cbd5e1', marginBottom: '6px' }}>
                  Your Nickname
                </label>
                <input
                  type="text"
                  placeholder="e.g. CosmicRider"
                  value={nickname}
                  onChange={e => setNickname(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '12px 14px',
                    borderRadius: '10px',
                    border: '1px solid rgba(255, 255, 255, 0.15)',
                    background: 'rgba(0, 0, 0, 0.3)',
                    color: '#ffffff',
                    fontSize: '14px',
                    boxSizing: 'border-box'
                  }}
                />
              </div>

              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#cbd5e1', marginBottom: '6px' }}>
                  Pick Your Avatar
                </label>
                <div style={{ display: 'flex', gap: '10px' }}>
                  {['🚀', '🌟', '🦊', '⚡', '🦉', '💎'].map(a => (
                    <button
                      key={a}
                      onClick={() => setAvatar(a)}
                      style={{
                        fontSize: '22px',
                        padding: '8px 12px',
                        background: avatar === a ? 'rgba(59, 130, 246, 0.4)' : 'rgba(255, 255, 255, 0.05)',
                        border: avatar === a ? '2px solid #3b82f6' : '1px solid rgba(255, 255, 255, 0.1)',
                        borderRadius: '10px',
                        cursor: 'pointer'
                      }}
                    >
                      {a}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <button
              onClick={joinRoom}
              disabled={!joinPin || !nickname}
              style={{
                width: '100%',
                padding: '14px',
                background: (!joinPin || !nickname) ? '#475569' : 'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)',
                color: '#ffffff',
                border: 'none',
                borderRadius: '12px',
                fontSize: '15px',
                fontWeight: 700,
                cursor: (!joinPin || !nickname) ? 'not-allowed' : 'pointer',
                boxShadow: '0 4px 15px rgba(59, 130, 246, 0.4)'
              }}
            >
              🎮 Enter Game Lobby
            </button>
          </div>
        </div>
      )}

      {/* Mode 2: Host Control Screen */}
      {mode === 'host' && (
        <div style={{ background: 'rgba(15, 23, 42, 0.85)', border: '1px solid rgba(255, 255, 255, 0.1)', borderRadius: '20px', padding: '32px' }}>
          {/* Lobby State */}
          {(!hostRoom || hostRoom.status === 'lobby') && (
            <div style={{ textAlign: 'center', padding: '40px 20px' }}>
              <span style={{ fontSize: '14px', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '1px', fontWeight: 700 }}>
                Join at lyceum/live-quiz with Game PIN
              </span>
              <div style={{ fontSize: '72px', fontWeight: 900, letterSpacing: '6px', color: '#f59e0b', margin: '16px 0', textShadow: '0 0 40px rgba(245, 158, 11, 0.4)' }}>
                {hostPin}
              </div>
              <p style={{ fontSize: '18px', color: '#cbd5e1', marginBottom: '32px' }}>
                Waiting for players to join... ({hostRoom?.participant_count || 0} Connected)
              </p>

              {/* Roster */}
              <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', justifyContent: 'center', maxWidth: '600px', margin: '0 auto 40px auto' }}>
                {hostRoom?.leaderboard.map((p, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 16px', background: 'rgba(255, 255, 255, 0.08)', borderRadius: '999px', border: '1px solid rgba(255, 255, 255, 0.15)' }}>
                    <span>{p.avatar}</span>
                    <span style={{ fontWeight: 600, fontSize: '14px' }}>{p.nickname}</span>
                  </div>
                ))}
              </div>

              <button
                onClick={startQuiz}
                style={{
                  padding: '16px 48px',
                  background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '14px',
                  fontSize: '18px',
                  fontWeight: 800,
                  cursor: 'pointer',
                  boxShadow: '0 6px 20px rgba(16, 185, 129, 0.4)'
                }}
              >
                🚀 Start Game ({hostRoom?.total_questions || 4} Questions)
              </button>
            </div>
          )}

          {/* Active Question / Result */}
          {hostRoom && (hostRoom.status === 'question_active' || hostRoom.status === 'question_result') && hostRoom.current_question && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
                <span style={{ fontSize: '14px', color: '#94a3b8', fontWeight: 600 }}>
                  Question {hostRoom.current_question.index + 1} of {hostRoom.total_questions}
                </span>
                <button
                  onClick={nextQuestion}
                  style={{
                    padding: '10px 24px',
                    background: 'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '10px',
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  {hostRoom.status === 'question_active' ? 'Reveal Correct Answer ➔' : 'Next Question ➔'}
                </button>
              </div>

              <h2 style={{ fontSize: '28px', fontWeight: 800, textAlign: 'center', margin: '20px 0 40px 0', color: '#ffffff' }}>
                {hostRoom.current_question.question}
              </h2>

              {/* 4 Cards Grid */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '16px', marginBottom: '32px' }}>
                {hostRoom.current_question.options.map((opt, idx) => {
                  const isCorrect = hostRoom.status === 'question_result' && hostRoom.current_question?.correct_index === idx;
                  return (
                    <div
                      key={idx}
                      style={{
                        background: cardColors[idx].bg,
                        padding: '24px',
                        borderRadius: '16px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '16px',
                        fontSize: '20px',
                        fontWeight: 700,
                        color: '#ffffff',
                        opacity: (hostRoom.status === 'question_result' && !isCorrect) ? 0.4 : 1,
                        border: isCorrect ? '4px solid #ffffff' : 'none',
                        boxShadow: isCorrect ? '0 0 30px rgba(255, 255, 255, 0.5)' : 'none'
                      }}
                    >
                      <span style={{ fontSize: '28px' }}>{cardColors[idx].icon}</span>
                      <span>{opt}</span>
                      {isCorrect && <span style={{ marginLeft: 'auto', fontSize: '24px' }}>✓</span>}
                    </div>
                  );
                })}
              </div>

              {/* Leaderboard Snippet */}
              <div style={{ background: 'rgba(0,0,0,0.3)', borderRadius: '14px', padding: '20px' }}>
                <h4 style={{ margin: '0 0 12px 0', fontSize: '14px', color: '#cbd5e1' }}>🏆 Live Classroom Standings</h4>
                <div style={{ display: 'flex', gap: '16px', overflowX: 'auto' }}>
                  {hostRoom.leaderboard.slice(0, 5).map((p, i) => (
                    <div key={i} style={{ padding: '8px 16px', background: 'rgba(255,255,255,0.06)', borderRadius: '10px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ fontWeight: 800, color: i === 0 ? '#fbbf24' : '#94a3b8' }}>#{i + 1}</span>
                      <span>{p.avatar} {p.nickname}</span>
                      <span style={{ fontWeight: 700, color: '#38bdf8' }}>{p.score} pts</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Ended State / Podium */}
          {hostRoom && hostRoom.status === 'ended' && (
            <div style={{ textAlign: 'center', padding: '40px 20px' }}>
              <span style={{ fontSize: '54px' }}>🏆</span>
              <h2 style={{ fontSize: '36px', fontWeight: 900, color: '#fbbf24', margin: '16px 0 8px 0' }}>
                Quiz Completed! Final Podium
              </h2>
              <p style={{ color: '#94a3b8', marginBottom: '32px' }}>Outstanding effort by all participants!</p>

              <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'flex-end', gap: '20px', maxWidth: '600px', margin: '0 auto 40px auto' }}>
                {/* 2nd Place */}
                {hostRoom.leaderboard[1] && (
                  <div style={{ background: 'rgba(148, 163, 184, 0.2)', border: '1px solid #94a3b8', borderRadius: '16px', padding: '20px', width: '160px', height: '200px', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
                    <span style={{ fontSize: '32px' }}>🥈</span>
                    <span style={{ fontSize: '14px', fontWeight: 700, margin: '8px 0' }}>{hostRoom.leaderboard[1].nickname}</span>
                    <span style={{ fontSize: '18px', fontWeight: 800, color: '#cbd5e1' }}>{hostRoom.leaderboard[1].score} pts</span>
                  </div>
                )}
                {/* 1st Place */}
                {hostRoom.leaderboard[0] && (
                  <div style={{ background: 'rgba(245, 158, 11, 0.25)', border: '2px solid #f59e0b', borderRadius: '16px', padding: '24px', width: '180px', height: '240px', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
                    <span style={{ fontSize: '42px' }}>🥇</span>
                    <span style={{ fontSize: '16px', fontWeight: 800, margin: '8px 0', color: '#fbbf24' }}>{hostRoom.leaderboard[0].nickname}</span>
                    <span style={{ fontSize: '22px', fontWeight: 900, color: '#ffffff' }}>{hostRoom.leaderboard[0].score} pts</span>
                  </div>
                )}
                {/* 3rd Place */}
                {hostRoom.leaderboard[2] && (
                  <div style={{ background: 'rgba(217, 119, 6, 0.2)', border: '1px solid #d97706', borderRadius: '16px', padding: '20px', width: '160px', height: '170px', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
                    <span style={{ fontSize: '28px' }}>🥉</span>
                    <span style={{ fontSize: '14px', fontWeight: 700, margin: '8px 0' }}>{hostRoom.leaderboard[2].nickname}</span>
                    <span style={{ fontSize: '16px', fontWeight: 800, color: '#f59e0b' }}>{hostRoom.leaderboard[2].score} pts</span>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Mode 3: Student View */}
      {mode === 'student' && (
        <div style={{ background: 'rgba(15, 23, 42, 0.85)', border: '1px solid rgba(255, 255, 255, 0.1)', borderRadius: '20px', padding: '28px' }}>
          {/* Header Info */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <span style={{ fontSize: '24px' }}>{avatar}</span>
              <div>
                <div style={{ fontWeight: 800, fontSize: '16px' }}>{nickname}</div>
                <div style={{ fontSize: '12px', color: '#94a3b8' }}>Room: {joinPin}</div>
              </div>
            </div>

            <div style={{ textAlign: 'right' }}>
              <span style={{ fontSize: '20px', fontWeight: 900, color: '#38bdf8' }}>
                {answerFeedback?.current_score || 0} pts
              </span>
              {answerFeedback?.streak > 1 && (
                <div style={{ fontSize: '12px', color: '#f59e0b', fontWeight: 700 }}>
                  🔥 {answerFeedback.streak}x Streak!
                </div>
              )}
            </div>
          </div>

          {/* Lobby waiting */}
          {(!studentRoom || studentRoom.status === 'lobby') && (
            <div style={{ textAlign: 'center', padding: '40px 20px' }}>
              <span style={{ fontSize: '48px' }}>⏳</span>
              <h2 style={{ fontSize: '24px', fontWeight: 700, margin: '16px 0 8px 0' }}>You\'re in the game!</h2>
              <p style={{ color: '#94a3b8' }}>See your nickname on the teacher\'s screen? Get ready!</p>
            </div>
          )}

          {/* Question Active */}
          {studentRoom && studentRoom.status === 'question_active' && studentRoom.current_question && (
            <div>
              <h3 style={{ fontSize: '20px', fontWeight: 700, textAlign: 'center', marginBottom: '24px', color: '#ffffff' }}>
                {studentRoom.current_question.question}
              </h3>

              {/* 4 Cards for Student to Tap */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '16px' }}>
                {studentRoom.current_question.options.map((opt, idx) => (
                  <button
                    key={idx}
                    onClick={() => submitAnswer(idx)}
                    disabled={selectedOption !== null}
                    style={{
                      background: cardColors[idx].bg,
                      minHeight: '120px',
                      borderRadius: '16px',
                      border: selectedOption === idx ? '4px solid #ffffff' : 'none',
                      color: '#ffffff',
                      fontSize: '18px',
                      fontWeight: 700,
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'center',
                      alignItems: 'center',
                      gap: '8px',
                      cursor: selectedOption !== null ? 'default' : 'pointer',
                      opacity: (selectedOption !== null && selectedOption !== idx) ? 0.4 : 1,
                      transform: selectedOption === idx ? 'scale(1.02)' : 'none',
                      transition: 'all 0.15s'
                    }}
                  >
                    <span style={{ fontSize: '28px' }}>{cardColors[idx].icon}</span>
                    <span style={{ padding: '0 10px', textAlign: 'center' }}>{opt}</span>
                  </button>
                ))}
              </div>

              {selectedOption !== null && (
                <div style={{ textAlign: 'center', marginTop: '24px', color: '#94a3b8', fontSize: '14px' }}>
                  ✓ Answer locked in! Waiting for timer...
                </div>
              )}
            </div>
          )}

          {/* Question Result */}
          {studentRoom && studentRoom.status === 'question_result' && (
            <div style={{ textAlign: 'center', padding: '30px 10px' }}>
              {answerFeedback?.is_correct ? (
                <div>
                  <span style={{ fontSize: '48px' }}>🎉</span>
                  <h2 style={{ fontSize: '28px', fontWeight: 900, color: '#22c55e', margin: '12px 0 6px 0' }}>
                    Correct! +{answerFeedback.points_earned} Pts
                  </h2>
                  <p style={{ color: '#cbd5e1' }}>Lightning fast response! Keep the streak going!</p>
                </div>
              ) : (
                <div>
                  <span style={{ fontSize: '48px' }}>💭</span>
                  <h2 style={{ fontSize: '28px', fontWeight: 900, color: '#f43f5e', margin: '12px 0 6px 0' }}>
                    Nice try!
                  </h2>
                  <p style={{ color: '#cbd5e1' }}>Review the correct answer on the teacher\'s board.</p>
                </div>
              )}
            </div>
          )}

          {/* Game Ended */}
          {studentRoom && studentRoom.status === 'ended' && (
            <div style={{ textAlign: 'center', padding: '40px 10px' }}>
              <span style={{ fontSize: '48px' }}>🌟</span>
              <h2 style={{ fontSize: '28px', fontWeight: 900, color: '#fbbf24', margin: '16px 0 8px 0' }}>
                Game Complete!
              </h2>
              <p style={{ color: '#cbd5e1', fontSize: '18px' }}>
                Your Final Score: <strong>{answerFeedback?.current_score || 0} Points</strong>
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
