import React, { useEffect, useState } from 'react';
import { getScripStatusByCode } from '../../api/scripAdmin.api';

export default function ScripAccount() {
  const [status, setStatus] = useState(null);
  const [error, setError] = useState('');
  const code = localStorage.getItem('scrip_ref_code');

  useEffect(() => {
    if (!code) {
      setError('No reference code found. Please log in.');
      return;
    }
    getScripStatusByCode(code)
      .then(setStatus)
      .catch(() => setError('Failed to fetch application status.'));
  }, [code]);

  if (error) return <div className="scrip-account-error">{error}</div>;

  return (
    <div className="scrip-account">
      <h2>Welcome to your SCRIP Account</h2>
      {status ? (
        <>
          <p><strong>Status:</strong> {status.status}</p>
          <p>{status.message}</p>
          {/* Add more account/profile info here as needed */}
        </>
      ) : (
        <p>Loading your application status…</p>
      )}
    </div>
  );
}
