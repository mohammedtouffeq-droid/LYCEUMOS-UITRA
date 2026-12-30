"""Low-stakes, teacher-reviewed prompts. Keep solutions out of the learner response."""
import re
from collections import Counter

PROMPTS = {
    "English": "Multiply the row by the column. Work independently. Enter four comma-separated values in this order — first product, second product, sum, output dimensions.",
    "Roman Hindi": "Row ko column se multiply karo. Khud solve karo. Comma se alag karke chaar cheezein isi order mein likho — pehla product, doosra product, total, result ka size.",
    "Español": "Multiplica la fila por la columna sin ayuda. Escribe cuatro respuestas separadas por comas en este orden — primer producto, segundo producto, suma, dimensiones del resultado.",
}
ITEMS = {"A": (-2, 3, 4, 5), "B": (5, -3, 2, 6)}


def templates():
    return [
        {"language": language, "form": form, "title": f"Matrices · {form} · v1 · {language}",
         "prompt": f"{instruction}\n[{a}, {b}] × [{c}, {d}]ᵀ"}
        for language, instruction in PROMPTS.items()
        for form, (a, b, c, d) in ITEMS.items()
    ]


def classify(answer, p, q):
    fields = [v.strip() for v in answer.replace("−", "-").split(",")]
    if len(fields) != 4 or any(not re.fullmatch(r"[+-]?[0-9]{1,6}", v) for v in fields[:3]):
        return "review"
    x, y, z = map(int, fields[:3])
    if (abs(x), abs(y)) != (abs(p), abs(q)):
        return "products"
    if (x, y) != (p, q):
        return "sign"
    if z != p + q:
        return "sum"
    if not re.fullmatch(r"1\s*[xX×]\s*1", fields[3]):
        return "review" if not re.fullmatch(r"\d+\s*[xX×]\s*\d+",fields[3]) else "shape"
    return "correct"


def summaries(activities, submissions, size):
    results = []
    catalog = {(t["title"], t["prompt"]): t for t in templates()}
    for task in activities:
        entry = catalog.get((task["title"], task["prompt"]))
        if not entry:
            continue
        a, b, c, d = ITEMS[entry["form"]]
        p, q = a*c, b*d
        counts = Counter(classify(w["answer"], p, q) for w in submissions if w["task_id"] == task["id"])
        results.append({"id":task["id"], "title":task["title"], "counts":dict(counts),
                        "missing":size-sum(counts.values()), "key":f"{p}, {q}, {p+q}, 1×1"})
    return results
