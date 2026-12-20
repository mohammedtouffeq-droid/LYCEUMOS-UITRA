"""Original practice notes. Each entry must be explicitly mapped to its syllabus."""

from hashlib import sha256


def lesson(title, idea, problem, steps, check, correct, distractors, why):
    choices = list(distractors)
    pos = sha256(title.encode()).digest()[0] % (len(choices) + 1)
    choices.insert(pos, correct)
    return {
        "title": title, "concept": idea, "formal_definition": idea,
        "outline": [title, problem, check], "key_takeaways": [idea, why],
        "solved_example": "\n".join([problem, *steps]),
        "check_in": {"question": check, "choices": choices, "correct_index": pos, "explanation": why},
    }


NOTES = {
    "Euclid algorithm": lesson(
        "Finding the HCF with remainders", "Replace the larger number by its remainder on division by the smaller. This keeps their common divisors unchanged.",
        "Find the HCF of 84 and 30.", ["84 = 2 × 30 + 24", "30 = 1 × 24 + 6", "24 = 4 × 6 + 0. The last nonzero remainder is 6."],
        "What is the HCF of 45 and 18?", "9", ["3", "18", "27"], "45 leaves 9 when divided by 18. Then 9 divides 18 exactly."),
    "Roots": lesson(
        "Roots of a quadratic", "A root is a value of x that makes the polynomial zero.",
        "Solve x² − 7x + 10 = 0.", ["The numbers −5 and −2 add to −7 and multiply to 10.", "(x − 5)(x − 2) = 0", "Either factor can be zero, so x = 5 or x = 2."],
        "Which pair solves x² + x − 6 = 0?", "2 and −3", ["−2 and 3", "1 and −6", "2 and 3"], "The factors are (x − 2) and (x + 3)."),
    "Indicators": lesson(
        "Reading an indicator", "Indicators change colour across a range of pH. Litmus distinguishes acids from bases without measuring an exact pH.",
        "A solution turns blue litmus red. What can you infer?", ["Blue litmus turns red in an acid.", "The solution is acidic. Its exact pH is unknown."],
        "Which change indicates a base?", "Red litmus turns blue", ["Blue litmus turns red", "Blue litmus remains blue alone"], "Blue litmus may also remain blue in neutral water. Red turning blue is the useful test here."),
    "Current": lesson(
        "Current as a flow of charge", "Average current is the charge passing a point divided by elapsed time. An ampere is one coulomb per second.",
        "12 C passes a point in 4 s. Find the current.", ["Use I = Q / t.", "I = 12 / 4 = 3 A."],
        "How much charge flows at 2 A for 6 s?", "12 C", ["3 C", "8 C", "0.33 C"], "Rearrange I = Q / t to Q = It. Multiply 2 by 6."),
    "Resistance": lesson(
        "Resistance and Ohm’s law", "Resistance is the ratio V/I. For an ohmic resistor at constant temperature this ratio stays constant.",
        "A 6 V supply drives 0.5 A through a resistor. Find R.", ["R = V / I", "6 / 0.5 = 12 Ω."],
        "What current flows through 4 Ω at 12 V?", "3 A", ["48 A", "8 A", "0.33 A"], "I = V / R = 12 / 4."),
    "Power": lesson(
        "Electrical power", "Power measures energy transferred per second. In a steady DC circuit P = VI.",
        "A lamp draws 0.5 A at 12 V for 10 s. Find its energy use.", ["P = 12 × 0.5 = 6 W.", "Energy = P × t = 60 J."],
        "Which unit equals one joule per second?", "Watt", ["Volt", "Ampere", "Coulomb"], "A watt measures the rate at which energy is transferred."),
    "Fields": lesson(
        "Mapping a magnetic field", "A compass needle aligns with the local magnetic field. The north-seeking end shows the field direction.",
        "Trace a field line outside a bar magnet.", ["Start just outside its north pole.", "Follow the north-seeking tip of a small compass toward the magnet’s south pole."],
        "Where is a field stronger on a field-line diagram?", "Where lines are closer", ["Where lines cross", "Where lines are farther apart"], "Greater line density represents greater field strength. Field lines do not cross."),
    "Electromagnetism": lesson(
        "Magnetism from a current", "An electric current produces a magnetic field. For a straight wire, point the right thumb along conventional current. The curled fingers show field direction.",
        "A current points out of the page. Which way does the field circulate?", ["Point your right thumb toward you.", "Your fingers curl anticlockwise as seen from your side."],
        "What happens to the field if current reverses?", "Its direction reverses", ["It disappears permanently", "Its direction stays the same"], "Reversing the thumb direction reverses the curl."),
    "Respiration": lesson(
        "Releasing energy in cells", "Cells use respiration to transfer energy from food into ATP. Breathing moves gases into and out of the body.",
        "Why can a germinating seed release carbon dioxide in darkness?", ["The seed uses stored food.", "Aerobic respiration uses oxygen and releases carbon dioxide even without light."],
        "Which process directly supplies ATP from food?", "Cellular respiration", ["Ventilation", "Transpiration"], "Ventilation moves air. The reactions that release energy from food occur in cells."),
    "Transport": lesson(
        "Transport in plants", "Xylem carries water and minerals. Phloem carries sugars from sources such as leaves to tissues that use or store them.",
        "Trace water from soil to a leaf.", ["Root hairs take up water.", "Water travels through xylem toward the leaf as transpiration draws water upward."],
        "Which tissue carries sugars toward a developing fruit?", "Phloem", ["Xylem", "Epidermis"], "The fruit is a sugar sink supplied by phloem."),
    "Excretion": lesson(
        "Removing metabolic waste", "Excretion removes waste produced by cellular reactions. Kidneys filter blood and selectively reabsorb useful substances.",
        "How does urea leave the body?", ["Urea travels in the blood to the kidneys.", "The kidneys remove it into urine, which travels through the ureters to the bladder before release."],
        "Which is a metabolic waste removed by lungs?", "Carbon dioxide", ["Dietary fibre", "Oxygen taken in"], "Cells produce carbon dioxide during aerobic respiration."),
    "Nervous system": lesson(
        "A reflex pathway", "A reflex is a rapid automatic response. Sensory neurons carry signals toward the central nervous system and motor neurons carry signals to effectors.",
        "How does a hand withdraw from a hot surface?", ["Receptors signal a sensory neuron.", "Spinal circuits activate a motor neuron.", "Muscles contract to withdraw the hand."],
        "Which neuron carries a command to a muscle?", "Motor neuron", ["Sensory neuron", "Receptor"], "Motor neurons carry signals away from the central nervous system."),
    "Hormones": lesson(
        "Hormones and their targets", "Endocrine glands release chemical messengers into blood. Cells respond when they have the appropriate receptors.",
        "Why does a hormone circulating everywhere affect only certain cells?", ["It reaches many tissues.", "Only cells with matching receptors recognise its signal."],
        "What carries an endocrine hormone between organs?", "Blood", ["A motor neuron", "A tendon"], "Endocrine signals travel through the circulation."),
    "Asexual": lesson(
        "Asexual reproduction", "Asexual reproduction occurs without fusion of gametes. Offspring are usually genetically very similar to the parent.",
        "One amoeba divides into two each round. How many are present after three rounds if all survive?", ["Start with 1. After two rounds there are 2 × 2 = 4.", "After the third round there are 4 × 2 = 8."],
        "What is this division into two called?", "Binary fission", ["Pollination", "Fertilisation"], "In binary fission one cell divides to produce two daughter cells."),
    "Sexual": lesson(
        "Sexual reproduction in flowering plants", "Pollination transfers pollen to a stigma. Fertilisation occurs later when a male gamete fuses with the egg cell.",
        "A bee deposits pollen on a stigma. Has fertilisation already occurred?", ["The transfer is pollination.", "A pollen tube must still deliver male gametes to the ovule before fusion."],
        "Which structure develops into a seed after fertilisation?", "Ovule", ["Stigma", "Petal"], "The ovule develops into a seed and the ovary usually develops into a fruit."),
    "Human reproduction": lesson(
        "Chromosomes at fertilisation", "Human gametes usually contain 23 chromosomes. Fusion of the sperm and egg nuclei restores the paired chromosome number.",
        "How many chromosomes are usually present in a human zygote?", ["Each gamete contributes 23 chromosomes.", "23 + 23 = 46 chromosomes in the zygote."],
        "Which process halves the chromosome number to produce gametes?", "Meiosis", ["Mitosis", "Fertilisation"], "Meiosis reduces the number from two sets to one."),
    "Genes": lesson(
        "Genes and alleles", "A gene is a DNA sequence with a function. Alternative versions of a gene are called alleles.",
        "In a pea plant, what does Tt represent?", ["The symbols refer to the same gene.", "The two alleles differ, so the plant is heterozygous."],
        "Which genotype has two identical alleles?", "tt", ["Tt", "tT"], "Both copies are t. This is a homozygous genotype."),
    "Inheritance": lesson(
        "A one-gene cross", "An offspring receives one allele from each parent for a typical paired autosomal gene.",
        "Cross two Tt plants with complete dominance of T.", ["Each parent can pass T or t with equal probability.", "The four equally likely combinations are TT, Tt, tT and tt.", "Only tt has the recessive phenotype. Its probability is 1/4."],
        "What fraction of the offspring is expected to be heterozygous?", "1/2", ["1/4", "3/4", "1"], "Two of the four equally likely combinations carry different alleles."),
    "Variation": lesson(
        "Sources of variation", "Differences among individuals can reflect genes, environment or both.",
        "Identical cuttings grow to different heights in different light. What could explain this?", ["They have the same starting genetic material.", "Light availability can affect photosynthesis and therefore growth."],
        "Which process reshuffles existing alleles?", "Meiosis", ["Breathing", "Transpiration"], "Independent assortment and crossing over can produce new allele combinations."),
    "Matrices": lesson(
        "Multiplying a row by a column", "Match entries in the same position, multiply each pair, then add the products.",
        "Multiply the row [2, −1] by the column [3, 4]ᵀ.", ["2 × 3 + (−1) × 4", "6 − 4 = 2. The product is a 1 × 1 matrix."],
        "Find [1, 3] × [2, 4]ᵀ.", "14", ["10", "12", "8"], "1 × 2 + 3 × 4 = 14."),
    "Derivative as Rate of Change": lesson(
        "From average speed to an instantaneous rate", "A derivative measures how quickly a quantity changes at a point.",
        "Position in metres is s(t) = t². Find the velocity after 3 seconds.", ["Expand ((3 + h)² − 9) / h to obtain 6 + h for h ≠ 0.", "As h approaches 0 the velocity approaches 6 m/s."],
        "What is the velocity at t = 5 seconds?", "10 m/s", ["25 m/s", "5 m/s", "2 m/s"], "The derivative of t² is 2t. Evaluate it at t = 5."),
    "Scalars and Vectors": lesson(
        "Distance and displacement", "A scalar has magnitude. A vector also has direction. Displacement describes the change in position.",
        "Walk 5 m east, then 2 m west.", ["Total distance = 5 + 2 = 7 m.", "Take east as positive. Displacement = 5 − 2 = 3 m east."],
        "Which quantity is a vector?", "Velocity", ["Distance", "Time", "Speed"], "Velocity specifies both speed and direction."),
}
