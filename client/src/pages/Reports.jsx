import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../authContext.jsx';
import { api } from '../api';

export default function Reports() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [err, setErr] = useState('');

  if (user?.role !== 'admin') {
    return <Navigate to="/" replace />;
  }

  useEffect(() => {
    api
      .get('/reports/summary')
      .then(({ data: d }) => setData(d))
      .catch(() => setErr('Could not load reports'));
  }, []);

  if (err) return <div className="error">{err}</div>;
  if (!data) return <div className="muted">Loading…</div>;

  return (
    <div>
      <h2 style={{ marginTop: 0 }}>Reports</h2>
      <p className="muted">Firm-wide task and client snapshot.</p>
      <div className="grid cards-4" style={{ marginTop: '1rem' }}>
        <div className="card">
          <h3>Clients</h3>
          <div className="stat">{data.clientCount}</div>
        </div>
        <div className="card">
          <h3>Pending tasks</h3>
          <div className="stat">{data.tasks.pending}</div>
        </div>
        <div className="card">
          <h3>In progress</h3>
          <div className="stat">{data.tasks.inProgress}</div>
        </div>
        <div className="card">
          <h3>Blocked</h3>
          <div className="stat">{data.tasks.blocked}</div>
        </div>
        <div className="card">
          <h3>Completed</h3>
          <div className="stat">{data.tasks.completed}</div>
        </div>
        <div className="card">
          <h3>Overdue</h3>
          <div className="stat" style={{ color: data.tasks.overdue ? '#fecaca' : undefined }}>
            {data.tasks.overdue}
          </div>
        </div>
        <div className="card">
          <h3>Due today</h3>
          <div className="stat">{data.tasks.dueToday}</div>
        </div>
      </div>
      <h3 style={{ marginTop: '2rem' }}>Open tasks by client</h3>
      <div className="card" style={{ marginTop: '0.75rem' }}>
        <table>
          <thead>
            <tr>
              <th>Client</th>
              <th>Open tasks</th>
            </tr>
          </thead>
          <tbody>
            {(data.openTasksByClient || []).map((row) => (
              <tr key={row._id}>
                <td>{row.name}</td>
                <td>{row.count}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
