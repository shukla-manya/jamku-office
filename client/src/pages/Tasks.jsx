import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../authContext.jsx';
import { api } from '../api';

const statuses = ['', 'pending', 'in_progress', 'blocked', 'completed', 'cancelled'];

export default function Tasks() {
  const { user } = useAuth();
  const admin = user?.role === 'admin';
  const canCreate = admin || (user?.permissions || []).includes('edit_tasks');
  const [tasks, setTasks] = useState([]);
  const [clients, setClients] = useState([]);
  const [users, setUsers] = useState([]);
  const [services, setServices] = useState([]);
  const [filter, setFilter] = useState('');
  const [err, setErr] = useState('');
  const [form, setForm] = useState({
    title: '',
    clientId: '',
    serviceId: '',
    assignedTo: '',
    deadline: '',
    priority: 'normal',
  });

  useEffect(() => {
    if (!user) return;
    (async () => {
      try {
        const [{ data: c }, { data: sv }] = await Promise.all([
          api.get('/clients'),
          api.get('/services'),
        ]);
        setClients(c.clients);
        setServices(sv.services);
        if (admin) {
          const { data: u } = await api.get('/users');
          setUsers(u.users);
        }
      } catch {
        setErr('Could not load reference data');
      }
    })();
  }, [user, admin]);

  useEffect(() => {
    if (!user) return;
    const params = filter ? { status: filter } : {};
    api
      .get('/tasks', { params })
      .then(({ data }) => setTasks(data.tasks))
      .catch(() => setErr('Could not load tasks'));
  }, [filter, user]);

  const submit = async (e) => {
    e.preventDefault();
    setErr('');
    try {
      await api.post('/tasks', {
        title: form.title,
        clientId: form.clientId,
        serviceId: form.serviceId || undefined,
        assignedTo: admin ? form.assignedTo : user._id,
        deadline: new Date(form.deadline).toISOString(),
        priority: form.priority,
      });
      setForm({ title: '', clientId: '', serviceId: '', assignedTo: '', deadline: '', priority: 'normal' });
      const params = filter ? { status: filter } : {};
      const { data } = await api.get('/tasks', { params });
      setTasks(data.tasks);
    } catch (e2) {
      setErr(e2.response?.data?.message || 'Create failed');
    }
  };

  const badge = (t) => {
    if (new Date(t.deadline) < new Date() && t.status !== 'completed') return 'warn';
    if (t.status === 'completed') return 'ok';
    return '';
  };

  return (
    <div>
      <h2 style={{ marginTop: 0 }}>Tasks</h2>
      {err && <div className="error">{err}</div>}
      <div className="form-row" style={{ maxWidth: 220 }}>
        <label>Status filter</label>
        <select value={filter} onChange={(e) => setFilter(e.target.value)}>
          {statuses.map((s) => (
            <option key={s || 'all'} value={s}>
              {s || 'All'}
            </option>
          ))}
        </select>
      </div>
      {canCreate && (
        <div className="card" style={{ margin: '1rem 0' }}>
          <h3 style={{ marginTop: 0 }}>Create task</h3>
          <form onSubmit={submit}>
            <div className="form-row">
              <label>Title</label>
              <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
            </div>
            <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.75rem' }}>
              <div className="form-row">
                <label>Client</label>
                <select
                  value={form.clientId}
                  onChange={(e) => setForm({ ...form, clientId: e.target.value })}
                  required
                >
                  <option value="">Select…</option>
                  {clients.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-row">
                <label>Service template</label>
                <select
                  value={form.serviceId}
                  onChange={(e) => setForm({ ...form, serviceId: e.target.value })}
                >
                  <option value="">None (generic checklist)</option>
                  {services.map((s) => (
                    <option key={s._id} value={s._id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            {admin && (
              <div className="form-row">
                <label>Assign to</label>
                <select
                  value={form.assignedTo}
                  onChange={(e) => setForm({ ...form, assignedTo: e.target.value })}
                  required
                >
                  <option value="">Select…</option>
                  {users.map((u) => (
                    <option key={u._id} value={u._id}>
                      {u.name} ({u.mobile})
                    </option>
                  ))}
                </select>
              </div>
            )}
            {!admin && <p className="muted">Tasks you create are assigned to you.</p>}
            <div className="form-row" style={{ maxWidth: 220 }}>
              <label>Priority</label>
              <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
                <option value="low">Low</option>
                <option value="normal">Normal</option>
                <option value="high">High</option>
              </select>
            </div>
            <div className="form-row">
              <label>Deadline</label>
              <input
                type="datetime-local"
                value={form.deadline}
                onChange={(e) => setForm({ ...form, deadline: e.target.value })}
                required
              />
            </div>
            <button type="submit" className="btn btn-primary">
              Create
            </button>
          </form>
        </div>
      )}
      <div className="card">
        <table>
          <thead>
            <tr>
              <th>Title</th>
              <th>Client</th>
              <th>Assignee</th>
              <th>Priority</th>
              <th>Status</th>
              <th>Deadline</th>
            </tr>
          </thead>
          <tbody>
            {tasks.map((t) => (
              <tr key={t._id}>
                <td>
                  <Link to={`/tasks/${t._id}`}>{t.title}</Link>
                </td>
                <td>{t.clientId?.name}</td>
                <td>{t.assignedTo?.name}</td>
                <td>
                  <span className="badge">{t.priority || 'normal'}</span>
                </td>
                <td>
                  <span className={`badge ${badge(t)}`}>{t.status}</span>
                </td>
                <td>{new Date(t.deadline).toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
