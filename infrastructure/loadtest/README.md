# Load testing

Install Locust and run `locust -f infrastructure/loadtest/locustfile.py --host http://localhost:8000`. Start with 10 users, then 100, 1,000 and a staging-scale run. Authenticated tutor/practice scenarios should use seeded test accounts and must never use production student data.
