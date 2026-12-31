import http from 'k6/http';
import { check } from 'k6';

export const options = {
  vus: 10,
  iterations: 20,
};

const BASE_URL = __ENV.BASE_URL || 'http://localhost:5000';
const PUBLIC_EXAM_ID = __ENV.PUBLIC_EXAM_ID || 'load-test-exam';

export default function () {
  const accessRes = http.post(
    `${BASE_URL}/api/public/exams/${PUBLIC_EXAM_ID}/access`,
    JSON.stringify({
      fullName: 'Load Student 1',
      rollNumber: 'LOAD0001',
      phoneNumber: '9000000001',
    }),
    { headers: { 'Content-Type': 'application/json' } }
  );
  const token = accessRes.json('token');
  const headers = { Authorization: `Bearer ${token}` };

  const startRes = http.post(`${BASE_URL}/api/public/exams/${PUBLIC_EXAM_ID}/start`, null, { headers });
  const attemptId = startRes.json('attempt._id');
  if (!attemptId) return;

  // Duplicate concurrent submit test
  const resps = http.batch([
    ['POST', `${BASE_URL}/api/attempts/${attemptId}/submit`, null, { headers }],
    ['POST', `${BASE_URL}/api/attempts/${attemptId}/submit`, null, { headers }],
  ]);
  check(resps[0], { 'first submit 200': (r) => r.status === 200 });
  check(resps[1], { 'duplicate submit idempotent 200': (r) => r.status === 200 });
}
