/**
 * Lyceum — Physics Learning Engine (Unit Normalization & Dimensional Validation)
 *
 * Key guarantees:
 * - Converts common educational units to SI (g/mg/kg, km/h/cm/s/m/s, cm/s²/m/s², ms/min/h, mA/A, kΩ/Ω, cm/mm/km/m)
 * - Rejects invalid physical dimensions (e.g., acceleration supplied in m/s) with clear explanation
 * - NEVER falls back to an unrelated generic lesson when a specific calculation has invalid/missing inputs
 * - Full teaching-mode metadata (finalAnswer, hint, commonMistakes, basicsIntro, simpler)
 */

import type { TutorLanguage } from './tutorKnowledgeEngine';

export interface PhysicsEngineResult {
  topicId: string;
  topicTitle: string;
  classification: 'Deterministic Computation' | 'Reviewed Educational Material' | 'Clarification Needed';
  sourceLabel: string;
  answer: string;
  formulaUsed: string;
  finalAnswer?: string;
  hint?: string;
  commonMistakes?: string;
  basicsIntro?: string;
  simpler?: string;
  isValidationOrClarification?: boolean;
}

function normalizePhys(raw: string): string {
  return raw
    .replace(/[−–—]/g, '-')
    .replace(/²/g, '^2')
    .replace(/⁻¹/g, '^-1')
    .replace(/⁻²/g, '^-2');
}

function fmt(n: number): string {
  if (Math.abs(n) < 1e-12) return '0';
  if (Number.isInteger(n)) return String(n);
  return String(Math.round(n * 10000) / 10000);
}

interface ConvertedVal {
  si: number;
  raw: number;
  unit: string;
  note: string;
}

function parseMassKg(q: string): ConvertedVal | null {
  const m =
    q.match(/(?:mass|m)\s*(?:=|of|is|:)?\s*(-?\d+(?:\.\d+)?)\s*(kg|kilograms?|mg|milligrams?|g|grams?)\b(?!\s*\/\s*mol)/i) ||
    q.match(/(-?\d+(?:\.\d+)?)\s*(kg|kilograms?|mg|milligrams?|g|grams?)\b(?!\s*\/\s*mol)/i);
  if (!m) return null;
  const raw = Number(m[1]);
  const u = m[2].toLowerCase();
  if (u.startsWith('kg') || u.startsWith('kilogram')) {
    return { si: raw, raw, unit: 'kg', note: `${raw} kg` };
  }
  if (u.startsWith('mg') || u.startsWith('milligram')) {
    const si = raw / 1_000_000;
    return { si, raw, unit: 'mg', note: `${raw} mg = ${fmt(si)} kg` };
  }
  const si = raw / 1000;
  return { si, raw, unit: 'g', note: `${raw} g = ${fmt(si)} kg` };
}

function detectBadAccelerationUnit(q: string): string | null {
  // Check if acceleration is explicitly labelled with a non-acceleration unit (e.g., m/s, km/h, kg)
  const bad = q.match(
    /(?:acceleration|accel|\ba\b)\s*(?:=|of|is|at|:)?\s*(-?\d+(?:\.\d+)?)\s*(m\/s(?!\^2|2|\s*\^\s*2)|km\/hr?|kmph|cm\/s(?!\^2|2)|kg|g|N|J|s)\b/i
  );
  if (bad) return `${bad[1]} ${bad[2]}`;
  return null;
}

function parseAccelerationMs2(q: string): ConvertedVal | null {
  const m =
    q.match(/(?:acceleration|accel|\ba\b)\s*(?:=|of|is|at|:)?\s*(-?\d+(?:\.\d+)?)\s*(m\/s\^2|m\/s2|m\s*s\^-2|cm\/s\^2|cm\/s2)\b/i) ||
    q.match(/(-?\d+(?:\.\d+)?)\s*(m\/s\^2|m\/s2|m\s*s\^-2|cm\/s\^2|cm\/s2)\b/i);
  if (!m) return null;
  const raw = Number(m[1]);
  const u = m[2].replace(/\s+/g, '').toLowerCase();
  if (u.startsWith('cm')) {
    const si = raw / 100;
    return { si, raw, unit: 'cm/s²', note: `${raw} cm/s² = ${fmt(si)} m/s²` };
  }
  return { si: raw, raw, unit: 'm/s²', note: `${raw} m/s²` };
}

function detectBadVelocityUnit(q: string): string | null {
  const bad = q.match(
    /(?:initial\s+velocity|velocity|speed|\bu\b|\bv\b)\s*(?:=|of|is|at|:)?\s*(-?\d+(?:\.\d+)?)\s*(m\/s\^2|m\/s2|kg|N|J|Hz)\b/i
  );
  if (bad) return `${bad[1]} ${bad[2]}`;
  return null;
}

function parseVelocityMs(q: string, requireInitialLabel = false): ConvertedVal | null {
  const labelRe = requireInitialLabel
    ? /(?:initial\s+velocity|\bu\b)\s*(?:=|of|is|at|:)?\s*(-?\d+(?:\.\d+)?)\s*(m\/s(?!\^2|2)|m\s*s\^-1|km\/hr?|kmph|cm\/s(?!\^2|2))\b/i
    : /(?:velocity|speed|\bv\b|\bu\b)\s*(?:=|of|is|at|:)?\s*(-?\d+(?:\.\d+)?)\s*(m\/s(?!\^2|2)|m\s*s\^-1|km\/hr?|kmph|cm\/s(?!\^2|2))\b/i;
  const fallbackRe = /(-?\d+(?:\.\d+)?)\s*(m\/s(?!\^2|2)|m\s*s\^-1|km\/hr?|kmph|cm\/s(?!\^2|2))\b/i;
  const m = q.match(labelRe) || (requireInitialLabel ? null : q.match(fallbackRe));
  if (!m) return null;
  const raw = Number(m[1]);
  const u = m[2].replace(/\s+/g, '').toLowerCase();
  if (u.startsWith('km')) {
    const si = raw / 3.6;
    return { si, raw, unit: 'km/h', note: `${raw} km/h = ${fmt(si)} m/s` };
  }
  if (u.startsWith('cm')) {
    const si = raw / 100;
    return { si, raw, unit: 'cm/s', note: `${raw} cm/s = ${fmt(si)} m/s` };
  }
  return { si: raw, raw, unit: 'm/s', note: `${raw} m/s` };
}

function parseTimeSec(q: string): ConvertedVal | null {
  const m =
    q.match(/(?:time|\bt\b)\s*(?:=|of|is|for|:)?\s*(-?\d+(?:\.\d+)?)\s*(ms|s|sec|seconds?|min|minutes?|h|hr|hours?)\b(?!\/)/i) ||
    q.match(/\bfor\s+(-?\d+(?:\.\d+)?)\s*(ms|s|sec|seconds?|min|minutes?|h|hr|hours?)\b(?!\/)/i);
  if (!m) return null;
  const raw = Number(m[1]);
  const u = m[2].toLowerCase();
  if (u === 'ms') return { si: raw / 1000, raw, unit: 'ms', note: `${raw} ms = ${fmt(raw / 1000)} s` };
  if (u.startsWith('min')) return { si: raw * 60, raw, unit: 'min', note: `${raw} min = ${fmt(raw * 60)} s` };
  if (u.startsWith('h')) return { si: raw * 3600, raw, unit: 'h', note: `${raw} h = ${fmt(raw * 3600)} s` };
  return { si: raw, raw, unit: 's', note: `${raw} s` };
}

function parseCurrentA(q: string): ConvertedVal | null {
  const m =
    q.match(/(?:current|\bi\b)\s*(?:=|of|is|:)?\s*(-?\d+(?:\.\d+)?)\s*(mA|A|amps?|amperes?)\b/i) ||
    q.match(/(-?\d+(?:\.\d+)?)\s*(mA|amps?|amperes?)\b/i);
  if (!m) return null;
  const raw = Number(m[1]);
  if (m[2] === 'mA' || m[2].toLowerCase() === 'ma') {
    return { si: raw / 1000, raw, unit: 'mA', note: `${raw} mA = ${fmt(raw / 1000)} A` };
  }
  return { si: raw, raw, unit: 'A', note: `${raw} A` };
}

function parseResistanceOhm(q: string): ConvertedVal | null {
  const m =
    q.match(/(?:resistance|\br\b)\s*(?:=|of|is|:)?\s*(-?\d+(?:\.\d+)?)\s*(kohm|kohms|kΩ|ohm|ohms|Ω)/i) ||
    q.match(/(-?\d+(?:\.\d+)?)\s*(kohm|kohms|kΩ|ohm|ohms|Ω)/i);
  if (!m) return null;
  const raw = Number(m[1]);
  if (m[2].toLowerCase().startsWith('k')) {
    return { si: raw * 1000, raw, unit: 'kΩ', note: `${raw} kΩ = ${fmt(raw * 1000)} Ω` };
  }
  return { si: raw, raw, unit: 'Ω', note: `${raw} Ω` };
}

function parseFrequencyHz(q: string): ConvertedVal | null {
  const m = q.match(/(?:(?:frequency|\bf\b)\s*(?:=|of|is|:)?\s*)?(-?\d+(?:\.\d+)?)\s*(MHz|kHz|Hz)\b/i);
  if (!m) return null;
  const raw = Number(m[1]);
  const u = m[2].toLowerCase();
  if (u === 'mhz') return { si: raw * 1e6, raw, unit: 'MHz', note: `${raw} MHz = ${fmt(raw * 1e6)} Hz` };
  if (u === 'khz') return { si: raw * 1000, raw, unit: 'kHz', note: `${raw} kHz = ${fmt(raw * 1000)} Hz` };
  return { si: raw, raw, unit: 'Hz', note: `${raw} Hz` };
}

function parseWavelengthM(q: string): ConvertedVal | null {
  const m = q.match(/(?:wavelength|λ|lambda)\s*(?:=|of|is|:)?\s*(-?\d+(?:\.\d+)?)\s*(km|cm|mm|m)\b/i);
  if (!m) return null;
  const raw = Number(m[1]);
  const u = m[2].toLowerCase();
  if (u === 'km') return { si: raw * 1000, raw, unit: 'km', note: `${raw} km = ${fmt(raw * 1000)} m` };
  if (u === 'cm') return { si: raw / 100, raw, unit: 'cm', note: `${raw} cm = ${fmt(raw / 100)} m` };
  if (u === 'mm') return { si: raw / 1000, raw, unit: 'mm', note: `${raw} mm = ${fmt(raw / 1000)} m` };
  return { si: raw, raw, unit: 'm', note: `${raw} m` };
}

function tryPhysicsCalculation(rawQ: string, lang: TutorLanguage): PhysicsEngineResult | null {
  const q = normalizePhys(rawQ);
  const lower = q.toLowerCase();
  const hasNumbers = /\d/.test(q);
  const isCalcIntent = /\b(find|calculate|compute|what\s+is|determine|solve|for)\b|=/i.test(lower) && hasNumbers;

  // 1. Newton's Second Law: F = m * a
  if (/force|newton|f\s*=\s*m/i.test(lower) && hasNumbers) {
    const badAcc = detectBadAccelerationUnit(q);
    if (badAcc) {
      return {
        topicId: 'physics-newton',
        topicTitle: "Newton's Second Law (Dimensional Validation)",
        classification: 'Clarification Needed',
        sourceLabel: `Physics Dimensional Validator (${lang})`,
        formulaUsed: 'F = m · a  ([a] = L T⁻² in m/s²)',
        isValidationOrClarification: true,
        answer:
          `Invalid acceleration unit: "${badAcc}" has the wrong physical dimension for acceleration.\n` +
          `Acceleration is rate of change of velocity and requires units of m/s² (or cm/s²), whereas m/s is a velocity unit.\n` +
          `Please clarify the acceleration in m/s² so F = m · a can be computed reliably.`,
      };
    }

    const m = parseMassKg(q);
    const a = parseAccelerationMs2(q);
    if (m && a) {
      if (m.si <= 0) {
        return {
          topicId: 'physics-newton',
          topicTitle: "Newton's Second Law (Input Validation)",
          classification: 'Clarification Needed',
          sourceLabel: `Deterministic Computation · Physics Validator (${lang})`,
          formulaUsed: 'F = m · a (requires mass m > 0)',
          isValidationOrClarification: true,
          answer: `Invalid physical input: mass m = ${m.raw} ${m.unit} must be strictly positive (m > 0). Please provide a positive mass.`,
        };
      }
      const f = m.si * a.si;
      const fStr = fmt(f);
      const conversions = [m.unit !== 'kg' ? m.note : '', a.unit !== 'm/s²' ? a.note : ''].filter(Boolean);
      const convLine = conversions.length ? `Unit conversion to SI: ${conversions.join('; ')}.\n` : '';
      return {
        topicId: 'physics-newton',
        topicTitle: "Newton's Second Law Calculation",
        classification: 'Deterministic Computation',
        sourceLabel: `Deterministic Computation · Physics Mechanics Solver (${lang})`,
        formulaUsed: 'F = m · a',
        finalAnswer: `${fStr} N`,
        hint: `Hint (Answer withheld): First convert all values to SI units (${m.note}; ${a.note}), then apply Newton's Second Law F = m · a.`,
        commonMistakes:
          'Common Newton’s 2nd Law mistakes:\n1. Plugging mass in grams directly into F = m · a without converting g → kg (÷ 1000).\n2. Using velocity (m/s) instead of acceleration (m/s²).',
        basicsIntro: "Newton's Second Law links net force to mass (in kg) and acceleration (in m/s²): F = m · a, giving Newtons (1 N = 1 kg·m/s²).",
        simpler: `Convert to standard units (${m.note}, ${a.note}), then multiply mass × acceleration to get force in Newtons: ${fStr} N.`,
        answer:
          `Given: mass m = ${m.raw} ${m.unit}, acceleration a = ${a.raw} ${a.unit}.\n` +
          convLine +
          `Assumption: Net force acts along the direction of acceleration in an inertial frame.\n` +
          `Formula: F = m · a\n` +
          `Calculation: F = (${fmt(m.si)} kg)(${fmt(a.si)} m/s²) = ${fStr} N (Newtons).`,
      };
    }

    if (isCalcIntent) {
      return {
        topicId: 'physics-newton',
        topicTitle: "Newton's Second Law (Clarification Needed)",
        classification: 'Clarification Needed',
        sourceLabel: `Physics Dimensional Validator (${lang})`,
        formulaUsed: 'F = m · a',
        isValidationOrClarification: true,
        answer:
          'Cannot compute Force cleanly: please provide both a valid mass (e.g., 5 kg or 500 g) and a valid acceleration in m/s² (not m/s). Lyceum will not substitute a generic lesson for an incomplete or invalid calculation.',
      };
    }
  }

  // 2. Kinetic Energy: KE = 1/2 m v^2
  if (/kinetic energy|\bke\b/i.test(lower) && hasNumbers) {
    const badVel = detectBadVelocityUnit(q);
    if (badVel) {
      return {
        topicId: 'physics-energy',
        topicTitle: 'Kinetic Energy (Dimensional Validation)',
        classification: 'Clarification Needed',
        sourceLabel: `Physics Dimensional Validator (${lang})`,
        formulaUsed: 'KE = ½ m v²  ([v] = L T⁻¹ in m/s)',
        isValidationOrClarification: true,
        answer:
          `Invalid speed/velocity unit: "${badVel}" does not have velocity dimensions. Please supply speed in m/s, km/h, or cm/s.`,
      };
    }

    const m = parseMassKg(q);
    const v = parseVelocityMs(q, false);
    if (m && v) {
      if (m.si <= 0) {
        return {
          topicId: 'physics-energy',
          topicTitle: 'Kinetic Energy (Input Validation)',
          classification: 'Clarification Needed',
          sourceLabel: `Deterministic Computation · Physics Validator (${lang})`,
          formulaUsed: 'KE = ½mv²',
          isValidationOrClarification: true,
          answer: `Invalid physical input: mass m = ${m.raw} ${m.unit} must be strictly positive.`,
        };
      }
      const ke = 0.5 * m.si * v.si * v.si;
      const keStr = fmt(ke);
      const conversions = [m.unit !== 'kg' ? m.note : '', v.unit !== 'm/s' ? v.note : ''].filter(Boolean);
      const convLine = conversions.length ? `Unit conversion to SI: ${conversions.join('; ')}.\n` : '';
      return {
        topicId: 'physics-energy',
        topicTitle: 'Kinetic Energy Calculation',
        classification: 'Deterministic Computation',
        sourceLabel: `Deterministic Computation · Work & Energy Solver (${lang})`,
        formulaUsed: 'KE = ½ m v²',
        finalAnswer: `${keStr} J`,
        hint: `Hint (Answer withheld): First convert to SI units (${m.note}; ${v.note}), square the speed v² first, then multiply by ½ × m.`,
        commonMistakes:
          'Common Kinetic Energy mistakes:\n1. Forgetting to convert km/h to m/s (divide by 3.6) before squaring.\n2. Forgetting the ½ factor or forgetting to square v.',
        basicsIntro: 'Kinetic energy depends linearly on mass (kg) and quadratically on speed (m/s): KE = ½ m v² (Joules).',
        simpler: `Put values into SI (${m.note}, ${v.note}), square the speed, multiply by mass, and take half → ${keStr} J.`,
        answer:
          `Given: m = ${m.raw} ${m.unit}, v = ${v.raw} ${v.unit}.\n` +
          convLine +
          `Formula: KE = ½ m v² (non-relativistic limit v ≪ c).\n` +
          `Calculation: KE = 0.5 × ${fmt(m.si)} × (${fmt(v.si)})² = ${keStr} J (Joules).`,
      };
    }

    if (isCalcIntent) {
      return {
        topicId: 'physics-energy',
        topicTitle: 'Kinetic Energy (Clarification Needed)',
        classification: 'Clarification Needed',
        sourceLabel: `Physics Dimensional Validator (${lang})`,
        formulaUsed: 'KE = ½ m v²',
        isValidationOrClarification: true,
        answer:
          'Cannot compute Kinetic Energy cleanly: please provide both mass (e.g., 5 kg or 500 g) and speed (e.g., 10 m/s or 36 km/h).',
      };
    }
  }

  // 3. Kinematics: v = u + at, s = ut + 1/2 a t^2
  if (/velocity|kinematic|displacement|initial velocity|motion|acceleration/i.test(lower) && hasNumbers) {
    const badAcc = detectBadAccelerationUnit(q);
    if (badAcc) {
      return {
        topicId: 'physics-motion',
        topicTitle: 'Kinematics (Dimensional Validation)',
        classification: 'Clarification Needed',
        sourceLabel: `Physics Dimensional Validator (${lang})`,
        formulaUsed: 'v = u + at;  s = ut + ½at²  ([a] = m/s²)',
        isValidationOrClarification: true,
        answer:
          `Invalid acceleration unit: "${badAcc}" is not an acceleration unit. Acceleration must be in m/s² (or cm/s²), whereas m/s measures velocity.`,
      };
    }

    const u = parseVelocityMs(q, true);
    const a = parseAccelerationMs2(q);
    const t = parseTimeSec(q);
    if (u && a && t) {
      if (t.si < 0) {
        return {
          topicId: 'physics-motion',
          topicTitle: 'Kinematics (Input Validation)',
          classification: 'Clarification Needed',
          sourceLabel: `Deterministic Computation · Physics Validator (${lang})`,
          formulaUsed: 'v = u + at (requires t ≥ 0)',
          isValidationOrClarification: true,
          answer: `Invalid physical input: elapsed time t = ${t.raw} ${t.unit} cannot be negative.`,
        };
      }
      const v = u.si + a.si * t.si;
      const s = u.si * t.si + 0.5 * a.si * t.si * t.si;
      const vStr = fmt(v);
      const sStr = fmt(s);
      return {
        topicId: 'physics-motion',
        topicTitle: 'Constant-Acceleration Kinematics',
        classification: 'Deterministic Computation',
        sourceLabel: `Deterministic Computation · Kinematics Solver (${lang})`,
        formulaUsed: 'v = u + at;  s = ut + ½at²',
        finalAnswer: `${vStr} m/s`,
        hint: `Hint (Answer withheld): Ensure u (${u.note}), a (${a.note}), and t (${t.note}) are in SI units, then compute v = u + at first and s = ut + ½at² second.`,
        commonMistakes: 'Forgetting to square t in ½at² or mixing km/h with seconds.',
        basicsIntro: 'For uniform acceleration in a straight line, velocity increases linearly (v = u + at) and displacement is s = ut + ½at².',
        simpler: `Start at ${fmt(u.si)} m/s, add acceleration × time for final speed (${vStr} m/s), and use s = ut + ½at² for distance (${sStr} m).`,
        answer:
          `Given: u = ${u.note}, a = ${a.note}, t = ${t.note}.\n` +
          `Assumption: Uniform (constant) acceleration along a straight line.\n` +
          `1. Final velocity: v = u + at = ${fmt(u.si)} + (${fmt(a.si)})(${fmt(t.si)}) = ${vStr} m/s.\n` +
          `2. Displacement: s = ut + ½at² = (${fmt(u.si)})(${fmt(t.si)}) + 0.5(${fmt(a.si)})(${fmt(t.si)}²) = ${sStr} m.`,
      };
    }

    if (isCalcIntent && !/explain|what is|define/i.test(lower)) {
      return {
        topicId: 'physics-motion',
        topicTitle: 'Kinematics (Clarification Needed)',
        classification: 'Clarification Needed',
        sourceLabel: `Physics Dimensional Validator (${lang})`,
        formulaUsed: 'v = u + at;  s = ut + ½at²',
        isValidationOrClarification: true,
        answer:
          'Incomplete or invalid kinematics parameters: please supply initial velocity u (m/s or km/h), constant acceleration a (m/s²), and time t (s, min, or h).',
      };
    }
  }

  // 4. Ohm's Law: V = I * R
  if (/ohm|voltage|current|resistance/i.test(lower) && hasNumbers) {
    const i = parseCurrentA(q);
    const r = parseResistanceOhm(q);
    if (i && r) {
      if (r.si < 0) {
        return {
          topicId: 'physics-electricity',
          topicTitle: "Ohm's Law (Input Validation)",
          classification: 'Clarification Needed',
          sourceLabel: `Deterministic Computation · Physics Validator (${lang})`,
          formulaUsed: 'V = I · R',
          isValidationOrClarification: true,
          answer: `Invalid physical input: resistance R = ${r.raw} ${r.unit} cannot be negative for a passive resistor.`,
        };
      }
      const v = i.si * r.si;
      const p = v * i.si;
      const vStr = fmt(v);
      const pStr = fmt(p);
      return {
        topicId: 'physics-electricity',
        topicTitle: "Ohm's Law & Electrical Power",
        classification: 'Deterministic Computation',
        sourceLabel: `Deterministic Computation · Electricity Solver (${lang})`,
        formulaUsed: 'V = I · R;  P = V · I',
        finalAnswer: `${vStr} V`,
        hint: `Hint (Answer withheld): Convert current (${i.note}) to Amperes and resistance (${r.note}) to Ohms, then multiply using V = I · R.`,
        commonMistakes: 'Forgetting to convert mA → A (÷ 1000) or kΩ → Ω (× 1000).',
        basicsIntro: "Ohm's Law states V = I · R for an ohmic conductor at constant temperature, and electrical power is P = V · I.",
        simpler: `Multiply current (${fmt(i.si)} A) by resistance (${fmt(r.si)} Ω) to get voltage (${vStr} V), then multiply V × I for power (${pStr} W).`,
        answer:
          `Given: Current I = ${i.note}, Resistance R = ${r.note}.\n` +
          `1. Voltage: V = I · R = (${fmt(i.si)} A)(${fmt(r.si)} Ω) = ${vStr} V.\n` +
          `2. Power dissipated: P = V · I = (${vStr} V)(${fmt(i.si)} A) = ${pStr} W.`,
      };
    }
  }

  // 5. Wave Speed: v = f * lambda
  if (/wave|frequency|wavelength/i.test(lower) && hasNumbers) {
    const f = parseFrequencyHz(q);
    const lam = parseWavelengthM(q);
    if (f && lam) {
      if (f.si <= 0 || lam.si <= 0) {
        return {
          topicId: 'physics-waves',
          topicTitle: 'Wave Equation (Input Validation)',
          classification: 'Clarification Needed',
          sourceLabel: `Deterministic Computation · Physics Validator (${lang})`,
          formulaUsed: 'v = f · λ',
          isValidationOrClarification: true,
          answer: `Invalid physical input: both frequency (${f.raw} ${f.unit}) and wavelength (${lam.raw} ${lam.unit}) must be strictly positive.`,
        };
      }
      const v = f.si * lam.si;
      const vStr = fmt(v);
      return {
        topicId: 'physics-waves',
        topicTitle: 'Wave Speed Calculation',
        classification: 'Deterministic Computation',
        sourceLabel: `Deterministic Computation · Waves Solver (${lang})`,
        formulaUsed: 'v = f · λ',
        finalAnswer: `${vStr} m/s`,
        hint: `Hint (Answer withheld): Convert frequency to Hz (${f.note}) and wavelength to meters (${lam.note}), then multiply using v = f · λ.`,
        commonMistakes: 'Forgetting to convert wavelength from cm to m or frequency from kHz to Hz.',
        basicsIntro: 'Wave speed equals the number of wave crests per second (f in Hz) times the length of each wave (λ in m): v = f · λ.',
        simpler: `Multiply frequency (${fmt(f.si)} Hz) by wavelength (${fmt(lam.si)} m) to find wave speed: ${vStr} m/s.`,
        answer:
          `Given: frequency f = ${f.note}, wavelength λ = ${lam.note}.\n` +
          `Formula: v = f · λ.\n` +
          `Calculation: v = (${fmt(f.si)} Hz)(${fmt(lam.si)} m) = ${vStr} m/s.`,
      };
    }
  }

  return null;
}

const REVIEWED_PHYSICS_TOPICS: Array<{
  id: string;
  title: string;
  keywords: string[];
  formula: string;
  body: string;
  hint: string;
  simpler: string;
  mistakes: string;
}> = [
  {
    id: 'physics-units',
    title: 'Units and Measurements (SI System & Dimensions)',
    keywords: ['unit', 'units', 'measurement', 'dimensional', 'si unit', 'significant figure'],
    formula: 'Base SI: m (L), kg (M), s (T), A (I), K (Θ), mol (N), cd (J)',
    body: 'Every physical quantity requires a numerical value and a standard unit. Dimensional analysis checks equation consistency (e.g., [F] = [M L T⁻²], [Energy] = [M L² T⁻²]). Only quantities with identical dimensions can be added or equated.',
    hint: 'Express every derived quantity in terms of base dimensions M, L, and T first.',
    simpler: 'Units tell you what you are measuring; dimensions check that both sides of a physics formula measure the same physical thing.',
    mistakes: 'Adding quantities with different dimensions or forgetting unit conversions before multiplying.',
  },
  {
    id: 'physics-motion',
    title: 'Motion & Kinematics (1D and 2D)',
    keywords: ['kinematics', 'motion', 'displacement', 'velocity', 'acceleration', 'projectile'],
    formula: 'v = u + at  |  s = ut + ½at²  |  v² = u² + 2as',
    body: 'Displacement is the shortest vector from start to finish; velocity is the rate of change of displacement; acceleration is the rate of change of velocity. The three kinematic equations hold ONLY when acceleration a is constant.',
    hint: 'List which of u, v, a, s, t are known and pick the equation missing the one variable you do not need.',
    simpler: 'Velocity is how fast position changes; acceleration is how fast velocity changes.',
    mistakes: 'Using constant-acceleration equations when acceleration varies with time, or confusing speed with acceleration.',
  },
  {
    id: 'physics-newton',
    title: "Newton's Laws of Motion",
    keywords: ['newton', 'second law', 'first law', 'third law', 'inertia', 'momentum', 'f = ma'],
    formula: 'F_net = dp/dt = m · a  (for constant mass)',
    body:
      "1. First Law (Inertia): A body remains at rest or in uniform motion unless acted on by a net external force.\n2. Second Law: The rate of change of momentum is proportional to the net applied force: F_net = m·a (SI unit: 1 N = 1 kg·m/s²).\n3. Third Law: Every action has an equal and opposite reaction acting on two different bodies.\nWorked Example: A 5 kg block accelerated at 3 m/s² requires F_net = 5 × 3 = 15 N.",
    hint: 'Draw a Free Body Diagram first, find the net force along the axis of motion, then set F_net = m · a.',
    simpler: 'Objects resist changes to motion (inertia); pushing harder accelerates more, heavier mass accelerates less (F = ma); forces always come in equal opposite pairs.',
    mistakes: 'Cancelling action-reaction forces as if they act on the same object.',
  },
  {
    id: 'physics-wep',
    title: 'Work, Energy and Power',
    keywords: ['work', 'energy', 'power', 'kinetic', 'potential', 'conservation of energy', 'joule', 'watt'],
    formula: 'W = F·d·cosθ  |  KE = ½mv²  |  PE = mgh  |  P = W/t',
    body: 'Mechanical work is W = F d cosθ (zero when force is perpendicular to displacement). By the Work-Energy Theorem, net work equals change in kinetic energy (W_net = ΔKE). Power measures work done per unit time (1 W = 1 J/s).',
    hint: 'Check the angle θ between force and displacement before computing W = F d cosθ.',
    simpler: 'Work transfers energy; kinetic energy is energy of motion (½mv²); power is how fast work is done.',
    mistakes: 'Forgetting cosθ when force is at an angle to motion.',
  },
  {
    id: 'physics-gravitation',
    title: 'Gravitation & Orbital Mechanics',
    keywords: ['gravitation', 'gravity', 'escape velocity', 'kepler', 'orbital'],
    formula: 'F = G m₁m₂ / r²  |  v_esc = √(2GM/R)',
    body: 'Newton’s Law of Universal Gravitation states every two masses attract with F = G m₁m₂ / r² (G = 6.674 × 10⁻¹¹ N·m²/kg²). Near Earth’s surface, g = GM/R² ≈ 9.8 m/s², and escape velocity is v_esc = √(2gR) ≈ 11.2 km/s.',
    hint: 'Measure r from center to center of the two masses, not from the surface.',
    simpler: 'Every two masses pull each other; double the distance and the pull becomes one-fourth as strong.',
    mistakes: 'Using altitude h instead of total distance R + h from Earth’s center.',
  },
  {
    id: 'physics-oscillations',
    title: 'Oscillations & Simple Harmonic Motion (SHM)',
    keywords: ['oscillation', 'shm', 'pendulum', 'simple harmonic', 'restoring force'],
    formula: 'F = −kx  |  a = −ω²x  |  T = 2π√(L/g)',
    body: 'In Simple Harmonic Motion, restoring acceleration is proportional to displacement and directed toward equilibrium (a = −ω²x). For a small-angle simple pendulum, period T = 2π√(L/g) is independent of bob mass.',
    hint: 'Check that restoring force always points opposite to displacement (the minus sign in F = −kx).',
    simpler: 'The farther you pull a spring or pendulum from center, the harder it pulls back toward center.',
    mistakes: 'Assuming a heavier pendulum bob swings faster (period depends on length L, not mass).',
  },
  {
    id: 'physics-waves',
    title: 'Waves & Sound',
    keywords: ['wave', 'waves', 'wavelength', 'frequency', 'doppler', 'sound'],
    formula: 'v = f · λ  |  f = 1/T',
    body: 'Waves transfer energy without net transport of matter. Wave speed links frequency and wavelength via v = fλ. Transverse waves oscillate perpendicular to propagation (light); longitudinal waves oscillate parallel (sound in air).',
    hint: 'Remember frequency is set by the source while wave speed is set by the medium.',
    simpler: 'Wave speed = how many waves pass per second (f) × length of each wave (λ).',
    mistakes: 'Assuming wave frequency changes when a wave enters a new medium (speed and wavelength change, frequency stays constant).',
  },
  {
    id: 'physics-electricity',
    title: 'Electricity & Circuits',
    keywords: ['electricity', 'ohm', 'resistor', 'current', 'voltage', 'circuit', 'kirchhoff'],
    formula: 'V = I·R  |  P = V·I = I²R  |  R_series = ΣRᵢ  |  1/R_par = Σ(1/Rᵢ)',
    body: 'Electric current I = Q/t (Amperes) flows under potential difference V (Volts). For ohmic conductors at constant temperature, V = IR. Series resistors share the same current; parallel resistors share the same voltage.',
    hint: 'Identify whether resistors share the same current (series) or the same endpoints/voltage (parallel).',
    simpler: 'Voltage pushes charge, current is the flow rate, and resistance slows the flow (V = IR).',
    mistakes: 'Adding parallel resistances directly instead of adding reciprocals 1/R.',
  },
  {
    id: 'physics-optics',
    title: 'Light & Optics (Reflection, Refraction & Lenses)',
    keywords: ['light', 'optics', 'mirror', 'lens', 'refraction', 'snell', 'focal length'],
    formula: '1/f = 1/v + 1/u (mirror)  |  1/f = 1/v − 1/u (lens)  |  n₁ sin i = n₂ sin r',
    body: 'Reflection obeys angle of incidence = angle of reflection. Refraction bends light according to Snell’s Law n₁ sin i = n₂ sin r. Always apply the New Cartesian Sign Convention consistently when solving mirror or thin-lens problems.',
    hint: 'Measure angles from the normal (perpendicular to the surface), not from the surface itself.',
    simpler: 'Light bounces at the same angle on mirrors and bends toward the normal when slowing down in denser glass/water.',
    mistakes: 'Swapping the mirror (+) and thin-lens (−) signs or forgetting object distance u is negative.',
  },
];

export function tryPhysicsCalculationOnly(query: string, lang: TutorLanguage): PhysicsEngineResult | null {
  return tryPhysicsCalculation(query, lang);
}

export function queryPhysicsEngine(query: string, lang: TutorLanguage): PhysicsEngineResult | null {
  const calc = tryPhysicsCalculation(query, lang);
  if (calc) return calc;

  const q = query.toLowerCase();
  if (/gibbs|free energy|enthalpy|entropy/i.test(q)) return null;
  const ordered = [
    ...REVIEWED_PHYSICS_TOPICS.filter(t => t.id !== 'physics-motion'),
    ...REVIEWED_PHYSICS_TOPICS.filter(t => t.id === 'physics-motion'),
  ];
  for (const item of ordered) {
    if (item.keywords.some(kw => q.includes(kw))) {
      return {
        topicId: item.id,
        topicTitle: item.title,
        classification: 'Reviewed Educational Material',
        sourceLabel: `Reviewed Physics Material (${lang})`,
        formulaUsed: item.formula,
        hint: `Hint: ${item.hint}`,
        commonMistakes: item.mistakes,
        basicsIntro: item.body,
        simpler: item.simpler,
        answer: `${item.title}\nKey Formula: ${item.formula}\n\n${item.body}`,
      };
    }
  }
  return null;
}
