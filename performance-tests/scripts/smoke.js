import http from 'k6/http';
import { check, sleep } from 'k6';
import { SharedArray } from 'k6/data';

const students = new SharedArray('students', () =>
  JSON.parse(open('../fixtures/students.json'))
);

export const options = {
  vus: 10,
  duration: '2m',
  thresholds: {
    http_req_failed: ['rate<0.001'],
    http_req_duration: ['p(95)<500'],
  },
};

const BASE_URL = __ENV.BASE_URL || 'http://localhost:5000';
const PUBLIC_EXAM_ID = __ENV.PUBLIC_EXAM_ID || 'load-test-exam';

export default function () {
  const student = students[__VU % students.length];

  const pubRes = http.get(`${BASE_URL}/api/public/exams/${PUBLIC_EXAM_ID}`);
  check(pubRes, { 'public exam 200': (r) => r.status === 200 });

  const accessRes = http.post(
    `${BASE_URL}/api/public/exams/${PUBLIC_EXAM_ID}/access`,
    JSON.stringify({
      fullName: student.fullName,
      rollNumber: student.rollNumber,
      phoneNumber: student.phoneNumber,
    }),
    { headers: { 'Content-Type': 'application/json' } }
  );
  check(accessRes, { 'access 200': (r) => r.status === 200 });
  const token = accessRes.json('token');
  const headers = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };

  const startRes = http.post(
    `${BASE_URL}/api/public/exams/${PUBLIC_EXAM_ID}/start`,
    null,
    { headers }
  );
  check(startRes, { 'start 200/201': (r) => r.status === 200 || r.status === 201 });
  const attemptId = startRes.json('attempt._id');
  if (!attemptId) return;

  const qRes = http.get(`${BASE_URL}/api/attempts/${attemptId}/questions`, { headers });
  check(qRes, { 'questions 200': (r) => r.status === 200 });
  const questions = qRes.json('questions') || [];

  for (let i = 0; i < Math.min(5, questions.length); i++) {
    const q = questions[i];
    const saveRes = http.put(
      `${BASE_URL}/api/attempts/${attemptId}/responses/${q._id}`,
      JSON.stringify({
        selectedAnswer: q.questionType === 'MCQ' ? 'A' : '15',
        isVisited: true,
        isMarkedForReview: i % 3 === 0,
        currentQuestion: q.questionNumber,
      }),
      { headers }
    );
    check(saveRes, { 'autosave 200': (r) => r.status === 200 });
    sleep(0.5);
  }

  const hbRes = http.post(`${BASE_URL}/api/attempts/${attemptId}/heartbeat`, null, { headers });
  check(hbRes, { 'heartbeat 200': (r) => r.status === 200 });

  const subRes = http.post(`${BASE_URL}/api/attempts/${attemptId}/submit`, null, { headers });
  check(subRes, { 'submit 200': (r) => r.status === 200 });
}
