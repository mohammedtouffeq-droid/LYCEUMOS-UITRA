# EduCore Global — Setup

## 1. Backend

```bash
cd backend
python -m venv .venv
# Windows: .venv\\Scripts\\activate
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

Copy `.env.example` to `.env` and set a strong `JWT_SECRET`.

## 2. Web

```bash
cd apps/web
npm install
npm run dev
```

Set `NEXT_PUBLIC_API_URL=http://localhost:8000`.

## 3. Mobile

```bash
cd apps/mobile
npm install
npx expo start
```

Android emulator uses `10.0.2.2` for the local API. A physical phone needs your computer's LAN address in `src/lib/api.ts` or a deployed API URL.

## 4. AI

EduCore never ships an API secret. Set one on your machine/server:

```bash
AI_PROVIDER=anthropic
ANTHROPIC_API_KEY=...
```

or

```bash
AI_PROVIDER=openai
OPENAI_API_KEY=...
```

Without a provider, the app explicitly reports that AI is unconfigured; it does not pretend a fallback is real AI.

## 5. Production sandbox

Build `infrastructure/sandbox/Dockerfile`, set `SANDBOX_RUNTIME=docker`, and use a locked-down container runtime. Production startup rejects local code execution.
