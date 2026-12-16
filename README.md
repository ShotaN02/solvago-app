# SOLVAGO — Cloud-Connected Home Services Platform (Task 3 Build)

**Course:** CIT 22103 Cloud Computing | **Authors:** Isaiah Lee Yu & Chong Yong Ken

## Project Structure
- `frontend/` — React + Vite + Tailwind CSS mobile-first client (Consumer & Vendor flows + Section 5 Survey)
- `backend/` — Node.js + Express REST API connected to a Managed Cloud PostgreSQL database (Amazon RDS for PostgreSQL / Supabase / Neon)
- `backend/sql/schema.sql` — Relational SQL DDL schema (`users`, `services`, `vendors`, `service_requests`, `job_messages`, `feedback_surveys`) + initial seed records
- `backend/src/db/crudDemo.js` — Standalone CRUD verification script (`npm run test:crud`)

## Quick Start (Connecting to AWS RDS / Cloud PostgreSQL)
1. **Provision Managed Cloud PostgreSQL** (e.g., AWS RDS `db.t4g.micro` Single-AZ PostgreSQL or Supabase Free Tier) and copy the connection URI:
   `postgresql://<username>:<password>@<rds-endpoint>:5432/solvago`
2. **Initialize Backend & Cloud Database:**
   ```bash
   cd backend
   npm install
   cp .env.example .env   # Paste your DATABASE_URL
   npm run db:init        # Creates tables and seeds SOLV-8821
   npm run test:crud      # Demonstrates CREATE, READ, UPDATE, DELETE on Cloud DB
   npm start              # Starts REST API on http://localhost:5000
   ```
3. **Run Frontend:**
   ```bash
   cd frontend
   npm install
   npm run dev            # Opens http://localhost:5173
   ```
