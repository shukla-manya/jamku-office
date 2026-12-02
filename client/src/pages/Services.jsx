import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../authContext.jsx';
import { api } from '../api';

export default function Services() {
  const { user } = useAuth();
  const [services, setServices] = useState([]);
  const [err, setErr] = useState('');
  const [name, setName] = useState('');
  const [recurringMonthly, setRecurringMonthly] = useState(false);
  const [recurringYearly, setRecurringYearly] = useState(false);
  const [steps, setSteps] = useState('Collect inputs\nReview\nFile');

  if (user?.role !== 'admin') {
    return <Navigate to="/" replace />;
  }

  const load = async () => {
    const { data } = await api.get('/services');
    setServices(data.services);
  };

  useEffect(() => {
    load().catch(() => setErr('Could not load services'));
  }, []);

  const save = async (e) => {
    e.preventDefault();
    setErr('');
    const checklist = steps
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((stepName, i) => ({ stepName, isMandatory: true, order: i + 1 }));
    try {
      await api.post('/services', {
        name,
        recurringMonthly,
        recurringYearly,
        checklist,
      });
      setName('');
      setRecurringMonthly(false);
      setRecurringYearly(false);
      setSteps('Collect inputs\nReview\nFile');
      await load();
    } catch {
      setErr('Could not save service');
    }
  };

  const remove = async (id) => {
    if (!confirm('Delete this service?')) return;
    await api.delete(`/services/${id}`);
    await load();
  };

  return (
    <div>
      <h2 style={{ marginTop: 0 }}>Services & templates</h2>
      {err && <div className="error">{err}</div>}
      <div className="card" style={{ marginBottom: '1rem' }}>
        <h3 style={{ marginTop: 0 }}>New service</h3>
        <form onSubmit={save}>
          <div className="form-row">
            <label>Name</label>
            <input value={name} onChange={(e) => setName(e.target.value)} required />
          </div>
          <div className="form-row">
            <label>Checklist steps (one per line)</label>
            <textarea rows={5} value={steps} onChange={(e) => setSteps(e.target.value)} />
          </div>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: '0.5rem' }}>
            <input
              type="checkbox"
              checked={recurringMonthly}
              onChange={(e) => setRecurringMonthly(e.target.checked)}
            />
            Monthly compliance cron (1st of month)
          </label>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: '1rem' }}>
            <input
              type="checkbox"
              checked={recurringYearly}
              onChange={(e) => setRecurringYearly(e.target.checked)}
            />
            Yearly compliance cron (January 1)
          </label>
          <button type="submit" className="btn btn-primary">
            Save service
          </button>
        </form>
      </div>
      <div className="card">
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Monthly</th>
              <th>Yearly</th>
              <th>Steps</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {services.map((s) => (
              <tr key={s._id}>
                <td>{s.name}</td>
                <td>{s.recurringMonthly ? 'Yes' : 'No'}</td>
                <td>{s.recurringYearly ? 'Yes' : 'No'}</td>
                <td>{(s.checklist || []).map((c) => c.stepName).join(' → ')}</td>
                <td>
                  <button type="button" className="btn btn-danger" onClick={() => remove(s._id)}>
                    Delete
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
