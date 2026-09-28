import json
import sys

sys.stdout.reconfigure(encoding='utf-8')
data = json.load(open('curriculum_data/channel_catalog.json', encoding='utf-8'))
channels = data.get('channels', [])
print(f"Total channels: {len(channels)}")
for c in channels[:30]:
    print(f"- {c['id']}: {c['channel_name']} | Lang: {c['primary_language']} | Subjects: {c.get('subjects', [])[:3]}")
