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

describe('POST /api/auth/forgot-password', () => {
  it('rejects an invalid email', async () => {
    const res = await request(app).post('/api/auth/forgot-password').send({ email: 'not-an-email' });

    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('responds with a generic success message even for an unregistered email', async () => {
    // Prevents the endpoint from being used to discover which emails have an account.
    const res = await request(app)
      .post('/api/auth/forgot-password')
      .send({ email: 'definitely-not-registered@example.com' });

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
  });
});

describe('POST /api/auth/reset-password', () => {
  it('rejects a missing token and short password', async () => {
    const res = await request(app).post('/api/auth/reset-password').send({
      email: 'user@example.com',
      new_password: '123',
    });

    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('rejects an invalid or expired token', async () => {
    const res = await request(app).post('/api/auth/reset-password').send({
      email: 'definitely-not-registered@example.com',
      token: 'bogus-token',
      new_password: 'newpassword123',
    });

    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
  });
});
