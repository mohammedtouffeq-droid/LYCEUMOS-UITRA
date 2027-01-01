// Original quick checks. Each second question changes the numbers or situation.
export type Check = [prompt: string, options: string[], answer: number, working: string];
export interface Story {
  slug: string;
  subject: 'Mathematics' | 'Physics' | 'Chemistry' | 'Biology';
  title: string;
  rule: string;
  cue: string;
  hindi: string;
  videos: string[];
  checks: [Check, Check];
}

export const stories: Story[] = [
  {
    slug: 'determinants', subject: 'Mathematics', title: 'Follow the diagonals',
    rule: 'det A = ad − bc', cue: 'For a 2 × 2 matrix, multiply down each diagonal. Subtract the second product from the first.',
    hindi: 'Pehle top-left se bottom-right ka product lo. Usme se doosri diagonal ka product ghatao.',
    videos: ['lec-3b1b-det', 'lec-hi-matrices-intro'],
    checks: [
      ['What is det [[4, 3], [1, 2]]?', ['11', '5', '−5'], 1, '4 × 2 − 3 × 1 = 8 − 3 = 5. Adding the products gives 11.'],
      ['What is det [[2, 5], [3, 4]]?', ['−7', '7', '23'], 0, '2 × 4 − 5 × 3 = 8 − 15 = −7. A determinant can be negative.'],
    ],
  },
  {
    slug: 'motion', subject: 'Physics', title: 'Push harder or carry less?',
    rule: 'a = Fₙₑₜ / m', cue: 'The net force sets the direction of acceleration. Double the mass at the same net force and acceleration halves.',
    hindi: 'Net force ko mass se divide karo. Force same ho aur mass double ho toh acceleration aadha ho jaata hai.',
    videos: ['lec-phys-newton','lec-hi-kinematics'],
    checks: [
      ['A 3 kg cart feels a net force of 12 N. Find its acceleration.', ['36 m/s²','4 m/s²','9 m/s²'], 1, '12 N ÷ 3 kg = 4 m/s². Divide by the mass.'],
      ['The mass becomes 6 kg. The net force stays at 12 N. What changes?', ['8 m/s²','4 m/s²','2 m/s²'], 2, '12 ÷ 6 = 2 m/s². Twice the mass gives half the acceleration.'],
    ],
  },
  {
    slug: 'atoms', subject: 'Chemistry', title: 'Inside the nucleus',
    rule: 'A = Z + N', cue: 'Mass number A counts protons Z and neutrons N. Changing the number of neutrons changes the isotope.',
    hindi: 'Mass number mein protons aur neutrons dono hote hain. Neutrons ke liye A mein se Z ghatao.',
    videos: ['lec-chem-nucleus','lec-chem-periodic'],
    checks: [
      ['Carbon-14 has 6 protons. How many neutrons does it have?', ['8','14','20'], 0, '14 − 6 = 8 neutrons. The 14 already includes the six protons.'],
      ['An oxygen nucleus has 8 protons and 10 neutrons. What is its mass number?', ['2','10','18'], 2, '8 + 10 = 18. Electrons are excluded from the mass number.'],
    ],
  },
  {
    slug: 'dna', subject: 'Biology', title: 'Match the missing strand',
    rule: 'A ↔ T   ·   C ↔ G', cue: 'DNA bases pair across the two strands. Read directly across each rung to find its partner.',
    hindi: 'DNA mein A ka partner T aur C ka partner G hai. Har rung par saamne wala base likho.',
    videos: ['lec-bio-dna-replication','lec-te-bio-cell-cycle'],
    checks: [
      ['Which base sits across from guanine (G) in DNA?', ['Adenine','Thymine','Cytosine'], 2, 'G pairs with C. Adenine pairs with thymine.'],
      ['Which bases pair directly across from A C T, in that order?', ['T G A','A C T','G T C'], 0, 'A pairs with T, C with G and T with A. The aligned partners are T G A.'],
    ],
  },
  {
    slug: 'trig', subject: 'Mathematics', title: 'Look across the angle',
    rule: 'sin θ = opposite / hypotenuse', cue: 'Start at θ. The side across from it is opposite. The longest side faces the right angle.',
    hindi: 'θ ke saamne wali side ko hypotenuse se divide karo. Hypotenuse hamesha right angle ke saamne hota hai.',
    videos: ['lec-ka-trig-basic','lec-te-trig-triangles','lec-te-trig-intro'],
    checks: [
      ['The opposite side is 3, adjacent 4 and hypotenuse 5. Find sin θ.', ['4/5','3/5','3/4'], 1, 'Use opposite over hypotenuse, 3/5. The fraction 3/4 is tan θ.'],
      ['If the opposite side is 5 and hypotenuse 13, what is sin θ?', ['5/13','13/5','12/13'], 0, '5/13. Sine of an acute angle cannot exceed 1.'],
    ],
  },
  {
    slug: 'energy', subject: 'Physics', title: 'Speed has a square',
    rule: 'KE = ½mv²', cue: 'Kinetic energy scales with mass and with the square of speed. Double the speed at fixed mass to get four times the energy.',
    hindi: 'Pehle speed ka square lo, phir mass se multiply karke aadha karo.',
    videos: ['lec-phys-wep','lec-physics-kinematics'],
    checks: [
      ['A 2 kg ball moves at 3 m/s. Find its kinetic energy.', ['3 J','6 J','9 J'], 2, '½ × 2 × 3² = 9 J. Square the speed before multiplying.'],
      ['How much kinetic energy does a 4 kg ball have at 2 m/s?', ['4 J','8 J','16 J'], 1, '½ × 4 × 2² = 8 J. Remember the factor of one half.'],
    ],
  },
  {
    slug: 'solutions', subject: 'Chemistry', title: 'Count moles per litre',
    rule: 'M = n / V', cue: 'Molarity is moles of solute divided by litres of solution. Convert millilitres to litres first.',
    hindi: 'Pehle mL ko 1000 se divide karke litre banao. Phir moles ko solution ke litres se divide karo.',
    videos: ['lec-hi-chem-molarity','lec-oct-chem-intro'],
    checks: [
      ['A solution contains 1 mol in 500 mL. What is its molarity?', ['2 M','0.5 M','500 M'], 0, '500 mL = 0.5 L. Divide 1 by 0.5 to get 2 mol/L.'],
      ['A solution has 0.5 mol in 2 L. Find its molarity.', ['1 M','4 M','0.25 M'], 2, '0.5 ÷ 2 = 0.25 mol/L.'],
    ],
  },
  {
    slug: 'algebra', subject: 'Mathematics', title: 'Undo in reverse',
    rule: 'ax + b = c', cue: 'Undo addition first. Then divide both sides by the nonzero coefficient of x.',
    hindi: 'Pehle dono taraf se b ghatao. Phir dono sides ko a se divide karo, jab a zero na ho.',
    videos: ['lec-ma-equations','lec-ma-algebra'],
    checks: [
      ['Solve 3x + 4 = 19.', ['5','7','15'], 0, 'Subtract 4 to get 3x = 15. Divide by 3 to get x = 5.'],
      ['Solve 2x − 5 = 9.', ['2','7','14'], 1, 'Add 5 to get 2x = 14. Divide by 2 to get x = 7.'],
    ],
  },
];
