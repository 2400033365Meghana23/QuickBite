
import { useState } from 'react';
import { Link } from 'react-router-dom';
import PasswordField from './PasswordField';

function Register({ handleRegister, authMessage, setAuthMessage }) {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [accountType, setAccountType] = useState('customer');
  const [restaurantName, setRestaurantName] = useState('');
  const [restaurantAddress, setRestaurantAddress] = useState('');
  const [restaurantContact, setRestaurantContact] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function submitForm(event) {
    event.preventDefault();
    if (isSubmitting) return;
    setAuthMessage('');

    if (!fullName.trim() || !email.trim() || !password.trim()) {
      setAuthMessage('Please fill in all required fields.');
      return;
    }

    if (password.length < 8) {
      setAuthMessage('Password must contain at least 8 characters.');
      return;
    }

    if (password !== confirmPassword) {
      setAuthMessage('Passwords do not match.');
      return;
    }

    if (accountType === 'owner' && (!restaurantName.trim() || !restaurantAddress.trim())) {
      setAuthMessage('Restaurant name and address are required for an owner application.');
      return;
    }

    setIsSubmitting(true);
    try {
      await handleRegister({
        full_name: fullName.trim(),
        email: email.trim().toLowerCase(),
        password,
        account_type: accountType,
        ...(accountType === 'owner' && {
          restaurant: {
            name: restaurantName.trim(),
            address: restaurantAddress.trim(),
            contact_number: restaurantContact.trim(),
          },
        }),
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="auth-box">
      <div className="auth-logo">🍔</div>

      <h2>Create Your Account</h2>

      <p className="auth-subtitle">
        Register to discover delicious food.
      </p>

      <form onSubmit={submitForm} className="auth-form">
        <div className="auth-field">
          <label htmlFor="account-type">Account Type</label>
          <select
            id="account-type"
            value={accountType}
            onChange={(event) => {
              setAccountType(event.target.value);
              setAuthMessage('');
            }}
            disabled={isSubmitting}
          >
            <option value="customer">Customer</option>
            <option value="owner">Restaurant owner</option>
          </select>
        </div>

        {accountType === 'owner' && (
          <>
            <div className="auth-field">
              <label htmlFor="restaurant-name">Restaurant Name</label>
              <input
                id="restaurant-name"
                type="text"
                value={restaurantName}
                onChange={(event) => {
                  setRestaurantName(event.target.value);
                  setAuthMessage('');
                }}
                maxLength={150}
                required
                disabled={isSubmitting}
              />
            </div>
            <div className="auth-field">
              <label htmlFor="restaurant-address">Restaurant Address</label>
              <input
                id="restaurant-address"
                type="text"
                value={restaurantAddress}
                onChange={(event) => {
                  setRestaurantAddress(event.target.value);
                  setAuthMessage('');
                }}
                maxLength={255}
                required
                disabled={isSubmitting}
              />
            </div>
            <div className="auth-field">
              <label htmlFor="restaurant-contact">Contact Number</label>
              <input
                id="restaurant-contact"
                type="tel"
                value={restaurantContact}
                onChange={(event) => setRestaurantContact(event.target.value)}
                maxLength={20}
                disabled={isSubmitting}
              />
            </div>
            <p className="auth-demo-note">
              Your restaurant stays hidden until an administrator approves it.
            </p>
          </>
        )}

        <div className="auth-field">
          <label htmlFor="register-full-name">Full Name</label>

          <input
            id="register-full-name"
            type="text"
            placeholder="Enter your full name"
            value={fullName}
            onChange={(event) => {
              setFullName(event.target.value);
              setAuthMessage('');
            }}
            required
            disabled={isSubmitting}
          />
        </div>

        <div className="auth-field">
          <label htmlFor="register-email">Email Address</label>

          <input
            id="register-email"
            type="email"
            placeholder="Enter your email"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              setAuthMessage('');
            }}
            autoComplete="email"
            required
            disabled={isSubmitting}
          />
        </div>

        <div className="auth-field">
          <PasswordField
            id="register-password"
            label="Password"
            value={password}
            onChange={(event) => {
              setPassword(event.target.value);
              setAuthMessage('');
            }}
            placeholder="Minimum 8 characters"
            autoComplete="new-password"
            minLength={8}
            disabled={isSubmitting}
          />
        </div>

        <div className="auth-field">
          <PasswordField
            id="register-confirm-password"
            label="Confirm Password"
            value={confirmPassword}
            onChange={(event) => {
              setConfirmPassword(event.target.value);
              setAuthMessage('');
            }}
            placeholder="Re-enter your password"
            autoComplete="new-password"
            disabled={isSubmitting}
          />
        </div>

        {authMessage && (
          <p className="auth-error" role="alert">{authMessage}</p>
        )}

        <button type="submit" className="auth-submit" disabled={isSubmitting}>
          {isSubmitting ? 'Creating Account…' : 'Create Account'}
        </button>
      </form>

      <p className="auth-switch">
        Already have an account?{' '}
        <Link to="/login">Login</Link>
      </p>

      <p className="auth-demo-note">
        Your account is securely managed by the QuickBite backend.
      </p>
    </section>
  );
}

export default Register;
