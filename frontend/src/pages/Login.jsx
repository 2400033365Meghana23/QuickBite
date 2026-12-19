
import { useState } from 'react';
import { Link } from 'react-router-dom';
import PasswordField from './PasswordField';

function Login({ handleLogin, authMessage, setAuthMessage }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function submitForm(event) {
    event.preventDefault();
    if (isSubmitting) return;
    setAuthMessage('');

    if (!email.trim() || !password.trim()) {
      setAuthMessage('Please fill in all required fields.');
      return;
    }

    setIsSubmitting(true);
    try {
      await handleLogin({
        email: email.trim().toLowerCase(),
        password,
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="auth-box">
      <div className="auth-logo">🍔</div>

      <h2>Welcome Back!</h2>

      <p className="auth-subtitle">
        Login to continue with QuickBite.
      </p>

      <form onSubmit={submitForm} className="auth-form">
        <div className="auth-field">
          <label htmlFor="login-email">Email Address</label>

          <input
            id="login-email"
            type="email"
            placeholder="Enter your email"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              setAuthMessage('');
            }}
            autoComplete="username"
            required
            disabled={isSubmitting}
          />
        </div>

        <div className="auth-field">
          <PasswordField
            id="login-password"
            label="Password"
            value={password}
            onChange={(event) => {
              setPassword(event.target.value);
              setAuthMessage('');
            }}
            placeholder="Enter your password"
            autoComplete="current-password"
            disabled={isSubmitting}
          />
        </div>

        {authMessage && (
          <p className="auth-error" role="alert">{authMessage}</p>
        )}

        <button type="submit" className="auth-submit" disabled={isSubmitting}>
          {isSubmitting ? 'Signing in…' : 'Login'}
        </button>
      </form>

      <p className="auth-switch">
        Don't have an account?{' '}
        <Link to="/register">Register</Link>
      </p>

      <p className="auth-demo-note">
        Your account is securely managed by the QuickBite backend.
      </p>
    </section>
  );
}

export default Login;
