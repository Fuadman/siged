"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
const testing_1 = require("@nestjs/testing");
const request = __importStar(require("supertest"));
const config_1 = require("@nestjs/config");
const app_module_1 = require("../src/app.module");
describe('Auth Service E2E', () => {
    let app;
    beforeAll(async () => {
        const moduleFixture = await testing_1.Test.createTestingModule({
            imports: [
                config_1.ConfigModule.forRoot({
                    envFilePath: '.env.test',
                    isGlobal: true,
                }),
                app_module_1.AppModule,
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
            let refreshToken;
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
        let accessToken;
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
        let accessToken;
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
//# sourceMappingURL=auth.e2e-spec.js.map