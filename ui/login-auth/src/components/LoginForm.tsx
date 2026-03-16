import React, { useMemo, useState } from 'react';
import { useHistory } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { authService } from '../services/authService';
import '../styles/LoginForm.css';

type LoginMethod = 'jwt' | 'oidc' | 'guest';

const LoginForm: React.FC = () => {
    const history = useHistory();
    const { refreshSession } = useAuth();
    const [method, setMethod] = useState<LoginMethod | null>(null);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const errorParam = useMemo(() => {
        const params = new URLSearchParams(window.location.search);
        return params.get('error');
    }, []);

    const handleJwtSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            await authService.jwtLogin(email, password);
            await refreshSession();
            history.push('/login-success');
        } catch (err: any) {
            setError(err.response?.data?.message || 'Login failed. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    const handleOidcLogin = async () => {
        setLoading(true);
        await authService.oidcLogin();
    };

    const handleGuestLogin = async () => {
        setLoading(true);
        try {
            await authService.guestLogin();
            await refreshSession();
            history.push('/dashboard');
        } catch (err) {
            setError('Guest login failed');
            setLoading(false);
        }
    };

    if (method === null) {
        return (
            <div className="login-container">
                <div className="login-card">
                    <h1>Select Login Method</h1>
                    {errorParam && <p className="error">Login failed: {errorParam}</p>}
                    <div className="method-buttons">
                        <button
                            className="method-btn oidc-btn"
                            onClick={() => setMethod('oidc')}
                            disabled={loading}
                        >
                            🔐 Login with Identity Provider (OIDC)
                        </button>
                        <button
                            className="method-btn jwt-btn"
                            onClick={() => setMethod('jwt')}
                            disabled={loading}
                        >
                            ✉️ Login with Email & Password
                        </button>
                        <button
                            className="method-btn guest-btn"
                            onClick={handleGuestLogin}
                            disabled={loading}
                        >
                            👤 Continue as Guest (Demo)
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    if (method === 'oidc') {
        return (
            <div className="login-container">
                <div className="login-card">
                    <button
                        className="back-btn"
                        onClick={() => setMethod(null)}
                        disabled={loading}
                    >
                        ← Back
                    </button>
                    <h2>Login with Identity Provider</h2>
                    <p>You will be redirected to sign in with your credentials.</p>
                    <button
                        className="login-btn oidc-btn"
                        onClick={handleOidcLogin}
                        disabled={loading}
                    >
                        {loading ? 'Redirecting...' : 'Continue to Identity Provider'}
                    </button>
                </div>
            </div>
        );
    }

    if (method === 'jwt') {
        return (
            <div className="login-container">
                <div className="login-card">
                    <button
                        className="back-btn"
                        onClick={() => {
                            setMethod(null);
                            setError('');
                        }}
                        disabled={loading}
                    >
                        ← Back
                    </button>
                    <h2>Email & Password Login</h2>
                    <form onSubmit={handleJwtSubmit}>
                        <div className="form-group">
                            <label htmlFor="email">Email:</label>
                            <input
                                type="email"
                                id="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                required
                                disabled={loading}
                            />
                        </div>
                        <div className="form-group">
                            <label htmlFor="password">Password:</label>
                            <input
                                type="password"
                                id="password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                required
                                disabled={loading}
                            />
                        </div>
                        {error && <p className="error">{error}</p>}
                        <button type="submit" className="login-btn" disabled={loading}>
                            {loading ? 'Logging in...' : 'Login'}
                        </button>
                    </form>
                </div>
            </div>
        );
    }

    return null;
};

export default LoginForm;