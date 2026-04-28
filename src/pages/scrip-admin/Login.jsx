import React, { useState } from 'react';
import { scripLoginByCode } from '../../api/scripAdmin.api';

export default function ScripLogin() {
  const [code, setCode] = useState('');
  const [error, setError] = useState('');

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const res = await scripLoginByCode(code);
      if (res.success && res.app && res.app.accepted) {
        // Store code in localStorage/session for account page
        localStorage.setItem('scrip_ref_code', code);
        window.location.href = '/scrip/account';
      } else {
        setError('Invalid or unaccepted reference code.');
      }
    } catch (err) {
      setError('Login failed.');
    }
  };

  return (
    <div className="scrip-login">
      <h2>SCRIP Applicant Login</h2>
      <form onSubmit={handleLogin}>
        <input
          type="text"
          placeholder="Enter your reference code"
          value={code}
          onChange={e => setCode(e.target.value)}
        />
        <button type="submit">Login</button>
      </form>
      {error && <div className="error">{error}</div>}
    </div>
  );
}
