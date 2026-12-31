import smokeDefault from './smoke.js';

const VUS = Number(__ENV.VUS || 50);
const DURATION = __ENV.DURATION || '5m';

export const options = {
  vus: VUS,
  duration: DURATION,
  thresholds: {
    http_req_failed: ['rate<0.001'],
    http_req_duration: ['p(95)<500'],
  },
};

export default smokeDefault;
