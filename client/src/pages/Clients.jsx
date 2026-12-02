import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../authContext.jsx';
import { api } from '../api';

export default function Clients() {
  const { user } = useAuth();
  const canManage = user?.role === 'admin' || (user?.permissions || []).includes('manage_clients');
  const [clients, setClients] = useState([]);
  const [services, setServices] = useState([]);
  const [err, setErr] = useState('');
  const [form, setForm] = useState({ name: '', phone: '', tags: '', serviceIds: [] });
  const [search, setSearch] = useState('');

  const load = async () => {
    const params = {};
    if (search.trim()) params.search = search.trim();
    const [{ data: c }, { data: s }] = await Promise.all([
      api.get('/clients', { params }),
      api.get('/services'),
    ]);
    setClients(c.clients);
    setServices(s.services);
  };

  useEffect(() => {
    const delay = search.trim() ? 300 : 0;
    const t = setTimeout(() => {
      load().catch(() => setErr('Could not load clients'));
    }, delay);
    return () => clearTimeout(t);
  }, [search]);

  const submit = async (e) => {
    e.preventDefault();
    setErr('');
    try {
      await api.post('/clients', {
        name: form.name,
        phone: form.phone,
        tags: form.tags
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
        services: form.serviceIds,
      });
      setForm({ name: '', phone: '', tags: '', serviceIds: [] });
      await load();
    } catch (e2) {
      setErr(e2.response?.data?.message || 'Save failed');
    }
  };

  const toggleService = (id) => {
    setForm((f) => {
      const set = new Set(f.serviceIds);
      if (set.has(id)) set.delete(id);
      else set.add(id);
      return { ...f, serviceIds: [...set] };
    });
  };

  return (
    <div>
      <h2 style={{ marginTop: 0 }}>Clients</h2>
      {err && <div className="error">{err}</div>}
      {canManage && (
        <div className="card" style={{ marginBottom: '1.25rem' }}>
          <h3 style={{ marginTop: 0 }}>Add client</h3>
          <form onSubmit={submit}>
            <div className="grid" style={{ gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
              <div className="form-row">
                <label>Name</label>
                <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
              </div>
              <div className="form-row">
                <label>Phone</label>
                <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} required />
              </div>
            </div>
            <div className="form-row">
              <label>Tags (comma separated)</label>
              <input value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} />
            </div>
            <div className="form-row">
              <label>Services</label>
              <div className="muted" style={{ fontSize: '0.85rem', marginBottom: '0.35rem' }}>
                Select recurring / active offerings for this client.
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                {services.map((s) => (
                  <label key={s._id} className="badge" style={{ cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={form.serviceIds.includes(s._id)}
                      onChange={() => toggleService(s._id)}
                      style={{ width: 'auto', marginRight: 6 }}
                    />
                    {s.name}
                  </label>
                ))}
              </div>
            </div>
            <button type="submit" className="btn btn-primary">
              Save client
            </button>
          </form>
        </div>
      )}
      <div className="form-row" style={{ maxWidth: 320, marginBottom: '1rem' }}>
        <label>Search by name or phone</label>
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Type to filter…" />
      </div>
      <div className="card">
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Phone</th>
              <th>Tags</th>
              <th>Services</th>
            </tr>
          </thead>
          <tbody>
            {clients.map((c) => (
              <tr key={c._id}>
                <td>
                  <Link to={`/clients/${c._id}`}>{c.name}</Link>
                </td>
                <td>{c.phone}</td>
                <td>{(c.tags || []).join(', ')}</td>
                <td>{(c.services || []).map((s) => s.name).join(', ')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
