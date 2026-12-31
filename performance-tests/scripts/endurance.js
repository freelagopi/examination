import smokeDefault from './smoke.js';

export const options = {
  vus: 750,
  duration: '180m',
  thresholds: {
    http_req_failed: ['rate<0.001'],
    http_req_duration: ['p(95)<500'],
  },
};

export default smokeDefault;
