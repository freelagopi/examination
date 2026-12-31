import smokeDefault from './smoke.js';

export const options = {
  stages: [
    { duration: '5m', target: 750 },
    { duration: '5m', target: 1000 },
    { duration: '5m', target: 0 },
  ],
};

export default smokeDefault;
