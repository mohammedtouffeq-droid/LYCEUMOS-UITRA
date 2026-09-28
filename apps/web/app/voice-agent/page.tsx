'use client';

import React, { useState, useEffect, useRef } from 'react';

interface ChatMessage {
  id: string;
  sender: 'user' | 'agent';
  text: string;
  speechText?: string;
  timestamp: string;
}

export default function VoiceHelpAgentPage() {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      sender: 'agent',
      text: "Namaste! I am your Lyceum AI Voice Help Agent. You can speak to me naturally in Hindi, English, Hinglish, Telugu, or Urdu. Ask me any academic question or exam problem, and I'll talk you through the solution!",
      speechText: "Namaste! I am your Lyceum AI Voice Help Agent. Speak to me naturally. Ask me any question, and I will talk you through the solution.",
      timestamp: 'Just now',
    }
  ]);

  const [geminiApiKey, setGeminiApiKey] = useState<string>('');
  const [savedKey, setSavedKey] = useState<boolean>(false);
  const [language, setLanguage] = useState<string>('Hinglish');
  const [isListening, setIsListening] = useState<boolean>(false);
  const [isThinking, setIsThinking] = useState<boolean>(false);
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  const [transcript, setTranscript] = useState<string>('');
  const [manualInput, setManualInput] = useState<string>('');
  const [autoSpeak, setAutoSpeak] = useState<boolean>(true);

  const recognitionRef = useRef<any>(null);
  const chatScrollRef = useRef<HTMLDivElement | null>(null);

  // Load saved Gemini API key on mount
  useEffect(() => {
    const stored = localStorage.getItem('lyceum_gemini_api_key');
    if (stored) {
      setGeminiApiKey(stored);
      setSavedKey(true);
    }
  }, []);

  const handleSaveApiKey = () => {
    if (geminiApiKey.trim()) {
      localStorage.setItem('lyceum_gemini_api_key', geminiApiKey.trim());
      setSavedKey(true);
      alert('Gemini API key saved securely in your browser!');
    }
  };

  const handleClearApiKey = () => {
    localStorage.removeItem('lyceum_gemini_api_key');
    setGeminiApiKey('');
    setSavedKey(false);
  };

  // Scroll chat to bottom
  useEffect(() => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [messages, isThinking]);

  // Speech Recognition
  const startListening = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert('Speech Recognition is not supported by your browser. You can type your question below.');
      return;
    }

    // Stop TTS if speaking
    if (window.speechSynthesis) window.speechSynthesis.cancel();

    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = true;

    const langMap: Record<string, string> = {
      English: 'en-IN',
      Hindi: 'hi-IN',
      Hinglish: 'en-IN',
      Telugu: 'te-IN',
      Urdu: 'ur-IN',
    };
    recognition.lang = langMap[language] || 'en-IN';

    recognition.onresult = (event: any) => {
      let finalStr = '';
      for (let i = 0; i < event.results.length; i++) {
        finalStr += event.results[i][0].transcript;
      }
      setTranscript(finalStr);
    };

    recognition.onerror = (event: any) => {
      console.warn('Speech recognition error:', event.error);
      setIsListening(false);
    };

    recognition.onend = () => {
      setIsListening(false);
      // Auto send if non-empty
      setTranscript((latest) => {
        if (latest.trim()) {
          sendMessage(latest.trim());
        }
        return '';
      });
    };

    recognitionRef.current = recognition;
    recognition.start();
    setIsListening(true);
  };

  const stopListening = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
    setIsListening(false);
  };

  // TTS Speech Output
  const speakText = (text: string) => {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1.0;
    utterance.pitch = 1.0;

    const voices = window.speechSynthesis.getVoices();
    const indVoice = voices.find(v => v.lang.includes('hi') || v.lang.includes('IN'));
    if (indVoice) utterance.voice = indVoice;

    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    window.speechSynthesis.speak(utterance);
  };

  const stopSpeaking = () => {
    if (window.speechSynthesis) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }
  };

  // Send Message
  const sendMessage = async (userText: string) => {
    if (!userText.trim()) return;

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      sender: 'user',
      text: userText.trim(),
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setIsThinking(true);
    setManualInput('');

    try {
      const res = await fetch('/api/voice-agent/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: userText.trim(),
          gemini_api_key: geminiApiKey.trim() || undefined,
          language: language,
        }),
      });

      if (!res.ok) {
        throw new Error('Voice agent connection failed');
      }

      const data = await res.json();
      const agentMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        sender: 'agent',
        text: data.answer || "I'm here to help. What would you like to explore next?",
        speechText: data.speech_friendly_text || data.answer,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setMessages((prev) => [...prev, agentMsg]);

      if (autoSpeak && agentMsg.speechText) {
        speakText(agentMsg.speechText);
      }
    } catch (err: any) {
      const errorMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        sender: 'agent',
        text: `Error connecting to voice engine: ${err.message}. Please check your connection or Gemini key.`,
        timestamp: 'Error',
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setIsThinking(false);
    }
  };

  return (
    <div style={{ maxWidth: '1100px', margin: '0 auto', padding: '24px 16px', color: '#f8fafc' }}>
      {/* Header */}
      <div style={{
        background: 'linear-gradient(135deg, rgba(30, 27, 75, 0.95) 0%, rgba(15, 23, 42, 0.98) 100%)',
        border: '1px solid rgba(139, 92, 246, 0.3)',
        borderRadius: '16px',
        padding: '24px',
        marginBottom: '20px',
        boxShadow: '0 8px 32px rgba(0, 0, 0, 0.4)',
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <div style={{ display: 'inline-block', padding: '4px 12px', background: 'rgba(139, 92, 246, 0.2)', border: '1px solid rgba(139, 92, 246, 0.4)', borderRadius: '20px', fontSize: '12px', color: '#c084fc', marginBottom: '8px', fontWeight: '700' }}>
              🎙 Two-Way Oral Voice Dialogue & Academic Problem Solver
            </div>
            <h1 style={{ fontSize: '26px', fontWeight: '900', margin: '0 0 6px 0', background: 'linear-gradient(90deg, #ffffff, #a855f7)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
              Lyceum AI Voice Help Agent
            </h1>
            <p style={{ margin: 0, color: '#94a3b8', fontSize: '14px' }}>
              Talk orally to find instant solutions for homework, textbook doubts, and board exam concepts. Ready for your Gemini API key!
            </p>
          </div>

          <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              style={{
                background: '#1e1b4b',
                color: '#ffffff',
                border: '1px solid rgba(139, 92, 246, 0.5)',
                borderRadius: '8px',
                padding: '8px 12px',
                fontSize: '13px',
                outline: 'none',
              }}
            >
              <option value="Hinglish">Hinglish / Mix</option>
              <option value="Hindi">हिंदी (Hindi)</option>
              <option value="English">English</option>
              <option value="Telugu">తెలుగు (Telugu)</option>
              <option value="Urdu">اردو (Urdu)</option>
            </select>

            <button
              onClick={() => setAutoSpeak(!autoSpeak)}
              style={{
                padding: '8px 14px',
                background: autoSpeak ? 'rgba(16, 185, 129, 0.2)' : 'rgba(255, 255, 255, 0.1)',
                border: `1px solid ${autoSpeak ? '#10b981' : 'rgba(255, 255, 255, 0.2)'}`,
                color: autoSpeak ? '#34d399' : '#94a3b8',
                borderRadius: '8px',
                fontSize: '13px',
                fontWeight: '600',
                cursor: 'pointer',
              }}
            >
              {autoSpeak ? '🔊 Voice Spoken (ON)' : '🔇 Voice Muted'}
            </button>
          </div>
        </div>

        {/* Gemini API Key Bar */}
        <div style={{
          marginTop: '16px',
          padding: '12px 16px',
          background: 'rgba(255, 255, 255, 0.03)',
          border: '1px solid rgba(255, 255, 255, 0.08)',
          borderRadius: '10px',
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          flexWrap: 'wrap',
        }}>
          <span style={{ fontSize: '13px', color: '#fbbf24', fontWeight: '700' }}>🔑 Gemini API Key:</span>
          <input
            type="password"
            value={geminiApiKey}
            onChange={(e) => setGeminiApiKey(e.target.value)}
            placeholder="Paste your Google Gemini API Key here (optional, local engine operates automatically)..."
            style={{
              flex: 1,
              minWidth: '240px',
              background: '#090d16',
              border: '1px solid rgba(255, 255, 255, 0.15)',
              borderRadius: '6px',
              padding: '8px 12px',
              color: '#ffffff',
              fontSize: '13px',
              outline: 'none',
            }}
          />
          <button
            onClick={handleSaveApiKey}
            style={{
              padding: '8px 16px',
              background: '#a855f7',
              color: '#ffffff',
              border: 'none',
              borderRadius: '6px',
              fontWeight: '700',
              fontSize: '13px',
              cursor: 'pointer',
            }}
          >
            {savedKey ? '✓ Key Saved' : 'Save Key'}
          </button>
          {savedKey && (
            <button
              onClick={handleClearApiKey}
              style={{
                padding: '8px 12px',
                background: 'rgba(239, 68, 68, 0.2)',
                border: '1px solid rgba(239, 68, 68, 0.4)',
                color: '#f87171',
                borderRadius: '6px',
                fontSize: '12px',
                cursor: 'pointer',
              }}
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Voice Orb & Visualizer */}
      <div style={{
        background: '#090d16',
        border: '1px solid rgba(139, 92, 246, 0.3)',
        borderRadius: '16px',
        padding: '32px 24px',
        marginBottom: '20px',
        textAlign: 'center',
        position: 'relative',
        overflow: 'hidden',
      }}>
        {/* Glowing Orb */}
        <div style={{
          width: '140px',
          height: '140px',
          borderRadius: '50%',
          margin: '0 auto 20px auto',
          background: isSpeaking
            ? 'radial-gradient(circle, #ec4899 0%, #8b5cf6 60%, rgba(15,23,42,0) 80%)'
            : isListening
            ? 'radial-gradient(circle, #ef4444 0%, #f97316 60%, rgba(15,23,42,0) 80%)'
            : isThinking
            ? 'radial-gradient(circle, #3b82f6 0%, #6366f1 60%, rgba(15,23,42,0) 80%)'
            : 'radial-gradient(circle, #8b5cf6 0%, #4f46e5 60%, rgba(15,23,42,0) 80%)',
          boxShadow: isSpeaking
            ? '0 0 50px rgba(236, 72, 153, 0.6)'
            : isListening
            ? '0 0 50px rgba(239, 68, 68, 0.6)'
            : '0 0 30px rgba(139, 92, 246, 0.4)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: '44px',
          transition: 'all 0.3s ease',
        }}>
          {isSpeaking ? '🗣' : isListening ? '🎙' : isThinking ? '🧠' : '✨'}
        </div>

        <div style={{ fontSize: '16px', fontWeight: '700', color: '#f1f5f9', marginBottom: '8px' }}>
          {isSpeaking
            ? 'Agent is speaking solution...'
            : isListening
            ? 'Listening to you speak...'
            : isThinking
            ? 'Solving with Lyceum / Gemini AI...'
            : 'Click microphone to talk'}
        </div>

        {transcript && (
          <div style={{ fontStyle: 'italic', color: '#cbd5e1', fontSize: '14px', marginBottom: '16px' }}>
            "{transcript}"
          </div>
        )}

        {/* Mic Control Buttons */}
        <div style={{ display: 'flex', justifyContent: 'center', gap: '14px' }}>
          {!isListening ? (
            <button
              onClick={startListening}
              style={{
                padding: '14px 36px',
                background: 'linear-gradient(135deg, #ef4444, #dc2626)',
                color: '#ffffff',
                border: 'none',
                borderRadius: '30px',
                fontWeight: '800',
                fontSize: '16px',
                cursor: 'pointer',
                boxShadow: '0 4px 20px rgba(239, 68, 68, 0.4)',
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
              }}
            >
              🎙 Tap to Speak
            </button>
          ) : (
            <button
              onClick={stopListening}
              style={{
                padding: '14px 36px',
                background: '#10b981',
                color: '#ffffff',
                border: 'none',
                borderRadius: '30px',
                fontWeight: '800',
                fontSize: '16px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
              }}
            >
              ⏹ Stop & Send
            </button>
          )}

          {isSpeaking && (
            <button
              onClick={stopSpeaking}
              style={{
                padding: '14px 24px',
                background: 'rgba(255, 255, 255, 0.1)',
                border: '1px solid rgba(255, 255, 255, 0.2)',
                color: '#ffffff',
                borderRadius: '30px',
                fontWeight: '700',
                cursor: 'pointer',
              }}
            >
              ⏹ Stop Voice
            </button>
          )}
        </div>
      </div>

      {/* Suggested Academic Topics */}
      <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '12px', marginBottom: '16px' }}>
        {[
          'Explain quadratic equations by factoring',
          'What are Newtons 3 laws of motion?',
          'Trigonometry ratios ko simple Hindi mai samjhao',
          'Difference between Mitosis and Meiosis',
          'How to score 100/100 in Class 10 Board Exam?',
        ].map((prompt, idx) => (
          <button
            key={idx}
            onClick={() => sendMessage(prompt)}
            style={{
              whiteSpace: 'nowrap',
              padding: '6px 14px',
              background: 'rgba(255, 255, 255, 0.05)',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              borderRadius: '20px',
              color: '#cbd5e1',
              fontSize: '12px',
              cursor: 'pointer',
            }}
          >
            ⚡ {prompt}
          </button>
        ))}
      </div>

      {/* Chat Messages Log */}
      <div
        ref={chatScrollRef}
        style={{
          background: 'rgba(15, 23, 42, 0.7)',
          border: '1px solid rgba(255, 255, 255, 0.1)',
          borderRadius: '16px',
          padding: '20px',
          height: '400px',
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: '16px',
          marginBottom: '16px',
        }}
      >
        {messages.map((m) => (
          <div
            key={m.id}
            style={{
              alignSelf: m.sender === 'user' ? 'flex-end' : 'flex-start',
              maxWidth: '80%',
              display: 'flex',
              flexDirection: 'column',
              alignItems: m.sender === 'user' ? 'flex-end' : 'flex-start',
            }}
          >
            <div style={{
              padding: '14px 18px',
              borderRadius: m.sender === 'user' ? '18px 18px 4px 18px' : '18px 18px 18px 4px',
              background: m.sender === 'user'
                ? 'linear-gradient(135deg, #7c3aed, #4f46e5)'
                : 'rgba(255, 255, 255, 0.06)',
              border: m.sender === 'user' ? 'none' : '1px solid rgba(255, 255, 255, 0.1)',
              color: '#ffffff',
              fontSize: '15px',
              lineHeight: '1.6',
            }}>
              {m.text}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '4px', fontSize: '11px', color: '#94a3b8' }}>
              <span>{m.timestamp}</span>
              {m.sender === 'agent' && m.speechText && (
                <button
                  onClick={() => speakText(m.speechText!)}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#c084fc',
                    cursor: 'pointer',
                    fontSize: '11px',
                    padding: 0,
                  }}
                >
                  🔊 Replay Voice
                </button>
              )}
            </div>
          </div>
        ))}

        {isThinking && (
          <div style={{ alignSelf: 'flex-start', padding: '12px 18px', background: 'rgba(255, 255, 255, 0.04)', borderRadius: '16px', color: '#94a3b8', fontSize: '13px' }}>
            ⚡ Lyceum Voice Help Agent is formulating answer...
          </div>
        )}
      </div>

      {/* Manual Input Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage(manualInput);
        }}
        style={{ display: 'flex', gap: '10px' }}
      >
        <input
          type="text"
          value={manualInput}
          onChange={(e) => setManualInput(e.target.value)}
          placeholder="Or type your question here if you prefer typing..."
          style={{
            flex: 1,
            background: '#090d16',
            border: '1px solid rgba(255, 255, 255, 0.15)',
            borderRadius: '12px',
            padding: '14px 18px',
            color: '#ffffff',
            fontSize: '15px',
            outline: 'none',
          }}
        />
        <button
          type="submit"
          style={{
            padding: '14px 28px',
            background: 'linear-gradient(135deg, #a855f7, #6366f1)',
            color: '#ffffff',
            border: 'none',
            borderRadius: '12px',
            fontWeight: '700',
            fontSize: '15px',
            cursor: 'pointer',
          }}
        >
          Send →
        </button>
      </form>
    </div>
  );
}
