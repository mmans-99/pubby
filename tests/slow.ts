// CODE.md 9bh.A (3.8.0 checks): the heavy whole-game and position-sweep tests are skipped in the fast
// set (`npm test`) and run in the slow set (`npm run test:slow`, also `npm run test:all`).
export const slow = process.env.PUBBY_SLOW ? {} : { skip: 'slow: run npm run test:slow' };
