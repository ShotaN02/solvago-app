-- ============================================================================
-- SOLVAGO CLOUD DATABASE SCHEMA (PostgreSQL 16 - Amazon RDS / Cloud Postgres)
-- Course: CIT 22103 Cloud Computing | Task 3: Backend, APIs & Cloud Database
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. USERS TABLE (Consumers & Vendors)
CREATE TABLE IF NOT EXISTS users (
    user_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    full_name VARCHAR(120) NOT NULL,
    email VARCHAR(160) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL CHECK (role IN ('consumer', 'vendor')),
    business_name VARCHAR(150),
    service_category VARCHAR(60),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 2. SERVICE CATEGORIES TABLE
CREATE TABLE IF NOT EXISTS services (
    service_id VARCHAR(40) PRIMARY KEY,
    name VARCHAR(80) NOT NULL,
    icon_name VARCHAR(40) NOT NULL,
    pro_count_label VARCHAR(40) NOT NULL
);

-- 3. VENDORS CATALOG TABLE
CREATE TABLE IF NOT EXISTS vendors (
    vendor_id VARCHAR(40) PRIMARY KEY,
    user_id UUID REFERENCES users(user_id) ON DELETE SET NULL,
    name VARCHAR(150) NOT NULL,
    service_id VARCHAR(40) NOT NULL REFERENCES services(service_id) ON DELETE CASCADE,
    rating NUMERIC(2,1) DEFAULT 5.0 CHECK (rating >= 1.0 AND rating <= 5.0),
    reviews_count INT DEFAULT 0,
    base_rate VARCHAR(40) NOT NULL,
    response_time VARCHAR(40) NOT NULL,
    badge VARCHAR(50) DEFAULT 'Verified Pro',
    bio TEXT
);

-- 4. SERVICE REQUESTS / JOBS TABLE (Core Transactional Entity)
CREATE TABLE IF NOT EXISTS service_requests (
    job_id VARCHAR(20) PRIMARY KEY,
    consumer_id UUID REFERENCES users(user_id) ON DELETE SET NULL,
    vendor_id VARCHAR(40) NOT NULL REFERENCES vendors(vendor_id) ON DELETE RESTRICT,
    service_name VARCHAR(80) NOT NULL,
    address TEXT NOT NULL,
    description TEXT NOT NULL,
    scheduled_slot VARCHAR(80) NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'Pending'
        CHECK (status IN ('Pending', 'Quote Pending', 'In Progress', 'Completed', 'Cancelled')),
    quote_amount NUMERIC(10,2) DEFAULT 0.00,
    quote_approved BOOLEAN DEFAULT FALSE,
    review_submitted BOOLEAN DEFAULT FALSE,
    rating INT CHECK (rating BETWEEN 1 AND 5),
    feedback TEXT DEFAULT '',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 5. JOB MESSAGES TABLE (Synchronized Two-Way Chat)
CREATE TABLE IF NOT EXISTS job_messages (
    message_id SERIAL PRIMARY KEY,
    job_id VARCHAR(20) NOT NULL REFERENCES service_requests(job_id) ON DELETE CASCADE,
    sender VARCHAR(20) NOT NULL CHECK (sender IN ('consumer', 'vendor')),
    message_text TEXT NOT NULL,
    sent_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 6. FEEDBACK SURVEYS TABLE (Section 5 Evaluation Responses)
CREATE TABLE IF NOT EXISTS feedback_surveys (
    survey_id SERIAL PRIMARY KEY,
    user_type VARCHAR(20) NOT NULL,
    device_platform VARCHAR(80) NOT NULL,
    ratings JSONB NOT NULL,
    overall_average NUMERIC(3,2) NOT NULL,
    most_useful TEXT,
    issues_faced TEXT,
    future_suggestions TEXT,
    submitted_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================================
-- INITIAL SEED DATA (Matches Solvago UI Walkthrough Figures 2.2 - 2.8)
-- ============================================================================
INSERT INTO services (service_id, name, icon_name, pro_count_label) VALUES
  ('plumbing', 'Plumbing', 'Wrench', '18 pros'),
  ('electrical', 'Electrical', 'Zap', '24 pros'),
  ('cleaning', 'Home Cleaning', 'Sparkles', '32 pros'),
  ('painting', 'Painting', 'Paintbrush', '12 pros')
ON CONFLICT (service_id) DO NOTHING;

INSERT INTO users (user_id, full_name, email, password_hash, role, business_name, service_category) VALUES
  ('11111111-1111-1111-1111-111111111111', 'Jane Doe', 'jane.doe@example.com', 'hashed_password123', 'consumer', NULL, NULL),
  ('22222222-2222-2222-2222-222222222222', 'Apex Admin', 'vendor@apexhome.com', 'hashed_password123', 'vendor', 'Apex Home Solutions', 'Plumbing')
ON CONFLICT (email) DO NOTHING;

INSERT INTO vendors (vendor_id, user_id, name, service_id, rating, reviews_count, base_rate, response_time, badge, bio) VALUES
  ('v1', '22222222-2222-2222-2222-222222222222', 'Apex Home Solutions', 'plumbing', 4.9, 124, '$45/hr', '< 15 mins', 'Top Rated',
   'Licensed master plumber with 10+ years experience in leak detection & pipe repairs.'),
  ('v2', NULL, 'RapidFix Handyman', 'plumbing', 4.7, 88, '$38/hr', '< 30 mins', 'Fast Response',
   'Emergency plumbing repairs, drain unclogging, and quick fixture replacements.'),
  ('v3', NULL, 'VoltGuard Electrical', 'electrical', 4.8, 96, '$50/hr', '< 20 mins', 'Top Rated',
   'Certified residential wiring, DB box troubleshooting, and lighting installation.'),
  ('v4', NULL, 'SparklePro Cleaners', 'cleaning', 4.9, 142, '$30/hr', '< 15 mins', 'Verified Pro',
   'Deep home sanitization, move-in cleaning, and eco-friendly upholstery care.'),
  ('v5', NULL, 'ColorCraft Painters', 'painting', 4.6, 61, '$40/hr', '< 45 mins', 'Fast Response',
   'Interior and exterior wall painting with waterproof coatings and clean finish.')
ON CONFLICT (vendor_id) DO NOTHING;

INSERT INTO service_requests (
  job_id, consumer_id, vendor_id, service_name, address, description,
  scheduled_slot, status, quote_amount, quote_approved, review_submitted, rating, feedback
) VALUES (
  'SOLV-8821',
  '11111111-1111-1111-1111-111111111111',
  'v1',
  'Plumbing',
  '12 Green Street, Kota Kinabalu',
  'Leaking pipe under kitchen sink with low water pressure.',
  'Tomorrow, 10:00 AM',
  'Quote Pending',
  85.00,
  FALSE,
  FALSE,
  5,
  ''
) ON CONFLICT (job_id) DO NOTHING;

INSERT INTO job_messages (job_id, sender, message_text)
SELECT 'SOLV-8821', 'consumer', 'Hi, the leak started this morning under the kitchen cabinet.'
WHERE NOT EXISTS (SELECT 1 FROM job_messages WHERE job_id = 'SOLV-8821');

INSERT INTO job_messages (job_id, sender, message_text)
SELECT 'SOLV-8821', 'vendor', 'Got it! I have sent over a formal quotation for your review.'
WHERE (SELECT COUNT(*) FROM job_messages WHERE job_id = 'SOLV-8821') = 1;
