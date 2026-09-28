from pathlib import Path
import sys
ROOT = Path(__file__).resolve().parent
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

import io
from PIL import Image, ImageDraw


def test_prepare_image_and_ocr_pipeline():
    from services.vision_level6 import prepare_image, ocr_bundle
    im = Image.new("RGB", (900, 650), "white")
    d = ImageDraw.Draw(im)
    d.text((60, 60), "x + 2 = 5", fill="black")
    d.line((100, 500, 700, 500), fill="black", width=3)
    buf = io.BytesIO(); im.save(buf, format="PNG")
    prepared = prepare_image(buf.getvalue())
    assert prepared.width > 0 and prepared.height > 0
    got = ocr_bundle(prepared)
    assert "engine" in got and isinstance(got["text"], str)


def test_deterministic_checks():
    from services.vision_level6 import validate_geometry, validate_fbd, validate_graph, validate_chemistry
    data = {
        "geometry": {"points": [{"id":"A","x":0,"y":0},{"id":"B","x":3,"y":4}], "segments":[{"a":"A","b":"B"}]},
        "physics": {"forces": [{"label":"F1","x":3,"y":4},{"label":"F2","x":-3,"y":-4}]},
        "graph": {"points":[{"x":0,"y":1},{"x":2,"y":5}]},
        "chemistry": {"smiles":"CCO"},
    }
    assert abs(validate_geometry(data)["computed_segment_lengths"][0]["distance"] - 5) < 1e-9
    assert validate_fbd(data)["net_magnitude"] == 0
    assert abs(validate_graph(data)["computed_slope_from_first_pair"] - 2) < 1e-9
    assert validate_chemistry(data)["valid"] is True


def test_capabilities_and_routes():
    from services.vision_level6 import CAPABILITIES
    assert len(CAPABILITIES) == 16
    import main
    paths = {r.path for r in main.app.routes}
    assert "/api/vision/level6/analyze" in paths
    assert "/api/vision/level6/capabilities" in paths
