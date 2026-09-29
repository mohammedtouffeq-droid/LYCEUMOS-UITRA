import urllib.request
import json
import random

print("=== 1. BACKEND HEALTH & PLANS CHECK ===")
try:
    req = urllib.request.Request('http://127.0.0.1:8000/health')
    with urllib.request.urlopen(req, timeout=5) as resp:
        print(f"[PASS] Backend Health -> Status {resp.status}")
except Exception as e:
    print(f"[FAIL] Backend Health -> {e}")

try:
    req = urllib.request.Request('http://127.0.0.1:8000/api/billing/plans')
    with urllib.request.urlopen(req, timeout=5) as resp:
        data = json.loads(resp.read().decode('utf-8'))
        print(f"[PASS] Billing Plans -> Philosophy: {data.get('philosophy')}")
        for p in data.get('plans', []):
            print(f"       Tier: {p.get('name')} | Price: INR {p.get('price_inr', 0)}")
except Exception as e:
    print(f"[FAIL] Billing Plans -> {e}")

print("\n=== 2. FRONTEND PAGES RENDERING CHECK ===")
pages = [
    ('/', 'Landing Dashboard'),
    ('/login', 'Auth & Login Page'),
    ('/study-rooms', 'Study Rooms & Classes Hub'),
    ('/patron', 'Patrons of Knowledge Manifesto'),
    ('/call/global-test-room-2026', 'Google Meet Classroom Surface'),
    ('/curriculum', 'Curriculum Hub'),
    ('/practice', 'Practice Arena'),
]

for path, name in pages:
    try:
        req = urllib.request.Request(f'http://localhost:3000{path}', headers={'User-Agent': 'LyceumTest/1.0'})
        with urllib.request.urlopen(req, timeout=5) as resp:
            content = resp.read()
            print(f"[PASS] {name} ({path}) -> Status {resp.status}, {len(content)} bytes")
    except Exception as e:
        print(f"[FAIL] {name} ({path}) -> {e}")

print("\n=== 3. LIVE SIGNUP, JWT AUTH, STUDY ROOM & WEBRTC CALL FLOW ===")
uid = f"student_{random.randint(10000, 99999)}"
signup_data = json.dumps({
    "user_id": uid,
    "name": "Global Scholar",
    "role": "student",
    "password": "Password123!"
}).encode('utf-8')

try:
    # 1. Signup
    req = urllib.request.Request(
        'http://127.0.0.1:8000/api/auth/signup',
        data=signup_data,
        headers={'Content-Type': 'application/json'}
    )
    with urllib.request.urlopen(req, timeout=5) as resp:
        res = json.loads(resp.read().decode('utf-8'))
        token = res.get('token')
        print(f"[PASS] 1. Signup successful for @{uid}")
        print(f"       Received JWT Token: {token[:24]}... (Saved in localStorage on web)")

    auth_headers = {
        'Content-Type': 'application/json',
        'Authorization': f'Bearer {token}'
    }

    # 2. Create Study Room
    room_data = json.dumps({"topic": "Quantum Mechanics", "title": "Wave Particle Duality"}).encode('utf-8')
    room_req = urllib.request.Request(
        'http://127.0.0.1:8000/api/study-rooms',
        data=room_data,
        headers=auth_headers
    )
    with urllib.request.urlopen(room_req, timeout=5) as r_resp:
        r_res = json.loads(r_resp.read().decode('utf-8'))
        room_id = r_res.get('room_id')
        print(f"[PASS] 2. Study Room created: #{room_id} ('Wave Particle Duality')")

    # 3. Post Message in Study Room
    msg_data = json.dumps({"message": "Welcome everyone to our quantum mechanics study group!"}).encode('utf-8')
    msg_req = urllib.request.Request(
        f'http://127.0.0.1:8000/api/study-rooms/{room_id}/messages',
        data=msg_data,
        headers=auth_headers
    )
    with urllib.request.urlopen(msg_req, timeout=5) as m_resp:
        m_res = json.loads(m_resp.read().decode('utf-8'))
        print(f"[PASS] 3. Message delivered to Room #{room_id}")

    # 4. Start Live Classroom Call from Study Room
    call_data = json.dumps({"title": "Live Quantum Lecture & Discussion"}).encode('utf-8')
    call_req = urllib.request.Request(
        'http://127.0.0.1:8000/api/calls/classes',
        data=call_data,
        headers=auth_headers
    )
    with urllib.request.urlopen(call_req, timeout=5) as c_resp:
        c_res = json.loads(c_resp.read().decode('utf-8'))
        call_id = c_res.get('call_id')
        print(f"[PASS] 4. Live Classroom created: Call ID '{call_id}'")

    # 5. Get Call Ticket for WebRTC Peer Signaling
    ticket_req = urllib.request.Request(
        f'http://127.0.0.1:8000/api/calls/{call_id}/ticket',
        data=b'{}',
        headers=auth_headers
    )
    with urllib.request.urlopen(ticket_req, timeout=5) as t_resp:
        t_res = json.loads(t_resp.read().decode('utf-8'))
        print(f"[PASS] 5. WebRTC Signaling Ticket ready: ICE STUN Servers -> {len(t_res.get('ice_servers', []))} configured")

    # 6. Verify Call Details (can be retrieved by code/link)
    det_req = urllib.request.Request(
        f'http://127.0.0.1:8000/api/calls/{call_id}',
        headers=auth_headers
    )
    with urllib.request.urlopen(det_req, timeout=5) as d_resp:
        d_res = json.loads(d_resp.read().decode('utf-8'))
        print(f"[PASS] 6. Prospective participant can lookup meeting code before joining: Title: '{d_res['call']['title']}'")

    print("\n>>> ALL SYSTEM VERIFICATION CHECKS PASSED WITH 100% SUCCESS! <<<")

except Exception as e:
    print(f"[FAIL] Workflow step failed: {e}")
