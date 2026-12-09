# Neon Database Setup (Free, No Local PostgreSQL Needed)

1. Go to https://neon.tech and sign up (free tier is enough for this project).
2. Create a new project — pick any region close to you.
3. On the project dashboard, copy the **connection string** shown (it looks like
   `postgresql://<user>:<password>@<endpoint>.neon.tech/<dbname>?sslmode=require`).
4. In `backend/.env` (copy `backend/.env.example` if you don't have one yet), set:
   ```
   DATABASE_URL=postgresql://<user>:<password>@<endpoint>.neon.tech/<dbname>?sslmode=require
   ```
5. From `backend/`, run:
   ```
   pip install -r requirements.txt
   python manage.py migrate
   python manage.py import_karnataka_geo_data
   python manage.py seed_surveillance_data
   python manage.py train_outbreak_risk_model
   python manage.py runserver 8000
   ```
6. That's it — no local PostgreSQL install, no `pg_ctl`, nothing to run in the background. Neon is fully managed and serverless; the free tier auto-suspends when idle and wakes on the next request (first request after idling may take a couple seconds longer).

If `DATABASE_URL` isn't set, the project falls back to the old local-PostgreSQL config (`DB_NAME`, `DB_USER`, etc. in `.env`) for backwards compatibility — but Neon is the recommended path now.
