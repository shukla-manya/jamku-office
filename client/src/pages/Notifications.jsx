import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';

export default function Notifications() {
  const [items, setItems] = useState([]);
  const [err, setErr] = useState('');

  const load = async () => {
    const { data } = await api.get('/notifications');
    setItems(data.notifications);
  };

  useEffect(() => {
    load().catch(() => setErr('Could not load notifications'));
  }, []);

  const markRead = async (id) => {
    await api.patch(`/notifications/${id}/read`);
    await load();
  };

  const markAll = async () => {
    await api.post('/notifications/read-all');
    await load();
  };

  return (
    <div>
      <h2 style={{ marginTop: 0 }}>Notifications</h2>
      {err && <div className="error">{err}</div>}
      <p className="muted">In-app alerts for assignments, recurring jobs, deadlines, and overdue work.</p>
      <button type="button" className="btn btn-ghost" style={{ marginBottom: '1rem' }} onClick={markAll}>
        Mark all read
      </button>
      <div className="card">
        <table>
          <thead>
            <tr>
              <th>When</th>
              <th>Title</th>
              <th>Message</th>
              <th>Task</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {items.map((n) => (
              <tr key={n._id} style={{ opacity: n.read ? 0.65 : 1 }}>
                <td>{new Date(n.createdAt).toLocaleString()}</td>
                <td>
                  <span className="badge">{n.type}</span> {n.title}
                </td>
                <td>{n.message}</td>
                <td>
                  {n.taskId ? (
                    <Link to={`/tasks/${n.taskId}`}>Open</Link>
                  ) : (
                    <span className="muted">—</span>
                  )}
                </td>
                <td>
                  {!n.read && (
                    <button type="button" className="btn btn-ghost" onClick={() => markRead(n._id)}>
                      Mark read
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {items.length === 0 && <p className="muted" style={{ padding: '1rem' }}>No notifications yet.</p>}
      </div>
    </div>
  );
}
