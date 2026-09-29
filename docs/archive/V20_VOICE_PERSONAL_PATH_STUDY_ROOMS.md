# Lyceum V20 — Voice, Personal Path & Study Rooms

## Voice tutor
- `POST /api/voice/listen` accepts an audio upload and sends it to OpenAI transcription when `OPENAI_API_KEY` is configured.
- The transcript is passed directly into the existing tutor history/provider path.
- Web Tutor has a microphone record/stop control and selectable answer voices.
- Native mobile Tutor has microphone record/stop and Normal/Monster speech output using Expo Speech.
- The Monster voice is a harmless spooky pitch/rate effect; it does not add violent content.

## Personal learning path
- `learning_answer_records` stores topic, correctness, response time, source, question id, and timestamps.
- Quiz submission records every answer automatically; clients can also post `/api/personal-path/answer` for other practice engines.
- `/api/personal-path/next` ranks topics by low accuracy and high response time.
- Curriculum UI surfaces the next recommended topic.

## Study Rooms
- Education-only rooms are matched/filterable by topic.
- `study_rooms`, `study_room_members`, and `study_room_messages` persist rooms, membership, and chat.
- `/api/study-rooms/match` uses the learner's next topic to find relevant rooms.
- `/api/study-rooms/{id}/messages` provides joined-room chat.
- `safety_reports_blocks` stores report/block/unblock actions.
- Blocked room creators/messages are filtered for the acting user.
- No public username/follower system is introduced.

## Production requirements
Voice transcription requires an OpenAI API key. Database migrations must run with `alembic upgrade head` in production. The web and mobile clients must be installed from their package manifests before building; this environment did not contain node modules, so a frontend production build was not claimed as passed.
