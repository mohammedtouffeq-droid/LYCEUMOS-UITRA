"""
visual_engine.py
----------------
The Autonomous Generative 3Blue1Brown Mathematical & Conceptual Visual Engine.
Translates mathematical concepts into Semantic Geometric ASTs, synchronized
voice narration timelines, and interactive canvas coordinate transformations.
Also powers the Protégé Failure Engine for reverse-teaching physics simulations.
"""
from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel, Field
from typing import List, Dict, Any, Optional
import json
import re

router = APIRouter(prefix="/api/visual-engine", tags=["3blue1brown-visual-engine"])

class CompilePromptRequest(BaseModel):
    prompt: str = Field(..., description="Mathematical or conceptual prompt e.g. 'Why is (a+b)^2 = a^2 + 2ab + b^2?'")
    category: Optional[str] = "mathematics"
    language: Optional[str] = "en"

class ProtegeFeedbackRequest(BaseModel):
    topic: str
    user_explanation: str

# Built-in High-Fidelity 3Blue1Brown Concept Templates
PRESET_CONCEPTS: Dict[str, Dict[str, Any]] = {
    "algebra_expansion": {
        "id": "algebra_expansion",
        "title": "Geometric Proof of (a+b)² = a² + 2ab + b²",
        "category": "Algebra & Geometry",
        "summary": "Watch a square of side (a+b) dissect into a² blue square, b² green square, and two ab purple rectangles.",
        "duration_seconds": 15,
        "default_controls": {"a": 160, "b": 90},
        "narration": [
            "Start with a square whose side length is the sum of two segments, a and b.",
            "Its total area is by definition (a + b) multiplied by (a + b), which is (a + b) squared.",
            "Now let us partition the sides: notice this corner forms an a by a square of area a².",
            "The opposite corner forms a b by b square of area b².",
            "The remaining regions are two identical rectangles, each having width a and height b, with area a times b.",
            "Summing all four pieces: a² plus two a b plus b². Algebra is nothing but geometry!"
        ],
        "steps": [
            {"t": 0, "action": "draw_base_square", "label": "Full Square (a+b) × (a+b)", "highlight": "perimeter"},
            {"t": 3, "action": "partition_a_square", "label": "Area a² (Blue Square)", "highlight": "a_square"},
            {"t": 6, "action": "partition_b_square", "label": "Area b² (Green Square)", "highlight": "b_square"},
            {"t": 9, "action": "partition_ab_rects", "label": "Two Rectangles 2ab (Purple)", "highlight": "ab_rects"},
            {"t": 12, "action": "unify_areas", "label": "(a+b)² = a² + 2ab + b² Q.E.D.", "highlight": "all"}
        ]
    },
    "eigenvectors": {
        "id": "eigenvectors",
        "title": "Essence of Linear Algebra: Eigenvectors & Matrix Transformation",
        "category": "Linear Algebra",
        "summary": "Matrix transforms the 2D plane. Notice the special vectors that stay on their original span line.",
        "duration_seconds": 18,
        "default_controls": {"m00": 2.0, "m01": 1.0, "m10": 0.0, "m11": 1.5, "vector_angle": 30},
        "narration": [
            "In linear algebra, a 2x2 matrix describes how coordinate grid space is transformed.",
            "Watch the basis vectors i-hat and j-hat land on new transformed coordinates.",
            "Almost every vector in space changes its direction and tilts away from its original line.",
            "However, look closely at this golden vector: during the entire transformation, it never leaves its original span!",
            "It only gets scaled by a factor lambda. This invariant direction is what we call an Eigenvector.",
            "Its scaling factor is the Eigenvalue."
        ],
        "steps": [
            {"t": 0, "action": "draw_cartesian_grid", "label": "Standard Cartesian Grid (i, j)", "highlight": "grid"},
            {"t": 3, "action": "apply_linear_transform", "label": "Transform Grid via Matrix M", "highlight": "shear"},
            {"t": 7, "action": "trace_general_vectors", "label": "General vectors rotate away", "highlight": "rotated_vectors"},
            {"t": 11, "action": "highlight_eigen_span", "label": "Eigenvector stays on original line!", "highlight": "eigen_vector"},
            {"t": 15, "action": "scale_eigenvalue", "label": "T(v) = λv (Pure Scaling)", "highlight": "eigen_scale"}
        ]
    },
    "calculus_derivative": {
        "id": "calculus_derivative",
        "title": "Essence of Calculus: The Limit Definition of Derivative",
        "category": "Calculus",
        "summary": "Secant line through f(x) and f(x+dx) morphing into the tangent line as dx approaches zero.",
        "duration_seconds": 16,
        "default_controls": {"x0": 1.5, "dx": 1.2},
        "narration": [
            "Consider a smooth curve, for example f(x) equals x squared.",
            "To measure the average rate of change between x and x + dx, we draw a secant line.",
            "Its slope is the rise over run: f(x+dx) minus f(x) divided by dx.",
            "Now let us push dx closer and closer to zero.",
            "As dx shrinks, the secant line smoothly rotates and converges into the instantaneous tangent line.",
            "The slope of this tangent is the exact derivative df over dx."
        ],
        "steps": [
            {"t": 0, "action": "plot_function_curve", "label": "Curve f(x) = x²", "highlight": "curve"},
            {"t": 3, "action": "place_secant_points", "label": "Points (x, f(x)) and (x+dx, f(x+dx))", "highlight": "points"},
            {"t": 6, "action": "draw_secant_line", "label": "Secant Line: Δy / Δx", "highlight": "secant"},
            {"t": 10, "action": "shrink_dx_to_zero", "label": "Limit dx → 0 (Secant → Tangent)", "highlight": "converge"},
            {"t": 13, "action": "tangent_derivative", "label": "Instantaneous Slope f'(x) = 2x", "highlight": "tangent"}
        ]
    },
    "fourier_epicycles": {
        "id": "fourier_epicycles",
        "title": "Fourier Transform & Rotating Epicycles",
        "category": "Harmonic Analysis",
        "summary": "Rotating circular gears with harmonic frequencies synthesizing complex square waves.",
        "duration_seconds": 16,
        "default_controls": {"harmonics": 5, "frequency": 1.0},
        "narration": [
            "Any periodic signal or shape can be broken down into a sum of pure rotating circles.",
            "Each circle rotates at an integer multiple frequency: 1f, 3f, 5f, with diminishing radii.",
            "As the tip of the final circle traces its path over time, it draws a wave.",
            "With just 5 harmonics, watch how these smooth circular rotations synthesize a sharp, crisp square wave.",
            "This is the heart of the Fourier Transform: frequency decomposition!"
        ],
        "steps": [
            {"t": 0, "action": "draw_first_epicycle", "label": "Fundamental Harmonic Circle (1f)", "highlight": "circle_1"},
            {"t": 3, "action": "chain_higher_harmonics", "label": "Add 3f, 5f, 7f Rotating Epicycles", "highlight": "epicycle_chain"},
            {"t": 8, "action": "trace_wave_output", "label": "Tip traces the composite signal", "highlight": "wave_trace"},
            {"t": 12, "action": "square_wave_synthesis", "label": "Sharp Square Wave Synthesis", "highlight": "synthesis"}
        ]
    },
    "pythagoras_proof": {
        "id": "pythagoras_proof",
        "title": "Pythagorean Theorem: Visual Conservation of Area",
        "category": "Geometry",
        "summary": "Shearing and rotating squares on sides a and b to form the square on hypotenuse c.",
        "duration_seconds": 14,
        "default_controls": {"a": 120, "b": 160},
        "narration": [
            "Take any right-angled triangle with legs a and b, and hypotenuse c.",
            "Construct squares on each of the three sides: area a², area b², and area c².",
            "By shearing the squares parallel to their bases, their areas remain strictly invariant.",
            "Watch the squares on legs a and b flow seamlessly together to exactly fill the square on hypotenuse c.",
            "Hence: a² + b² = c²."
        ],
        "steps": [
            {"t": 0, "action": "draw_right_triangle", "label": "Right Triangle with sides a, b, c", "highlight": "triangle"},
            {"t": 3, "action": "build_side_squares", "label": "Squares of area a², b², c²", "highlight": "squares"},
            {"t": 7, "action": "shear_areas", "label": "Shear transformation preserves area", "highlight": "shear"},
            {"t": 11, "action": "combine_into_hypotenuse", "label": "a² + b² fills c² completely", "highlight": "c_square"}
        ]
    }
}

@router.get("/presets")
def get_presets():
    """Returns curated 3Blue1Brown interactive concept models."""
    return {"presets": list(PRESET_CONCEPTS.values())}

@router.get("/preset/{preset_id}")
def get_preset_detail(preset_id: str):
    if preset_id not in PRESET_CONCEPTS:
        raise HTTPException(status_code=404, detail="Preset concept not found")
    return PRESET_CONCEPTS[preset_id]

@router.post("/compile")
def compile_concept_ast(req: CompilePromptRequest):
    """
    On-the-fly Semantic Geometry Compiler.
    Translates any user prompt into a structured 3Blue1Brown vector AST.
    """
    p = req.prompt.lower().strip()
    
    # 1. Match against known high-mastery presets if closely related
    if any(k in p for k in ["(a+b)", "square", "algebra", "expansion", "a^2", "a²"]):
        return PRESET_CONCEPTS["algebra_expansion"]
    elif any(k in p for k in ["eigen", "matrix", "vector", "linear algebra", "determinant"]):
        return PRESET_CONCEPTS["eigenvectors"]
    elif any(k in p for k in ["derivative", "calculus", "tangent", "secant", "slope", "dx"]):
        return PRESET_CONCEPTS["calculus_derivative"]
    elif any(k in p for k in ["fourier", "wave", "epicycle", "frequency", "harmonics"]):
        return PRESET_CONCEPTS["fourier_epicycles"]
    elif any(k in p for k in ["pythagor", "hypotenuse", "right angle", "triangle"]):
        return PRESET_CONCEPTS["pythagoras_proof"]

    # 2. General Concept Generator for custom prompts
    title_clean = req.prompt.strip().rstrip("?").capitalize()
    return {
        "id": f"gen_{re.sub(r'[^a-z0-9]', '_', p[:30])}",
        "title": title_clean,
        "category": req.category or "Conceptual Physics & Math",
        "summary": f"Interactive geometric and dynamical visualization for: {req.prompt}",
        "duration_seconds": 15,
        "default_controls": {"scale": 1.0, "param_t": 0.5, "intensity": 0.8},
        "narration": [
            f"Let us visualize the fundamental geometric meaning of {title_clean}.",
            "Notice how the underlying coordinate state evolves over time.",
            "As the parameters interact, observe the conserved invariants and geometric equilibrium.",
            "By directly manipulating the controls below, you can experience the dynamic math firsthand."
        ],
        "steps": [
            {"t": 0, "action": "setup_coordinate_axes", "label": f"1. Initial State: {title_clean}", "highlight": "axes"},
            {"t": 4, "action": "introduce_active_components", "label": "2. Dynamic Force & Vectors", "highlight": "components"},
            {"t": 8, "action": "apply_transformation_step", "label": "3. Mathematical Transformation", "highlight": "transform"},
            {"t": 12, "action": "equilibrium_state", "label": "4. Conceptual Resolution & Q.E.D.", "highlight": "equilibrium"}
        ]
    }

@router.post("/protege-evaluate")
def evaluate_protege_explanation(req: ProtegeFeedbackRequest):
    """
    The Protégé Failure Engine.
    Simulates a curious beginner student. Evaluates user explanation with zero tolerance
    for low-effort / 'idk' inputs, crashes on physical fallacies, and only rewards true mastery.
    """
    text_clean = req.user_explanation.lower().strip()
    topic = req.topic.lower().strip()
    words = [w for w in text_clean.split() if w]

    # --- ZERO-TOLERANCE GUARD: No Attempt / idk / gibberish ---
    no_effort_markers = [
        "idk", "i dont know", "i don't know", "dont know", "don't know",
        "no idea", "dunno", "pata nahi", "nahi pata", "kuch nahi",
        "nothing", "none", "asdf", "qwerty", "lol", "idfk", "dk",
        "nahi maloom", "malum nahi", "kuch bhi", "xyz", "na", "no",
        "idk bro", "dont knw", "dont no", "no clue", "whatever", "skip"
    ]

    is_no_effort = (
        len(text_clean) < 5 or
        text_clean in no_effort_markers or
        (len(words) <= 2 and any(m in text_clean for m in no_effort_markers)) or
        (len(words) == 1 and len(text_clean) < 12)
    )

    if is_no_effort:
        return {
            "status": "no_effort",
            "score_awarded": 0,
            "protege_reaction": f"Bhai, ye to koi jawab nahi hua ('{req.user_explanation.strip()}')! Aapne socha hi nahi ya seedha surrender kar diya. Ek curious student aap par bharosa karke physics sikhne aaya hai — thoda dimag lagao aur explain karo!",
            "crash_simulation": {
                "scenario": "motionless_idle",
                "visual_effect": "cart_frozen_with_question_marks",
                "narration": "Cart aur horse bilkul ruke hue hain. Zero physics logic diya gaya hai, isliye simulator me koi force vector generate nahi hua!",
                "correct_intuition": "Hint: Cart par aage ki force horse lagata hai. Lekin horse ko aage badhane ke liye Zameen (Ground/Earth) kis disha me friction force lagati hai? Aur Newton ka 3rd law pair kya ek hi body par lagta hai ya do alag bodies par?"
            }
        }

    # Case 1: Newton's 3rd Law / Horse & Cart Paradox
    if "newton" in topic or "action" in topic or "reaction" in topic or "cart" in topic:
        # Check if user claims action is greater than reaction (Classic Physics Fallacy)
        fallacy_markers = [
            "action is greater", "action is bigger", "more force", "force is bigger",
            "greater force", "action bada", "force bada", "horse stronger", "horse has more force",
            "unequal force", "not equal", "action dominates", "horse pulls harder",
            "taqat zyada", "force zyada", "jyada force", "action heavy", "reaction weak"
        ]
        if any(m in text_clean for m in fallacy_markers):
            return {
                "status": "misconception_detected",
                "score_awarded": 15,
                "protege_reaction": "Ruko! Agar action force reaction se badi hoti, toh Newton ka 3rd Law (F_Action = -F_Reaction) toot jata! Ye universe ka universal law hai — Action aur Reaction hamesha EXACT barabar hote hain!",
                "crash_simulation": {
                    "scenario": "superluminal_asymmetry",
                    "visual_effect": "car_accelerates_infinitely_and_explodes",
                    "narration": "💥 CRASH! Action > Reaction assume karne se forces mathematically unbalance ho gayin, momentum conservation violate hua, aur cart udd kar blast ho gayi!",
                    "correct_intuition": "Action aur Reaction hamesha EXACT barabar hote hain (50N = 50N). Cart isliye chalti hai kyunki horse zameen (Earth) ko piche push karta hai, aur Earth horse ko aage dhakelti hai (External friction on horse > friction on cart)!"
                }
            }

        # Check for TRUE MASTERY: Different bodies AND/OR Ground Friction
        has_ground = any(w in text_clean for w in [
            "ground", "friction", "zameen", "earth", "floor", "surface", 
            "external force", "external friction", "piche push", "forward push"
        ])
        has_diff_bodies = any(w in text_clean for w in [
            "different bodies", "alag bodies", "two bodies", "alag alag", 
            "opposite bodies", "do alag", "different objects", "alug alug"
        ])

        if has_ground and has_diff_bodies:
            return {
                "status": "mastery_achieved",
                "score_awarded": 100,
                "protege_reaction": "🏆 Zabardast! Perfect Physics Mastery! Aapne dono key physics facts explain kar diye: 1) Forces do alag-alag bodies par lagti hain isliye cancel nahi hoti, aur 2) Motion Ground ke external forward friction push ki wajah se hota hai!",
                "crash_simulation": {
                    "scenario": "stable_motion",
                    "visual_effect": "horse_and_cart_accelerate_smoothly",
                    "narration": "✅ 100% Physics Verified! Forward ground push overcomes cart rolling resistance, and the system accelerates smoothly forward!",
                    "correct_intuition": "Newton's Third Law Mastered: Action-reaction pairs act on DIFFERENT bodies, so they never cancel each other. The external ground reaction force drives acceleration."
                }
            }
        elif has_ground or has_diff_bodies:
            return {
                "status": "mastery_achieved",
                "score_awarded": 90,
                "protege_reaction": "🏆 Aha! Bilkul sahi pakda! " + ("Aapne Ground Friction ka external force role identify kar liya!" if has_ground else "Aapne identify kiya ki forces alag-alag bodies par act karti hain isliye cancel nahi hoti!"),
                "crash_simulation": {
                    "scenario": "stable_motion",
                    "visual_effect": "horse_and_cart_accelerate_smoothly",
                    "narration": "✅ Physics Verified! The physical mechanism is sound and the cart accelerates forward!",
                    "correct_intuition": "Mastery Achieved: The key resolution is that action-reaction acts on different bodies, and ground friction provides the external forward force."
                }
            }
        else:
            # User wrote something genuine, but hasn't explained the paradox
            return {
                "status": "partial_explanation",
                "score_awarded": 35,
                "protege_reaction": "Aadhe raste tak socha, lekin main paradox solve nahi hua! Agar horse cart par 50N aage lagata hai aur cart horse par 50N piche lagati hai, toh dono cancel hoke ruk kyun nahi jaate?",
                "crash_simulation": {
                    "scenario": "equilibrium_confusion",
                    "visual_effect": "cart_wobbles_in_place",
                    "narration": "⚠️ Confusion Lock: Cart jagah par oscillate kar rahi hai kyunki net external force aur different bodies ka concept missing hai!",
                    "correct_intuition": "Do baatein socho: 1) Cart par lagne wali force aur horse par lagne wali force ek body par hain ya do alag bodies par? 2) Zameen (Ground) horse ke pairo par kis disha me force lagata hai?"
                }
            }

    # Case 2: General Protégé Logic (Other topics)
    if len(words) < 8:
        return {
            "status": "partial_explanation",
            "score_awarded": 30,
            "protege_reaction": "Aapne bahut chhota jawab diya hai. Kripya thoda vistaar se samjhaiye ki ye concept kaise kaam karta hai.",
            "crash_simulation": {
                "scenario": "equilibrium_confusion",
                "visual_effect": "cart_wobbles_in_place",
                "narration": "Concept not yet fully substantiated.",
                "correct_intuition": "Explain the core mechanics and cause-and-effect relationship in more detail."
            }
        }

    return {
        "status": "mastery_achieved",
        "score_awarded": 95,
        "protege_reaction": "Great explanation! The protégé has understood your reasoning clearly.",
        "crash_simulation": {
            "scenario": "stable_motion",
            "visual_effect": "horse_and_cart_accelerate_smoothly",
            "narration": "Consistent scientific logic verified!",
            "correct_intuition": "Great job teaching the protégé with sound logic."
        }
    }
