import sqlite3

conn = sqlite3.connect('../data/educore.db')
cur = conn.cursor()
cur.execute("SELECT COUNT(*) FROM video_lectures WHERE instr(lower(original_title), 'trig') > 0")
print('Trig in title:', cur.fetchone()[0])
cur.execute("SELECT COUNT(*) FROM video_lectures WHERE instr(lower(chapter), 'trig') > 0")
print('Trig in chapter:', cur.fetchone()[0])

cur.execute("SELECT id, original_title, subject, chapter, language FROM video_lectures WHERE instr(lower(original_title), 'trig') > 0 LIMIT 5")
for r in cur.fetchall():
    print(r)
