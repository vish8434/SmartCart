const request = require('supertest');
const app = require('../server');

// These tests exercise the express-validator chains only, so they do not
// require a live MySQL connection (validation fails before any DB query runs).
describe('POST /api/auth/register validation', () => {
  it('rejects an invalid email and short password', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: '',
      email: 'not-an-email',
      password: '123',
    });

    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
    expect(Array.isArray(res.body.errors)).toBe(true);
    expect(res.body.errors.length).toBeGreaterThan(0);
  });
});

describe('POST /api/auth/login validation', () => {
  it('rejects a missing password', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'user@example.com',
    });

    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
  });
});
