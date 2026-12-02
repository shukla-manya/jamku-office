import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [err, setErr] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const { data: d } = await api.get('/dashboard/stats');
        setData(d);
      } catch {
        setErr('Could not load dashboard');
      }
    })();
  }, []);

  if (err) return <div className="error">{err}</div>;
  if (!data) return <div className="muted">Loading dashboard…</div>;

  const c = data.counts;

  return (
    <div>
      <h2 style={{ marginTop: 0 }}>Overview</h2>
      <p className="muted">What needs attention: open work, deadlines, throughput, and alerts.</p>
      <div className="grid cards-4" style={{ marginTop: '1.25rem' }}>
        <div className="card">
          <h3>Pending</h3>
          <div className="stat">{c.pending}</div>
        </div>
        <div className="card">
          <h3>In progress</h3>
          <div className="stat">{c.inProgress}</div>
        </div>
        <div className="card">
          <h3>Blocked</h3>
          <div className="stat">{c.blocked}</div>
        </div>
        <div className="card">
          <h3>Completed (7d)</h3>
          <div className="stat" style={{ color: '#86efac' }}>
            {c.completedThisWeek}
          </div>
        </div>
        <div className="card">
          <h3>Overdue</h3>
          <div className="stat" style={{ color: c.overdue ? '#fecaca' : undefined }}>
            {c.overdue}
          </div>
        </div>
        <div className="card">
          <h3>Due today</h3>
          <div className="stat">{c.dueToday}</div>
        </div>
        <div className="card">
          <h3>Due in 7 days</h3>
          <div className="stat">{c.dueWeek}</div>
        </div>
        <div className="card">
          <h3>Unread alerts</h3>
          <div className="stat">{c.unreadNotifications}</div>
        </div>
      </div>
      <p style={{ marginTop: '1.5rem' }}>
        <Link to="/notifications">Open notifications →</Link>
      </p>
      <h3 style={{ marginTop: '2rem' }}>Upcoming tasks</h3>
      <div className="card" style={{ marginTop: '0.75rem' }}>
        <table>
          <thead>
            <tr>
              <th>Title</th>
              <th>Client</th>
              <th>Deadline</th>
            </tr>
          </thead>
          <tbody>
            {data.upcomingTasks?.length ? (
              data.upcomingTasks.map((t) => (
                <tr key={t._id}>
                  <td>
                    <Link to={`/tasks/${t._id}`}>{t.title}</Link>
                  </td>
                  <td>{t.clientId?.name}</td>
                  <td>{new Date(t.deadline).toLocaleString()}</td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={3} className="muted">
                  No upcoming tasks
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
