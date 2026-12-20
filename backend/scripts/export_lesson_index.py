"""Generate the web lesson bundle. Run with PYTHONPATH=backend from the repo root."""
import argparse
import json
import re
from pathlib import Path

from curriculum_data.topic_curriculum_vault import TOPIC_VAULT, resolve_topic
from curriculum_engine import load_catalog

TARGET = Path(__file__).resolve().parents[2] / "apps/web/lib/curriculum"


def export(check=False):
    catalog = load_catalog()
    keys = {id(record): key for key, record in TOPIC_VAULT.items()}
    index, lessons = {}, {}
    for pack in catalog["packs"]:
        for subject in pack["subjects"]:
            for unit in subject["units"]:
                for topic in unit["topics"]:
                    record = resolve_topic(pack["id"], subject["name"], unit["name"], topic)
                    if not record:
                        continue
                    slug = re.sub(r"[^a-z0-9]+", "-", topic.lower()).strip("-")
                    topic_id = f"{pack['id']}:{slug}"
                    if not slug or topic_id in index:
                        raise ValueError(f"Ambiguous lesson link {topic_id}")
                    key = keys[id(record)]
                    index[topic_id] = key
                    lessons[key] = {k: record[k] for k in (
                        "title", "concept", "solved_example", "check_in", "key_takeaways"
                    )}
    for filename, value in (("packs.json", catalog), ("lessons.json", {"index": index, "lessons": lessons})):
        path = TARGET / filename
        if check:
            if json.loads(path.read_text(encoding="utf-8")) != value:
                raise ValueError(f"Refresh {filename} with backend/scripts/export_lesson_index.py")
        elif not path.exists() or json.loads(path.read_text(encoding="utf-8")) != value:
            path.write_text(json.dumps(value, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    export(parser.parse_args().check)
