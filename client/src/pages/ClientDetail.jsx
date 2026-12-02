import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api';

export default function ClientDetail() {
  const { id } = useParams();
  const [client, setClient] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [err, setErr] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const [{ data: c }, { data: t }] = await Promise.all([
          api.get(`/clients/${id}`),
          api.get('/tasks', { params: { clientId: id } }),
        ]);
        setClient(c.client);
        setTasks(t.tasks);
      } catch {
        setErr('Client not found or no access');
      }
    })();
  }, [id]);

  if (err && !client) return <div className="error">{err}</div>;
  if (!client) return <div className="muted">Loading…</div>;

  return (
    <div>
      <p>
        <Link to="/clients">← Clients</Link>
      </p>
      <h2 style={{ marginTop: 0 }}>{client.name}</h2>
      <p className="muted">
        Phone: {client.phone}
        {(client.tags || []).length > 0 && (
          <>
            {' '}
            · Tags: {(client.tags || []).join(', ')}
          </>
        )}
      </p>
      <p className="muted">{(client.services || []).map((s) => s.name).join(', ') || 'No services linked.'}</p>
      {client.notes && <div className="card">{client.notes}</div>}
      <h3 style={{ marginTop: '1.5rem' }}>Tasks for this client</h3>
      <div className="card" style={{ marginTop: '0.75rem' }}>
        <table>
          <thead>
            <tr>
              <th>Title</th>
              <th>Status</th>
              <th>Deadline</th>
            </tr>
          </thead>
          <tbody>
            {tasks.length ? (
              tasks.map((t) => (
                <tr key={t._id}>
                  <td>
                    <Link to={`/tasks/${t._id}`}>{t.title}</Link>
                  </td>
                  <td>
                    <span className="badge">{t.status}</span>
                    {t.priority && t.priority !== 'normal' && (
                      <span className="badge warn" style={{ marginLeft: 6 }}>
                        {t.priority}
                      </span>
                    )}
                  </td>
                  <td>{new Date(t.deadline).toLocaleString()}</td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={3} className="muted">
                  No tasks
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
