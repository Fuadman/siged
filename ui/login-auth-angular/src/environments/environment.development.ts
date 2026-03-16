export const environment = {
  production: false,
  apiUrl: 'http://localhost:3001',
  authEndpoints: {
    login: '/api/v1/auth/login',
    oidcLogin: '/api/v1/auth/login',
    guestLogin: '/api/v1/auth/login/guest',
    logout: '/api/v1/auth/logout',
    validateSession: '/api/v1/auth/validate',
    sessionValidate: '/api/v1/session/validate',
    me: '/api/v1/auth/me',
  },
};
