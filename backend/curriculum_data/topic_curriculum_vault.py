"""Lyceum Learning OS: Authoritative Curriculum Knowledge Vault.

Contains textbook-grade, verified mathematical and scientific pedagogical data
for CBSE Class 10 (Steps 1 through 40).
"""

from typing import Any, Dict, Optional
from curriculum_data.short_lessons import NOTES

TOPIC_VAULT: Dict[str, Dict[str, Any]] = {
    # --- UNIT 1: REAL NUMBERS ---
    "euclids-division-lemma": {
        "title": "Euclid's Division Lemma",
        "formal_definition": "Given positive integers a and b, there exist unique integers q and r satisfying a = bq + r, where 0 <= r < b.",
        "formula": r"a = bq + r \quad (0 \le r < b)",
        "formula_description": "Euclid's division equation relating dividend (a), divisor (b), quotient (q), and remainder (r).",
        "formula_aria": "a equals b times q plus r, where r is greater than or equal to zero and strictly less than b.",
        "concept": "Euclid's Division Lemma formalizes the long-division process. It states that dividing an integer a by another positive integer b yields a unique quotient q and a remainder r strictly less than b. It is the theoretical backbone for computing the Highest Common Factor (HCF) of large numbers via Euclid's Division Algorithm.",
        "outline": [
            "State Euclid's Division Lemma and examine the remainder condition 0 <= r < b.",
            "Apply successive divisions to find the HCF of two positive integers.",
            "Work through finding HCF of 455 and 42 step-by-step.",
            "Analyze remainder properties to establish forms of odd and even positive integers."
        ],
        "solved_example": (
            "Problem: Find the HCF of 455 and 42 using Euclid's Division Algorithm.\n\n"
            "Step 1: Since 455 > 42, apply Euclid's lemma to 455 and 42:\n"
            "        455 = 42 * 10 + 35  (Remainder r = 35 != 0)\n\n"
            "Step 2: Now apply the lemma to divisor 42 and remainder 35:\n"
            "        42 = 35 * 1 + 7     (Remainder r = 7 != 0)\n\n"
            "Step 3: Apply the lemma to divisor 35 and remainder 7:\n"
            "        35 = 7 * 5 + 0      (Remainder r = 0)\n\n"
            "Conclusion: Since the remainder is now 0, the divisor at this stage is the HCF.\n"
            "Answer: HCF(455, 42) = 7."
        ),
        "check_in": {
            "question": "For dividend a = 73 and divisor b = 9, what are the unique quotient (q) and remainder (r) satisfying Euclid's division lemma?",
            "choices": [
                "q = 8, r = 1",
                "q = 7, r = 10",
                "q = 8, r = 9",
                "q = 9, r = 0"
            ],
            "correct_index": 0,
            "explanation": "Dividing 73 by 9 gives 73 = 9 * 8 + 1. Here q = 8 and r = 1, which satisfies the condition 0 <= r < 9.",
            "points": 15
        },
        "key_takeaways": [
            "Remainder r is always strictly less than the divisor b and non-negative: 0 <= r < b.",
            "HCF is the final non-zero remainder in the succession of divisions.",
            "Every even positive integer is of the form 2q; every odd positive integer is of the form 2q + 1."
        ]
    },

    "fundamental-theorem-of-arithmetic": {
        "title": "Fundamental Theorem of Arithmetic",
        "formal_definition": "Every composite number can be uniquely expressed as a product of primes, apart from the order in which the prime factors occur.",
        "formula": r"n = p_1^{a_1} \cdot p_2^{a_2} \cdots p_k^{a_k}",
        "formula_description": "Canonical prime factorization of a composite integer n into powers of distinct primes.",
        "formula_aria": "n equals p sub 1 to the power of a sub 1, times p sub 2 to the power of a sub 2, up to p sub k to the power of a sub k.",
        "concept": "The Fundamental Theorem of Arithmetic (FTA) establishes that prime numbers are the foundational building blocks of all positive integers. This unique prime factorization enables finding both HCF (product of smallest powers of each common prime) and LCM (product of greatest powers of all prime factors involved).",
        "outline": [
            "Deconstruct composite integers into unique prime factor trees.",
            "Relate HCF and LCM: HCF(a, b) * LCM(a, b) = a * b.",
            "Demonstrate whether numbers of the form 6^n or 4^n can end with digit zero.",
            "Calculate HCF and LCM of 336 and 54 using prime factorization."
        ],
        "solved_example": (
            "Problem: Find HCF and LCM of 336 and 54 by prime factorization, and verify that HCF * LCM = Product of numbers.\n\n"
            "Step 1: Prime factorize 336:\n"
            "        336 = 2^4 * 3^1 * 7^1\n\n"
            "Step 2: Prime factorize 54:\n"
            "        54 = 2^1 * 3^3\n\n"
            "Step 3: Compute HCF (smallest powers of common primes):\n"
            "        HCF = 2^1 * 3^1 = 6\n\n"
            "Step 4: Compute LCM (highest powers of all primes involved):\n"
            "        LCM = 2^4 * 3^3 * 7^1 = 16 * 27 * 7 = 3024\n\n"
            "Step 5: Verification:\n"
            "        HCF * LCM = 6 * 3024 = 18144\n"
            "        336 * 54 = 18144  (Verified!)\n"
            "Answer: HCF = 6, LCM = 3024."
        ),
        "check_in": {
            "question": "If HCF(306, 657) = 9, what is the LCM(306, 657)?",
            "choices": [
                "22338",
                "20142",
                "24560",
                "18450"
            ],
            "correct_index": 0,
            "explanation": "Using HCF * LCM = a * b: LCM = (306 * 657) / 9 = 34 * 657 = 22338.",
            "points": 15
        },
        "key_takeaways": [
            "For two positive integers a and b, HCF(a, b) * LCM(a, b) = a * b (Note: This relationship holds ONLY for two numbers).",
            "For a number 6^n to end in digit 0, its prime factorization must contain both 2 and 5."
        ]
    },

    "irrationality": {
        "title": "Proof of Irrationality",
        "formal_definition": "A real number is irrational if it cannot be written in the form p/q, where p and q are integers and q != 0.",
        "formula": r"\sqrt{p} \notin \mathbb{Q} \quad (\text{for prime } p)",
        "formula_description": "Theorem stating that the square root of any prime number p is strictly irrational.",
        "formula_aria": "The square root of p does not belong to the set of rational numbers Q, for any prime p.",
        "concept": "Proofs of irrationality use proof by contradiction (Reductio ad absurdum). We assume sqrt(p) is rational (p/q in co-prime form), square both sides, and show that p divides both numerator and denominator, contradicting the co-prime premise.",
        "outline": [
            "State the Fundamental Lemma: If prime p divides a^2, then p divides a.",
            "Execute the classical proof by contradiction that sqrt(2) and sqrt(5) are irrational.",
            "Prove that the sum, difference, or product of a rational and an irrational number is irrational.",
            "Examine decimal expansions: non-terminating and non-repeating."
        ],
        "solved_example": (
            "Problem: Prove that sqrt(5) is an irrational number.\n\n"
            "Step 1: Assume contrary: let sqrt(5) be rational, so sqrt(5) = a/b (where a and b are co-prime integers, b != 0).\n"
            "Step 2: Squaring both sides: 5 = a^2 / b^2 => a^2 = 5 * b^2.\n"
            "        This implies 5 divides a^2, hence 5 divides a (by Theorem).\n"
            "Step 3: Let a = 5c for some integer c. Substitute into the equation:\n"
            "        (5c)^2 = 5 * b^2 => 25c^2 = 5b^2 => b^2 = 5c^2.\n"
            "        This implies 5 divides b^2, hence 5 divides b.\n"
            "Step 4: From Steps 2 and 3, 5 is a common factor of both a and b.\n"
            "        This contradicts our initial premise that a and b are co-prime.\n"
            "Conclusion: Therefore, sqrt(5) is irrational. (Q.E.D.)"
        ),
        "check_in": {
            "question": "If p is a prime number that divides a^2 (where a is a positive integer), which of the following is strictly guaranteed?",
            "choices": [
                "p divides a",
                "a must be a prime number",
                "p^2 divides a",
                "a must equal p"
            ],
            "correct_index": 0,
            "explanation": "According to the fundamental lemma, if prime p divides a^2, then p must divide a.",
            "points": 15
        },
        "key_takeaways": [
            "Co-prime assumption: integers have no common factors other than 1.",
            "Rational + Irrational = Irrational.",
            "Rational * Irrational (non-zero) = Irrational."
        ]
    },

    # --- UNIT 2: POLYNOMIALS ---
    "zeros-of-a-polynomial": {
        "title": "Zeros of a Polynomial",
        "formal_definition": "A real number k is said to be a zero of a polynomial p(x) if p(k) = 0.",
        "formula": r"p(k) = 0 \iff (x - k) \text{ is a factor of } p(x)",
        "formula_description": "Factor Theorem and zero definition for polynomial p(x).",
        "formula_aria": "p of k equals 0 if and only if x minus k is a factor of p of x.",
        "concept": "Geometrically, the zeros of a polynomial p(x) are the x-coordinates of the points where the graph y = p(x) intersects or touches the x-axis. A polynomial of degree n can have at most n distinct real zeros. A quadratic polynomial graph is a parabola opening upwards (if a > 0) or downwards (if a < 0).",
        "outline": [
            "Understand the definition of zeros and roots of polynomial functions.",
            "Interpret graphs of linear, quadratic, and cubic polynomials with x-axis intercepts.",
            "Determine the maximum number of zeros for degree n polynomials.",
            "Solve for zeros of quadratic expressions by splitting the middle term."
        ],
        "solved_example": (
            "Problem: Find the zeros of the quadratic polynomial p(x) = x^2 - 2x - 8.\n\n"
            "Step 1: Set p(x) = 0: x^2 - 2x - 8 = 0\n"
            "Step 2: Split middle term (-4 + 2 = -2, -4 * 2 = -8):\n"
            "        x^2 - 4x + 2x - 8 = 0\n"
            "        x(x - 4) + 2(x - 4) = 0\n"
            "        (x - 4)(x + 2) = 0\n\n"
            "Step 3: Solve for x:\n"
            "        x - 4 = 0 => x = 4\n"
            "        x + 2 = 0 => x = -2\n"
            "Answer: The zeros of the polynomial are 4 and -2."
        ),
        "check_in": {
            "question": "If the graph of a polynomial y = p(x) intersects the x-axis at 3 distinct points, how many real zeros does p(x) have?",
            "choices": [
                "Exactly 3 zeros",
                "At least 4 zeros",
                "1 zero",
                "Infinitely many zeros"
            ],
            "correct_index": 0,
            "explanation": "The number of real zeros corresponds exactly to the number of intersection points with the x-axis (3 points = 3 zeros).",
            "points": 15
        },
        "key_takeaways": [
            "A quadratic polynomial has at most 2 real zeros.",
            "If the parabola does not touch the x-axis, the quadratic has 0 real zeros (imaginary roots).",
            "Linear polynomial has at most 1 zero."
        ]
    },

    "relationship-between-zeros-and-coefficients": {
        "title": "Relationship Between Zeros and Coefficients",
        "formal_definition": "For quadratic ax^2 + bx + c with zeros alpha and beta: alpha + beta = -b/a and alpha * beta = c/a.",
        "formula": r"\alpha + \beta = -\frac{b}{a}, \quad \alpha \beta = \frac{c}{a}",
        "formula_description": "Vieta's formulas for sum and product of quadratic roots.",
        "formula_aria": "alpha plus beta equals negative b over a, and alpha times beta equals c over a.",
        "concept": "Vieta's relations connect the roots of algebraic equations directly to the coefficients without requiring explicit factorization. For cubic ax^3 + bx^2 + cx + d = 0 with zeros alpha, beta, gamma: sum = -b/a, sum of pairwise products = c/a, and product = -d/a.",
        "outline": [
            "Derive sum and product of roots for general quadratic ax^2 + bx + c.",
            "Form a quadratic polynomial given sum S and product P: k[x^2 - Sx + P].",
            "Verify Vieta's formulas on concrete solved polynomials.",
            "Extend relations to cubic polynomials."
        ],
        "solved_example": (
            "Problem: Find a quadratic polynomial whose sum and product of zeros are -3 and 2, respectively.\n\n"
            "Step 1: Let the zeros be alpha and beta.\n"
            "        Sum of zeros: S = alpha + beta = -3\n"
            "        Product of zeros: P = alpha * beta = 2\n\n"
            "Step 2: The standard form of a quadratic polynomial is:\n"
            "        p(x) = k[x^2 - (alpha + beta)x + (alpha * beta)]\n"
            "        p(x) = k[x^2 - (-3)x + 2] = k[x^2 + 3x + 2]\n\n"
            "Step 3: Setting k = 1 gives the simplest polynomial.\n"
            "Answer: p(x) = x^2 + 3x + 2."
        ),
        "check_in": {
            "question": "For the polynomial 2x^2 - 8x + 6, what is the sum of its zeros?",
            "choices": [
                "4",
                "-4",
                "3",
                "-8"
            ],
            "correct_index": 0,
            "explanation": "Here a = 2, b = -8. Sum of zeros = -b/a = -(-8)/2 = 8/2 = 4.",
            "points": 15
        },
        "key_takeaways": [
            "Sum of roots = -(coefficient of x) / (coefficient of x^2).",
            "Product of roots = (constant term) / (coefficient of x^2).",
            "Polynomial equation: x^2 - (Sum)x + (Product) = 0."
        ]
    },

    # --- UNIT 3: PAIR OF LINEAR EQUATIONS ---
    "graphical-solution": {
        "title": "Graphical Solution of Linear Equations",
        "formal_definition": "A pair of linear equations a1 x + b1 y + c1 = 0 and a2 x + b2 y + c2 = 0 represents two straight lines whose intersection coordinates determine the solution.",
        "formula": r"\frac{a_1}{a_2} \ne \frac{b_1}{b_2} \implies \text{Unique solution (Intersecting lines)}",
        "formula_description": "Ratio consistency condition for intersecting, parallel, or coincident straight lines.",
        "formula_aria": "a 1 over a 2 not equal to b 1 over b 2 implies a unique solution and intersecting lines.",
        "concept": "Two linear equations in two variables represent two straight lines in a 2D plane: (1) If lines intersect at a single point (a1/a2 != b1/b2), there is a unique consistent solution. (2) If lines are parallel (a1/a2 = b1/b2 != c1/c2), they never meet (inconsistent, no solution). (3) If lines coincide (a1/a2 = b1/b2 = c1/c2), every point is shared (infinitely many solutions).",
        "outline": [
            "Plot linear equations on the Cartesian coordinate plane.",
            "Analyze ratio conditions a1/a2, b1/b2, and c1/c2.",
            "Distinguish between consistent, inconsistent, and dependent systems.",
            "Identify vertices of triangles formed by linear lines and axes."
        ],
        "solved_example": (
            "Problem: Determine the nature of solutions for:\n"
            "         2x + 3y - 9 = 0  and  4x + 6y - 18 = 0\n\n"
            "Step 1: Extract coefficients:\n"
            "        a1 = 2, b1 = 3, c1 = -9\n"
            "        a2 = 4, b2 = 6, c2 = -18\n\n"
            "Step 2: Calculate the ratios:\n"
            "        a1/a2 = 2/4 = 1/2\n"
            "        b1/b2 = 3/6 = 1/2\n"
            "        c1/c2 = -9/-18 = 1/2\n\n"
            "Step 3: Compare ratios:\n"
            "        a1/a2 = b1/b2 = c1/c2 = 1/2\n\n"
            "Conclusion: The lines are coincident. The system has infinitely many solutions (dependent and consistent)."
        ),
        "check_in": {
            "question": "If a1/a2 = b1/b2 != c1/c2, what can be concluded about the two lines?",
            "choices": [
                "The lines are parallel and have no solution",
                "The lines intersect and have a unique solution",
                "The lines are coincident with infinite solutions",
                "The lines are perpendicular"
            ],
            "correct_index": 0,
            "explanation": "When slopes match (a1/a2 = b1/b2) but intercepts differ (!= c1/c2), the lines are strictly parallel with zero intersection points (no solution).",
            "points": 15
        },
        "key_takeaways": [
            "Unique solution: a1/a2 != b1/b2 (Intersecting).",
            "No solution: a1/a2 = b1/b2 != c1/c2 (Parallel / Inconsistent).",
            "Infinite solutions: a1/a2 = b1/b2 = c1/c2 (Coincident)."
        ]
    },

    "substitution": {
        "title": "Substitution Method",
        "formal_definition": "Solving a system by expressing one variable in terms of the other from one equation and substituting it into the second equation.",
        "formula": r"y = f(x) \implies a_2 x + b_2 [f(x)] + c_2 = 0",
        "formula_description": "Algebraic reduction of a 2-variable system into a single linear equation.",
        "formula_aria": "Substitute y equals f of x into the second equation to eliminate y.",
        "concept": "The substitution method systematically eliminates one degree of freedom. By isolating y = (c1 - a1*x)/b1 from Equation 1 and substituting it into Equation 2, the problem reduces to a 1-variable linear equation.",
        "outline": [
            "Isolate the variable with coefficient 1 or simplest terms.",
            "Substitute into the alternate equation.",
            "Solve the resulting single-variable equation.",
            "Back-substitute to find the second variable."
        ],
        "solved_example": (
            "Problem: Solve using substitution:\n"
            "         (1) x + y = 14\n"
            "         (2) x - y = 4\n\n"
            "Step 1: Express x in terms of y from (1):\n"
            "        x = 14 - y\n\n"
            "Step 2: Substitute x into (2):\n"
            "        (14 - y) - y = 4\n"
            "        14 - 2y = 4 => 2y = 10 => y = 5\n\n"
            "Step 3: Back-substitute y = 5 into x = 14 - y:\n"
            "        x = 14 - 5 = 9\n\n"
            "Answer: x = 9, y = 5."
        ),
        "check_in": {
            "question": "For the system x + 2y = 7 and 2x + y = 5, what is the value of x?",
            "choices": [
                "x = 1",
                "x = 3",
                "x = -1",
                "x = 2"
            ],
            "correct_index": 0,
            "explanation": "From 1st: x = 7 - 2y. Into 2nd: 2(7 - 2y) + y = 5 => 14 - 3y = 5 => 3y = 9 => y = 3. Then x = 7 - 2(3) = 1.",
            "points": 15
        },
        "key_takeaways": [
            "Best used when at least one variable has coefficient 1 or -1.",
            "Always verify your final values in both original equations."
        ]
    },

    "elimination": {
        "title": "Elimination Method",
        "formal_definition": "Multiplying equations by suitable non-zero constants to make coefficients of one variable equal, then adding or subtracting to eliminate that variable.",
        "formula": r"m \cdot E_1 \pm n \cdot E_2 \implies (m a_1 \pm n a_2)x = C",
        "formula_description": "Linear combination to eliminate one variable.",
        "formula_aria": "Multiply equations by constants m and n and add or subtract to eliminate a variable.",
        "concept": "The elimination method is generally the fastest and most robust algebraic technique. By matching coefficients of either x or y through multiplication by their LCM, one variable vanishes upon addition or subtraction.",
        "outline": [
            "Multiply one or both equations to equalize the absolute value of coefficients.",
            "Add if signs are opposite; subtract if signs are identical.",
            "Solve the remaining single-variable equation.",
            "Substitute back to determine the other variable."
        ],
        "solved_example": (
            "Problem: Solve using elimination:\n"
            "         (1) 3x + 4y = 10\n"
            "         (2) 2x - 2y = 2\n\n"
            "Step 1: Multiply (2) by 2 so that y-coefficients become opposites:\n"
            "        4x - 4y = 4  --- (3)\n\n"
            "Step 2: Add (1) and (3) to eliminate y:\n"
            "        (3x + 4y) + (4x - 4y) = 10 + 4\n"
            "        7x = 14 => x = 2\n\n"
            "Step 3: Substitute x = 2 into (1):\n"
            "        3(2) + 4y = 10 => 6 + 4y = 10 => 4y = 4 => y = 1\n\n"
            "Answer: x = 2, y = 1."
        ),
        "check_in": {
            "question": "To eliminate y from 3x + 2y = 11 and 2x + 3y = 4 by subtraction, by what factors should you multiply Equation 1 and Equation 2?",
            "choices": [
                "Multiply Eq 1 by 3 and Eq 2 by 2",
                "Multiply Eq 1 by 2 and Eq 2 by 3",
                "Multiply Eq 1 by 1 and Eq 2 by 2",
                "Multiply Eq 1 by 4 and Eq 2 by 1"
            ],
            "correct_index": 0,
            "explanation": "LCM(2, 3) = 6. Multiplying Eq 1 by 3 gives 6y; multiplying Eq 2 by 2 gives 6y. Then subtraction eliminates y.",
            "points": 15
        },
        "key_takeaways": [
            "If signs are opposite (+ and -), ADD the equations.",
            "If signs are the same (+ and +, or - and -), SUBTRACT the equations."
        ]
    },

    "cross-multiplication": {
        "title": "Cross-Multiplication Method",
        "formal_definition": "A determinant-based algorithm for solving a system of two linear equations in standard form.",
        "formula": r"\frac{x}{b_1 c_2 - b_2 c_1} = \frac{y}{c_1 a_2 - c_2 a_1} = \frac{1}{a_1 b_2 - a_2 b_1}",
        "formula_description": "Cramer's rule variant for 2x2 linear equations.",
        "formula_aria": "x over b1 c2 minus b2 c1 equals y over c1 a2 minus c2 a1 equals 1 over a1 b2 minus a2 b1.",
        "concept": "The cross-multiplication technique utilizes 2x2 matrix determinants. When equations are written in standard form (ax + by + c = 0), remembering the coefficient pattern b-c-a-b gives instant closed-form expressions for both x and y.",
        "outline": [
            "Write both equations strictly in standard form: ax + by + c = 0.",
            "Arrange coefficients in the b-c-a-b cyclical pattern.",
            "Cross-multiply downwards minus upwards.",
            "Evaluate x and y."
        ],
        "solved_example": (
            "Problem: Solve using cross-multiplication:\n"
            "         2x + y - 5 = 0  and  3x + 2y - 8 = 0\n\n"
            "Step 1: Identify coefficients:\n"
            "        a1 = 2, b1 = 1, c1 = -5\n"
            "        a2 = 3, b2 = 2, c2 = -8\n\n"
            "Step 2: Apply the cross-multiplication formula:\n"
            "        x / (b1*c2 - b2*c1) = y / (c1*a2 - c2*a1) = 1 / (a1*b2 - a2*b1)\n"
            "        x / (1*(-8) - 2*(-5)) = y / ((-5)*3 - (-8)*2) = 1 / (2*2 - 3*1)\n"
            "        x / (-8 + 10) = y / (-15 + 16) = 1 / (4 - 3)\n"
            "        x / 2 = y / 1 = 1 / 1\n\n"
            "Step 3: Solve:\n"
            "        x = 2, y = 1.\n"
            "Answer: x = 2, y = 1."
        ),
        "check_in": {
            "question": "What is the condition on the denominator (a1*b2 - a2*b1) for the cross-multiplication method to produce a unique solution?",
            "choices": [
                "a1*b2 - a2*b1 != 0",
                "a1*b2 - a2*b1 = 0",
                "a1*b2 - a2*b1 > 1",
                "c1*c2 != 0"
            ],
            "correct_index": 0,
            "explanation": "If a1*b2 - a2*b1 = 0, division by zero occurs, meaning the lines are parallel or coincident (no unique solution). Thus a1*b2 - a2*b1 != 0 is required.",
            "points": 15
        },
        "key_takeaways": [
            "Constants MUST be on the left side (ax + by + c = 0) before applying the formula.",
            "Memory aid: 2312 rule (coefficients of b, c, a, b)."
        ]
    },

    # --- UNIT 4: QUADRATIC EQUATIONS ---
    "factorisation": {
        "title": "Factorisation of Quadratic Equations",
        "formal_definition": "Solving ax^2 + bx + c = 0 by splitting the linear coefficient b into two numbers whose sum is b and product is a*c.",
        "formula": r"ax^2 + bx + c = (px + q)(rx + s) = 0 \implies x = -\frac{q}{p}, -\frac{s}{r}",
        "formula_description": "Factored form of a quadratic polynomial equating linear factors to zero.",
        "formula_aria": "ax squared plus bx plus c factored into px plus q times rx plus s equals zero.",
        "concept": "By the Zero Product Property (if A * B = 0, then A = 0 or B = 0), expressing a quadratic trinomial as a product of two linear binomials yields its solutions directly.",
        "outline": [
            "Compute product a*c and sum b.",
            "Find two integers m and n such that m + n = b and m * n = a*c.",
            "Split the middle term bx into mx + nx.",
            "Factor by grouping and apply zero-product principle."
        ],
        "solved_example": (
            "Problem: Solve 6x^2 - x - 2 = 0 by factorisation.\n\n"
            "Step 1: Product = a * c = 6 * (-2) = -12. Sum = b = -1.\n"
            "        Numbers whose product is -12 and sum is -1 are -4 and +3.\n\n"
            "Step 2: Split the middle term:\n"
            "        6x^2 - 4x + 3x - 2 = 0\n"
            "        2x(3x - 2) + 1(3x - 2) = 0\n"
            "        (3x - 2)(2x + 1) = 0\n\n"
            "Step 3: Equate each factor to zero:\n"
            "        3x - 2 = 0 => x = 2/3\n"
            "        2x + 1 = 0 => x = -1/2\n"
            "Answer: x = 2/3, -1/2."
        ),
        "check_in": {
            "question": "What are the roots of x^2 - 5x + 6 = 0?",
            "choices": [
                "x = 2 and x = 3",
                "x = -2 and x = -3",
                "x = 1 and x = 6",
                "x = -1 and x = 6"
            ],
            "correct_index": 0,
            "explanation": "Factoring: x^2 - 5x + 6 = (x - 2)(x - 3) = 0 => x = 2, 3.",
            "points": 15
        },
        "key_takeaways": [
            "Zero Product Rule: A * B = 0 implies A = 0 or B = 0.",
            "Always check sign convention when selecting factors of a*c."
        ]
    },

    "completing-the-square": {
        "title": "Completing the Square",
        "formal_definition": "A technique converting quadratic ax^2 + bx + c = 0 into a perfect square binomial (x + p)^2 = q.",
        "formula": r"\left(x + \frac{b}{2a}\right)^2 = \frac{b^2 - 4ac}{4a^2}",
        "formula_description": "Perfect square formulation from which the quadratic formula is derived.",
        "formula_aria": "Open parenthesis x plus b over 2a close parenthesis squared equals b squared minus 4ac over 4a squared.",
        "concept": "Completing the square transforms any quadratic equation into vertex form. By dividing through by a and adding (b/2a)^2 to both sides, the left side collapses into a perfect square binomial, allowing direct solution by taking square roots.",
        "outline": [
            "Divide the entire equation by the leading coefficient a.",
            "Move the constant term to the right-hand side.",
            "Add (coefficient of x / 2)^2 to both sides.",
            "Take the square root of both sides (incorporating +/-)."
        ],
        "solved_example": (
            "Problem: Solve 2x^2 - 5x + 3 = 0 by completing the square.\n\n"
            "Step 1: Divide by 2: x^2 - (5/2)x + 3/2 = 0\n"
            "Step 2: Shift constant: x^2 - (5/2)x = -3/2\n"
            "Step 3: Add (half of -5/2)^2 = (-5/4)^2 = 25/16 to both sides:\n"
            "        x^2 - (5/2)x + 25/16 = -3/2 + 25/16\n"
            "        (x - 5/4)^2 = (-24 + 25) / 16 = 1/16\n\n"
            "Step 4: Take square roots:\n"
            "        x - 5/4 = +/- 1/4\n"
            "        x = 5/4 + 1/4 = 6/4 = 3/2  or  x = 5/4 - 1/4 = 4/4 = 1\n"
            "Answer: x = 1, 3/2."
        ),
        "check_in": {
            "question": "What number must be added to x^2 + 8x to make it a perfect square trinomial?",
            "choices": [
                "16",
                "64",
                "8",
                "4"
            ],
            "correct_index": 0,
            "explanation": "Add (b/2)^2 = (8/2)^2 = 4^2 = 16. Then x^2 + 8x + 16 = (x + 4)^2.",
            "points": 15
        },
        "key_takeaways": [
            "The term added to make x^2 + kx a square is always (k/2)^2.",
            "This algebraic method is the exact origin of the Quadratic Formula."
        ]
    },

    "quadratic-formula": {
        "title": "The Quadratic Formula",
        "formal_definition": "The universal analytical solution for roots of ax^2 + bx + c = 0, governed by the discriminant D = b^2 - 4ac.",
        "formula": r"x = \frac{-b \pm \sqrt{b^2 - 4ac}}{2a}, \quad D = b^2 - 4ac",
        "formula_description": "Shreedharacharya quadratic root formula with discriminant classification.",
        "formula_aria": "x equals negative b plus or minus square root of b squared minus 4ac, all divided by 2a.",
        "concept": "The quadratic formula solves any quadratic equation ax^2 + bx + c = 0 (a != 0). The discriminant D = b^2 - 4ac dictates the nature of the roots: (1) If D > 0: Two distinct real roots. (2) If D = 0: Two equal real roots (x = -b/2a). (3) If D < 0: No real roots.",
        "outline": [
            "Calculate the Discriminant D = b^2 - 4ac to check root existence.",
            "Classify nature of roots (real and distinct, equal, or non-real).",
            "Substitute coefficients into the quadratic formula.",
            "Simplify surd expressions to find exact roots."
        ],
        "solved_example": (
            "Problem: Solve 2x^2 - 7x + 3 = 0 using the quadratic formula.\n\n"
            "Step 1: Identify coefficients: a = 2, b = -7, c = 3.\n\n"
            "Step 2: Calculate Discriminant D:\n"
            "        D = b^2 - 4ac = (-7)^2 - 4(2)(3) = 49 - 24 = 25.\n"
            "        Since D = 25 > 0, there are two distinct real roots.\n\n"
            "Step 3: Apply formula:\n"
            "        x = [-(-7) +/- sqrt(25)] / (2 * 2)\n"
            "        x = (7 +/- 5) / 4\n\n"
            "Step 4: Compute two roots:\n"
            "        x1 = (7 + 5) / 4 = 12 / 4 = 3\n"
            "        x2 = (7 - 5) / 4 = 2 / 4 = 1/2\n"
            "Answer: x = 3, 1/2."
        ),
        "check_in": {
            "question": "For what value of k does the quadratic equation 2x^2 + kx + 3 = 0 have two equal real roots?",
            "choices": [
                "k = +/- 2*sqrt(6)",
                "k = +/- 6",
                "k = +/- 4",
                "k = +/- 12"
            ],
            "correct_index": 0,
            "explanation": "Equal roots require D = 0 => b^2 - 4ac = 0 => k^2 - 4(2)(3) = 0 => k^2 = 24 => k = +/- sqrt(24) = +/- 2*sqrt(6).",
            "points": 15
        },
        "key_takeaways": [
            "D > 0: 2 distinct real roots.",
            "D = 0: 2 equal real roots (-b / 2a).",
            "D < 0: No real roots."
        ]
    },

    # --- UNIT 5: ARITHMETIC PROGRESSIONS ---
    "nth-term": {
        "title": "nth Term of an Arithmetic Progression",
        "formal_definition": "An arithmetic progression (AP) is a sequence in which each term is obtained by adding a constant common difference d to the preceding term.",
        "formula": r"a_n = a + (n - 1)d",
        "formula_description": "General term of an AP with first term a and common difference d.",
        "formula_aria": "a sub n equals a plus open parenthesis n minus 1 close parenthesis times d.",
        "concept": "In an AP, the difference between consecutive terms remains constant: d = a_{k+1} - a_k. The nth term formula allows direct calculation of any distant term without generating intermediate terms.",
        "outline": [
            "Identify the first term a and common difference d (can be positive, negative, or zero).",
            "Apply an = a + (n - 1)d to find requested term ranks.",
            "Determine whether a given number is a term of a specified AP.",
            "Find the number of terms in a finite AP."
        ],
        "solved_example": (
            "Problem: Find the 10th term of the AP: 2, 7, 12, ...\n\n"
            "Step 1: Identify known values:\n"
            "        First term a = 2\n"
            "        Common difference d = 7 - 2 = 5\n"
            "        Term index n = 10\n\n"
            "Step 2: Apply the formula:\n"
            "        a_10 = a + (10 - 1)d\n"
            "        a_10 = 2 + (9 * 5) = 2 + 45 = 47\n\n"
            "Answer: The 10th term is 47."
        ),
        "check_in": {
            "question": "Which term of the AP: 21, 18, 15, ... is -81?",
            "choices": [
                "35th term",
                "34th term",
                "36th term",
                "30th term"
            ],
            "correct_index": 0,
            "explanation": "a = 21, d = 18 - 21 = -3. an = a + (n - 1)d => -81 = 21 + (n - 1)(-3) => -102 = -3(n - 1) => n - 1 = 34 => n = 35.",
            "points": 15
        },
        "key_takeaways": [
            "Common difference d = a_2 - a_1.",
            "If an AP has m terms, the nth term from the end is the (m - n + 1)th term from the beginning."
        ]
    },

    "sum-of-n-terms": {
        "title": "Sum of First n Terms of an AP",
        "formal_definition": "The total sum Sn of the first n terms of an AP with first term a and common difference d.",
        "formula": r"S_n = \frac{n}{2}[2a + (n - 1)d] = \frac{n}{2}(a + l)",
        "formula_description": "Gauss summation formulas for arithmetic progression, where l is the last term.",
        "formula_aria": "S sub n equals n over 2 times open bracket 2a plus open parenthesis n minus 1 close parenthesis times d close bracket.",
        "concept": "The summation of an AP pairs terms equidistant from the beginning and end, each pair summing to (a + l). Multiplying this constant sum by n/2 yields the total sum. Also, a_n = S_n - S_{n-1}.",
        "outline": [
            "Derive Gauss summation formula by reversing terms.",
            "Compute Sn when first and last terms are known: Sn = n/2(a + l).",
            "Recover nth term from sum sequence using an = Sn - S_{n-1}.",
            "Solve contextual word problems involving arithmetic progression sums."
        ],
        "solved_example": (
            "Problem: Find the sum of the first 22 terms of the AP: 8, 3, -2, ...\n\n"
            "Step 1: First term a = 8, common difference d = 3 - 8 = -5, n = 22.\n\n"
            "Step 2: Apply formula:\n"
            "        S_22 = (22 / 2) * [2(8) + (22 - 1)(-5)]\n"
            "        S_22 = 11 * [16 + 21 * (-5)]\n"
            "        S_22 = 11 * [16 - 105]\n"
            "        S_22 = 11 * (-89) = -979\n\n"
            "Answer: S_22 = -979."
        ),
        "check_in": {
            "question": "What is the sum of the first 100 positive integers (1 + 2 + 3 + ... + 100)?",
            "choices": [
                "5050",
                "5000",
                "5100",
                "4950"
            ],
            "correct_index": 0,
            "explanation": "Using Sn = n(n + 1)/2 for first n natural numbers: S_100 = 100 * 101 / 2 = 50 * 101 = 5050.",
            "points": 15
        },
        "key_takeaways": [
            "Sum of first n natural numbers: n(n + 1) / 2.",
            "nth term can be extracted from sum formula: a_n = S_n - S_{n-1}."
        ]
    },

    # --- UNIT 6: TRIANGLES ---
    "similarity": {
        "title": "Similarity of Triangles",
        "formal_definition": "Two triangles are similar if their corresponding angles are equal and their corresponding sides are in the same ratio (proportional).",
        "formula": r"\Delta ABC \sim \Delta DEF \iff \angle A = \angle D, \quad \frac{AB}{DE} = \frac{BC}{EF} = \frac{AC}{DF}",
        "formula_description": "Equiangular and proportionality conditions for similar triangles.",
        "formula_aria": "Triangle ABC is similar to Triangle DEF if corresponding angles are equal and corresponding sides are proportional.",
        "concept": "Similarity criteria: (1) AAA (or AA): If two angles of one triangle are equal to two angles of another, they are similar. (2) SSS: If all three corresponding sides are proportional. (3) SAS: If one angle is equal and the sides including these angles are proportional.",
        "outline": [
            "Understand difference between congruence (equal size and shape) and similarity (same shape, proportional size).",
            "Apply AA, SSS, and SAS similarity criteria.",
            "Solve for unknown lengths using proportionality equations.",
            "Analyze ratios of areas of two similar triangles: equal to ratio of squares of corresponding sides."
        ],
        "solved_example": (
            "Problem: In triangle ABC and DEF, angle A = angle D = 60 deg, AB = 3 cm, AC = 5 cm, DE = 6 cm, DF = 10 cm. Show that triangle ABC ~ triangle DEF.\n\n"
            "Step 1: Check included angles:\n"
            "        angle A = angle D = 60 deg (Equal)\n\n"
            "Step 2: Check ratios of containing sides:\n"
            "        AB / DE = 3 / 6 = 1/2\n"
            "        AC / DF = 5 / 10 = 1/2\n\n"
            "Step 3: Since AB/DE = AC/DF and angle A = angle D, by SAS criterion:\n"
            "        triangle ABC ~ triangle DEF (Proved!)."
        ),
        "check_in": {
            "question": "If triangle ABC ~ triangle PQR with AB/PQ = 1/3, what is the ratio of Area(triangle ABC) to Area(triangle PQR)?",
            "choices": [
                "1/9",
                "1/3",
                "1/6",
                "1/27"
            ],
            "correct_index": 0,
            "explanation": "The ratio of the areas of two similar triangles is equal to the square of the ratio of their corresponding sides: (1/3)^2 = 1/9.",
            "points": 15
        },
        "key_takeaways": [
            "AA criterion is sufficient for similarity (3rd angle is automatically equal).",
            "Area ratio = (Side ratio)^2."
        ]
    },

    "basic-proportionality-theorem": {
        "title": "Basic Proportionality Theorem (Thales's Theorem)",
        "formal_definition": "If a line is drawn parallel to one side of a triangle intersecting the other two sides in distinct points, then the other two sides are divided in the same ratio.",
        "formula": r"DE \parallel BC \implies \frac{AD}{DB} = \frac{AE}{EC}",
        "formula_description": "Thales proportionality ratio in triangle ABC with transversal DE parallel to BC.",
        "formula_aria": "Line DE parallel to BC implies AD over DB equals AE over EC.",
        "concept": "The Basic Proportionality Theorem (BPT) is proven by computing area ratios of triangles on the same base between the same parallel lines. The converse of BPT is also true: if a line divides two sides in the same ratio, it must be parallel to the third side.",
        "outline": [
            "Prove BPT using triangle altitude and area comparisons.",
            "State and utilize the Corollary: AD/AB = AE/AC.",
            "Apply Converse of BPT to prove lines are parallel.",
            "Solve unknown segment lengths in geometric figures."
        ],
        "solved_example": (
            "Problem: In triangle ABC, DE || BC. If AD = 1.5 cm, DB = 3 cm, and AE = 1 cm, find EC.\n\n"
            "Step 1: Since DE || BC, by Basic Proportionality Theorem (BPT):\n"
            "        AD / DB = AE / EC\n\n"
            "Step 2: Substitute given values:\n"
            "        1.5 / 3 = 1 / EC\n"
            "        1 / 2 = 1 / EC\n\n"
            "Step 3: Cross-multiply:\n"
            "        EC = 2 cm.\n"
            "Answer: EC = 2 cm."
        ),
        "check_in": {
            "question": "In triangle ABC, D and E are points on AB and AC such that AD = 2 cm, BD = 3 cm, AE = 4 cm. If DE is parallel to BC, what is AC?",
            "choices": [
                "10 cm",
                "6 cm",
                "8 cm",
                "12 cm"
            ],
            "correct_index": 0,
            "explanation": "AD/BD = AE/EC => 2/3 = 4/EC => EC = 6 cm. Total length AC = AE + EC = 4 + 6 = 10 cm.",
            "points": 15
        },
        "key_takeaways": [
            "If DE || BC: AD/DB = AE/EC and AD/AB = AE/AC.",
            "Converse: If AD/DB = AE/EC, then DE || BC."
        ]
    },

    "pythagoras-theorem": {
        "title": "Pythagoras Theorem",
        "formal_definition": "In a right-angled triangle, the square of the hypotenuse is equal to the sum of the squares of the other two sides.",
        "formula": r"AC^2 = AB^2 + BC^2 \quad (\angle B = 90^\circ)",
        "formula_description": "Fundamental metric identity relating right-triangle hypotenuse AC to legs AB and BC.",
        "formula_aria": "AC squared equals AB squared plus BC squared when angle B is 90 degrees.",
        "concept": "Proven using similarity of triangles created by dropping an altitude from the right angle to the hypotenuse. The converse holds: if a^2 + b^2 = c^2, the angle opposite side c is 90 degrees.",
        "outline": [
            "Prove Pythagoras theorem using similarity of altitude-divided right triangles.",
            "State and apply the Converse of Pythagoras Theorem.",
            "Compute hypotenuse and leg lengths in geometric configurations.",
            "Apply theorem to ladder, shadow, and coordinate distance problems."
        ],
        "solved_example": (
            "Problem: A ladder 10 m long reaches a window 8 m above the ground. Find the distance of the foot of the ladder from the base of the wall.\n\n"
            "Step 1: Model as a right triangle ABC where:\n"
            "        Hypotenuse (ladder) AC = 10 m\n"
            "        Vertical wall AB = 8 m\n"
            "        Ground distance BC = x m, angle B = 90 deg.\n\n"
            "Step 2: By Pythagoras theorem:\n"
            "        AC^2 = AB^2 + BC^2\n"
            "        10^2 = 8^2 + x^2\n"
            "        100 = 64 + x^2 => x^2 = 36\n\n"
            "Step 3: Solve for x:\n"
            "        x = sqrt(36) = 6 m.\n"
            "Answer: The foot of the ladder is 6 m from the wall."
        ),
        "check_in": {
            "question": "Which of the following sets of side lengths forms a right-angled triangle?",
            "choices": [
                "7 cm, 24 cm, 25 cm",
                "6 cm, 8 cm, 11 cm",
                "5 cm, 12 cm, 14 cm",
                "3 cm, 4 cm, 6 cm"
            ],
            "correct_index": 0,
            "explanation": "Check 7^2 + 24^2 = 49 + 576 = 625 = 25^2. It satisfies Pythagoras theorem exactly (Pythagorean triplet).",
            "points": 15
        },
        "key_takeaways": [
            "Common Pythagorean triplets: (3,4,5), (5,12,13), (7,24,25), (8,15,17).",
            "Hypotenuse is always the longest side in a right-angled triangle."
        ]
    },

    # --- UNIT 7: COORDINATE GEOMETRY ---
    "distance-formula": {
        "title": "Distance Formula",
        "formal_definition": "The Euclidean distance between two points P(x1, y1) and Q(x2, y2) in a Cartesian plane.",
        "formula": r"d = \sqrt{(x_2 - x_1)^2 + (y_2 - y_1)^2}",
        "formula_description": "Distance formula derived directly from the Pythagorean theorem.",
        "formula_aria": "d equals the square root of open parenthesis x 2 minus x 1 close parenthesis squared plus open parenthesis y 2 minus y 1 close parenthesis squared.",
        "concept": "The distance formula measures the length of the straight-line segment connecting two Cartesian points by forming a right triangle with horizontal leg |x2 - x1| and vertical leg |y2 - y1|.",
        "outline": [
            "Derive the formula using horizontal and vertical projections.",
            "Distance from origin (0, 0) to P(x, y): sqrt(x^2 + y^2).",
            "Test collinearity of three points: AB + BC = AC.",
            "Classify geometric shapes (equilateral, isosceles, squares, rhombuses)."
        ],
        "solved_example": (
            "Problem: Find the distance between points P(2, 3) and Q(4, 1).\n\n"
            "Step 1: Assign coordinates:\n"
            "        x1 = 2, y1 = 3\n"
            "        x2 = 4, y2 = 1\n\n"
            "Step 2: Apply the distance formula:\n"
            "        PQ = sqrt[(4 - 2)^2 + (1 - 3)^2]\n"
            "        PQ = sqrt[(2)^2 + (-2)^2]\n"
            "        PQ = sqrt[4 + 4] = sqrt(8) = 2*sqrt(2) units.\n\n"
            "Answer: Distance PQ = 2*sqrt(2) units."
        ),
        "check_in": {
            "question": "What is the distance of the point P(-6, 8) from the origin (0, 0)?",
            "choices": [
                "10 units",
                "14 units",
                "sqrt(28) units",
                "2 units"
            ],
            "correct_index": 0,
            "explanation": "Distance from origin = sqrt(x^2 + y^2) = sqrt((-6)^2 + 8^2) = sqrt(36 + 64) = sqrt(100) = 10 units.",
            "points": 15
        },
        "key_takeaways": [
            "Distance is always positive or zero; never negative.",
            "Distance from origin = sqrt(x^2 + y^2)."
        ]
    },

    "section-formula": {
        "title": "Section Formula",
        "formal_definition": "Coordinates of point P(x, y) dividing the line segment joining A(x1, y1) and B(x2, y2) internally in ratio m1 : m2.",
        "formula": r"x = \frac{m_1 x_2 + m_2 x_1}{m_1 + m_2}, \quad y = \frac{m_1 y_2 + m_2 y_1}{m_1 + m_2}",
        "formula_description": "Internal division coordinates for ratio m1:m2.",
        "formula_aria": "x equals m1 x2 plus m2 x1 over m1 plus m2, and y equals m1 y2 plus m2 y1 over m1 plus m2.",
        "concept": "The Section Formula determines the exact position of an internal division point. When the ratio is 1:1, it reduces to the familiar Midpoint Formula: ((x1 + x2)/2, (y1 + y2)/2).",
        "outline": [
            "Derive internal section formula using similar right triangles.",
            "Apply Midpoint formula: ((x1+x2)/2, (y1+y2)/2).",
            "Find coordinates of points of trisection (ratios 1:2 and 2:1).",
            "Determine dividing ratio k:1 when division coordinates are known."
        ],
        "solved_example": (
            "Problem: Find coordinates of point P dividing segment joining A(4, -3) and B(8, 5) in ratio 3 : 1 internally.\n\n"
            "Step 1: Identify: x1 = 4, y1 = -3; x2 = 8, y2 = 5; m1 = 3, m2 = 1.\n\n"
            "Step 2: Calculate x:\n"
            "        x = (3*8 + 1*4) / (3 + 1) = (24 + 4) / 4 = 28 / 4 = 7\n\n"
            "Step 3: Calculate y:\n"
            "        y = (3*5 + 1*(-3)) / (3 + 1) = (15 - 3) / 4 = 12 / 4 = 3\n\n"
            "Answer: Coordinates of P are (7, 3)."
        ),
        "check_in": {
            "question": "What are the coordinates of the midpoint of the line segment joining A(2, 4) and B(6, 8)?",
            "choices": [
                "(4, 6)",
                "(3, 5)",
                "(8, 12)",
                "(4, 4)"
            ],
            "correct_index": 0,
            "explanation": "Midpoint = ((x1+x2)/2, (y1+y2)/2) = ((2+6)/2, (4+8)/2) = (8/2, 12/2) = (4, 6).",
            "points": 15
        },
        "key_takeaways": [
            "Special case: Midpoint is m1:m2 = 1:1.",
            "Trisection divides a segment into three equal parts with ratios 1:2 and 2:1."
        ]
    },

    "area-of-triangle": {
        "title": "Area of a Triangle in Coordinate Geometry",
        "formal_definition": "The planar area enclosed by three vertices A(x1, y1), B(x2, y2), and C(x3, y3).",
        "formula": r"\text{Area} = \frac{1}{2} |x_1(y_2 - y_3) + x_2(y_3 - y_1) + x_3(y_1 - y_2)|",
        "formula_description": "Shoelace formula for triangular area in coordinate geometry.",
        "formula_aria": "Area equals half of absolute value of x1 times y2 minus y3 plus x2 times y3 minus y1 plus x3 times y1 minus y2.",
        "concept": "If the calculated area of a triangle formed by three points is exactly zero, the three points must lie on a single straight line (collinear points).",
        "outline": [
            "Derive the formula using trapezoid area additions and subtractions.",
            "Apply absolute value to ensure strictly non-negative scalar area.",
            "Use Area = 0 as the criterion for collinearity of three points.",
            "Find unknown coordinate k when points are given to be collinear."
        ],
        "solved_example": (
            "Problem: Find the area of the triangle whose vertices are (1, -1), (-4, 6), and (-3, -5).\n\n"
            "Step 1: Assign: x1=1, y1=-1; x2=-4, y2=6; x3=-3, y3=-5.\n\n"
            "Step 2: Apply formula:\n"
            "        Area = 1/2 * |1(6 - (-5)) + (-4)(-5 - (-1)) + (-3)(-1 - 6)|\n"
            "        Area = 1/2 * |1(11) + (-4)(-4) + (-3)(-7)|\n"
            "        Area = 1/2 * |11 + 16 + 21|\n"
            "        Area = 1/2 * |48| = 24 sq units.\n\n"
            "Answer: Area = 24 square units."
        ),
        "check_in": {
            "question": "If three points A(1, 2), B(k, 0), and C(0, 3) are collinear, what is the value of k?",
            "choices": [
                "k = 3",
                "k = 2",
                "k = -3",
                "k = 1"
            ],
            "correct_index": 0,
            "explanation": "Collinear points form Area = 0: 1/2 |1(0 - 3) + k(3 - 2) + 0(2 - 0)| = 0 => |-3 + k| = 0 => k = 3.",
            "points": 15
        },
        "key_takeaways": [
            "Area cannot be negative; always apply absolute value.",
            "Area = 0 is a rigorous test for collinearity of 3 points."
        ]
    },

    # --- UNIT 8: TRIGONOMETRY ---
    "trigonometric-ratios": {
        "title": "Trigonometric Ratios",
        "formal_definition": "Ratios of sides of a right-angled triangle with respect to its acute angles.",
        "formula": r"\sin \theta = \frac{\text{Opposite}}{\text{Hypotenuse}}, \quad \cos \theta = \frac{\text{Adjacent}}{\text{Hypotenuse}}, \quad \tan \theta = \frac{\text{Opposite}}{\text{Adjacent}}",
        "formula_description": "Core SOH-CAH-TOA definitions for sine, cosine, and tangent.",
        "formula_aria": "sine of theta equals opposite over hypotenuse, cosine of theta equals adjacent over hypotenuse, and tangent of theta equals opposite over adjacent.",
        "concept": "Trigonometric ratios connect angles to lengths in right-angled triangles. Reciprocals: csc(theta) = 1/sin(theta), sec(theta) = 1/cos(theta), cot(theta) = 1/tan(theta). Standard values at 0, 30, 45, 60, and 90 degrees form the trigonometric table.",
        "outline": [
            "Define the six trigonometric ratios relative to acute angle theta.",
            "Build the standard angle evaluation table (0, 30, 45, 60, 90 degrees).",
            "Understand that values depend only on the angle, not triangle size.",
            "Compute unknown triangle sides given one angle and one side."
        ],
        "solved_example": (
            "Problem: In right triangle ABC right-angled at B, if tan A = 4/3, find sin A and cos A.\n\n"
            "Step 1: tan A = Opposite / Adjacent = BC / AB = 4/3.\n"
            "        Let BC = 4k and AB = 3k.\n\n"
            "Step 2: By Pythagoras theorem:\n"
            "        AC = sqrt(AB^2 + BC^2) = sqrt((3k)^2 + (4k)^2) = sqrt(25k^2) = 5k.\n\n"
            "Step 3: Calculate ratios:\n"
            "        sin A = BC / AC = 4k / 5k = 4/5.\n"
            "        cos A = AB / AC = 3k / 5k = 3/5.\n\n"
            "Answer: sin A = 4/5, cos A = 3/5."
        ),
        "check_in": {
            "question": "What is the exact value of sin(30 deg) * cos(60 deg) + cos(30 deg) * sin(60 deg)?",
            "choices": [
                "1",
                "1/2",
                "sqrt(3)/2",
                "0"
            ],
            "correct_index": 0,
            "explanation": "sin(30)=1/2, cos(60)=1/2, cos(30)=sqrt(3)/2, sin(60)=sqrt(3)/2. (1/2)(1/2) + (sqrt(3)/2)(sqrt(3)/2) = 1/4 + 3/4 = 4/4 = 1.",
            "points": 15
        },
        "key_takeaways": [
            "sin(theta) and cos(theta) can never exceed 1 in a right triangle.",
            "tan(theta) = sin(theta) / cos(theta)."
        ]
    },

    "identities": {
        "title": "Trigonometric Identities",
        "formal_definition": "An equation involving trigonometric ratios of an angle that is true for all acute angle values.",
        "formula": r"\sin^2 \theta + \cos^2 \theta = 1, \quad 1 + \tan^2 \theta = \sec^2 \theta, \quad 1 + \cot^2 \theta = \csc^2 \theta",
        "formula_description": "The three Pythagorean trigonometric identities.",
        "formula_aria": "sine squared theta plus cosine squared theta equals 1; 1 plus tangent squared theta equals secant squared theta; 1 plus cotangent squared theta equals cosecant squared theta.",
        "concept": "Derived directly from the Pythagorean theorem a^2 + b^2 = c^2 divided by c^2, a^2, and b^2 respectively. These allow transforming complex trigonometric expressions and proving algebraic identities.",
        "outline": [
            "Prove the fundamental identity sin^2(theta) + cos^2(theta) = 1.",
            "Derive 1 + tan^2(theta) = sec^2(theta) and 1 + cot^2(theta) = csc^2(theta).",
            "Apply algebraic identities (a^2 - b^2, (a+b)^2) to trigonometric proofs.",
            "Express any trigonometric ratio in terms of any other ratio."
        ],
        "solved_example": (
            "Problem: Prove that (sin theta - 2 sin^3 theta) / (2 cos^3 theta - cos theta) = tan theta.\n\n"
            "Step 1: Factor out sin theta from numerator and cos theta from denominator:\n"
            "        LHS = [sin theta * (1 - 2 sin^2 theta)] / [cos theta * (2 cos^2 theta - 1)]\n\n"
            "Step 2: Replace 1 with (sin^2 theta + cos^2 theta) in numerator:\n"
            "        1 - 2 sin^2 theta = (sin^2 theta + cos^2 theta) - 2 sin^2 theta = cos^2 theta - sin^2 theta\n\n"
            "Step 3: Similarly, in denominator:\n"
            "        2 cos^2 theta - 1 = 2 cos^2 theta - (sin^2 theta + cos^2 theta) = cos^2 theta - sin^2 theta\n\n"
            "Step 4: Cancel common term (cos^2 theta - sin^2 theta):\n"
            "        LHS = (sin theta / cos theta) = tan theta = RHS (Proved!)."
        ),
        "check_in": {
            "question": "What is the simplified value of (sec^2 theta - 1) * (csc^2 theta - 1)?",
            "choices": [
                "1",
                "0",
                "tan^2 theta",
                "-1"
            ],
            "correct_index": 0,
            "explanation": "sec^2 theta - 1 = tan^2 theta, and csc^2 theta - 1 = cot^2 theta. tan^2 theta * cot^2 theta = tan^2 theta * (1/tan^2 theta) = 1.",
            "points": 15
        },
        "key_takeaways": [
            "sec^2 theta - tan^2 theta = 1.",
            "csc^2 theta - cot^2 theta = 1."
        ]
    },

    "heights-and-distances": {
        "title": "Heights and Distances",
        "formal_definition": "Practical application of trigonometry using angles of elevation and depression to compute inaccessible heights and distances.",
        "formula": r"\tan \theta = \frac{\text{Height}}{\text{Distance}} = \frac{h}{d}",
        "formula_description": "Trigonometric relationship between vertical elevation and horizontal ground baseline.",
        "formula_aria": "tangent of theta equals height over distance.",
        "concept": "Angle of elevation is the angle formed by the line of sight with the horizontal when looking up. Angle of depression is the angle formed when looking down. Since horizontal planes are parallel, angle of depression equals alternate interior angle of elevation.",
        "outline": [
            "Draw clear geometric right-triangle diagrams from textual descriptions.",
            "Distinguish angle of elevation (looking up) from angle of depression (looking down).",
            "Use tan(30) = 1/sqrt(3), tan(45) = 1, tan(60) = sqrt(3) for quick evaluation.",
            "Solve two-triangle configurations (towers, ships, buildings)."
        ],
        "solved_example": (
            "Problem: A tower stands vertically on the ground. From a point 15 m away from the foot of the tower, the angle of elevation of the top is 60 deg. Find the height of the tower.\n\n"
            "Step 1: Let the height of the tower be h meters.\n"
            "        Horizontal distance d = 15 m, Angle theta = 60 deg.\n\n"
            "Step 2: In right triangle ABC:\n"
            "        tan(60 deg) = Height / Base = h / 15\n\n"
            "Step 3: Substitute tan(60 deg) = sqrt(3):\n"
            "        sqrt(3) = h / 15\n"
            "        h = 15 * sqrt(3) m (approx 15 * 1.732 = 25.98 m).\n\n"
            "Answer: Height of the tower is 15*sqrt(3) m."
        ),
        "check_in": {
            "question": "If the length of the shadow of a vertical pole is equal to its height, what is the angle of elevation of the sun?",
            "choices": [
                "45 degrees",
                "30 degrees",
                "60 degrees",
                "90 degrees"
            ],
            "correct_index": 0,
            "explanation": "tan(theta) = Height / Shadow = h / h = 1. Since tan(45 deg) = 1, the angle of elevation is 45 degrees.",
            "points": 15
        },
        "key_takeaways": [
            "tan(45 deg) = 1 (Height = Distance).",
            "Always draw the horizontal reference line when dealing with angles of depression."
        ]
    },

    # --- UNIT 9: CIRCLES ---
    "tangents": {
        "title": "Tangents to a Circle",
        "formal_definition": "A straight line that touches a circle at exactly one point, called the point of contact.",
        "formula": r"OP \perp l \quad (\text{Radius } \perp \text{ Tangent at point of contact } P)",
        "formula_description": "Perpendicularity theorem between radius and tangent at contact point.",
        "formula_aria": "Radius OP is perpendicular to tangent line l at the point of contact P.",
        "concept": "Theorem 10.1: The tangent at any point of a circle is perpendicular to the radius through the point of contact. This creates right-angled triangles enabling the use of Pythagoras theorem.",
        "outline": [
            "Differentiate secant (intersects in 2 points) from tangent (touches in 1 point).",
            "Prove Theorem: Radius is perpendicular to the tangent at point of contact.",
            "Number of tangents from point: Inside circle = 0, on circle = 1, outside circle = 2.",
            "Apply Pythagoras theorem to radius-tangent right triangles."
        ],
        "solved_example": (
            "Problem: A tangent PQ at a point P of a circle of radius 5 cm meets a line through the center O at a point Q such that OQ = 12 cm. Find length PQ.\n\n"
            "Step 1: By Theorem, OP is perpendicular to PQ (angle OPQ = 90 deg).\n"
            "Step 2: Apply Pythagoras theorem in right triangle OPQ:\n"
            "        OQ^2 = OP^2 + PQ^2\n"
            "        12^2 = 5^2 + PQ^2\n"
            "        144 = 25 + PQ^2 => PQ^2 = 119\n"
            "Step 3: PQ = sqrt(119) cm.\n"
            "Answer: Length of tangent PQ is sqrt(119) cm."
        ),
        "check_in": {
            "question": "How many tangents can be drawn to a circle from a point lying strictly inside the circle?",
            "choices": [
                "0 (Zero)",
                "1",
                "2",
                "Infinitely many"
            ],
            "correct_index": 0,
            "explanation": "Any line passing through an interior point intersects the circle at two points (secant); no tangent is possible from inside.",
            "points": 15
        },
        "key_takeaways": [
            "Angle between radius and tangent at point of contact is always 90 degrees.",
            "From an external point, exactly two tangents can be drawn."
        ]
    },

    "tangent-properties": {
        "title": "Properties of Tangents from an External Point",
        "formal_definition": "The lengths of tangents drawn from an external point to a circle are equal.",
        "formula": r"PA = PB \quad (P \text{ external to circle with center } O)",
        "formula_description": "Equality of lengths of tangents from an external point.",
        "formula_aria": "Length PA equals length PB for tangents drawn from external point P.",
        "concept": "Theorem 10.2: Tangents from an external point P touching the circle at A and B are congruent (PA = PB). Furthermore: (1) They subtend equal angles at the center (angle POA = angle POB). (2) They are equally inclined to the line joining the center to that point (angle OPA = angle OPB).",
        "outline": [
            "Prove PA = PB using RHS congruence of triangles OPA and OPB.",
            "Prove angle between tangents and angle subtended by radii at center are supplementary (sum to 180 deg).",
            "Analyze circumscribed quadrilaterals (AB + CD = AD + BC).",
            "Compute angles and chord lengths in tangent configurations."
        ],
        "solved_example": (
            "Problem: If tangents PA and PB from a point P to a circle with center O are inclined to each other at an angle of 80 deg, find angle POA.\n\n"
            "Step 1: Radius is perpendicular to tangent: angle OAP = 90 deg.\n"
            "Step 2: In quadrilateral OAPB, angle AOB + angle APB = 180 deg.\n"
            "        angle AOB + 80 deg = 180 deg => angle AOB = 100 deg.\n\n"
            "Step 3: The line OP bisects angle AOB:\n"
            "        angle POA = angle AOB / 2 = 100 deg / 2 = 50 deg.\n\n"
            "Answer: angle POA = 50 deg."
        ),
        "check_in": {
            "question": "If a quadrilateral ABCD circumscribes a circle, which relationship is always true?",
            "choices": [
                "AB + CD = AD + BC",
                "AB + BC = CD + DA",
                "AB = CD and BC = AD",
                "AC = BD"
            ],
            "correct_index": 0,
            "explanation": "Since tangent segments from each vertex are equal, sum of opposite sides are equal: AB + CD = AD + BC.",
            "points": 15
        },
        "key_takeaways": [
            "Lengths of external tangents are equal (PA = PB).",
            "Angle between two tangents and angle subtended at center by contact points are supplementary (180 deg)."
        ]
    },

    # --- UNIT 10: AREAS RELATED TO CIRCLES ---
    "circumference": {
        "title": "Perimeter and Circumference of a Circle",
        "formal_definition": "The distance covered by travelling once around a circle.",
        "formula": r"C = 2\pi r = \pi d, \quad \text{Area} = \pi r^2",
        "formula_description": "Classical Archimedean formulas for perimeter and area of circular boundary.",
        "formula_aria": "Circumference equals 2 pi r or pi d; Area equals pi r squared.",
        "concept": "The constant pi represents the ratio of circumference to diameter (C/d = pi). For practical calculations, pi is approximated as 22/7 or 3.1416.",
        "outline": [
            "Relate radius r, diameter d, and circumference C.",
            "Calculate revolutions of vehicle wheels: Distance = Revolutions * Circumference.",
            "Compute area of semicircles and circular rings (annulus): pi*(R^2 - r^2).",
            "Solve composite running track perimeter problems."
        ],
        "solved_example": (
            "Problem: The wheels of a car are of diameter 80 cm each. How many complete revolutions does each wheel make in 10 minutes when the car travels at 66 km/h?\n\n"
            "Step 1: Radius r = 80/2 = 40 cm.\n"
            "        Circumference C = 2 * pi * r = 2 * (22/7) * 40 = 1760 / 7 cm.\n\n"
            "Step 2: Total distance travelled in 10 minutes (1/6 hour):\n"
            "        Distance = Speed * Time = 66 km/h * (1/6) h = 11 km = 11 * 1000 * 100 cm = 1,100,000 cm.\n\n"
            "Step 3: Number of revolutions = Total Distance / Circumference:\n"
            "        Revolutions = 1,100,000 / (1760 / 7) = (1,100,000 * 7) / 1760 = 4375.\n\n"
            "Answer: Each wheel makes 4,375 complete revolutions."
        ),
        "check_in": {
            "question": "If the perimeter and area of a circle are numerically equal, what is the radius of the circle?",
            "choices": [
                "2 units",
                "pi units",
                "4 units",
                "1 unit"
            ],
            "correct_index": 0,
            "explanation": "2*pi*r = pi*r^2 => 2*r = r^2 => r(r - 2) = 0. Since r != 0, radius r = 2 units.",
            "points": 15
        },
        "key_takeaways": [
            "Circumference = 2*pi*r.",
            "Distance in n wheel revolutions = n * (2*pi*r)."
        ]
    },

    "sector": {
        "title": "Area of Sector of a Circle",
        "formal_definition": "The portion of a circular region enclosed by two radii and the corresponding arc.",
        "formula": r"\text{Area of Sector} = \frac{\theta}{360^\circ} \times \pi r^2, \quad l = \frac{\theta}{360^\circ} \times 2\pi r",
        "formula_description": "Fractional sector area and arc length subtended by central angle theta.",
        "formula_aria": "Area of sector equals theta over 360 degrees times pi r squared.",
        "concept": "A sector is a pie slice of a circle. The area and arc length are directly proportional to the central angle theta in degrees over 360 degrees. Minor sector corresponds to theta < 180 deg; major sector corresponds to (360 - theta).",
        "outline": [
            "Calculate arc length l = (theta / 360) * 2*pi*r.",
            "Calculate area of minor and major sectors.",
            "Express sector area in terms of arc length: Area = (1/2) * l * r.",
            "Solve clock minute hand sweep area problems (6 degrees per minute)."
        ],
        "solved_example": (
            "Problem: Find the area of a sector of a circle with radius 6 cm if the central angle is 60 deg.\n\n"
            "Step 1: Radius r = 6 cm, central angle theta = 60 deg.\n\n"
            "Step 2: Apply formula:\n"
            "        Area = (theta / 360) * pi * r^2\n"
            "        Area = (60 / 360) * (22/7) * (6)^2\n"
            "        Area = (1 / 6) * (22/7) * 36 = 6 * (22/7) = 132 / 7 sq cm (approx 18.86 cm^2).\n\n"
            "Answer: Area of sector is 132/7 cm^2."
        ),
        "check_in": {
            "question": "What is the angle swept by the minute hand of a clock in 5 minutes?",
            "choices": [
                "30 degrees",
                "15 degrees",
                "6 degrees",
                "60 degrees"
            ],
            "correct_index": 0,
            "explanation": "In 60 minutes, the minute hand sweeps 360 degrees. In 1 minute: 360/60 = 6 degrees. In 5 minutes: 5 * 6 = 30 degrees.",
            "points": 15
        },
        "key_takeaways": [
            "Sector Area = (theta/360) * pi * r^2 = (1/2) * arc_length * r.",
            "Clock minute hand rate: 6 deg/min."
        ]
    },

    "segment": {
        "title": "Area of Segment of a Circle",
        "formal_definition": "The portion of the circular region enclosed between a chord and the corresponding arc.",
        "formula": r"\text{Area of Minor Segment} = \text{Area of Sector} - \text{Area of } \Delta = \frac{\theta}{360^\circ}\pi r^2 - \frac{1}{2}r^2\sin\theta",
        "formula_description": "Segment area formula subtracting the inscribed triangle from the enclosing sector.",
        "formula_aria": "Area of minor segment equals area of sector minus area of triangle.",
        "concept": "A chord divides a circle into two segments: minor segment (smaller area) and major segment (remaining area = Total circle area - Minor segment area). Area of the triangle with angle theta is (1/2)*r^2*sin(theta).",
        "outline": [
            "Differentiate sector (bounded by radii) from segment (bounded by chord).",
            "Compute area of isosceles triangle with central angle 60, 90, or 120 degrees.",
            "Calculate minor segment area = Sector area - Triangle area.",
            "Calculate major segment area = pi*r^2 - Minor segment area."
        ],
        "solved_example": (
            "Problem: In a circle of radius 10 cm, a chord subtends a right angle (90 deg) at the center. Find the area of the minor segment (use pi = 3.14).\n\n"
            "Step 1: Central angle theta = 90 deg, r = 10 cm.\n"
            "        Area of sector = (90/360) * pi * r^2 = (1/4) * 3.14 * 100 = 78.5 cm^2.\n\n"
            "Step 2: Area of right-angled triangle OAB:\n"
            "        Area of triangle = 1/2 * base * height = 1/2 * 10 * 10 = 50 cm^2.\n\n"
            "Step 3: Area of minor segment = Area of sector - Area of triangle:\n"
            "        Area = 78.5 - 50 = 28.5 cm^2.\n\n"
            "Answer: Area of minor segment is 28.5 cm^2."
        ),
        "check_in": {
            "question": "How do you calculate the area of the major segment of a circle once the minor segment area is known?",
            "choices": [
                "Area of circle - Area of minor segment",
                "Area of sector + Area of minor segment",
                "2 * Area of minor segment",
                "Area of triangle + Area of minor segment"
            ],
            "correct_index": 0,
            "explanation": "The entire circular disc is partitioned into the minor segment and major segment. Thus, Major Segment = pi*r^2 - Minor Segment.",
            "points": 15
        },
        "key_takeaways": [
            "Minor segment = Sector - Triangle.",
            "Major segment = Total circle - Minor segment."
        ]
    },

    # --- UNIT 11: SURFACE AREAS AND VOLUMES ---
    "combination-of-solids": {
        "title": "Surface Area & Volume of Combined Solids",
        "formal_definition": "Determining total surface area and volume when multiple 3D solids (cones, cylinders, hemispheres, cubes) are joined.",
        "formula": r"\text{TSA}_{\text{toy}} = \text{CSA}_{\text{cone}} + \text{CSA}_{\text{hemisphere}}, \quad V_{\text{total}} = V_1 + V_2",
        "formula_description": "Combined surface area using visible exterior surfaces, and additive volumetric summation.",
        "formula_aria": "Total surface area equals sum of exposed curved surface areas; total volume equals sum of component volumes.",
        "concept": "Crucial distinction: Volumes are strictly additive (V_total = V1 + V2). However, total surface area is NOT the sum of total surface areas of the parts, because the faces where they are joined are no longer exposed. Only the curved/exposed surface areas (CSA) are summed.",
        "outline": [
            "Deconstruct combined objects into elementary solids (cylinder, cone, sphere, hemisphere).",
            "Compute volume as sum of component volumes.",
            "Compute surface area by adding ONLY visible exterior curved surfaces.",
            "Determine slant height of cone: l = sqrt(r^2 + h^2)."
        ],
        "solved_example": (
            "Problem: A toy is in the form of a cone of radius 3.5 cm mounted on a hemisphere of same radius. Total height of the toy is 15.5 cm. Find total surface area of the toy.\n\n"
            "Step 1: Radius r = 3.5 cm = 7/2 cm.\n"
            "        Height of hemisphere = radius = 3.5 cm.\n"
            "        Height of cone h = 15.5 - 3.5 = 12 cm.\n\n"
            "Step 2: Slant height of cone l = sqrt(r^2 + h^2) = sqrt((3.5)^2 + 12^2) = sqrt(12.25 + 144) = sqrt(156.25) = 12.5 cm.\n\n"
            "Step 3: Total Surface Area = CSA of cone + CSA of hemisphere:\n"
            "        TSA = pi*r*l + 2*pi*r^2 = pi*r*(l + 2r)\n"
            "        TSA = (22/7) * (7/2) * [12.5 + 2(3.5)]\n"
            "        TSA = 11 * [12.5 + 7] = 11 * 19.5 = 214.5 cm^2.\n\n"
            "Answer: Total surface area of the toy is 214.5 cm^2."
        ),
        "check_in": {
            "question": "When a cone is mounted atop a hemisphere of equal radius, why is the flat circular base excluded from the total surface area calculation?",
            "choices": [
                "Because the circular face is internal and not exposed to the outside",
                "Because its area is negligible",
                "Because hemisphere bases have zero area",
                "Because pi cancels out"
            ],
            "correct_index": 0,
            "explanation": "Surface area includes only the outer exposed boundary. The joint interface is inside the solid toy.",
            "points": 15
        },
        "key_takeaways": [
            "Volume is always additive.",
            "Surface area includes only exposed external surfaces."
        ]
    },

    "conversion-of-solids": {
        "title": "Conversion of Solids (Melting & Recasting)",
        "formal_definition": "When a solid is melted and recast into another shape, the volume of metal/material remains strictly constant.",
        "formula": r"V_{\text{initial}} = n \times V_{\text{recast}}",
        "formula_description": "Volumetric conservation principle across structural reshaping.",
        "formula_aria": "Initial volume equals n times volume of each recast solid.",
        "concept": "Based on the physical conservation of matter. Melting a solid sphere into small spheres, or recasting an embankment from well digging: Volume of original shape = Volume of resulting shape(s).",
        "outline": [
            "Apply Volume conservation: V_original = n * V_new.",
            "Calculate well and embankment earthwork volumes.",
            "Determine number of spherical lead shots recast from metallic cuboids.",
            "Analyze water flow rate through pipes: Volume = Cross-section area * Speed * Time."
        ],
        "solved_example": (
            "Problem: A metallic sphere of radius 4.2 cm is melted and recast into the shape of a cylinder of radius 6 cm. Find the height of the cylinder.\n\n"
            "Step 1: Volume of sphere = (4/3) * pi * r_s^3 = (4/3) * pi * (4.2)^3.\n"
            "Step 2: Volume of cylinder = pi * r_c^2 * h = pi * (6)^2 * h = 36 * pi * h.\n\n"
            "Step 3: Equate volumes (by conservation of matter):\n"
            "        36 * pi * h = (4/3) * pi * (4.2 * 4.2 * 4.2)\n"
            "        36 * h = (4/3) * 74.088 = 98.784\n"
            "        h = 98.784 / 36 = 2.744 cm.\n\n"
            "Answer: Height of the cylinder is 2.74 cm."
        ),
        "check_in": {
            "question": "How many spherical balls of radius 1 cm can be made by melting a solid iron sphere of radius 8 cm?",
            "choices": [
                "512",
                "64",
                "8",
                "256"
            ],
            "correct_index": 0,
            "explanation": "Number = V_big / V_small = [(4/3)pi * 8^3] / [(4/3)pi * 1^3] = 8^3 / 1^3 = 512.",
            "points": 15
        },
        "key_takeaways": [
            "Volume remains constant during reshaping or melting.",
            "Number of recast units = Total original volume / Volume of one recast unit."
        ]
    },

    # --- UNIT 12: STATISTICS ---
    "mean": {
        "title": "Mean of Grouped Data",
        "formal_definition": "The arithmetic average of a grouped frequency distribution.",
        "formula": r"\bar{x} = \frac{\sum f_i x_i}{\sum f_i} = a + \left(\frac{\sum f_i u_i}{\sum f_i}\right) \times h",
        "formula_description": "Direct and Step-Deviation methods for grouped data mean.",
        "formula_aria": "x bar equals summation f sub i x sub i over summation f sub i.",
        "concept": "Three methods exist to compute mean: (1) Direct Method: sum(f_i * x_i) / sum(f_i). (2) Assumed Mean Method: a + sum(f_i * d_i)/sum(f_i) where d_i = x_i - a. (3) Step-Deviation Method: a + h * sum(f_i * u_i)/sum(f_i) where u_i = (x_i - a)/h. Step-deviation minimizes arithmetic for large numbers.",
        "outline": [
            "Compute class marks xi = (Upper limit + Lower limit) / 2.",
            "Apply Direct Method for small frequencies and class marks.",
            "Apply Assumed Mean method to shift origin.",
            "Apply Step-Deviation method with scaling factor h to simplify arithmetic."
        ],
        "solved_example": (
            "Problem: Find the mean for data with sum(f_i * x_i) = 1860 and sum(f_i) = 30.\n\n"
            "Step 1: Formula: mean = sum(f_i * x_i) / sum(f_i)\n"
            "Step 2: Substitute values:\n"
            "        mean = 1860 / 30 = 62.\n"
            "Answer: The mean is 62."
        ),
        "check_in": {
            "question": "What is the class mark (midpoint) of the class interval 25 - 40?",
            "choices": [
                "32.5",
                "30",
                "35",
                "15"
            ],
            "correct_index": 0,
            "explanation": "Class mark = (Upper Limit + Lower Limit) / 2 = (40 + 25) / 2 = 65 / 2 = 32.5.",
            "points": 15
        },
        "key_takeaways": [
            "Class mark xi = (Lower limit + Upper limit) / 2.",
            "Step-deviation method is valid only for equal class intervals."
        ]
    },

    "median": {
        "title": "Median of Grouped Data",
        "formal_definition": "The middle-most value separating the higher half from the lower half of a frequency distribution.",
        "formula": r"\text{Median} = l + \left(\frac{\frac{n}{2} - cf}{f}\right) \times h",
        "formula_description": "Median formula for continuous grouped data, where l is lower limit of median class.",
        "formula_aria": "Median equals l plus open parenthesis n over 2 minus cf close parenthesis over f times h.",
        "concept": "To find median of grouped data: (1) Find cumulative frequencies cf. (2) Identify median class where cf >= n/2. (3) Apply formula using lower limit l of median class, cf of PRECEDING class, frequency f of median class, and class size h.",
        "outline": [
            "Construct cumulative frequency (cf) distribution column.",
            "Determine total frequency n and locate n/2.",
            "Identify the median class (interval where cf exceeds n/2).",
            "Substitute parameters l, cf, f, and h into median formula."
        ],
        "solved_example": (
            "Problem: For a distribution with n = 60, the median class is 20 - 30 with l = 20, cf = 22, f = 20, h = 10. Find the median.\n\n"
            "Step 1: n/2 = 60 / 2 = 30.\n"
            "Step 2: Apply median formula:\n"
            "        Median = l + [(n/2 - cf) / f] * h\n"
            "        Median = 20 + [(30 - 22) / 20] * 10\n"
            "        Median = 20 + [8 / 20] * 10 = 20 + 4 = 24.\n"
            "Answer: Median = 24."
        ),
        "check_in": {
            "question": "In the median formula, what does 'cf' represent?",
            "choices": [
                "Cumulative frequency of the class preceding the median class",
                "Cumulative frequency of the median class itself",
                "Frequency of the median class",
                "Total frequency divided by 2"
            ],
            "correct_index": 0,
            "explanation": "'cf' is strictly the cumulative frequency of the class prior (preceding) to the median class.",
            "points": 15
        },
        "key_takeaways": [
            "Median class is found where cumulative frequency first exceeds n/2.",
            "cf is taken from the PRECEDING class, while f is from the MEDIAN class."
        ]
    },

    "mode": {
        "title": "Mode of Grouped Data",
        "formal_definition": "The value that appears most frequently in a data set.",
        "formula": r"\text{Mode} = l + \left(\frac{f_1 - f_0}{2f_1 - f_0 - f_2}\right) \times h",
        "formula_description": "Modal calculation formula for grouped frequency distribution.",
        "formula_aria": "Mode equals l plus open parenthesis f1 minus f0 close parenthesis over 2 f1 minus f0 minus f2 times h.",
        "concept": "For grouped data: Modal class is the interval with maximum frequency f1. f0 is frequency of preceding class; f2 is frequency of succeeding class. Empirical relationship: Mode = 3*Median - 2*Mean.",
        "outline": [
            "Locate modal class by inspecting maximum frequency f1.",
            "Identify f0 (preceding) and f2 (succeeding) frequencies.",
            "Apply the mode interpolation formula.",
            "Verify using the Empirical formula: 3*Median = Mode + 2*Mean."
        ],
        "solved_example": (
            "Problem: Find mode where modal class is 40 - 55, l = 40, f1 = 7, f0 = 3, f2 = 6, and h = 15.\n\n"
            "Step 1: Apply formula:\n"
            "        Mode = l + [(f1 - f0) / (2f1 - f0 - f2)] * h\n"
            "        Mode = 40 + [(7 - 3) / (2*7 - 3 - 6)] * 15\n"
            "        Mode = 40 + [4 / (14 - 9)] * 15\n"
            "        Mode = 40 + [4 / 5] * 15 = 40 + 12 = 52.\n\n"
            "Answer: Mode = 52."
        ),
        "check_in": {
            "question": "If Mean = 30 and Median = 32, what is the Mode using the empirical relationship?",
            "choices": [
                "36",
                "34",
                "31",
                "28"
            ],
            "correct_index": 0,
            "explanation": "Mode = 3*Median - 2*Mean = 3(32) - 2(30) = 96 - 60 = 36.",
            "points": 15
        },
        "key_takeaways": [
            "Modal class has the highest frequency in the table.",
            "Empirical formula: Mode = 3*Median - 2*Mean."
        ]
    },

    "cumulative-frequency": {
        "title": "Cumulative Frequency and Ogives",
        "formal_definition": "A running total of frequencies through successive class intervals, represented graphically by ogive curves.",
        "formula": r"\text{Median} = \text{x-coordinate of intersection of 'less than' and 'more than' ogives}",
        "formula_description": "Graphical determination of median from cumulative frequency curves.",
        "formula_aria": "Median is the x coordinate of the intersection of less than and more than ogives.",
        "concept": "Two types of ogives: (1) 'Less than' ogive: plot upper class limits vs cumulative frequency (rises from left to right). (2) 'More than' ogive: plot lower class limits vs cumulative frequency (falls from left to right). Their point of intersection has x-coordinate equal to the exact median of the distribution.",
        "outline": [
            "Create 'less than' type cumulative frequency table using upper limits.",
            "Create 'more than' type cumulative frequency table using lower limits.",
            "Plot points on graph and join with smooth freehand curve.",
            "Find median by projecting intersection point down to horizontal x-axis."
        ],
        "solved_example": (
            "Problem: How is the median read graphically from an ogive curve?\n\n"
            "Step 1: Compute n/2 on the vertical y-axis (cumulative frequency axis).\n"
            "Step 2: Draw a horizontal line from y = n/2 until it intersects the 'less than' ogive.\n"
            "Step 3: From the intersection point, draw a vertical line straight down to the x-axis.\n"
            "Conclusion: The value on the x-axis directly gives the median of the data."
        ),
        "check_in": {
            "question": "At what point do the 'less than' and 'more than' ogive curves intersect?",
            "choices": [
                "At (Median, n/2)",
                "At (Mean, n/2)",
                "At (Mode, n)",
                "At (0, 0)"
            ],
            "correct_index": 0,
            "explanation": "The intersection point has y-coordinate n/2 and x-coordinate corresponding exactly to the Median.",
            "points": 15
        },
        "key_takeaways": [
            "'Less than' curve uses UPPER limits.",
            "'More than' curve uses LOWER limits.",
            "Intersection x-value gives the median."
        ]
    },

    # --- UNIT 13: PROBABILITY ---
    "classical-probability": {
        "title": "Classical (Theoretical) Probability",
        "formal_definition": "The ratio of the number of outcomes favorable to event E to the total number of all possible equally likely outcomes of the experiment.",
        "formula": r"P(E) = \frac{n(E)}{n(S)}, \quad 0 \le P(E) \le 1, \quad P(E) + P(\bar{E}) = 1",
        "formula_description": "Laplace probability ratio and complementary probability theorem.",
        "formula_aria": "P of E equals n of E over n of S, where probability is between 0 and 1.",
        "concept": "Theoretical probability applies when outcomes are equally likely. (1) P(Impossible event) = 0. (2) P(Sure event) = 1. (3) 0 <= P(E) <= 1. (4) Complementary event: P(not E) = 1 - P(E).",
        "outline": [
            "Define sample space S and elementary events.",
            "Verify that sum of probabilities of all elementary events is 1.",
            "Apply complementary event rule: P(not E) = 1 - P(E).",
            "Calculate probabilities with cards, coins, and dice experiments."
        ],
        "solved_example": (
            "Problem: A well-shuffled deck of 52 playing cards. Find the probability of drawing an ace.\n\n"
            "Step 1: Total possible outcomes n(S) = 52.\n"
            "Step 2: Number of aces in a deck n(E) = 4.\n"
            "Step 3: P(Ace) = n(E) / n(S) = 4 / 52 = 1 / 13.\n\n"
            "Answer: Probability is 1/13."
        ),
        "check_in": {
            "question": "If the probability of winning a game is 0.05, what is the probability of losing it?",
            "choices": [
                "0.95",
                "0.05",
                "0.50",
                "1.05"
            ],
            "correct_index": 0,
            "explanation": "P(Losing) = 1 - P(Winning) = 1 - 0.05 = 0.95.",
            "points": 15
        },
        "key_takeaways": [
            "Probability of any event is always between 0 and 1 inclusive.",
            "P(E) + P(not E) = 1."
        ]
    },

    "simple-events": {
        "title": "Simple Events & Compound Experiments",
        "formal_definition": "An event having only one outcome of the sample space is called an elementary (simple) event.",
        "formula": r"\sum_{i=1}^k P(E_i) = 1",
        "formula_description": "Sum of probabilities of all mutually exclusive elementary events equals 1.",
        "formula_aria": "Summation of P of E sub i equals 1.",
        "concept": "Analysis of dice, coins, and urns: (1) Tossing two coins: S = {HH, HT, TH, TT} (4 outcomes). (2) Throwing two dice: S has 6 * 6 = 36 outcomes. Elementary events are mutually exclusive and collectively exhaustive.",
        "outline": [
            "Analyze 2-coin toss sample space: {HH, HT, TH, TT}.",
            "Analyze 2-dice throw grid with 36 pairs (sum ranging from 2 to 12).",
            "Evaluate 'at least' vs 'at most' conditions in probability questions.",
            "Determine probability of doublets and specified sums."
        ],
        "solved_example": (
            "Problem: Two dice are thrown simultaneously. What is the probability that the sum of the numbers is 8?\n\n"
            "Step 1: Total outcomes when two dice are rolled: n(S) = 6 * 6 = 36.\n"
            "Step 2: Favorable pairs summing to 8:\n"
            "        E = {(2, 6), (3, 5), (4, 4), (5, 3), (6, 2)}\n"
            "        Number of favorable outcomes n(E) = 5.\n\n"
            "Step 3: P(Sum is 8) = n(E) / n(S) = 5 / 36.\n\n"
            "Answer: Probability is 5/36."
        ),
        "check_in": {
            "question": "What is the probability of getting at least one head when tossing two unbiased coins simultaneously?",
            "choices": [
                "3/4",
                "1/2",
                "1/4",
                "1"
            ],
            "correct_index": 0,
            "explanation": "Sample space = {HH, HT, TH, TT}. Favorable outcomes for 'at least one head' = {HH, HT, TH} (3 outcomes). P = 3/4.",
            "points": 15
        },
        "key_takeaways": [
            "At least 1 = 1 - P(None).",
            "Rolling two dice yields 36 total outcomes."
        ]
    },

    # --- SCIENCE: CHEMICAL REACTIONS AND EQUATIONS ---
    "balancing-equations": {
        "title": "Balancing Chemical Equations",
        "formal_definition": "Equalizing the number of atoms of each element on both sides of a chemical equation to satisfy the Law of Conservation of Mass.",
        "formula": r"3\text{Fe} + 4\text{H}_2\text{O} \longrightarrow \text{Fe}_3\text{O}_4 + 4\text{H}_2",
        "formula_description": "Stoichiometrically balanced chemical equation showing conservation of iron, hydrogen, and oxygen atoms.",
        "formula_aria": "3 atoms of iron plus 4 molecules of water produce 1 molecule of iron 2 3 oxide plus 4 molecules of hydrogen gas.",
        "concept": "Matter can neither be created nor destroyed in a chemical reaction. Therefore, the total mass of the reactants must equal the total mass of the products. We balance using stoichiometric coefficients without changing chemical subscripts in molecular formulas.",
        "outline": [
            "State the Law of Conservation of Mass.",
            "Apply the Hit-and-Trial method to balance equations.",
            "Balance elements with largest atom counts first (usually oxygen and hydrogen last).",
            "Annotate physical states: (s) solid, (l) liquid, (g) gas, (aq) aqueous."
        ],
        "solved_example": (
            "Problem: Balance the skeleton equation: Fe + H2O -> Fe3O4 + H2.\n\n"
            "Step 1: Balance Fe atoms: 3 Fe on right, so write 3 on left:\n"
            "        3Fe + H2O -> Fe3O4 + H2\n\n"
            "Step 2: Balance O atoms: 4 O on right, so put 4 before H2O:\n"
            "        3Fe + 4H2O -> Fe3O4 + H2\n\n"
            "Step 3: Balance H atoms: 4 * 2 = 8 H on left, so put 4 before H2 on right:\n"
            "        3Fe + 4H2O -> Fe3O4 + 4H2\n\n"
            "Step 4: Verify atom count on both sides:\n"
            "        Fe: 3 = 3 | H: 8 = 8 | O: 4 = 4 (Balanced!).\n\n"
            "Answer: 3Fe(s) + 4H2O(g) -> Fe3O4(s) + 4H2(g)."
        ),
        "check_in": {
            "question": "What are the stoichiometric coefficients a, b, c in the balanced equation: a CH4 + b O2 -> c CO2 + 2 H2O?",
            "choices": [
                "a = 1, b = 2, c = 1",
                "a = 1, b = 1, c = 1",
                "a = 2, b = 4, c = 2",
                "a = 1, b = 3, c = 1"
            ],
            "correct_index": 0,
            "explanation": "CH4 + 2O2 -> CO2 + 2H2O. Carbon: 1 = 1, Hydrogen: 4 = 4, Oxygen: 4 = 2 + 2 = 4.",
            "points": 15
        },
        "key_takeaways": [
            "Never alter subscripts in chemical formulas (e.g. H2O cannot become H2O4).",
            "Coefficients must be in simplest whole-number ratio."
        ]
    },

    "types-of-reactions": {
        "title": "Types of Chemical Reactions",
        "formal_definition": "Classification of chemical transformations based on atomic reorganization and bond rearrangement.",
        "formula": r"\text{Combination: } A + B \rightarrow AB, \quad \text{Decomposition: } AB \rightarrow A + B",
        "formula_description": "Prototypical reaction mechanisms for combination, decomposition, displacement, and double displacement.",
        "formula_aria": "Combination reaction A plus B yields AB; Decomposition reaction AB yields A plus B.",
        "concept": "Five primary types: (1) Combination: Two or more substances combine to form a single product. (2) Decomposition: A single reactant breaks down into simpler products (thermal, electrolytic, or photolytic). (3) Displacement: More reactive element displaces a less reactive element. (4) Double Displacement: Exchange of ions forming a precipitate. (5) Precipitation & Neutralization.",
        "outline": [
            "Examine Combination reactions (e.g., slaking of lime CaO + H2O -> Ca(OH)2).",
            "Examine Decomposition reactions (e.g., heating ferrous sulphate crystals).",
            "Analyze Displacement reactions using the Reactivity Series.",
            "Analyze Double Displacement and precipitation reactions."
        ],
        "solved_example": (
            "Problem: What happens when an iron nail is immersed in copper sulphate solution? Write the equation and classify the reaction.\n\n"
            "Step 1: Observation: The blue color of copper sulphate solution fades to light green, and a reddish-brown coating of copper deposits on the iron nail.\n\n"
            "Step 2: Chemical Equation:\n"
            "        Fe(s) + CuSO4(aq) -> FeSO4(aq) + Cu(s)\n\n"
            "Step 3: Classification:\n"
            "        Iron is more reactive than copper in the reactivity series, so it displaces copper from its compound.\n"
            "Answer: Displacement Reaction."
        ),
        "check_in": {
            "question": "Which type of reaction is represented by: 2 AgCl(s) --(Sunlight)--> 2 Ag(s) + Cl2(g)?",
            "choices": [
                "Photolytic decomposition reaction",
                "Displacement reaction",
                "Combination reaction",
                "Neutralization reaction"
            ],
            "correct_index": 0,
            "explanation": "Silver chloride decomposes into silver and chlorine in the presence of sunlight (photochemical decomposition, used in black-and-white photography).",
            "points": 15
        },
        "key_takeaways": [
            "Combination: Single product formed.",
            "Decomposition: Single reactant broken down.",
            "Displacement depends strictly on the Reactivity Series."
        ]
    },

    "oxidation-and-reduction": {
        "title": "Oxidation and Reduction (Redox Reactions)",
        "formal_definition": "Oxidation is the gain of oxygen or loss of hydrogen/electrons; Reduction is the loss of oxygen or gain of hydrogen/electrons.",
        "formula": r"\text{CuO} + \text{H}_2 \xrightarrow{\Delta} \text{Cu} + \text{H}_2\text{O}",
        "formula_description": "Classical redox reaction where Copper oxide is reduced and Hydrogen is oxidized.",
        "formula_aria": "CuO plus H2 under heat produces Cu plus H2O.",
        "concept": "Oxidation and reduction always occur simultaneously in a Redox reaction. The substance that gains oxygen (or loses electrons) is oxidized and acts as a reducing agent. The substance that loses oxygen (or gains electrons) is reduced and acts as an oxidizing agent. Everyday examples: Corrosion of metals and Rancidity of fats.",
        "outline": [
            "Define oxidation and reduction in terms of oxygen/hydrogen transfer.",
            "Define electronic concept of redox: OIL RIG (Oxidation Is Loss, Reduction Is Gain of electrons).",
            "Identify oxidizing agents and reducing agents in given equations.",
            "Understand corrosion prevention and antioxidants to prevent rancidity."
        ],
        "solved_example": (
            "Problem: In the reaction: MnO2 + 4HCl -> MnCl2 + 2H2O + Cl2, identify what is oxidized, reduced, oxidizing agent, and reducing agent.\n\n"
            "Step 1: MnO2 loses oxygen to become MnCl2 => MnO2 is REDUCED.\n"
            "Step 2: HCl loses hydrogen (or Cl- loses electrons to form Cl2) => HCl is OXIDIZED.\n"
            "Step 3: The substance reduced (MnO2) is the OXIDIZING AGENT.\n"
            "Step 4: The substance oxidized (HCl) is the REDUCING AGENT.\n\n"
            "Answer: Oxidized: HCl | Reduced: MnO2 | Oxidizing Agent: MnO2 | Reducing Agent: HCl."
        ),
        "check_in": {
            "question": "What happens when copper powder is heated in a china dish with atmospheric oxygen?",
            "choices": [
                "It is oxidized to black copper(II) oxide (CuO)",
                "It is reduced to green copper carbonate",
                "It decomposes into copper gas",
                "No reaction occurs"
            ],
            "correct_index": 0,
            "explanation": "2Cu + O2 -> 2CuO. Copper gains oxygen, forming a black surface layer of copper(II) oxide through oxidation.",
            "points": 15
        },
        "key_takeaways": [
            "Substance oxidized = Reducing agent.",
            "Substance reduced = Oxidizing agent.",
            "Corrosion and rancidity are damaging effects of oxidation in daily life."
        ]
    },

    # --- SCIENCE: ACIDS, BASES AND SALTS ---
    "ph": {
        "title": "The pH Scale & Universal Indicators",
        "formal_definition": "A logarithmic measure of the hydrogen ion concentration in a solution: pH = -log10[H+].",
        "formula": r"\text{pH} = -\log_{10}[\text{H}^+], \quad \text{Neutral: pH} = 7, \quad \text{Acidic: pH} < 7, \quad \text{Basic: pH} > 7",
        "formula_description": "Logarithmic Sorensen pH scale indicating hydronium ion concentration.",
        "formula_aria": "pH equals negative log base 10 of hydrogen ion concentration; neutral pH is 7.",
        "concept": "The p in pH stands for 'potenz' (German for power). Scale ranges from 0 (very acidic) to 14 (very alkaline). Lower pH indicates higher concentration of H+ (or H3O+) ions. Daily life significance: human body operates at pH 7.0 - 7.8; acid rain has pH < 5.6; tooth decay begins when mouth pH falls below 5.5.",
        "outline": [
            "Define the pH scale and relate it to [H+] and [OH-] concentrations.",
            "Differentiate strong acids (complete dissociation) from weak acids (partial dissociation).",
            "Analyze importance of pH in soil, human digestive system, and tooth decay.",
            "Understand self-defense chemicals in plants and animals (e.g., methanoic acid in bee stings)."
        ],
        "solved_example": (
            "Problem: Solution A has pH = 6 and Solution B has pH = 8. Which solution has more hydrogen ion concentration, and which is acidic?\n\n"
            "Step 1: Lower pH corresponds to higher [H+] ion concentration.\n"
            "        Since 6 < 8, Solution A has a higher hydrogen ion concentration.\n\n"
            "Step 2: Values below 7 indicate acidic solutions; values above 7 indicate basic solutions:\n"
            "        Solution A (pH = 6) is ACIDIC.\n"
            "        Solution B (pH = 8) is BASIC (alkaline).\n\n"
            "Answer: Solution A has higher [H+] concentration and is acidic."
        ),
        "check_in": {
            "question": "At what pH threshold does tooth enamel decay begin in the human mouth?",
            "choices": [
                "pH below 5.5",
                "pH below 7.0",
                "pH above 8.5",
                "pH below 2.0"
            ],
            "correct_index": 0,
            "explanation": "Bacteria present in the mouth produce acids by degradation of sugar and food particles, lowering pH. Tooth enamel (calcium hydroxyapatite) begins corroding when pH falls below 5.5.",
            "points": 15
        },
        "key_takeaways": [
            "pH < 7 is acidic; pH = 7 is neutral; pH > 7 is basic.",
            "Strong acid + Strong base -> Neutral salt (pH = 7).",
            "Strong acid + Weak base -> Acidic salt (pH < 7).",
            "Weak acid + Strong base -> Basic salt (pH > 7)."
        ]
    },
    "photosynthesis": {
        "title": "Photosynthesis",
        "formal_definition": "Photosynthesis is the process by which green plants use light energy to make sugars from carbon dioxide and water.",
        "concept": "A leaf takes in carbon dioxide through tiny pores called stomata. Water travels up from the roots. Chlorophyll captures light energy, which the plant uses to make sugars. Oxygen is released. Some of the sugar can be stored as starch.",
        "outline": [
            "Trace how water and carbon dioxide reach a leaf.",
            "Explain how chlorophyll helps.",
            "Distinguish a source of energy from a source of matter."
        ],
        "formula": "6CO_2 + 6H_2O \\rightarrow C_6H_{12}O_6 + 6O_2",
        "formula_description": "Simplified overall reaction using light energy.",
        "formula_aria": "Carbon dioxide and water yield glucose and oxygen using light.",
        "solved_example": "A plant has water and sunlight. Can it keep making sugar if it runs out of carbon dioxide?\nStep 1. Sugar contains carbon atoms.\nStep 2. Light supplies energy. Water contains hydrogen and oxygen.\nStep 3. Carbon dioxide supplies carbon, so sugar production by photosynthesis stops without it.",
        "check_in": {
            "question": "Which substance supplies the carbon atoms in a plant’s sugars?",
            "choices": [
                "Water",
                "Carbon dioxide",
                "Oxygen",
                "Sunlight"
            ],
            "correct_index": 1,
            "explanation": "Carbon dioxide contains carbon. Sunlight supplies energy."
        },
        "key_takeaways": [
            "Light supplies energy.",
            "Carbon dioxide supplies carbon.",
            "Photosynthesis releases oxygen."
        ]
    },
    "mode-of-nutrition": {
        "title": "Mode of Nutrition",
        "formal_definition": "A mode of nutrition describes how an organism obtains its food.",
        "concept": "An autotroph makes organic food from simple inorganic materials. A heterotroph obtains organic food made by other organisms. A green plant makes its own sugars, while a mushroom absorbs nutrients from organic matter.",
        "outline": [
            "Define nutrition.",
            "Compare autotrophs and heterotrophs.",
            "Classify examples using the source of their food."
        ],
        "solved_example": "A mushroom grows on a dead log. Which mode of nutrition does it use?\nThe log contains organic matter. The mushroom breaks it down and absorbs nutrients. This is saprotrophic nutrition, a form of heterotrophic nutrition.",
        "check_in": {
            "question": "Which example shows autotrophic nutrition?",
            "choices": [
                "A cow eating grass",
                "A mushroom growing on a log",
                "A green leaf making sugar in sunlight"
            ],
            "correct_index": 2,
            "explanation": "The leaf makes sugar from carbon dioxide and water."
        },
        "key_takeaways": [
            "Autotrophs make their food.",
            "Heterotrophs obtain organic food from other organisms."
        ]
    },
    "geography": {
        "title": "Geography",
        "formal_definition": "Geography studies places, environments and the relationships between people and their surroundings.",
        "concept": "Physical geography examines features such as rivers and mountains. Human geography examines patterns such as settlement and trade. A map helps us compare these patterns and ask why they occur.",
        "outline": [
            "Identify physical and human features.",
            "Describe a pattern on a map.",
            "Suggest a reason and name evidence that would help test it."
        ],
        "solved_example": "A map shows that five of six towns lie near a river. What can we infer?\nThe towns cluster along the river. Water access could be one reason. Compare the towns with roads and farmland before drawing a conclusion. The map alone cannot establish the cause.",
        "check_in": {
            "question": "Which is a human feature on a map?",
            "choices": [
                "A river",
                "A railway",
                "A valley"
            ],
            "correct_index": 1,
            "explanation": "People built the railway."
        },
        "key_takeaways": [
            "Describe patterns before explaining them.",
            "Consider more than one cause."
        ]
    }
}


TOPIC_VAULT.update({"note-" + key.lower().replace(" ", "-"): value for key, value in NOTES.items()})


def get_vault_topic(topic_slug_or_name: str) -> Optional[Dict[str, Any]]:
    """Retrieves rich textbook-grade pedagogical data for a topic by slug or title."""
    clean_key = topic_slug_or_name.lower().replace(" ", "-").replace("'", "").replace("_", "-").strip("-")
    if clean_key in TOPIC_VAULT:
        return TOPIC_VAULT[clean_key]
    return None


# A short label is meaningful only within its pack and unit.
_TOPIC_ALIASES = {
    ("in-icse-10", "Mathematics", "Algebra"): {
        "Matrices": "note-matrices", "Quadratic equations": "quadratic-formula",
        "Arithmetic progression": "nth-term", "Coordinate geometry": "distance-formula",
    },
    ("in-icse-10", "Mathematics", "Statistics"): {"Probability": "classical-probability"},
    ("in-cbse-11", "Physics", "Motion in a Plane"): {"Scalars and Vectors": "note-scalars-and-vectors"},
    ("in-cbse-11", "Mathematics", "Limits and Derivatives"): {"Derivative as Rate of Change": "note-derivative-as-rate-of-change"},
    ("in-telangana-ssc-10", "Mathematics", "Real Numbers"): {"Irrational numbers": "irrationality"},
    ("in-telangana-ssc-10", "Biological Science", "Life Processes"): {"Nutrition": "mode-of-nutrition"},
    ("in-telangana-ssc-10", "Mathematics", "Trigonometry"): {
        "Ratios": "trigonometric-ratios",
        "Applications": "heights-and-distances",
    },
    ("in-telangana-ssc-10", "Mathematics", "Polynomials"): {
        "Zeros": "zeros-of-a-polynomial",
        "Coefficients": "relationship-between-zeros-and-coefficients",
    },
    ("in-telangana-ssc-10", "Mathematics", "Quadratic Equations"): {"Formula": "quadratic-formula"},
    ("in-telangana-ssc-10", "Mathematics", "Pair of Linear Equations"): {"Graphical": "graphical-solution", "Algebraic methods": "elimination"},
    ("in-telangana-ssc-10", "Mathematics", "Statistics"): {"Probability": "classical-probability"},
    ("in-telangana-ssc-10", "Physical Science", "Chemical Reactions"): {
        "Equations": "balancing-equations",
        "Reaction types": "types-of-reactions",
    },
}


def resolve_topic(pack_id: str, subject: str, unit: str, topic: str) -> Optional[Dict[str, Any]]:
    if pack_id == "in-telangana-ssc-10" and topic in NOTES:
        return NOTES[topic]
    aliases = _TOPIC_ALIASES.get((pack_id, subject, unit), {})
    return get_vault_topic(aliases.get(topic, topic))
