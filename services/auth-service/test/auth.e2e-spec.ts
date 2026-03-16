import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppModule } from '@/app.module';

describe('Auth Service E2E', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          envFilePath: '.env.test',
          isGlobal: true,
        }),
        AppModule,
      ],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('/api/v1');
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  describe('Health Check (GET /health)', () => {
    it('should return health status', () => {
      return request(app.getHttpServer())
        .get('/api/v1/health')
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('status');
          expect(res.body).toHaveProperty('details');
        });
    });
  });

  describe('Authentication', () => {
    const testUser = {
      email: 'test@example.com',
      password: 'TestPassword123!',
      firstName: 'Test',
      lastName: 'User',
    };

    describe('POST /auth/register', () => {
      it('should register a new user', () => {
        return request(app.getHttpServer())
          .post('/api/v1/auth/register')
          .send(testUser)
          .expect(201)
          .expect((res) => {
            expect(res.body).toHaveProperty('message');
          });
      });

      it('should reject invalid email', () => {
        return request(app.getHttpServer())
          .post('/api/v1/auth/register')
          .send({
            ...testUser,
            email: 'invalid-email',
          })
          .expect(400);
      });
    });

    describe('POST /auth/login', () => {
      it('should login user and return tokens', () => {
        return request(app.getHttpServer())
          .post('/api/v1/auth/login')
          .send({
            email: testUser.email,
            password: testUser.password,
          })
          .expect(200)
          .expect((res) => {
            expect(res.body).toHaveProperty('accessToken');
            expect(res.body).toHaveProperty('refreshToken');
            expect(res.body).toHaveProperty('expiresIn');
            expect(res.body).toHaveProperty('tokenType');
          });
      });

      it('should reject invalid credentials', () => {
        return request(app.getHttpServer())
          .post('/api/v1/auth/login')
          .send({
            email: testUser.email,
            password: 'wrongpassword',
          })
          .expect(401);
      });
    });

    describe('POST /auth/refresh', () => {
      let refreshToken: string;

      beforeAll(async () => {
        const loginRes = await request(app.getHttpServer())
          .post('/api/v1/auth/login')
          .send({
            email: testUser.email,
            password: testUser.password,
          });

        refreshToken = loginRes.body.refreshToken;
      });

      it('should refresh access token', () => {
        return request(app.getHttpServer())
          .post('/api/v1/auth/refresh')
          .send({ refreshToken })
          .expect(200)
          .expect((res) => {
            expect(res.body).toHaveProperty('accessToken');
            expect(res.body).toHaveProperty('refreshToken');
          });
      });
    });
  });

  describe('MFA', () => {
    const testUser = {
      email: 'mfa@example.com',
      password: 'TestPassword123!',
      firstName: 'MFA',
      lastName: 'User',
    };

    let accessToken: string;

    beforeAll(async () => {
      await request(app.getHttpServer())
        .post('/api/v1/auth/register')
        .send(testUser);

      const loginRes = await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({
          email: testUser.email,
          password: testUser.password,
        });

      accessToken = loginRes.body.accessToken;
    });

    describe('POST /auth/mfa/setup', () => {
      it('should setup MFA', () => {
        return request(app.getHttpServer())
          .post('/api/v1/auth/mfa/setup')
          .set('Authorization', `Bearer ${accessToken}`)
          .send({ deviceName: 'Test Device' })
          .expect(201)
          .expect((res) => {
            expect(res.body).toHaveProperty('secret');
            expect(res.body).toHaveProperty('qrCode');
            expect(res.body).toHaveProperty('backupCodes');
          });
      });
    });
  });

  describe('Sessions', () => {
    const testUser = {
      email: 'session@example.com',
      password: 'TestPassword123!',
      firstName: 'Session',
      lastName: 'User',
    };

    let accessToken: string;

    beforeAll(async () => {
      await request(app.getHttpServer())
        .post('/api/v1/auth/register')
        .send(testUser);

      const loginRes = await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({
          email: testUser.email,
          password: testUser.password,
        });

      accessToken = loginRes.body.accessToken;
    });

    describe('GET /auth/sessions', () => {
      it('should get user sessions', () => {
        return request(app.getHttpServer())
          .get('/api/v1/auth/sessions')
          .set('Authorization', `Bearer ${accessToken}`)
          .expect(200)
          .expect((res) => {
            expect(Array.isArray(res.body)).toBeTruthy();
          });
      });
    });

    describe('POST /auth/logout', () => {
      it('should logout user', () => {
        return request(app.getHttpServer())
          .post('/api/v1/auth/logout')
          .set('Authorization', `Bearer ${accessToken}`)
          .expect(200)
          .expect((res) => {
            expect(res.body).toHaveProperty('message');
          });
      });
    });
  });
});
