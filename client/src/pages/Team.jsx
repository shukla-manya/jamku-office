import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../authContext.jsx';
import { api } from '../api';

const DEFAULT_PERMS = ['view_clients', 'edit_tasks'];

export default function Team() {
  const { user } = useAuth();
  const [users, setUsers] = useState([]);
  const [err, setErr] = useState('');
  const [form, setForm] = useState({
    name: '',
    mobile: '',
    password: '',
    role: 'employee',
  });

  if (user?.role !== 'admin') {
    return <Navigate to="/" replace />;
  }

  const load = async () => {
    const { data } = await api.get('/users');
    setUsers(data.users);
  };

  useEffect(() => {
    load().catch(() => setErr('Could not load team'));
  }, []);

  const create = async (e) => {
    e.preventDefault();
    setErr('');
    try {
      await api.post('/users', {
        ...form,
        permissions: form.role === 'admin' ? ['view_clients', 'manage_clients', 'edit_tasks'] : DEFAULT_PERMS,
      });
      setForm({ name: '', mobile: '', password: '', role: 'employee' });
      await load();
    } catch (e2) {
      setErr(e2.response?.data?.message || 'Could not create user');
    }
  };

  const toggleActive = async (u) => {
    await api.patch(`/users/${u._id}`, { isActive: !u.isActive });
    await load();
  };

  return (
    <div>
      <h2 style={{ marginTop: 0 }}>Team</h2>
      {err && <div className="error">{err}</div>}
      <div className="card" style={{ marginBottom: '1rem' }}>
        <h3 style={{ marginTop: 0 }}>Add member</h3>
        <form onSubmit={create}>
          <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.75rem' }}>
            <div className="form-row">
              <label>Name</label>
              <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            </div>
            <div className="form-row">
              <label>Mobile</label>
              <input value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} required />
            </div>
            <div className="form-row">
              <label>Password</label>
              <input
                type="password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                required
                minLength={6}
              />
            </div>
            <div className="form-row">
              <label>Role</label>
              <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
                <option value="employee">Employee</option>
                <option value="admin">Admin</option>
              </select>
            </div>
          </div>
          <button type="submit" className="btn btn-primary" style={{ marginTop: '0.5rem' }}>
            Create user
          </button>
        </form>
      </div>
      <div className="card">
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Mobile</th>
              <th>Role</th>
              <th>Permissions</th>
              <th>Active</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u._id}>
                <td>{u.name}</td>
                <td>{u.mobile}</td>
                <td>{u.role}</td>
                <td>{(u.permissions || []).join(', ')}</td>
                <td>{u.isActive ? 'Yes' : 'No'}</td>
                <td>
                  <button type="button" className="btn btn-ghost" onClick={() => toggleActive(u)}>
                    Toggle active
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
