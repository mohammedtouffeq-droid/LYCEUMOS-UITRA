'use client';

import React, {useEffect, useState} from 'react';

interface QuizQuestion {
  id: string;
  subject: string;
  prompt: string;
  choices: string[];
  correctIndex: number;
  explanation: string;
}

const QUESTION_BANK: Record<string, QuizQuestion[]> = {
  Physics: [
    {
      id: 'p1',
      subject: 'Physics',
      prompt: 'A 4 kg object accelerates from rest under a constant net force of 12 N. What is its velocity after 5 seconds?',
      choices: ['10 m/s', '15 m/s', '20 m/s', '60 m/s'],
      correctIndex: 1,
      explanation: 'By Newton Second Law, a = F / m = 12 / 4 = 3 m/s^2. Then v = u + at = 0 + (3)(5) = 15 m/s.',
    },
    {
      id: 'p2',
      subject: 'Physics',
      prompt: 'Two resistors of 6 ohm and 3 ohm are connected in parallel across a 12 V battery. What is the total current drawn?',
      choices: ['2 A', '4 A', '6 A', '9 A'],
      correctIndex: 2,
      explanation: 'Parallel resistance R_eq = (6 * 3) / (6 + 3) = 2 ohm. By Ohm Law, I = V / R_eq = 12 / 2 = 6 A.',
    },
    {
      id: 'p3',
      subject: 'Physics',
      prompt: 'When light enters glass (n = 1.5) from air (n = 1.0), which property stays constant?',
      choices: ['Wavelength', 'Speed', 'Frequency', 'Angle relative to normal'],
      correctIndex: 2,
      explanation: 'Frequency depends only on the light source. Speed and wavelength both decrease by factor n while frequency remains constant.',
    },
    {
      id: 'p4',
      subject: 'Physics',
      prompt: 'A ball is thrown vertically upward at 20 m/s (take g = 10 m/s^2). What maximum height does it reach?',
      choices: ['10 m', '20 m', '30 m', '40 m'],
      correctIndex: 1,
      explanation: 'Using v^2 = u^2 - 2gh with v = 0 at peak: h = u^2 / (2g) = 400 / 20 = 20 m.',
    },
    {
      id: 'p5',
      subject: 'Physics',
      prompt: 'If the distance between two point charges is doubled, the electrostatic force between them becomes:',
      choices: ['Half as large', 'One-fourth as large', 'Twice as large', 'Unchanged'],
      correctIndex: 1,
      explanation: 'By Coulomb Law, F is proportional to 1 / r^2. Doubling r reduces the force to 1 / 2^2 = 1/4 of its original value.',
    },
  ],
  Mathematics: [
    {
      id: 'm1',
      subject: 'Mathematics',
      prompt: 'What is the sum of the roots of the quadratic equation 2x^2 - 7x + 3 = 0?',
      choices: ['3/2', '7/2', '-7/2', '7'],
      correctIndex: 1,
      explanation: 'For ax^2 + bx + c = 0, sum of roots = -b/a = -(-7)/2 = 7/2.',
    },
    {
      id: 'm2',
      subject: 'Mathematics',
      prompt: 'What is the derivative of f(x) = 3x^4 - 2x^2 + 5 with respect to x?',
      choices: ['12x^3 - 4x', '12x^3 - 4x + 5', '3x^3 - 2x', '12x^4 - 4x^2'],
      correctIndex: 0,
      explanation: 'Applying the power rule d/dx(x^n) = nx^(n-1): 3(4x^3) - 2(2x) + 0 = 12x^3 - 4x.',
    },
    {
      id: 'm3',
      subject: 'Mathematics',
      prompt: 'If sin(theta) = 3/5 and theta is acute, what is cos(theta)?',
      choices: ['2/5', '3/4', '4/5', '5/4'],
      correctIndex: 2,
      explanation: 'Using sin^2(theta) + cos^2(theta) = 1: cos(theta) = sqrt(1 - 9/25) = sqrt(16/25) = 4/5.',
    },
    {
      id: 'm4',
      subject: 'Mathematics',
      prompt: 'What is the 10th term of the arithmetic progression 5, 9, 13, 17, ...?',
      choices: ['37', '41', '45', '49'],
      correctIndex: 1,
      explanation: 'a_n = a_1 + (n - 1)d = 5 + (9)(4) = 5 + 36 = 41.',
    },
    {
      id: 'm5',
      subject: 'Mathematics',
      prompt: 'Evaluate the definite integral of 2x from x = 1 to x = 4.',
      choices: ['12', '15', '16', '18'],
      correctIndex: 1,
      explanation: 'Antiderivative of 2x is x^2. Evaluated from 1 to 4: 4^2 - 1^2 = 16 - 1 = 15.',
    },
  ],
  'Computer Science': [
    {
      id: 'c1',
      subject: 'Computer Science',
      prompt: 'What is the worst-case time complexity of Binary Search on a sorted array of N elements?',
      choices: ['O(1)', 'O(log N)', 'O(N)', 'O(N log N)'],
      correctIndex: 1,
      explanation: 'Binary search halves the remaining search interval at each comparison, giving O(log N) worst-case steps.',
    },
    {
      id: 'c2',
      subject: 'Computer Science',
      prompt: 'Which data structure follows Last-In, First-Out (LIFO) ordering?',
      choices: ['Queue', 'Stack', 'Linked List', 'Min-Heap'],
      correctIndex: 1,
      explanation: 'A Stack pushes and pops elements from the same top end (LIFO), used in call stacks and undo systems.',
    },
    {
      id: 'c3',
      subject: 'Computer Science',
      prompt: 'In HTTP, which status code indicates that authentication is required or failed?',
      choices: ['200', '301', '401', '503'],
      correctIndex: 2,
      explanation: 'HTTP 401 Unauthorized signals missing or invalid authentication credentials.',
    },
    {
      id: 'c4',
      subject: 'Computer Science',
      prompt: 'What is the average-case time complexity of inserting or looking up a key in a Hash Table?',
      choices: ['O(1)', 'O(log N)', 'O(N)', 'O(N^2)'],
      correctIndex: 0,
      explanation: 'With a well-distributed hash function and bounded load factor, average lookup and insert run in O(1) constant time.',
    },
    {
      id: 'c5',
      subject: 'Computer Science',
      prompt: 'Which sorting algorithm guarantees O(N log N) time even in the worst case?',
      choices: ['Bubble Sort', 'Insertion Sort', 'Merge Sort', 'Selection Sort'],
      correctIndex: 2,
      explanation: 'Merge Sort always splits the array in half and merges in linear time, guaranteeing O(N log N) worst-case performance.',
    },
  ],
  Chemistry: [
    {
      id: 'ch1',
      subject: 'Chemistry',
      prompt: 'What is the pH of a neutral aqueous solution at 25 degrees Celsius?',
      choices: ['0', '5', '7', '14'],
      correctIndex: 2,
      explanation: 'At 25 C, pure water has [H+] = 10^-7 M, so pH = -log10(10^-7) = 7.',
    },
    {
      id: 'ch2',
      subject: 'Chemistry',
      prompt: 'How many valence electrons does a neutral Carbon atom (atomic number 6) have?',
      choices: ['2', '4', '6', '8'],
      correctIndex: 1,
      explanation: 'Carbon electron configuration is 1s^2 2s^2 2p^2, giving 4 electrons in its outermost shell.',
    },
    {
      id: 'ch3',
      subject: 'Chemistry',
      prompt: 'Which type of bond forms by sharing pairs of electrons between two non-metal atoms?',
      choices: ['Ionic bond', 'Covalent bond', 'Metallic bond', 'Hydrogen bond'],
      correctIndex: 1,
      explanation: 'Covalent bonds form when non-metal atoms share valence electron pairs to achieve stable octets.',
    },
    {
      id: 'ch4',
      subject: 'Chemistry',
      prompt: 'According to Boyle Law at constant temperature, if pressure on an ideal gas doubles, its volume:',
      choices: ['Doubles', 'Halves', 'Quadruples', 'Stays constant'],
      correctIndex: 1,
      explanation: 'P1 * V1 = P2 * V2 at constant T and n. Doubling P cuts V to half.',
    },
    {
      id: 'ch5',
      subject: 'Chemistry',
      prompt: 'In the reaction Zn + CuSO4 -> ZnSO4 + Cu, which substance is oxidized?',
      choices: ['Zn', 'CuSO4', 'SO4^2-', 'Cu'],
      correctIndex: 0,
      explanation: 'Zinc loses 2 electrons (Zn -> Zn^2+ + 2e-), so Zn is oxidized while Cu^2+ is reduced.',
    },
  ],
  Biology: [
    {
      id: 'b1',
      subject: 'Biology',
      prompt: 'Which organelle produces the majority of ATP during aerobic cellular respiration?',
      choices: ['Ribosome', 'Golgi apparatus', 'Mitochondrion', 'Lysosome'],
      correctIndex: 2,
      explanation: 'Mitochondria run the Krebs cycle and oxidative phosphorylation to synthesize most cellular ATP.',
    },
    {
      id: 'b2',
      subject: 'Biology',
      prompt: 'In DNA base pairing, Adenine (A) always pairs with:',
      choices: ['Cytosine (C)', 'Guanine (G)', 'Thymine (T)', 'Uracil (U)'],
      correctIndex: 2,
      explanation: 'In double-stranded DNA, A pairs with T via two hydrogen bonds, and G pairs with C via three.',
    },
    {
      id: 'b3',
      subject: 'Biology',
      prompt: 'Which tissue transports water and dissolved minerals upward from roots to leaves in vascular plants?',
      choices: ['Phloem', 'Xylem', 'Epidermis', 'Cortex'],
      correctIndex: 1,
      explanation: 'Xylem conducts water and minerals upward through transpiration pull; phloem transports sugars.',
    },
    {
      id: 'b4',
      subject: 'Biology',
      prompt: 'How many daughter cells are produced from one parent cell after complete meiosis?',
      choices: ['2 genetically identical', '2 genetically distinct', '4 genetically distinct haploid', '4 diploid'],
      correctIndex: 2,
      explanation: 'Meiosis undergoes two rounds of division (Meiosis I & II), yielding 4 genetically distinct haploid gametes.',
    },
    {
      id: 'b5',
      subject: 'Biology',
      prompt: 'Which component of blood is primarily responsible for oxygen transport?',
      choices: ['Platelets', 'Red blood cells (hemoglobin)', 'White blood cells', 'Plasma fibrinogen'],
      correctIndex: 1,
      explanation: 'Red blood cells contain iron-rich hemoglobin that reversibly binds oxygen in the lungs and releases it to tissues.',
    },
  ],
};

export default function PracticePage() {
  const subjects = Object.keys(QUESTION_BANK);
  const [selectedSubject, setSelectedSubject] = useState<string>('Physics');
  const [customTopic, setCustomTopic] = useState<string>('');
  const [generating, setGenerating] = useState<boolean>(false);
  const [questions, setQuestions] = useState<QuizQuestion[]>(QUESTION_BANK.Physics);
  const [idx, setIdx] = useState<number>(0);
  const [picked, setPicked] = useState<Record<string, number>>({});
  const [finished, setFinished] = useState<boolean>(false);
  const [examSprint, setExamSprint] = useState<boolean>(false);
  const [secondsLeft, setSecondsLeft] = useState<number>(300);
  const [completedTotal, setCompletedTotal] = useState<number>(0);

  useEffect(() => {
    try {
      setCompletedTotal(Number(localStorage.getItem('lyceum_practice_completed') || '0'));
    } catch {}
  }, []);

  useEffect(() => {
    if (!examSprint || finished) return;
    const t = setInterval(() => {
      setSecondsLeft(prev => {
        if (prev <= 1) {
          setFinished(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [examSprint, finished]);

  function startBank(subj: string) {
    setSelectedSubject(subj);
    setQuestions(QUESTION_BANK[subj] || QUESTION_BANK.Physics);
    setIdx(0);
    setPicked({});
    setFinished(false);
    setSecondsLeft(300);
  }

  async function generateCustomQuiz(e: React.FormEvent) {
    e.preventDefault();
    const topic = customTopic.trim();
    if (!topic || generating) return;
    setGenerating(true);
    try {
      const headers: Record<string, string> = {'Content-Type': 'application/json'};
      try {
        const gk = localStorage.getItem('lyceum_gemini_api_key');
        const gr = localStorage.getItem('lyceum_groq_api_key');
        if (gk) headers['X-Gemini-Key'] = gk;
        if (gr) headers['X-Groq-Key'] = gr;
      } catch {}
      const resp = await fetch('/api/practice/generate', {
        method: 'POST',
        headers,
        body: JSON.stringify({topic, count: 5}),
      });
      const data = await resp.json();
      if (Array.isArray(data.questions) && data.questions.length > 0) {
        setSelectedSubject(`Custom: ${topic}`);
        setQuestions(data.questions);
        setIdx(0);
        setPicked({});
        setFinished(false);
        setSecondsLeft(300);
        setCustomTopic('');
      }
    } catch {}
    setGenerating(false);
  }

  function finishQuiz() {
    setFinished(true);
    const next = completedTotal + 1;
    setCompletedTotal(next);
    try {
      localStorage.setItem('lyceum_practice_completed', String(next));
    } catch {}
  }

  const current = questions[idx];
  const userChoice = current ? picked[current.id] : undefined;
  const correctCount = questions.filter(q => picked[q.id] === q.correctIndex).length;
  const accuracy = questions.length ? Math.round((correctCount / questions.length) * 100) : 0;
  const mins = Math.floor(secondsLeft / 60);
  const secs = String(secondsLeft % 60).padStart(2, '0');

  return (
    <div style={{display: 'flex', flexDirection: 'column', gap: 16, maxWidth: 960, margin: '0 auto'}}>
      {/* Subject Selector + Custom Topic Generator */}
      <section className="card" style={{padding: 18, display: 'flex', flexDirection: 'column', gap: 12}}>
        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10}}>
          <div style={{display: 'flex', gap: 6, flexWrap: 'wrap'}}>
            {subjects.map(subj => (
              <button
                key={subj}
                type="button"
                className={selectedSubject === subj ? 'btn btn-primary' : 'btn btn-ghost'}
                style={{padding: '6px 13px', fontSize: 12}}
                onClick={() => startBank(subj)}
              >
                {subj}
              </button>
            ))}
          </div>
          <div style={{display: 'flex', gap: 8, alignItems: 'center', fontSize: 12}}>
            <button
              type="button"
              className={examSprint ? 'btn btn-primary' : 'btn btn-ghost'}
              style={{padding: '6px 12px', fontSize: 12}}
              onClick={() => {
                setExamSprint(s => !s);
                setSecondsLeft(300);
              }}
            >
              {examSprint ? `Exam Sprint: ${mins}:${secs}` : 'Enable 5-Min Exam Timer'}
            </button>
            <span className="badge">Completed: {completedTotal}</span>
          </div>
        </div>

        <form onSubmit={generateCustomQuiz} style={{display: 'flex', gap: 8, flexWrap: 'wrap'}}>
          <input
            type="text"
            className="input"
            value={customTopic}
            onChange={e => setCustomTopic(e.target.value)}
            placeholder="Generate a custom 5-question quiz on ANY chapter (e.g. Thermodynamics, Python Recursion, World War II)..."
            style={{flex: 1, minWidth: 240, padding: '9px 13px', fontSize: 13}}
          />
          <button type="submit" disabled={generating} className="btn btn-primary" style={{padding: '9px 16px', fontSize: 12.5}}>
            {generating ? 'Generating...' : 'Generate Custom Quiz'}
          </button>
        </form>
      </section>

      {/* Active Question OR Summary */}
      {!finished && current ? (
        <section className="card" style={{padding: 24, display: 'flex', flexDirection: 'column', gap: 16}}>
          <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12, color: 'var(--ly-color-text-muted)', fontFamily: 'var(--ly-font-family-mono)'}}>
            <span>{selectedSubject}</span>
            <span>
              Question {idx + 1} / {questions.length}
            </span>
          </div>

          <div className="bar">
            <i style={{width: `${Math.round(((idx + 1) / questions.length) * 100)}%`}} />
          </div>

          <h2 style={{margin: 0, fontSize: 19, fontWeight: 700, lineHeight: 1.45, letterSpacing: '-0.015em'}}>
            {current.prompt}
          </h2>

          <div style={{display: 'grid', gap: 10}}>
            {current.choices.map((ch, cIdx) => {
              const isSelected = userChoice === cIdx;
              const isAnswered = userChoice !== undefined;
              const isCorrect = cIdx === current.correctIndex;
              let statusLabel = '';
              if (isAnswered && isCorrect) statusLabel = 'CORRECT';
              else if (isAnswered && isSelected && !isCorrect) statusLabel = 'INCORRECT';

              return (
                <button
                  key={cIdx}
                  type="button"
                  disabled={isAnswered}
                  onClick={() => setPicked(prev => ({...prev, [current.id]: cIdx}))}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 12,
                    padding: '13px 16px',
                    borderRadius: 12,
                    textAlign: 'left',
                    cursor: isAnswered ? 'default' : 'pointer',
                    background: isSelected
                      ? 'var(--ly-color-surface-active)'
                      : 'var(--ly-color-surface-inset)',
                    border:
                      isAnswered && isCorrect
                        ? '2px solid var(--ly-color-text-primary)'
                        : isSelected
                          ? '1px solid var(--ly-color-border-strong)'
                          : '1px solid var(--ly-color-border-default)',
                    color: 'var(--ly-color-text-primary)',
                    fontSize: 14,
                  }}
                >
                  <span>
                    <strong style={{marginRight: 10, fontFamily: 'var(--ly-font-family-mono)', opacity: 0.6}}>
                      {String.fromCharCode(65 + cIdx)}.
                    </strong>
                    {ch}
                  </span>
                  {statusLabel && <span className="badge">{statusLabel}</span>}
                </button>
              );
            })}
          </div>

          {userChoice !== undefined && (
            <div
              style={{
                padding: '14px 16px',
                borderRadius: 12,
                border: '1px solid var(--ly-color-border-strong)',
                background: 'var(--ly-color-surface-inset)',
                fontSize: 13.5,
                lineHeight: 1.6,
              }}
            >
              <div style={{fontSize: 11, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: 4, color: 'var(--ly-color-text-muted)'}}>
                {userChoice === current.correctIndex ? 'VERIFIED CORRECT — EXPLANATION' : 'STEP-BY-STEP EXPLANATION'}
              </div>
              {current.explanation}
            </div>
          )}

          <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 4}}>
            <button
              type="button"
              className="btn btn-ghost"
              disabled={idx === 0}
              onClick={() => setIdx(i => Math.max(0, i - 1))}
              style={{padding: '9px 16px', fontSize: 12.5}}
            >
              Previous
            </button>
            {idx < questions.length - 1 ? (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setIdx(i => i + 1)}
                style={{padding: '9px 20px', fontSize: 12.5}}
              >
                Next Question
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-primary"
                onClick={finishQuiz}
                style={{padding: '9px 20px', fontSize: 12.5}}
              >
                Finish &amp; Score
              </button>
            )}
          </div>
        </section>
      ) : (
        <section className="card" style={{padding: 28, display: 'flex', flexDirection: 'column', gap: 16}}>
          <div style={{fontSize: 11, fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)'}}>
            SESSION REPORT · {selectedSubject}
          </div>
          <h2 style={{margin: 0, fontSize: 32, fontWeight: 700, letterSpacing: '-0.03em'}}>
            {accuracy}% Accuracy ({correctCount} / {questions.length})
          </h2>
          <div style={{display: 'flex', flexDirection: 'column', gap: 10}}>
            {questions.map((q, i) => {
              const ok = picked[q.id] === q.correctIndex;
              return (
                <div key={q.id} style={{padding: '12px 14px', borderRadius: 12, border: '1px solid var(--ly-color-border-default)', background: 'var(--ly-color-surface-inset)'}}>
                  <div style={{display: 'flex', justifyContent: 'space-between', gap: 8, fontSize: 13, fontWeight: 600}}>
                    <span>
                      {i + 1}. {q.prompt}
                    </span>
                    <span className="badge">{ok ? 'PASS' : 'REVIEW'}</span>
                  </div>
                  <div style={{fontSize: 12.5, color: 'var(--ly-color-text-secondary)', marginTop: 6}}>
                    Answer: <strong>{q.choices[q.correctIndex]}</strong> — {q.explanation}
                  </div>
                </div>
              );
            })}
          </div>
          <div>
            <button type="button" className="btn btn-primary" style={{padding: '10px 20px', fontSize: 13}} onClick={() => startBank(subjects.includes(selectedSubject) ? selectedSubject : 'Physics')}>
              Retry Practice Session
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
