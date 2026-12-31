/**
 * Lyceum — Chemistry Learning Engine (Semantic Quantity Parsing & Acid-Base Validation)
 *
 * Key guarantees:
 * - Order-independent semantic quantity binding (distinguishes mass g/kg/mg from molar mass g/mol)
 * - Full scientific notation coefficient preservation (e.g. 2 × 10^-3 M -> pH ≈ 2.699)
 * - Strict acid vs base differentiation ([H+]/HCl vs [OH-]/NaOH/KOH at 25 °C)
 * - Honest ambiguity rejection when chemical species or assumptions are missing
 * - Full teaching-mode metadata (finalAnswer, hint, commonMistakes, basicsIntro, simpler)
 */

import type { TutorLanguage } from './tutorKnowledgeEngine';

export interface ChemistryEngineResult {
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

const SUP_MAP: Record<string, string> = {
  '⁰': '0',
  '¹': '1',
  '²': '2',
  '³': '3',
  '⁴': '4',
  '⁵': '5',
  '⁶': '6',
  '⁷': '7',
  '⁸': '8',
  '⁹': '9',
  '⁻': '-',
  '⁺': '+',
};

function normalizeChem(raw: string): string {
  return raw
    .replace(/[−–—]/g, '-')
    .replace(/×/g, '*')
    .replace(/([⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺]+)/g, m => '^' + m.split('').map(c => SUP_MAP[c] ?? c).join(''))
    .replace(/\[H\^?\+\]/gi, '[H+]')
    .replace(/\[OH\^?-\]/gi, '[OH-]')
    .replace(/\[H3O\^?\+\]/gi, '[H3O+]')
    .replace(/\[H₃O\^?\+\]/gi, '[H3O+]');
}

function fmt(n: number, decimals = 4): string {
  if (Math.abs(n) < 1e-12) return '0';
  if (Number.isInteger(n)) return String(n);
  const factor = Math.pow(10, decimals);
  const r = Math.round(n * factor) / factor;
  return String(r);
}

interface ParsedMass {
  valueGrams: number;
  rawValue: number;
  unit: string;
  conversionNote: string;
}

interface ParsedMolarMass {
  valueGPerMol: number;
  rawValue: number;
  unit: string;
}

function extractMolarMass(q: string): { parsed: ParsedMolarMass; matchedText: string } | null {
  // Match explicit molar mass unit first: e.g. "18 g/mol", "18 g mol^-1", "0.018 kg/mol"
  const byUnit = q.match(
    /(?:(?:molar\s+mass|molecular\s+(?:mass|weight)|formula\s+mass|M)\s*(?:=|of|is|:)?\s*)?(-?\d+(?:\.\d+)?)\s*(kg\s*\/\s*mol|g\s*\/\s*mol|g\s*mol\^-1)/i
  );
  if (byUnit) {
    const raw = Number(byUnit[1]);
    const unitNorm = byUnit[2].replace(/\s+/g, '').toLowerCase();
    const isKg = unitNorm.startsWith('kg');
    return {
      parsed: {
        valueGPerMol: isKg ? raw * 1000 : raw,
        rawValue: raw,
        unit: isKg ? 'kg/mol' : 'g/mol',
      },
      matchedText: byUnit[0],
    };
  }
  return null;
}

function extractMassExcludingMolarMass(q: string, molarMatchedText?: string): ParsedMass | null {
  // Remove the molar mass phrase first so "18 g/mol" can NEVER be misread as "18 g"!
  const cleaned = molarMatchedText ? q.replace(molarMatchedText, ' ') : q;

  // Prefer explicitly labelled mass or standalone mass units NOT followed by /mol or mol
  const labelled = cleaned.match(
    /(?:mass|sample(?:\s+mass)?|weight)\s*(?:=|of|is|:)?\s*(-?\d+(?:\.\d+)?)\s*(kg|kilograms?|mg|milligrams?|g|grams?)\b(?!\s*\/\s*mol|\s*mol)/i
  );
  const unitFirst = cleaned.match(
    /(-?\d+(?:\.\d+)?)\s*(kg|kilograms?|mg|milligrams?|g|grams?)\b(?!\s*\/\s*mol|\s*mol)(?:\s*(?:of\s+[a-z0-9()]+|mass))?/i
  );
  const m = labelled || unitFirst;
  if (!m) return null;

  const rawVal = Number(m[1]);
  const unitRaw = m[2].toLowerCase();
  if (unitRaw.startsWith('kg') || unitRaw.startsWith('kilogram')) {
    return { valueGrams: rawVal * 1000, rawValue: rawVal, unit: 'kg', conversionNote: `${rawVal} kg = ${fmt(rawVal * 1000)} g` };
  }
  if (unitRaw.startsWith('mg') || unitRaw.startsWith('milligram')) {
    return { valueGrams: rawVal / 1000, rawValue: rawVal, unit: 'mg', conversionNote: `${rawVal} mg = ${fmt(rawVal / 1000)} g` };
  }
  return { valueGrams: rawVal, rawValue: rawVal, unit: 'g', conversionNote: `${rawVal} g` };
}

function extractMoles(q: string): number | null {
  const m = q.match(/(-?\d+(?:\.\d+)?)\s*(?:moles?|mol)\b(?!\s*\/\s*l|\s*l|\^-1)/i);
  if (!m) return null;
  return Number(m[1]);
}

function extractConcentrationMolarity(q: string): { value: number; display: string } | null {
  // 1. Scientific notation with coefficient: "2 * 10^-3 M", "2.5 x 10^-4 M", "[H+] = 2 * 10^-3"
  const sciCoeff = q.match(
    /(-?\d+(?:\.\d+)?)\s*(?:\*|x)\s*10\^?\(?\s*([+-]?\d+(?:\.\d+)?)\s*\)?(?:\s*(?:M\b|mol\s*\/\s*L))?/i
  );
  if (sciCoeff) {
    const coeff = Number(sciCoeff[1]);
    const exp = Number(sciCoeff[2]);
    const val = coeff * Math.pow(10, exp);
    return { value: val, display: `${coeff} × 10^(${exp}) M` };
  }

  // 2. E-notation: "2e-3 M", "1e-4 M"
  const eNot = q.match(/(-?\d+(?:\.\d+)?)[eE]([+-]?\d+)(?:\s*(?:M\b|mol\s*\/\s*L))?/);
  if (eNot) {
    const coeff = Number(eNot[1]);
    const exp = Number(eNot[2]);
    const val = coeff * Math.pow(10, exp);
    return { value: val, display: `${coeff} × 10^(${exp}) M` };
  }

  // 3. Bare power of 10: "10^-3 M" or "10^(-3) M"
  const barePow = q.match(/\b10\^?\(?\s*([+-]?\d+(?:\.\d+)?)\s*\)?(?:\s*(?:M\b|mol\s*\/\s*L))?/i);
  if (barePow) {
    const exp = Number(barePow[1]);
    const val = Math.pow(10, exp);
    return { value: val, display: `10^(${exp}) M` };
  }

  // 4. Plain decimal molarity: "0.002 M", "0.01 mol/L"
  const plain = q.match(/(-?\d+(?:\.\d+)?|\.\d+)\s*(?:M\b|mol\s*\/\s*L)/);
  if (plain) {
    const val = Number(plain[1]);
    return { value: val, display: `${val} M` };
  }

  return null;
}

function tryChemistryCalculation(rawQ: string, lang: TutorLanguage): ChemistryEngineResult | null {
  const q = normalizeChem(rawQ);
  const lower = q.toLowerCase();
  const hasCalcVerb = /\b(calculate|find|compute|what\s+is|determine|solve|how\s+many)\b|=/i.test(lower);
  const hasNumbers = /\d/.test(q);

  // 1. Mole Concept: n = m / M (or m = n * M)
  if (/mole|moles|molar mass|molecular mass|molecular weight/i.test(lower) && hasNumbers) {
    const mmRes = extractMolarMass(q);
    const massRes = extractMassExcludingMolarMass(q, mmRes?.matchedText);
    const molesVal = extractMoles(q);

    // Solve for moles: n = m / M
    if (massRes && mmRes) {
      const m = massRes.valueGrams;
      const mm = mmRes.parsed.valueGPerMol;
      if (mm <= 0 || m < 0) {
        return {
          topicId: 'chem-mole',
          topicTitle: 'Mole Concept (Input Validation)',
          classification: 'Clarification Needed',
          sourceLabel: `Deterministic Computation · Chemistry Validator (${lang})`,
          formulaUsed: 'n = m / M',
          isValidationOrClarification: true,
          answer: `Invalid input: mass (${massRes.rawValue} ${massRes.unit}) must be ≥ 0 and molar mass (${mmRes.parsed.rawValue} ${mmRes.parsed.unit}) must be strictly > 0 g/mol.`,
        };
      }
      const n = m / mm;
      const nStr = fmt(n);
      const convLine = massRes.unit !== 'g' ? `Unit conversion: ${massRes.conversionNote}.\n` : '';
      return {
        topicId: 'chem-mole',
        topicTitle: 'Mole Calculation',
        classification: 'Deterministic Computation',
        sourceLabel: `Deterministic Computation · Stoichiometry Solver (${lang})`,
        formulaUsed: 'n = mass (g) / molar mass (g/mol)',
        finalAnswer: `${nStr} mol`,
        hint: `Hint (Answer withheld): Identify the mass in grams (${massRes.conversionNote}) and the molar mass (${fmt(mm)} g/mol), then divide mass by molar mass using n = m / M.`,
        commonMistakes:
          'Common mole mistakes:\n1. Dividing molar mass by mass (M / m) instead of m / M.\n2. Confusing the unit g/mol (molar mass) with g (sample mass).\n3. Forgetting to convert kg or mg into grams first.',
        basicsIntro: 'One mole weighs M grams (the molar mass). Dividing total sample mass m (in grams) by M gives the number of moles n.',
        simpler: `Think of molar mass (${fmt(mm)} g/mol) as the weight of one pack. You have ${fmt(m)} g total — divide ${fmt(m)} by ${fmt(mm)} to count the packs (moles): ${nStr} mol.`,
        answer:
          `Given: mass m = ${massRes.rawValue} ${massRes.unit}${massRes.unit !== 'g' ? ` (${fmt(m)} g)` : ''}, molar mass M = ${mmRes.parsed.rawValue} ${mmRes.parsed.unit}.\n` +
          convLine +
          `Formula: n = m / M\n` +
          `Calculation: n = ${fmt(m)} g / ${fmt(mm)} g/mol = ${nStr} mol.\n` +
          `Number of particles = ${nStr} × 6.022 × 10²³.`,
      };
    }

    // Solve for mass: m = n * M
    if (molesVal !== null && mmRes && !massRes) {
      if (molesVal < 0 || mmRes.parsed.valueGPerMol <= 0) {
        return {
          topicId: 'chem-mole',
          topicTitle: 'Mole Concept (Input Validation)',
          classification: 'Clarification Needed',
          sourceLabel: `Deterministic Computation · Chemistry Validator (${lang})`,
          formulaUsed: 'm = n × M',
          isValidationOrClarification: true,
          answer: `Invalid input: moles must be ≥ 0 and molar mass must be > 0 g/mol.`,
        };
      }
      const massG = molesVal * mmRes.parsed.valueGPerMol;
      const mStr = fmt(massG);
      return {
        topicId: 'chem-mole',
        topicTitle: 'Mass from Moles Calculation',
        classification: 'Deterministic Computation',
        sourceLabel: `Deterministic Computation · Stoichiometry Solver (${lang})`,
        formulaUsed: 'm = n × M',
        finalAnswer: `${mStr} g`,
        hint: `Hint (Answer withheld): Multiply moles n (${molesVal} mol) by molar mass M (${fmt(mmRes.parsed.valueGPerMol)} g/mol) using m = n × M.`,
        commonMistakes: 'Dividing instead of multiplying when finding mass from moles.',
        basicsIntro: 'Total mass equals number of moles multiplied by the mass of one mole (m = n × M).',
        simpler: `Each mole weighs ${fmt(mmRes.parsed.valueGPerMol)} g, so ${molesVal} moles weigh ${molesVal} × ${fmt(mmRes.parsed.valueGPerMol)} = ${mStr} g.`,
        answer:
          `Given: moles n = ${molesVal} mol, molar mass M = ${fmt(mmRes.parsed.valueGPerMol)} g/mol.\n` +
          `Formula: m = n × M\n` +
          `Calculation: m = ${molesVal} × ${fmt(mmRes.parsed.valueGPerMol)} = ${mStr} g.`,
      };
    }

    if (hasCalcVerb) {
      return {
        topicId: 'chem-mole',
        topicTitle: 'Mole Calculation (Missing Quantity)',
        classification: 'Clarification Needed',
        sourceLabel: `Chemistry Clarification · Stoichiometry Validator (${lang})`,
        formulaUsed: 'n = m / M',
        isValidationOrClarification: true,
        answer:
          'Incomplete stoichiometry input: to compute moles (n = m / M), please specify both sample mass (e.g., 90 g or 0.09 kg) and molar mass (e.g., 18 g/mol).',
      };
    }
  }

  // 2. pH / pOH calculation (Strict species identification + full sci-notation + ambiguity rejection)
  if (/\bph\b|\bpoh\b/i.test(lower) && hasNumbers) {
    const conc = extractConcentrationMolarity(q);
    if (!conc) {
      return {
        topicId: 'chem-acids',
        topicTitle: 'pH Calculation (Missing Concentration)',
        classification: 'Clarification Needed',
        sourceLabel: `Chemistry Clarification · Acid-Base Validator (${lang})`,
        formulaUsed: 'pH = −log₁₀[H⁺]  |  pOH = −log₁₀[OH⁻]  |  pH + pOH = 14 (at 25 °C)',
        isValidationOrClarification: true,
        answer:
          'Please provide a valid molar concentration (e.g., [H⁺] = 2 × 10^-3 M or 10^-3 M NaOH at 25 °C) so pH can be computed reliably.',
      };
    }

    if (conc.value <= 0) {
      return {
        topicId: 'chem-acids',
        topicTitle: 'pH Calculation (Input Validation)',
        classification: 'Clarification Needed',
        sourceLabel: `Deterministic Computation · Chemistry Validator (${lang})`,
        formulaUsed: 'pH = −log₁₀[H⁺] (requires concentration > 0)',
        isValidationOrClarification: true,
        answer: `Invalid concentration: molar concentration (${conc.display}) must be strictly positive (> 0 M).`,
      };
    }

    // Check temperature if explicitly mentioned
    const tempMatch = q.match(/(-?\d+(?:\.\d+)?)\s*(?:°\s*c|deg\s*c|\bc\b)/i);
    if (tempMatch && Math.abs(Number(tempMatch[1]) - 25) > 0.5) {
      return {
        topicId: 'chem-acids',
        topicTitle: 'pH Calculation (Temperature Assumption Required)',
        classification: 'Clarification Needed',
        sourceLabel: `Chemistry Clarification · Acid-Base Validator (${lang})`,
        formulaUsed: 'Kw(T) = [H⁺][OH⁻] (1.0 × 10⁻¹⁴ only at 25 °C)',
        isValidationOrClarification: true,
        answer:
          `Non-standard temperature detected (${tempMatch[1]} °C). Because Kw = 1.0 × 10⁻¹⁴ (and pH + pOH = 14) applies at 25 °C, please provide Kw at ${tempMatch[1]} °C or specify 25 °C.`,
      };
    }

    // Reject weak acids/bases without Ka/Kb
    if (/\b(ch3cooh|acetic|nh3|nh4oh|ammonia|hf|hcooh|formic|hcn|weak\s+acid|weak\s+base)\b/i.test(lower)) {
      return {
        topicId: 'chem-acids',
        topicTitle: 'pH Calculation (Weak Electrolyte Requires Ka/Kb)',
        classification: 'Clarification Needed',
        sourceLabel: `Chemistry Clarification · Acid-Base Validator (${lang})`,
        formulaUsed: 'Weak acid/base requires Ka or Kb equilibrium calculation',
        isValidationOrClarification: true,
        answer:
          'This appears to be a weak acid or weak base, which does not fully dissociate. Please supply its dissociation constant (Ka or Kb) rather than assuming complete dissociation.',
      };
    }

    // Reject H2SO4 ambiguity without assumption
    if (/\bh2so4\b|sulfuric\s+acid|sulphuric\s+acid/i.test(lower)) {
      return {
        topicId: 'chem-acids',
        topicTitle: 'pH Calculation (Diprotic Acid Context Needed)',
        classification: 'Clarification Needed',
        sourceLabel: `Chemistry Clarification · Acid-Base Validator (${lang})`,
        formulaUsed: 'H₂SO₄ has Ka1 (strong) and Ka2 = 1.2 × 10⁻²',
        isValidationOrClarification: true,
        answer:
          'H₂SO₄ is a diprotic acid whose second dissociation (HSO₄⁻ ⇌ H⁺ + SO₄²⁻, Ka2 ≈ 1.2 × 10⁻²) is incomplete at moderate concentrations. State whether you want an exact Ka2 equilibrium calculation or the simplified complete-dissociation model.',
      };
    }

    // Identify species strictly:
    const isDirectHPlus =
      /\[h\+\]|\[h3o\+\]|hydrogen\s+ion|hydronium|proton\s+concentration/i.test(q) ||
      /\b(hcl|hno3|hbr|hi|hclo4)\b|hydrochloric\s+acid|nitric\s+acid/i.test(lower);
    const isMonoproticBase =
      /\[oh-\]|hydroxide|\b(naoh|koh|lioh|rboh|csoh)\b|sodium\s+hydroxide|potassium\s+hydroxide/i.test(lower);
    const isDiproticBase = /\b(ca\(oh\)2|ba\(oh\)2|sr\(oh\)2)\b|calcium\s+hydroxide|barium\s+hydroxide/i.test(lower);

    if (isDirectHPlus && (isMonoproticBase || isDiproticBase)) {
      return {
        topicId: 'chem-acids',
        topicTitle: 'pH Calculation (Ambiguous Mixed Species)',
        classification: 'Clarification Needed',
        sourceLabel: `Chemistry Clarification · Acid-Base Validator (${lang})`,
        formulaUsed: 'Specify single solute or neutralization volumes',
        isValidationOrClarification: true,
        answer:
          'Both acidic and basic species are mentioned without volumes for a neutralization calculation. Please specify a single species concentration or provide both volumes and molarities.',
      };
    }

    // CRITICAL FIX: Never assume unspecified molarity is [H+]!
    if (!isDirectHPlus && !isMonoproticBase && !isDiproticBase) {
      return {
        topicId: 'chem-acids',
        topicTitle: 'pH Calculation (Missing Chemical Context)',
        classification: 'Clarification Needed',
        sourceLabel: `Chemistry Clarification · Acid-Base Validator (${lang})`,
        formulaUsed: 'pH = −log₁₀[H⁺]  |  pOH = −log₁₀[OH⁻]  |  pH + pOH = 14 (25 °C)',
        isValidationOrClarification: true,
        answer:
          `Missing chemical context: a concentration of ${conc.display} alone is ambiguous.\n` +
          `Please specify whether this concentration represents:\n` +
          `• [H⁺] / [H₃O⁺] or a strong monoprotic acid (e.g., HCl, HNO₃), OR\n` +
          `• [OH⁻] or a strong base (e.g., NaOH, KOH at 25 °C), OR\n` +
          `• A weak acid/base (with Ka or Kb).\n` +
          `Lyceum will not assume an unspecified solution is H⁺.`,
      };
    }

    // Extreme dilution guard (water auto-ionization 10^-7 M matters)
    if (conc.value < 1e-6) {
      return {
        topicId: 'chem-acids',
        topicTitle: 'pH Calculation (Ultra-Dilute Auto-Ionization Guard)',
        classification: 'Clarification Needed',
        sourceLabel: `Chemistry Clarification · Acid-Base Validator (${lang})`,
        formulaUsed: '[H⁺][OH⁻] = 1.0 × 10⁻¹⁴ (include water auto-ionization)',
        isValidationOrClarification: true,
        answer:
          `Concentration ${conc.display} is below 10⁻⁶ M, where water auto-ionization ([H⁺] = 10⁻⁷ M at 25 °C) significantly affects pH. Simple −log₁₀(c) is invalid here; solve the quadratic charge-balance equation instead.`,
      };
    }

    if (isDirectHPlus) {
      const ph = -Math.log10(conc.value);
      const phStr = fmt(ph, 3);
      const nature = ph < 7 ? 'Acidic' : Math.abs(ph - 7) < 1e-6 ? 'Neutral' : 'Basic (Alkaline)';
      return {
        topicId: 'chem-acids',
        topicTitle: 'pH Calculation (Hydrogen Ion / Strong Acid)',
        classification: 'Deterministic Computation',
        sourceLabel: `Deterministic Computation · Acid-Base Solver (${lang})`,
        formulaUsed: 'pH = −log₁₀[H⁺]',
        finalAnswer: phStr,
        hint: `Hint (Answer withheld): Apply pH = −log₁₀([H⁺]) using the FULL scientific notation value ${conc.display} — remember −log₁₀(a × 10^b) = −b − log₁₀(a), not just −b!`,
        commonMistakes:
          'Common pH mistakes:\n1. Dropping the leading coefficient a in a × 10^b (e.g. writing 3 instead of 3 − log₁₀(2) for 2 × 10⁻³ M).\n2. Confusing pH with pOH.',
        basicsIntro: 'pH is the negative base-10 logarithm of the hydrogen ion concentration [H⁺] in mol/L.',
        simpler: `Split ${conc.display} into its power of 10 and leading number, take −log₁₀ of the full value, and check: pH < 7 means acidic. Result: pH ≈ ${phStr} (${nature}).`,
        answer:
          `Given: [H⁺] = ${conc.display} (ideal dilute aqueous solution at 25 °C).\n` +
          `Formula: pH = −log₁₀[H⁺]\n` +
          `Calculation: pH = −log₁₀(${conc.value}) ≈ ${phStr}.\n` +
          `Classification at 25 °C: ${nature}.`,
      };
    }

    // Strong base ([OH-], NaOH, KOH, or diprotic Ca(OH)2)
    const mult = isDiproticBase ? 2 : 1;
    const ohConc = conc.value * mult;
    const poh = -Math.log10(ohConc);
    const ph = 14 - poh;
    const pohStr = fmt(poh, 3);
    const phStr = fmt(ph, 3);
    const nature = ph > 7 ? 'Basic (Alkaline)' : Math.abs(ph - 7) < 1e-6 ? 'Neutral' : 'Acidic';
    const multNote = mult === 2 ? `Each formula unit releases 2 OH⁻ ions, so [OH⁻] = 2 × ${conc.display} = ${ohConc} M.\n` : '';

    return {
      topicId: 'chem-acids',
      topicTitle: 'pH Calculation (Strong Base / Hydroxide)',
      classification: 'Deterministic Computation',
      sourceLabel: `Deterministic Computation · Acid-Base Solver (${lang})`,
      formulaUsed: 'pOH = −log₁₀[OH⁻]  |  pH = 14 − pOH (ideal dilute aqueous solution at 25 °C)',
      finalAnswer: phStr,
      hint: `Hint (Answer withheld): Because this is a base ([OH⁻] source, not [H⁺]), first compute pOH = −log₁₀([OH⁻]) using ${conc.display}${mult === 2 ? ' (× 2 for diprotic base)' : ''}, then convert to pH using pH = 14 − pOH at 25 °C.`,
      commonMistakes:
        'Common base pH mistake: plugging [OH⁻] directly into pH = −log₁₀[H⁺] and reporting an acidic pH (< 7) for a strong base like NaOH!',
      basicsIntro: 'Strong bases supply OH⁻ ions. Find pOH = −log₁₀[OH⁻] first, then subtract from 14 at 25 °C (Kw = 1.0 × 10⁻¹⁴) to get pH.',
      simpler: `This is a base, so pH must be ABOVE 7. Step 1: find pOH = −log₁₀(${ohConc}) ≈ ${pohStr}. Step 2: pH = 14 − ${pohStr} ≈ ${phStr} (${nature}).`,
      answer:
        `Given: ${conc.display} strong base / [OH⁻] source (ideal dilute aqueous assumption at 25 °C, Kw = 1.0 × 10⁻¹⁴).\n` +
        multNote +
        `1. Compute pOH: pOH = −log₁₀[OH⁻] = −log₁₀(${ohConc}) ≈ ${pohStr}.\n` +
        `2. Convert to pH at 25 °C: pH = 14 − pOH = 14 − ${pohStr} ≈ ${phStr}.\n` +
        `Classification at 25 °C: ${nature}.`,
    };
  }

  // 3. Gibbs Free Energy: ΔG = ΔH - TΔS
  if (/gibbs|spontaneous|enthalpy|entropy/i.test(lower) && hasNumbers) {
    const dh = q.match(/(?:ΔH|dH|enthalpy)\s*(?:=|of|is)?\s*(-?\d+(?:\.\d+)?)\s*(kJ|J)\b/i);
    const ds = q.match(/(?:ΔS|dS|entropy)\s*(?:=|of|is)?\s*(-?\d+(?:\.\d+)?)\s*(kJ\/K|J\/K)/i);
    const t = q.match(/(?:T|temperature)\s*(?:=|of|is|at)?\s*(-?\d+(?:\.\d+)?)\s*(K|°?C)\b/i);
    if (dh && ds && t) {
      const dH_kJ = dh[2].toLowerCase() === 'j' ? Number(dh[1]) / 1000 : Number(dh[1]);
      const dS_kJ = ds[2].toLowerCase() === 'kj/k' ? Number(ds[1]) : Number(ds[1]) / 1000;
      const T = /c/i.test(t[2]) ? Number(t[1]) + 273.15 : Number(t[1]);
      if (T <= 0) {
        return {
          topicId: 'chem-thermo',
          topicTitle: 'Gibbs Free Energy (Input Validation)',
          classification: 'Clarification Needed',
          sourceLabel: `Deterministic Computation · Chemistry Validator (${lang})`,
          formulaUsed: 'ΔG = ΔH − TΔS (T > 0 K)',
          isValidationOrClarification: true,
          answer: `Invalid temperature: absolute temperature T = ${fmt(T)} K must be strictly positive.`,
        };
      }
      const dG = dH_kJ - T * dS_kJ;
      const dgStr = fmt(dG);
      const spont = dG < 0 ? 'Spontaneous (ΔG < 0)' : Math.abs(dG) < 1e-9 ? 'At equilibrium (ΔG = 0)' : 'Non-spontaneous (ΔG > 0)';
      return {
        topicId: 'chem-thermo',
        topicTitle: 'Gibbs Free Energy Calculation',
        classification: 'Deterministic Computation',
        sourceLabel: `Deterministic Computation · Thermodynamics Solver (${lang})`,
        formulaUsed: 'ΔG = ΔH − T·ΔS',
        finalAnswer: `${dgStr} kJ`,
        hint: `Hint (Answer withheld): Convert ΔS into kJ/K (${fmt(dS_kJ)} kJ/K) so its energy units match ΔH (${fmt(dH_kJ)} kJ), then substitute into ΔG = ΔH − T·ΔS with T = ${fmt(T)} K.`,
        commonMistakes: 'Common mistake: forgetting to divide ΔS (in J/K) by 1000 before subtracting TΔS from ΔH (in kJ).',
        basicsIntro: 'Gibbs free energy ΔG = ΔH − TΔS determines spontaneity at constant T and P: ΔG < 0 is spontaneous.',
        simpler: `Match units first (ΔS = ${fmt(dS_kJ)} kJ/K), multiply by T = ${fmt(T)} K, and subtract from ΔH = ${fmt(dH_kJ)} kJ to get ΔG = ${dgStr} kJ (${spont}).`,
        answer:
          `Given: ΔH = ${fmt(dH_kJ)} kJ, ΔS = ${ds[1]} ${ds[2]} (${fmt(dS_kJ)} kJ/K), T = ${fmt(T)} K.\n` +
          `Formula: ΔG = ΔH − TΔS = ${fmt(dH_kJ)} − (${fmt(T)})(${fmt(dS_kJ)}) = ${dgStr} kJ.\n` +
          `Spontaneity: ${spont}.`,
      };
    }
  }

  return null;
}

const REVIEWED_CHEMISTRY_TOPICS: Array<{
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
    id: 'chem-atomic',
    title: 'Atomic Structure',
    keywords: ['atomic structure', 'proton', 'neutron', 'isotope', 'bohr', 'orbital', 'quantum number'],
    formula: 'Z = protons  |  A = Z + N  |  E_n = −13.6/n² eV (H atom)',
    body: 'An atom consists of a dense positively charged nucleus (protons + neutrons) surrounded by electrons in quantized orbitals (s, p, d, f). Isotopes have the same atomic number Z but different mass numbers A.',
    hint: 'Start by identifying atomic number Z (protons) and mass number A (protons + neutrons).',
    simpler: 'Protons give an element its identity (Z); neutrons add mass without changing charge; electrons sit in energy shells outside.',
    mistakes: 'Confusing atomic number Z (protons only) with mass number A (protons + neutrons).',
  },
  {
    id: 'chem-periodic',
    title: 'Periodic Classification of Elements',
    keywords: ['periodic', 'electronegativity', 'ionization', 'atomic radius', 'mendeleev', 'valency'],
    formula: 'Across period (→): radius ↓, IE ↑, EN ↑  |  Down group (↓): radius ↑, IE ↓, EN ↓',
    body: 'The Modern Periodic Law arranges elements by increasing atomic number Z. Elements in the same group share identical valence electron configurations and similar chemical reactivity.',
    hint: 'Compare effective nuclear charge (across a period) versus added electron shells (down a group).',
    simpler: 'Moving right pulls electrons tighter (smaller atoms, higher electronegativity); moving down adds new shells (bigger atoms).',
    mistakes: 'Assuming atomic radius increases across a period because atomic mass increases.',
  },
  {
    id: 'chem-bonding',
    title: 'Ionic and Covalent Chemical Bonding',
    keywords: ['ionic', 'covalent', 'chemical bond', 'bonding', 'octet', 'vsepr', 'electronegativity'],
    formula: 'Large ΔEN → Ionic transfer  |  Small ΔEN → Covalent sharing',
    body:
      '1. Ionic Bonding: Complete transfer of valence electrons from a metal (low ionization energy) to a non-metal (high electron affinity), forming oppositely charged ions held by electrostatic attraction (e.g., Na⁺Cl⁻). High melting point; conducts electricity when molten or aqueous.\n2. Covalent Bonding: Mutual sharing of electron pairs between non-metal atoms to complete their valence shells (e.g., H₂O, CO₂, CH₄). Directional bonds with distinct molecular shapes (VSEPR).',
    hint: 'Check whether the atoms are metal + non-metal (electron transfer → ionic) or non-metal + non-metal (electron sharing → covalent).',
    simpler: 'Ionic bonds transfer electrons to make + and − ions that attract; covalent bonds share pairs of electrons.',
    mistakes: 'Claiming covalent compounds conduct electricity freely like molten ionic salts.',
  },
  {
    id: 'chem-mole',
    title: 'Mole Concept & Stoichiometry',
    keywords: ['mole', 'avogadro', 'stoichiometry', 'molarity', 'empirical formula'],
    formula: 'n = m / M = N / N_A  (N_A = 6.022 × 10²³ mol⁻¹)',
    body: 'One mole contains exactly 6.022 × 10²³ elementary entities. Convert mass to moles using n = m/M, use balanced equation coefficients for mole ratios, and convert back to mass or volume (22.4 L/mol at STP for ideal gases).',
    hint: 'Always convert sample mass into grams first, then divide by molar mass in g/mol.',
    simpler: 'A mole is just a chemist’s dozen — 6.022 × 10²³ particles — so we can weigh atoms in grams.',
    mistakes: 'Inverting n = m/M to M/m or mixing up g and g/mol.',
  },
  {
    id: 'chem-equations',
    title: 'Chemical Equations & Reaction Types',
    keywords: ['chemical equation', 'chemical equations', 'balancing', 'redox', 'combination', 'decomposition', 'displacement'],
    formula: 'Total atoms of each element on LHS = Total atoms on RHS',
    body: 'By the Law of Conservation of Mass, balance equations by adjusting stoichiometric coefficients — NEVER by altering chemical subscripts. Core types: combination, decomposition, single/double displacement, and redox.',
    hint: 'Balance atoms that appear in only one compound on each side first, leaving pure elements like O₂ or H₂ for last.',
    simpler: 'Count each atom on the left and right, then adjust only the big numbers in front until both sides match.',
    mistakes: 'Changing formula subscripts (like turning H₂O into H₂O₂) instead of adjusting coefficients.',
  },
  {
    id: 'chem-acids',
    title: 'Acids, Bases and Salts',
    keywords: ['acid', 'base', 'salt', 'ph', 'neutralization', 'bronsted', 'arrhenius'],
    formula: 'pH = −log₁₀[H⁺]  |  pH + pOH = 14 (at 25 °C)  |  Acid + Base → Salt + H₂O',
    body: 'Acids donate H⁺ (protons) in aqueous solution (pH < 7); bases accept H⁺ or release OH⁻ (pH > 7). Neutralization combines an acid and base to form a salt and water.',
    hint: 'Identify whether the species supplies H⁺ (acid) or OH⁻ (base) before applying log formulas.',
    simpler: 'Acids give H⁺ (pH under 7); bases give OH⁻ (pH over 7); mixing them forms salt and water.',
    mistakes: 'Using [OH⁻] directly in pH = −log₁₀[H⁺] instead of subtracting pOH from 14.',
  },
  {
    id: 'chem-thermo',
    title: 'Chemical Thermodynamics Fundamentals',
    keywords: ['thermodynamics', 'enthalpy', 'entropy', 'gibbs', 'exothermic', 'endothermic', 'hess'],
    formula: 'ΔU = q + w  |  ΔG = ΔH − TΔS',
    body: 'Exothermic reactions release heat (ΔH < 0); endothermic reactions absorb heat (ΔH > 0). Spontaneity at constant T and P is governed by Gibbs free energy: a process is spontaneous when ΔG < 0.',
    hint: 'Check signs of ΔH and ΔS, and make sure both use kJ before computing ΔG = ΔH − TΔS.',
    simpler: 'Exothermic = heat exits (ΔH < 0); endothermic = heat enters (ΔH > 0). ΔG < 0 means the reaction happens spontaneously.',
    mistakes: 'Forgetting to convert ΔS from J/K to kJ/K when ΔH is in kJ.',
  },
  {
    id: 'chem-organic',
    title: 'Organic Chemistry Fundamentals',
    keywords: ['organic', 'alkane', 'alkene', 'alkyne', 'hydrocarbon', 'functional group', 'iupac', 'isomer'],
    formula: 'Alkanes: CₙH₂ₙ₊₂  |  Alkenes: CₙH₂ₙ  |  Alkynes: CₙH₂ₙ₋₂',
    body: 'Carbon forms 4 covalent bonds (tetravalency) and catenates into chains and rings. Identify the longest carbon chain and principal functional group (−OH alcohol, −CHO aldehyde, −COOH carboxylic acid) for IUPAC naming.',
    hint: 'Find the longest carbon chain containing the principal functional group and number from the end giving the lowest locant.',
    simpler: 'Alkanes have single bonds, alkenes have a double bond, alkynes have a triple bond — and every carbon makes 4 bonds.',
    mistakes: 'Picking a shorter straight-drawn chain instead of the true longest continuous carbon chain.',
  },
];

export function queryChemistryEngine(query: string, lang: TutorLanguage): ChemistryEngineResult | null {
  const calc = tryChemistryCalculation(query, lang);
  if (calc) return calc;

  const q = query.toLowerCase();
  for (const item of REVIEWED_CHEMISTRY_TOPICS) {
    if (
      item.keywords.some(kw => {
        const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        return new RegExp(`\\b${escaped}\\b`, 'i').test(q);
      })
    ) {
      return {
        topicId: item.id,
        topicTitle: item.title,
        classification: 'Reviewed Educational Material',
        sourceLabel: `Reviewed Chemistry Material (${lang})`,
        formulaUsed: item.formula,
        hint: `Hint: ${item.hint}`,
        commonMistakes: item.mistakes,
        basicsIntro: item.body,
        simpler: item.simpler,
        answer: `${item.title}\nKey Principle: ${item.formula}\n\n${item.body}`,
      };
    }
  }
  return null;
}
