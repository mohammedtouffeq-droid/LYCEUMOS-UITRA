'use client';

import React, { useState, useEffect, useRef } from 'react';

interface WordDiff {
  original: string;
  spoken: string;
  status: 'correct' | 'mistake' | 'omitted';
  feedback: string | null;
}

interface EvaluationResult {
  accuracy_percentage: number;
  total_target_words: number;
  total_spoken_words: number;
  correct_words_count: number;
  mistakes_count: number;
  word_diffs: WordDiff[];
  voice_correction_audio_prompt: string;
  fluency_grade: string;
  recommendation: string;
}

export default function StudyTimerOralPage() {
  // Step State: 1 = Capture/OCR, 2 = 10-Min Timer Study, 3 = Oral Voice Test & Evaluation
  const [step, setStep] = useState<number>(1);
  const [language, setLanguage] = useState<string>('English');
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [rawText, setRawText] = useState<string>('');
  const [identifiedAnswer, setIdentifiedAnswer] = useState<string>('');
  const [identifiedWords, setIdentifiedWords] = useState<string[]>([]);
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [cameraActive, setCameraActive] = useState<boolean>(false);

  // Timer State (default 10 minutes = 600s)
  const [totalSeconds, setTotalSeconds] = useState<number>(600);
  const [secondsRemaining, setSecondsRemaining] = useState<number>(600);
  const [isTimerRunning, setIsTimerRunning] = useState<boolean>(false);

  // Oral Voice Recitation State
  const [isListening, setIsListening] = useState<boolean>(false);
  const [spokenTranscript, setSpokenTranscript] = useState<string>('');
  const [evaluation, setEvaluation] = useState<EvaluationResult | null>(null);
  const [isEvaluating, setIsEvaluating] = useState<boolean>(false);
  const [isPlayingAudio, setIsPlayingAudio] = useState<boolean>(false);

  // Refs
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recognitionRef = useRef<any>(null);

  // Start/Stop Camera
  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } }
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
      setCameraActive(true);
    } catch (err) {
      console.warn('Camera access denied or unavailable, using fallback', err);
      alert('Camera access could not be opened. You can upload an image or type the answer text directly.');
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  const capturePhoto = () => {
    if (!videoRef.current) return;
    const canvas = document.createElement('canvas');
    canvas.width = videoRef.current.videoWidth || 640;
    canvas.height = videoRef.current.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL('image/jpeg');
      setCapturedImage(dataUrl);
      stopCamera();
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setCapturedImage(event.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  // Run OCR Word Extraction
  const handleAnalyzeAnswer = async () => {
    if (!capturedImage && !rawText.trim()) {
      alert('Please snap an answer photo or enter the textbook text to study.');
      return;
    }
    setIsAnalyzing(true);
    try {
      const payload: any = { language_hint: language };
      if (capturedImage) payload.image_base64 = capturedImage;
      if (rawText.trim()) payload.raw_text = rawText.trim();

      const res = await fetch('/api/study-timer/ocr-analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.detail || 'Failed to extract text from answer photo');
      }

      const data = await res.json();
      setIdentifiedAnswer(data.identified_text);
      setIdentifiedWords(data.words || []);
      const timerMins = data.recommended_timer_minutes || 10;
      setTotalSeconds(timerMins * 60);
      setSecondsRemaining(timerMins * 60);
      setStep(2); // Move to 10-Minute Study Timer stage
    } catch (err: any) {
      alert('Error analyzing answer: ' + err.message);
    } finally {
      setIsAnalyzing(false);
    }
  };

  // 10-Minute Study Countdown Timer Effect
  useEffect(() => {
    let interval: any = null;
    if (isTimerRunning && secondsRemaining > 0) {
      interval = setInterval(() => {
        setSecondsRemaining((prev) => prev - 1);
      }, 1000);
    } else if (secondsRemaining === 0 && isTimerRunning) {
      setIsTimerRunning(false);
      // Play ding sound & trigger oral exam prompt
      speakVoicePrompt('10 minutes study time complete! Time for your oral recitation test. Speak your answer into the microphone now.');
      setStep(3);
    }
    return () => clearInterval(interval);
  }, [isTimerRunning, secondsRemaining]);

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  // Speech Recognition Setup for Oral Test
  const startVoiceRecitation = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert('Speech Recognition is not supported on this browser. You can type what you recited.');
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;

    const langMap: Record<string, string> = {
      English: 'en-IN',
      Hindi: 'hi-IN',
      Telugu: 'te-IN',
      Urdu: 'ur-IN',
      Marathi: 'mr-IN',
    };
    recognition.lang = langMap[language] || 'en-IN';

    recognition.onresult = (event: any) => {
      let finalStr = '';
      for (let i = 0; i < event.results.length; i++) {
        finalStr += event.results[i][0].transcript + ' ';
      }
      setSpokenTranscript(finalStr.trim());
    };

    recognition.onerror = (event: any) => {
      console.warn('Speech recognition error:', event.error);
      setIsListening(false);
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = recognition;
    recognition.start();
    setIsListening(true);
  };

  const stopVoiceRecitation = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
    setIsListening(false);
  };

  // Evaluate Oral Answer Recitation
  const handleEvaluateRecitation = async () => {
    if (!spokenTranscript.trim()) {
      alert('Please speak or record your answer recitation first.');
      return;
    }

    setIsEvaluating(true);
    try {
      const res = await fetch('/api/study-timer/oral-evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          target_answer: identifiedAnswer,
          spoken_transcript: spokenTranscript,
          language: language,
        }),
      });

      if (!res.ok) {
        throw new Error('Oral evaluation service failed');
      }

      const data: EvaluationResult = await res.json();
      setEvaluation(data);

      // Play audio feedback: "Ruko, yaha aisa nahi aisa bolna tha..."
      if (data.voice_correction_audio_prompt) {
        speakVoicePrompt(data.voice_correction_audio_prompt);
      }
    } catch (err: any) {
      alert('Evaluation error: ' + err.message);
    } finally {
      setIsEvaluating(false);
    }
  };

  const speakVoicePrompt = (text: string) => {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.95;
    utterance.pitch = 1.0;
    const voices = window.speechSynthesis.getVoices();
    const hindiOrIndianVoice = voices.find(v => v.lang.includes('hi') || v.lang.includes('IN'));
    if (hindiOrIndianVoice) {
      utterance.voice = hindiOrIndianVoice;
    }
    utterance.onstart = () => setIsPlayingAudio(true);
    utterance.onend = () => setIsPlayingAudio(false);
    window.speechSynthesis.speak(utterance);
  };

  return (
    <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '24px 16px', color: '#f3f4f6' }}>
      {/* Header */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '24px',
        background: 'linear-gradient(135deg, rgba(30, 27, 75, 0.9) 0%, rgba(15, 23, 42, 0.95) 100%)',
        border: '1px solid rgba(139, 92, 246, 0.3)',
        borderRadius: '16px',
        marginBottom: '24px',
        boxShadow: '0 8px 32px rgba(0, 0, 0, 0.4)',
      }}>
        <div>
          <div style={{ display: 'inline-block', padding: '4px 12px', background: 'rgba(168, 85, 247, 0.2)', border: '1px solid rgba(168, 85, 247, 0.5)', borderRadius: '20px', fontSize: '12px', color: '#c084fc', marginBottom: '8px' }}>
            ⚡ Real-Time OCR Camera & Voice Examination
          </div>
          <h1 style={{ fontSize: '28px', fontWeight: '800', margin: '0 0 6px 0', background: 'linear-gradient(90deg, #ffffff, #a855f7)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
            Smart Study Timer & Oral Voice Test
          </h1>
          <p style={{ margin: 0, color: '#94a3b8', fontSize: '14px' }}>
            Capture textbook answer (Hindi, Telugu, Urdu, English) → 10-Minute Study Timer → Oral Microphone Test with Red-Line Error Correction & Voice Feedback!
          </p>
        </div>

        {/* Language Selector */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <label style={{ fontSize: '12px', color: '#94a3b8' }}>Language</label>
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            style={{
              background: '#1e1b4b',
              color: '#ffffff',
              border: '1px solid rgba(139, 92, 246, 0.5)',
              borderRadius: '8px',
              padding: '8px 14px',
              fontSize: '14px',
              cursor: 'pointer',
              outline: 'none',
            }}
          >
            <option value="English">English</option>
            <option value="Hindi">हिंदी (Hindi)</option>
            <option value="Telugu">తెలుగు (Telugu)</option>
            <option value="Urdu">اردو (Urdu)</option>
            <option value="Marathi">मराठी (Marathi)</option>
          </select>
        </div>
      </div>

      {/* Progress Stepper */}
      <div style={{ display: 'flex', gap: '12px', marginBottom: '24px' }}>
        {[
          { num: 1, label: '1. Camera OCR & Identify Words' },
          { num: 2, label: '2. 10-Min Study Timer' },
          { num: 3, label: '3. Oral Voice Test & Red-Line Diff' }
        ].map(s => (
          <button
            key={s.num}
            onClick={() => setStep(s.num)}
            style={{
              flex: 1,
              padding: '12px 16px',
              borderRadius: '12px',
              border: step === s.num ? '1px solid #a855f7' : '1px solid rgba(255, 255, 255, 0.1)',
              background: step === s.num ? 'rgba(168, 85, 247, 0.15)' : 'rgba(15, 23, 42, 0.6)',
              color: step === s.num ? '#ffffff' : '#94a3b8',
              fontWeight: step === s.num ? '700' : '500',
              cursor: 'pointer',
              textAlign: 'center',
              fontSize: '14px',
              transition: 'all 0.2s ease',
            }}
          >
            {s.label}
          </button>
        ))}
      </div>

      {/* STEP 1: Camera OCR & Answer Identification */}
      {step === 1 && (
        <div style={{
          background: 'rgba(15, 23, 42, 0.8)',
          border: '1px solid rgba(255, 255, 255, 0.1)',
          borderRadius: '16px',
          padding: '24px',
          backdropFilter: 'blur(10px)',
        }}>
          <h2 style={{ fontSize: '20px', fontWeight: '700', marginBottom: '16px', color: '#f1f5f9' }}>
            📸 Step 1: Scan Answer Photo with Camera
          </h2>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
            {/* Camera Viewfinder & Image Input */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{
                position: 'relative',
                height: '320px',
                background: '#090d16',
                border: '2px dashed rgba(168, 85, 247, 0.4)',
                borderRadius: '14px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                overflow: 'hidden',
              }}>
                {cameraActive ? (
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                ) : capturedImage ? (
                  <img
                    src={capturedImage}
                    alt="Captured Answer"
                    style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                  />
                ) : (
                  <div style={{ textAlign: 'center', padding: '24px', color: '#94a3b8' }}>
                    <div style={{ fontSize: '48px', marginBottom: '12px' }}>📷</div>
                    <p style={{ margin: '0 0 6px 0', fontSize: '15px', color: '#e2e8f0', fontWeight: '600' }}>
                      Position Textbook Answer in Frame
                    </p>
                    <p style={{ margin: 0, fontSize: '13px' }}>
                      Click 'Open Camera' to scan live, or 'Upload Photo' from your device.
                    </p>
                  </div>
                )}
              </div>

              {/* Camera Action Buttons */}
              <div style={{ display: 'flex', gap: '10px' }}>
                {!cameraActive ? (
                  <button
                    onClick={startCamera}
                    style={{
                      flex: 1,
                      padding: '12px',
                      background: 'linear-gradient(135deg, #7c3aed, #4f46e5)',
                      color: '#ffffff',
                      border: 'none',
                      borderRadius: '10px',
                      fontWeight: '600',
                      cursor: 'pointer',
                    }}
                  >
                    🎥 Open Camera
                  </button>
                ) : (
                  <>
                    <button
                      onClick={capturePhoto}
                      style={{
                        flex: 2,
                        padding: '12px',
                        background: 'linear-gradient(135deg, #10b981, #059669)',
                        color: '#ffffff',
                        border: 'none',
                        borderRadius: '10px',
                        fontWeight: '700',
                        cursor: 'pointer',
                      }}
                    >
                      📸 Capture Answer
                    </button>
                    <button
                      onClick={stopCamera}
                      style={{
                        flex: 1,
                        padding: '12px',
                        background: '#334155',
                        color: '#ffffff',
                        border: 'none',
                        borderRadius: '10px',
                        fontWeight: '600',
                        cursor: 'pointer',
                      }}
                    >
                      Cancel
                    </button>
                  </>
                )}

                <label style={{
                  flex: 1,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '12px',
                  background: 'rgba(255, 255, 255, 0.08)',
                  border: '1px solid rgba(255, 255, 255, 0.2)',
                  borderRadius: '10px',
                  color: '#ffffff',
                  fontWeight: '600',
                  cursor: 'pointer',
                  textAlign: 'center',
                }}>
                  📁 Upload Photo
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileUpload}
                    style={{ display: 'none' }}
                  />
                </label>
              </div>
            </div>

            {/* Answer Text Preview & Direct Editor */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <label style={{ fontWeight: '600', fontSize: '14px', color: '#e2e8f0' }}>
                  Answer Text (Or Type / Paste to Study):
                </label>
                <button
                  onClick={() => {
                    if (language === 'Hindi') {
                      setRawText("प्रकाश संश्लेषण वह रासायनिक प्रक्रिया है जिसके द्वारा हरे पौधे सूर्य के प्रकाश और क्लोरोफिल की उपस्थिति में जल और कार्बन डाइऑक्साइड से ग्लूकोज का निर्माण करते हैं तथा ऑक्सीजन मुक्त करते हैं।");
                    } else if (language === 'Telugu') {
                      setRawText("కిరణజన్య సంయోగక్రియ అనేది ఆకుపచ్చని మొక్కలు సూర్యరశ్మి మరియు క్లోరోఫిల్ సమక్షంలో నీరు మరియు కార్బన్ డయాక్సైడ్ ఉపయోగించి ఆహారాన్ని తయారుచేసే ప్రక్రియ.");
                    } else {
                      setRawText("Trigonometry is the branch of mathematics that studies relationships between side lengths and angles of triangles. In a right-angled triangle, the sine of an angle is the ratio of opposite side to hypotenuse.");
                    }
                  }}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#a855f7',
                    fontSize: '12px',
                    cursor: 'pointer',
                    textDecoration: 'underline',
                  }}
                >
                  ⚡ Load Sample Question
                </button>
              </div>

              <textarea
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                placeholder="Once you snap the photo, OCR will parse every word here. You can also paste or edit your question answer in Hindi, Telugu, Urdu, or English..."
                rows={9}
                style={{
                  width: '100%',
                  background: '#090d16',
                  color: '#f8fafc',
                  border: '1px solid rgba(255, 255, 255, 0.15)',
                  borderRadius: '12px',
                  padding: '14px',
                  fontSize: '15px',
                  lineHeight: '1.6',
                  resize: 'none',
                  outline: 'none',
                }}
              />

              <button
                onClick={handleAnalyzeAnswer}
                disabled={isAnalyzing}
                style={{
                  width: '100%',
                  padding: '16px',
                  background: 'linear-gradient(135deg, #a855f7, #6366f1)',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '12px',
                  fontSize: '16px',
                  fontWeight: '700',
                  cursor: isAnalyzing ? 'not-allowed' : 'pointer',
                  boxShadow: '0 4px 20px rgba(168, 85, 247, 0.4)',
                  transition: 'transform 0.1s ease',
                }}
              >
                {isAnalyzing ? '🔍 Scanning & Identifying Words...' : '🚀 Identify Words & Set 10-Min Timer →'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* STEP 2: 10-Minute Study Timer Stage */}
      {step === 2 && (
        <div style={{
          background: 'rgba(15, 23, 42, 0.8)',
          border: '1px solid rgba(255, 255, 255, 0.1)',
          borderRadius: '16px',
          padding: '32px 24px',
          backdropFilter: 'blur(10px)',
          textAlign: 'center',
        }}>
          <div style={{ maxWidth: '800px', margin: '0 auto' }}>
            <div style={{ display: 'inline-block', padding: '6px 16px', background: 'rgba(16, 185, 129, 0.15)', border: '1px solid rgba(16, 185, 129, 0.4)', borderRadius: '30px', color: '#34d399', fontSize: '13px', fontWeight: '600', marginBottom: '16px' }}>
              ✓ Answer Words Identified ({identifiedWords.length} Words)
            </div>

            <h2 style={{ fontSize: '24px', fontWeight: '800', marginBottom: '8px', color: '#f8fafc' }}>
              Memorize Your Answer
            </h2>
            <p style={{ color: '#94a3b8', fontSize: '14px', marginBottom: '24px' }}>
              Read the answer carefully. The timer gives you focused preparation time before the oral recitation test.
            </p>

            {/* Answer Card */}
            <div style={{
              background: '#090d16',
              border: '1px solid rgba(168, 85, 247, 0.3)',
              borderRadius: '16px',
              padding: '24px',
              textAlign: 'left',
              fontSize: '18px',
              lineHeight: '1.8',
              color: '#f1f5f9',
              marginBottom: '32px',
              boxShadow: 'inset 0 2px 10px rgba(0, 0, 0, 0.5)',
            }}>
              {identifiedAnswer}
            </div>

            {/* Timer Display Orb */}
            <div style={{
              width: '220px',
              height: '220px',
              borderRadius: '50%',
              margin: '0 auto 32px auto',
              background: 'radial-gradient(circle, rgba(168, 85, 247, 0.2) 0%, rgba(15, 23, 42, 0.9) 80%)',
              border: `4px solid ${isTimerRunning ? '#a855f7' : 'rgba(255, 255, 255, 0.2)'}`,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: isTimerRunning ? '0 0 40px rgba(168, 85, 247, 0.5)' : 'none',
              transition: 'all 0.3s ease',
            }}>
              <span style={{ fontSize: '44px', fontWeight: '800', fontFamily: 'monospace', color: '#ffffff' }}>
                {formatTime(secondsRemaining)}
              </span>
              <span style={{ fontSize: '13px', color: '#a855f7', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '1px', marginTop: '4px' }}>
                {isTimerRunning ? 'Memorizing...' : 'Timer Paused'}
              </span>
            </div>

            {/* Timer Controls */}
            <div style={{ display: 'flex', justifyContent: 'center', gap: '14px', flexWrap: 'wrap' }}>
              <button
                onClick={() => setIsTimerRunning(!isTimerRunning)}
                style={{
                  padding: '14px 32px',
                  background: isTimerRunning ? '#ef4444' : 'linear-gradient(135deg, #10b981, #059669)',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '12px',
                  fontWeight: '700',
                  fontSize: '16px',
                  cursor: 'pointer',
                  minWidth: '160px',
                }}
              >
                {isTimerRunning ? '⏸ Pause Timer' : '▶ Start 10-Min Timer'}
              </button>

              <button
                onClick={() => {
                  setSecondsRemaining(totalSeconds);
                  setIsTimerRunning(false);
                }}
                style={{
                  padding: '14px 24px',
                  background: 'rgba(255, 255, 255, 0.08)',
                  border: '1px solid rgba(255, 255, 255, 0.2)',
                  color: '#ffffff',
                  borderRadius: '12px',
                  fontWeight: '600',
                  cursor: 'pointer',
                }}
              >
                ↺ Reset
              </button>

              {/* Fast Forward For Fast Testing */}
              <button
                onClick={() => {
                  setSecondsRemaining(5);
                  setIsTimerRunning(true);
                }}
                style={{
                  padding: '14px 20px',
                  background: 'rgba(245, 158, 11, 0.15)',
                  border: '1px solid rgba(245, 158, 11, 0.4)',
                  color: '#fbbf24',
                  borderRadius: '12px',
                  fontWeight: '600',
                  cursor: 'pointer',
                }}
              >
                ⚡ Jump to 5s Test
              </button>

              <button
                onClick={() => {
                  setIsTimerRunning(false);
                  setStep(3);
                }}
                style={{
                  padding: '14px 28px',
                  background: 'linear-gradient(135deg, #8b5cf6, #ec4899)',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '12px',
                  fontWeight: '700',
                  fontSize: '16px',
                  cursor: 'pointer',
                }}
              >
                🎙 I'm Ready: Start Oral Recitation Test →
              </button>
            </div>
          </div>
        </div>
      )}

      {/* STEP 3: Oral Voice Recitation & Red-Line Mistake Correction */}
      {step === 3 && (
        <div style={{
          background: 'rgba(15, 23, 42, 0.8)',
          border: '1px solid rgba(255, 255, 255, 0.1)',
          borderRadius: '16px',
          padding: '28px',
          backdropFilter: 'blur(10px)',
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <div>
              <h2 style={{ fontSize: '22px', fontWeight: '800', margin: '0 0 4px 0', color: '#ffffff' }}>
                🎙 Step 3: Oral Recitation Voice Test
              </h2>
              <p style={{ margin: 0, color: '#94a3b8', fontSize: '14px' }}>
                Speak the answer from memory into your microphone. Any mispronounced or missing words will be marked with a red line and corrected audibly.
              </p>
            </div>

            <button
              onClick={() => setStep(2)}
              style={{
                padding: '8px 16px',
                background: 'rgba(255, 255, 255, 0.08)',
                border: '1px solid rgba(255, 255, 255, 0.2)',
                color: '#ffffff',
                borderRadius: '8px',
                cursor: 'pointer',
                fontSize: '13px',
              }}
            >
              ← Back to Timer
            </button>
          </div>

          {/* Voice Microphone Reciter */}
          <div style={{
            background: '#090d16',
            border: `2px solid ${isListening ? '#ef4444' : 'rgba(139, 92, 246, 0.3)'}`,
            borderRadius: '16px',
            padding: '24px',
            marginBottom: '24px',
            textAlign: 'center',
            position: 'relative',
          }}>
            {isListening && (
              <div style={{
                position: 'absolute',
                top: '16px',
                right: '16px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                color: '#ef4444',
                fontSize: '13px',
                fontWeight: '700',
              }}>
                <span style={{
                  width: '10px',
                  height: '10px',
                  borderRadius: '50%',
                  background: '#ef4444',
                  display: 'inline-block',
                  animation: 'pulse 1s infinite',
                }} />
                RECORDING AUDIO...
              </div>
            )}

            <div style={{ fontSize: '50px', marginBottom: '16px' }}>
              {isListening ? '🔴' : '🎙'}
            </div>

            <div style={{ display: 'flex', justifyContent: 'center', gap: '12px', marginBottom: '20px' }}>
              {!isListening ? (
                <button
                  onClick={startVoiceRecitation}
                  style={{
                    padding: '14px 32px',
                    background: 'linear-gradient(135deg, #ef4444, #dc2626)',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '12px',
                    fontSize: '16px',
                    fontWeight: '700',
                    cursor: 'pointer',
                    boxShadow: '0 4px 20px rgba(239, 68, 68, 0.4)',
                  }}
                >
                  🎙 Start Speaking Answer
                </button>
              ) : (
                <button
                  onClick={stopVoiceRecitation}
                  style={{
                    padding: '14px 32px',
                    background: '#10b981',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '12px',
                    fontSize: '16px',
                    fontWeight: '700',
                    cursor: 'pointer',
                  }}
                >
                  ⏹ Finish Speaking
                </button>
              )}
            </div>

            {/* Live Transcript Area */}
            <div style={{ textAlign: 'left', marginTop: '12px' }}>
              <label style={{ fontSize: '13px', color: '#94a3b8', display: 'block', marginBottom: '6px' }}>
                Your Spoken Words:
              </label>
              <textarea
                value={spokenTranscript}
                onChange={(e) => setSpokenTranscript(e.target.value)}
                placeholder="Words you speak into your microphone appear here in real-time... (You can also type or edit them)"
                rows={3}
                style={{
                  width: '100%',
                  background: 'rgba(255, 255, 255, 0.05)',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                  borderRadius: '10px',
                  padding: '12px',
                  color: '#ffffff',
                  fontSize: '15px',
                  outline: 'none',
                }}
              />
            </div>

            <div style={{ marginTop: '16px' }}>
              <button
                onClick={handleEvaluateRecitation}
                disabled={isEvaluating}
                style={{
                  width: '100%',
                  padding: '16px',
                  background: 'linear-gradient(135deg, #8b5cf6, #3b82f6)',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '12px',
                  fontSize: '16px',
                  fontWeight: '700',
                  cursor: isEvaluating ? 'not-allowed' : 'pointer',
                  boxShadow: '0 4px 20px rgba(139, 92, 246, 0.4)',
                }}
              >
                {isEvaluating ? '🔍 Checking Oral Recitation...' : '⚡ Verify Oral Recitation & Mark Mistakes →'}
              </button>
            </div>
          </div>

          {/* EVALUATION RESULTS: RED LINE MISTAKES & AUDIO VOICE FEEDBACK */}
          {evaluation && (
            <div style={{
              background: '#090d16',
              border: '2px solid rgba(168, 85, 247, 0.4)',
              borderRadius: '16px',
              padding: '24px',
              animation: 'fadeIn 0.3s ease',
            }}>
              {/* Scorecard Header */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px', marginBottom: '20px', borderBottom: '1px solid rgba(255, 255, 255, 0.1)', paddingBottom: '16px' }}>
                <div>
                  <span style={{ fontSize: '13px', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '1px' }}>Oral Score</span>
                  <div style={{ fontSize: '36px', fontWeight: '900', color: evaluation.accuracy_percentage >= 80 ? '#34d399' : '#f87171' }}>
                    {evaluation.accuracy_percentage}% Accuracy
                  </div>
                  <span style={{ fontSize: '14px', color: '#c084fc', fontWeight: '600' }}>
                    Grade: {evaluation.fluency_grade}
                  </span>
                </div>

                <div style={{ display: 'flex', gap: '16px' }}>
                  <div style={{ textAlign: 'center', padding: '10px 18px', background: 'rgba(16, 185, 129, 0.1)', borderRadius: '10px', border: '1px solid rgba(16, 185, 129, 0.3)' }}>
                    <div style={{ fontSize: '20px', fontWeight: '700', color: '#34d399' }}>{evaluation.correct_words_count}</div>
                    <div style={{ fontSize: '12px', color: '#94a3b8' }}>Correct</div>
                  </div>
                  <div style={{ textAlign: 'center', padding: '10px 18px', background: 'rgba(239, 68, 68, 0.1)', borderRadius: '10px', border: '1px solid rgba(239, 68, 68, 0.3)' }}>
                    <div style={{ fontSize: '20px', fontWeight: '700', color: '#f87171' }}>{evaluation.mistakes_count}</div>
                    <div style={{ fontSize: '12px', color: '#94a3b8' }}>Mistakes (Red)</div>
                  </div>
                </div>
              </div>

              {/* Voice Prompt Playback Box */}
              {evaluation.voice_correction_audio_prompt && (
                <div style={{
                  padding: '16px',
                  background: 'rgba(239, 68, 68, 0.1)',
                  border: '1px solid rgba(239, 68, 68, 0.4)',
                  borderRadius: '12px',
                  marginBottom: '20px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '12px',
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <span style={{ fontSize: '24px' }}>📢</span>
                    <div>
                      <div style={{ fontWeight: '700', color: '#fca5a5', fontSize: '14px' }}>
                        Audio Correction Prompt:
                      </div>
                      <div style={{ color: '#ffffff', fontSize: '15px', fontWeight: '500' }}>
                        "{evaluation.voice_correction_audio_prompt}"
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={() => speakVoicePrompt(evaluation.voice_correction_audio_prompt)}
                    style={{
                      padding: '8px 16px',
                      background: '#ef4444',
                      color: '#ffffff',
                      border: 'none',
                      borderRadius: '8px',
                      fontWeight: '700',
                      cursor: 'pointer',
                      fontSize: '13px',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {isPlayingAudio ? '🔊 Speaking...' : '🔊 Replay Audio'}
                  </button>
                </div>
              )}

              {/* Interactive Word Diff with RED LINES */}
              <div>
                <h3 style={{ fontSize: '16px', fontWeight: '700', color: '#e2e8f0', marginBottom: '12px' }}>
                  Word-by-Word Analysis (Red Line = Mistake / Wrong Word):
                </h3>

                <div style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: '8px',
                  padding: '16px',
                  background: 'rgba(255, 255, 255, 0.03)',
                  borderRadius: '12px',
                  border: '1px solid rgba(255, 255, 255, 0.08)',
                  lineHeight: '2',
                }}>
                  {evaluation.word_diffs.map((w, idx) => {
                    if (w.status === 'correct') {
                      return (
                        <span
                          key={idx}
                          title="Correct!"
                          style={{
                            padding: '3px 8px',
                            background: 'rgba(16, 185, 129, 0.15)',
                            border: '1px solid rgba(16, 185, 129, 0.4)',
                            borderRadius: '6px',
                            color: '#34d399',
                            fontWeight: '600',
                          }}
                        >
                          {w.original}
                        </span>
                      );
                    } else if (w.status === 'mistake') {
                      return (
                        <span
                          key={idx}
                          title={w.feedback || 'Mispronounced'}
                          style={{
                            padding: '3px 8px',
                            background: 'rgba(239, 68, 68, 0.25)',
                            border: '1px solid #ef4444',
                            borderRadius: '6px',
                            color: '#f87171',
                            fontWeight: '700',
                            textDecoration: 'line-through',
                            textDecorationColor: '#ef4444',
                            textDecorationThickness: '2px',
                          }}
                        >
                          {w.original}
                          <small style={{ marginLeft: '4px', color: '#fca5a5', fontStyle: 'italic', fontSize: '11px', textDecoration: 'none' }}>
                            (said: {w.spoken})
                          </small>
                        </span>
                      );
                    } else {
                      // Omitted
                      return (
                        <span
                          key={idx}
                          title="Missed word!"
                          style={{
                            padding: '3px 8px',
                            background: 'rgba(245, 158, 11, 0.2)',
                            border: '1px dashed #f59e0b',
                            borderRadius: '6px',
                            color: '#fbbf24',
                            fontWeight: '600',
                            textDecoration: 'underline',
                            textDecorationColor: '#ef4444',
                            textDecorationStyle: 'wavy',
                          }}
                        >
                          {w.original} [omitted]
                        </span>
                      );
                    }
                  })}
                </div>
              </div>

              {/* Recommendation Box */}
              <div style={{ marginTop: '20px', padding: '14px', background: 'rgba(168, 85, 247, 0.1)', borderRadius: '10px', border: '1px solid rgba(168, 85, 247, 0.3)', color: '#d8b4fe', fontSize: '14px' }}>
                💡 <strong>Target 100/100 Advice:</strong> {evaluation.recommendation}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
