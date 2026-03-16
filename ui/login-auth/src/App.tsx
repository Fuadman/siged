import React from 'react';
import { BrowserRouter as Router, Route, Switch, Redirect } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { useAuth } from './hooks/useAuth';
import LoginForm from './components/LoginForm';
import LoginSuccess from './components/LoginSuccess';
import ProtectedRoute from './components/ProtectedRoute';
import AuthCallback from './components/AuthCallback';

const HomeRoute: React.FC = () => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return <div>Loading...</div>;
  }

  return <Redirect to={isAuthenticated ? '/dashboard' : '/login'} />;
};

const LoginRoute: React.FC = () => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return <div>Loading...</div>;
  }

  if (isAuthenticated) {
    return <Redirect to="/dashboard" />;
  }

  return <LoginForm />;
};

const Dashboard: React.FC = () => {
  const { user, logout } = useAuth();

  const handleLogout = async () => {
    const authMethod = localStorage.getItem('authMethod');
    await logout();
    // OIDC logout redirects via window.location.href, no need to do anything
    // For JWT/Guest, manually redirect after logout completes
    if (authMethod === 'jwt' || authMethod === 'guest') {
      window.location.href = '/login';
    }
  };

  return (
    <div style={{ padding: '40px', maxWidth: '800px', margin: '0 auto' }}>
      <h2>Dashboard</h2>
      <div style={{ background: '#f5f5f5', padding: '20px', borderRadius: '8px', marginBottom: '20px' }}>
        <p><strong>Authenticated as:</strong> {user?.email || user?.name || user?.sub || 'user'}</p>
        <p><strong>User ID:</strong> {user?.sub}</p>
        {user?.email && <p><strong>Email:</strong> {user.email}</p>}
      </div>
      <button
        onClick={handleLogout}
        style={{
          padding: '12px 24px',
          background: '#e74c3c',
          color: 'white',
          border: 'none',
          borderRadius: '6px',
          cursor: 'pointer',
          fontSize: '16px',
          fontWeight: '600',
        }}
      >
        Logout
      </button>
    </div>
  );
};

const App = () => {
  return (
    <AuthProvider>
      <Router>
        <Switch>
          <Route path="/login" component={LoginRoute} />
          <Route path="/login-success" component={LoginSuccess} />
          <Route path="/callback" component={AuthCallback} />
          <ProtectedRoute path="/dashboard" component={Dashboard} />
          <Route path="/" exact component={HomeRoute} />
        </Switch>
      </Router>
    </AuthProvider>
  );
};

export default App;