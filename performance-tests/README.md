# VVIT Examination Portal – Performance Testing (k6)

## 1. Install k6 on Windows
```powershell
winget install k6 --source winget
```

## 2. Prepare Isolated Staging Data (1,000 Fictional Students)
Point `server/.env` (or `$env:MONGODB_URI`) to your **isolated staging database** (never production):
```powershell
cd server
npx tsx scripts/seedLoadTest.ts
```

## 3. Run Tests
```powershell
# Scenario A: Smoke Test (10 VUs, 2m)
k6 run -e BASE_URL=http://localhost:5000 -e PUBLIC_EXAM_ID=load-test-exam performance-tests/scripts/smoke.js

# Scenario E: 750-Student Capacity Test (requires explicit approval on staging)
k6 run -e BASE_URL=https://your-staging-api.onrender.com -e PUBLIC_EXAM_ID=load-test-exam -e VUS=750 -e DURATION=30m performance-tests/scripts/load.js
```

## 4. Verify Database Consistency
```powershell
cd server
npx tsx scripts/verifyLoadTest.ts
```
