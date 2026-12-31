import smokeDefault from './smoke.js';

export const options = {
  stages: [
    { duration: '1m', target: 750 },
    { duration: '3m', target: 750 },
    { duration: '1m', target: 0 },
  ],
  thresholds: {
    http_req_failed: ['rate<0.01'],
  },
};

export default smokeDefault;
