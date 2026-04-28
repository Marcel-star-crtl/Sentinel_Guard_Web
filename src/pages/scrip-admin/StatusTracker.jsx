import React, { useState } from 'react';
import { getScripStatusByCode } from '../../api/scripAdmin.api';

export default function ScripStatusTracker() {
  const [code, setCode] = useState('');
  const [status, setStatus] = useState(null);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setStatus(null);
    try {
      const res = await getScripStatusByCode(code);
      setStatus(res);
    } catch (err) {
      setError('Invalid or unknown reference code.');
    }
  };

  return (
    <div className="scrip-status-tracker">
      <h2>Track SCRIP Application Status</h2>
      <form onSubmit={handleSubmit}>
        <input
          type="text"
          placeholder="Enter your reference code"
          value={code}
          onChange={e => setCode(e.target.value)}
        />
        <button type="submit">Track</button>
      </form>
      {error && <div className="error">{error}</div>}
      {status && (
        <div className="status-result">
          <strong>Status:</strong> {status.status}<br />
          <span>{status.message}</span>
        </div>
      )}
    </div>
  );
}
