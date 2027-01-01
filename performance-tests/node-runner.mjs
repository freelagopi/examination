import fs from 'node:fs';
import path from 'node:path';

const args = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const [k, v] = a.replace(/^--/, '').split('=');
    return [k, v ?? 'true'];
  })
);

const BASE_URL = args['base-url'] || 'http://localhost:5000';
const PUBLIC_EXAM_ID = args['exam-id'] || 'load-test-exam';
const USERS = Number(args.users || 10);

const fixturesPath = path.resolve(process.cwd(), 'performance-tests/fixtures/students.json');
const students = fs.existsSync(fixturesPath)
  ? JSON.parse(fs.readFileSync(fixturesPath, 'utf8'))
  : Array.from({ length: USERS }, (_, i) => ({
      fullName: `Load Student ${i + 1}`,
      rollNumber: `LOAD${String(i + 1).padStart(4, '0')}`,
      phoneNumber: `900000${String(i + 1).padStart(4, '0')}`,
    }));

const endpointStats = new Map();
const errorSamples = [];
let totalRequests = 0;
let failedRequests = 0;

function recordStat(label, ms, ok, status, errMsg) {
  if (!endpointStats.has(label)) {
    endpointStats.set(label, { latencies: [], errors: 0 });
  }
  const st = endpointStats.get(label);
  st.latencies.push(ms);
  if (!ok) {
    st.errors += 1;
    if (errorSamples.length < 20) {
      errorSamples.push({ endpoint: label, status, errMsg });
    }
  }
}

async function timedFetch(label, url, options = {}) {
  const start = performance.now();
  totalRequests += 1;
  try {
    const res = await fetch(url, options);
    const ms = performance.now() - start;
    if (!res.ok) {
      failedRequests += 1;
      let msg = '';
      try {
        msg = await res.clone().text();
      } catch {}
      recordStat(label, ms, false, res.status, msg.slice(0, 200));
    } else {
      recordStat(label, ms, true, res.status, '');
    }
    return res;
  } catch (err) {
    const ms = performance.now() - start;
    failedRequests += 1;
    recordStat(label, ms, false, 0, err.message);
    throw err;
  }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function simulateStudent(idx) {
  const student = students[idx % students.length];
  await sleep(Math.random() * 500);

  const pubRes = await timedFetch('GET /public/exams/:id', `${BASE_URL}/api/public/exams/${PUBLIC_EXAM_ID}`);
  if (!pubRes.ok) throw new Error(`public exam ${pubRes.status}`);

  const accessRes = await timedFetch('POST /public/exams/:id/access', `${BASE_URL}/api/public/exams/${PUBLIC_EXAM_ID}/access`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(student),
  });
  const accessData = await accessRes.json();
  const token = accessData.token;
  if (!token) throw new Error('missing token');

  const headers = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };

  const startRes = await timedFetch('POST /public/exams/:id/start', `${BASE_URL}/api/public/exams/${PUBLIC_EXAM_ID}/start`, {
    method: 'POST',
    headers,
  });
  const startData = await startRes.json();
  const attemptId = startData.attempt?._id;
  if (!attemptId) throw new Error('missing attemptId');

  const qRes = await timedFetch('GET /attempts/:id/questions', `${BASE_URL}/api/attempts/${attemptId}/questions`, { headers });
  const qData = await qRes.json();
  const questions = qData.questions || [];

  for (let i = 0; i < Math.min(5, questions.length); i++) {
    const q = questions[i];
    await timedFetch('PUT /attempts/:id/responses/:qId', `${BASE_URL}/api/attempts/${attemptId}/responses/${q._id}`, {
      method: 'PUT',
      headers,
      body: JSON.stringify({
        selectedAnswer: q.questionType === 'MCQ' ? 'A' : '15',
        isVisited: true,
        isMarkedForReview: i % 3 === 0,
        currentQuestion: q.questionNumber,
      }),
    });
    await sleep(100 + Math.random() * 200);
  }

  await timedFetch('POST /attempts/:id/heartbeat', `${BASE_URL}/api/attempts/${attemptId}/heartbeat`, {
    method: 'POST',
    headers,
  });

  await timedFetch('POST /attempts/:id/submit', `${BASE_URL}/api/attempts/${attemptId}/submit`, {
    method: 'POST',
    headers,
  });

  await timedFetch('GET /attempts/:id/result', `${BASE_URL}/api/attempts/${attemptId}/result`, { headers });
}

function percentile(sorted, p) {
  if (sorted.length === 0) return 0;
  const idx = Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length));
  return Number(sorted[idx].toFixed(2));
}

async function main() {
  const runStartedAt = new Date().toISOString();
  const t0 = performance.now();
  const results = await Promise.allSettled(
    Array.from({ length: USERS }, (_, i) => simulateStudent(i))
  );
  const durationSec = (performance.now() - t0) / 1000;

  const succeeded = results.filter((r) => r.status === 'fulfilled').length;
  const failed = results.length - succeeded;

  const perEndpoint = {};
  for (const [label, st] of endpointStats.entries()) {
    const sorted = [...st.latencies].sort((a, b) => a - b);
    perEndpoint[label] = {
      count: sorted.length,
      errors: st.errors,
      p50Ms: percentile(sorted, 50),
      p95Ms: percentile(sorted, 95),
      p99Ms: percentile(sorted, 99),
    };
  }

  const report = {
    runStartedAt,
    baseUrl: BASE_URL,
    users: USERS,
    succeeded,
    failed,
    totalRequests,
    failedRequests,
    durationSec: Number(durationSec.toFixed(2)),
    rps: Number((totalRequests / durationSec).toFixed(2)),
    perEndpoint,
    errorSamples,
  };

  console.log(JSON.stringify(report, null, 2));
}

main();
