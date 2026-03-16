import React, { useEffect, useState } from 'react';
import { useHistory } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

const LoginSuccess: React.FC = () => {
  const history = useHistory();
  const { user } = useAuth();
  const [countdown, setCountdown] = useState(3);

  useEffect(() => {
    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          history.push('/dashboard');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [history]);

  const handleContinue = () => {
    history.push('/dashboard');
  };

  return (
    <div style={{ padding: '40px', maxWidth: '500px', margin: '0 auto', minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ textAlign: 'center', background: '#f0f9ff', border: '2px solid #10b981', borderRadius: '12px', padding: '40px' }}>
        <div style={{ fontSize: '64px', marginBottom: '20px' }}>✅</div>
        <h1 style={{ color: '#10b981', marginBottom: '10px', fontSize: '32px' }}>Login Successful!</h1>
        <p style={{ color: '#666', fontSize: '16px', marginBottom: '20px' }}>
          Welcome back, <strong>{user?.email || user?.name || 'User'}</strong>
        </p>
        <div style={{ background: '#f3f4f6', padding: '16px', borderRadius: '8px', marginBottom: '30px', textAlign: 'left' }}>
          <p style={{ margin: '8px 0', color: '#333' }}>
            <strong>Email:</strong> {user?.email || 'N/A'}
          </p>
          <p style={{ margin: '8px 0', color: '#333' }}>
            <strong>User ID:</strong> {user?.sub}
          </p>
        </div>
        <p style={{ color: '#999', fontSize: '14px', marginBottom: '20px' }}>
          Redirecting to dashboard in <strong>{countdown}</strong> seconds...
        </p>
        <button
          onClick={handleContinue}
          style={{
            padding: '12px 32px',
            background: '#10b981',
            color: 'white',
            border: 'none',
            borderRadius: '6px',
            cursor: 'pointer',
            fontSize: '16px',
            fontWeight: '600',
          }}
        >
          Continue to Dashboard
        </button>
      </div>
    </div>
  );
};

export default LoginSuccess;
