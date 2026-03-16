import axios from 'axios';
import { SessionValidationResponse, TokenResponse, AuthMethod, User } from '../types/auth';

const AUTH_BASE_URL =
    process.env.REACT_APP_AUTH_API_BASE || 'http://localhost:3001/api/v1/auth';

// JWT/Email-Password Login
export const jwtLogin = async (email: string, password: string): Promise<TokenResponse> => {
    const response = await axios.post(`${AUTH_BASE_URL}/login`, {
        email,
        password,
    });

    const data = response.data;
    localStorage.setItem('accessToken', data.accessToken);
    localStorage.setItem('refreshToken', data.refreshToken);
    localStorage.setItem('authMethod', 'jwt');

    return data;
};

// OIDC/Identity Provider Login
export const oidcLogin = async (): Promise<void> => {
    const frontendUri = encodeURIComponent(window.location.origin);
    window.location.href = `${AUTH_BASE_URL}/login?frontend_uri=${frontendUri}`;
};

// Guest/Demo Login
export const guestLogin = async (): Promise<User> => {
    const guestUser: User = {
        sub: 'guest-' + Date.now(),
        email: 'guest@demo.local',
        name: 'Guest User',
    };

    localStorage.setItem('guestUser', JSON.stringify(guestUser));
    localStorage.setItem('authMethod', 'guest');

    return guestUser;
};

export const logout = async (): Promise<void> => {
    const authMethod = localStorage.getItem('authMethod');

    if (authMethod === 'jwt') {
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
        localStorage.removeItem('authMethod');
    } else if (authMethod === 'guest') {
        localStorage.removeItem('guestUser');
        localStorage.removeItem('authMethod');
    } else if (authMethod === 'oidc') {
        // OIDC logout - clean up localStorage and redirect to backend logout
        localStorage.removeItem('authMethod');
        const frontendUri = encodeURIComponent(window.location.origin);
        window.location.href = `${AUTH_BASE_URL}/logout?frontend_uri=${frontendUri}`;
        return;
    } else {
        // Fallback: if no authMethod is set, try OIDC logout (session-based)
        const frontendUri = encodeURIComponent(window.location.origin);
        window.location.href = `${AUTH_BASE_URL}/logout?frontend_uri=${frontendUri}`;
        return;
    }
};

export const getCurrentUser = async (): Promise<SessionValidationResponse> => {
    const authMethod = localStorage.getItem('authMethod');

    // Guest user
    if (authMethod === 'guest') {
        const guestUserStr = localStorage.getItem('guestUser');
        if (guestUserStr) {
            return { user: JSON.parse(guestUserStr) as User };
        }
        return { user: null };
    }

    // JWT user
    if (authMethod === 'jwt') {
        const token = localStorage.getItem('accessToken');
        if (token) {
            try {
                const response = await axios.get(`${AUTH_BASE_URL}/validate`, {
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                });
                // Handle both response formats: direct user or wrapped in object
                if (response.data.isAuthenticated === false) {
                    return { user: null };
                }
                const userData = response.data.user || response.data;
                return { user: userData as User };
            } catch (error) {
                localStorage.removeItem('accessToken');
                localStorage.removeItem('refreshToken');
                localStorage.removeItem('authMethod');
                return { user: null };
            }
        }
        return { user: null };
    }

    // OIDC user (session-based) or unknown authMethod
    try {
        const response = await axios.get(`${AUTH_BASE_URL}/me`, {
            withCredentials: true,
        });
        if (response.data) {
            // If we got a user but authMethod wasn't set, set it now
            if (!authMethod) {
                localStorage.setItem('authMethod', 'oidc');
            }
            return { user: response.data };
        }
        return { user: null };
    } catch (error) {
        return { user: null };
    }
};

export const authService = {
    jwtLogin,
    oidcLogin,
    guestLogin,
    logout,
    getCurrentUser,
};