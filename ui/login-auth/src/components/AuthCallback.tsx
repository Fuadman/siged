import React, { useEffect } from 'react';
import { useHistory } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

const AuthCallback: React.FC = () => {
  const history = useHistory();
  const { refreshSession } = useAuth();

  useEffect(() => {
    const completeCallback = async () => {
      // Mark that we're using OIDC authentication
      localStorage.setItem('authMethod', 'oidc');
      await refreshSession();
      history.replace('/dashboard');
    };

    void completeCallback();
  }, [history, refreshSession]);

  return <div>Completing sign in...</div>;
};

export default AuthCallback;
