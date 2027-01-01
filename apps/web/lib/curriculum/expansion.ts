// Sources map topics only. All worked examples and checks are written for Lyceum.
import type { CurriculumPack } from '../curriculumEngine';

const sources = [
  "https://scert.telangana.gov.in/PDF/publication/ebooks/9EM_MAT.pdf#page=11",
  "https://www.moe.gov.sg/-/media/files/secondary/syllabuses/maths/2020-express_na-maths_syllabuses.ashx#page=27",
  "https://www.education.gov.za/portals/0/documents/policies/caps/final%20maths%2010%2011%2012%20%20september%202010.pdf?ver=2010-09-07-114611-883#page=15",
  "https://curriculum.gov.bc.ca/sites/curriculum.gov.bc.ca/files/curriculum/mathematics/en_mathematics_10_foundations-of-mathematics-and-pre-calculus_elab.pdf#page=9",
  "https://www.education.govt.nz/parents-and-caregivers/schools-year-0-13/parent-portal/guide-for-the-new-zealand-curriculum-years-9-to-10/year-9-new-zealand-curriculum/maths-and-statistics-in-year-9",
  "https://www.curriculumonline.ie/getmedia/6a7f1ff5-9b9e-4d71-8e1f-6d4f932191db/JC_Mathematics_Specification.pdf#page=11"
];
function example(title:string,concept:string,solved_example:string,question:string,choices:string[],correct_index:number,explanation:string){
  return {title,concept,solved_example,key_takeaways:[concept],check_in:{question,choices,correct_index,explanation}};
}
export const selectedPacks:CurriculumPack[]=[];
export const selectedExamples:Record<string,ReturnType<typeof example>>={};
function add(id:string,country:string,region:string,level:string,name:string,source:string,unit:string,examples:ReturnType<typeof example>[]){
  selectedPacks.push({id,country,region,level,name,source,subjects:[{name:'Mathematics',units:[{name:unit,topics:examples.map(e=>e.title)}]}]});
  for(const e of examples)selectedExamples[id+':'+e.title.toLowerCase().replace(/[^a-z0-9]+/g,'-')]=e;
}
add('in-ts-9','IN','Telangana','Class 9','Telangana SCERT · Class 9',sources[0],'Polynomials and coordinates',[
  example('Zeros of polynomials','A zero makes the expression equal to zero.','Find a zero of 3x − 12.\n3x = 12, so x = 4. Check 3(4) − 12 = 0.','Which number is a zero of 5x + 15?', ['3','−3','15'],1,'5x = −15. Divide both sides by 5 to get −3.'),
  example('Points on a line','Substitute both coordinates to check a point.','Is (2, 3) on 2x + y = 7?\n2(2) + 3 = 7, so yes.','Which point lies on 3x + y = 11?', ['(2, 4)','(3, 1)','(3, 2)'],2,'3(3) + 2 = 11. The other two points both give 10.')
]);
add('sg-sec-1','SG','Singapore','Secondary 1','Singapore · Secondary 1',sources[1],'Factors and multiples',[
  example('Highest common factor','Look for the largest shared divisor.','HCF of 12 and 18\nTheir common factors are 1, 2, 3 and 6. Take 6.','Cut 24 cm and 36 cm ribbons into equal pieces without waste. Longest length?', ['12 cm','6 cm','18 cm'],0,'24 = 2 × 12 and 36 = 3 × 12. No larger length divides both.'),
  example('Lowest common multiple','The first positive overlap in two lists of multiples is the LCM.','LCM of 4 and 6\n4, 8, 12 and 6, 12 first meet at 12.','Two bells ring together now, then every 6 and 8 minutes. When next together?', ['14 min','24 min','48 min'],1,'6 × 4 = 8 × 3 = 24. 48 is common but later.')
]);
add('za-caps-10','ZA','South Africa','Grade 10','South Africa · CAPS Grade 10',sources[2],'Algebraic expressions',[
  example('Multiply binomials','Multiply each term in one bracket by each term in the other.','(x + 1)(x + 4)\n= x² + 4x + x + 4 = x² + 5x + 4.','Expand (x + 2)(x + 5).',['x² + 10','x² + 7x + 7','x² + 7x + 10'],2,'5x + 2x = 7x and 2 × 5 = 10.'),
  example('Square a binomial','The middle term of (a − b)² is −2ab.','(x − 2)²\n= x² − 2x − 2x + 4 = x² − 4x + 4.','What is the middle term in (x − 6)²?', ['−12x','−6x','12x'],0,'Each bracket contributes −6x once, giving −12x.')
]);
add('ca-bc-10','CA','British Columbia','Grade 10','Canada · BC Foundations and Pre-Calculus 10',sources[3],'Factoring and triangles',[
  example('Difference of squares','a² − b² factors into (a − b)(a + b).','Factor 9x² − 4.\nThe squares are (3x)² and 2², giving (3x − 2)(3x + 2).','Factor x² − 49.', ['(x − 7)²','(x − 7)(x + 7)','(x − 49)(x + 1)'],1,'The cross terms cancel, and (−7)(7) = −49.'),
  example('Right triangle sine','Sine is opposite side divided by hypotenuse.','Opposite 3 and hypotenuse 5\nsin θ = 3/5.','Opposite 5, adjacent 12, hypotenuse 13. Find sin θ.', ['5/12','12/13','5/13'],2,'Use the opposite side 5 and hypotenuse 13.')
]);
add('nz-y9','NZ','New Zealand','Year 9','New Zealand · Year 9',sources[4],'Algebra',[
  example('Use a formula','Substitute each known quantity with matching units.','For cost C = 4 + 2n, take n = 3.\nC = 4 + 6 = 10.','A ride costs 3 + 4d dollars. Cost for d = 5?', ['$23','$35','$27'],0,'Multiply before adding. 4 × 5 = 20, then add 3.'),
  example('Two step equations','Undo addition before dividing both sides.','2x + 5 = 17\n2x = 12, so x = 6.','Solve 4x + 3 = 31.', ['6','7','8'],1,'Subtract 3 and divide 28 by 4.')
]);
add('ie-junior','IE','Ireland','Junior Cycle','Ireland · Junior Cycle',sources[5],'Number and algebra',[
  example('Write an expression','Name the variable, then separate fixed and variable amounts.','Three bags of n stones plus two loose stones\nTotal = 3n + 2.','Four packs of p pencils and five extra pencils give…', ['9p','4(p + 5)','4p + 5'],2,'Only the p pencils inside a pack are repeated four times.'),
  example('Balance an equation','Do the same operation on both sides to preserve equality.','x + 4 = 10\nSubtract 4 from both sides to get x = 6.','If x − 3 = 12, what is x?', ['15','9','4'],0,'Add 3 to both sides. Check 15 − 3 = 12.')
]);
