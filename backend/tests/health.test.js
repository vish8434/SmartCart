const request = require('supertest');
const app = require('../server');

describe('GET /api/health', () => {
  it('returns a 200 success response', async () => {
    const res = await request(app).get('/api/health');
    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
  });
});

describe('Unknown route', () => {
  it('returns 404 for an undefined route', async () => {
    const res = await request(app).get('/api/this-route-does-not-exist');
    expect(res.statusCode).toBe(404);
    expect(res.body.success).toBe(false);
  });
});
