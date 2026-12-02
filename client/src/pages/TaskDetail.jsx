import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { api } from '../api';

export default function TaskDetail() {
  const { id } = useParams();
  const [task, setTask] = useState(null);
  const [docs, setDocs] = useState([]);
  const [err, setErr] = useState('');
  const [status, setStatus] = useState('pending');
  const [priority, setPriority] = useState('normal');
  const [blockedReason, setBlockedReason] = useState('');
  const [uploading, setUploading] = useState(false);

  const load = async () => {
    const { data } = await api.get(`/tasks/${id}`);
    setTask(data.task);
    setStatus(data.task.status);
    setPriority(data.task.priority || 'normal');
    setBlockedReason(data.task.blockedReason || '');
    const { data: d } = await api.get('/documents', { params: { taskId: id } });
    setDocs(d.documents);
  };

  useEffect(() => {
    (async () => {
      try {
        await load();
      } catch {
        setErr('Task not found or forbidden');
      }
    })();
  }, [id]);

  const saveChecklist = async (checklist) => {
    setErr('');
    await api.patch(`/tasks/${id}`, { checklist });
    await load();
  };

  const toggleStep = async (idx) => {
    const checklist = task.checklist.map((c, i) =>
      i === idx
        ? { ...c, done: !c.done, completedAt: !c.done ? new Date().toISOString() : undefined }
        : c
    );
    await saveChecklist(checklist);
  };

  const saveTaskMeta = async () => {
    setErr('');
    await api.patch(`/tasks/${id}`, {
      status,
      priority,
      blockedReason: status === 'blocked' ? blockedReason : '',
    });
    await load();
  };

  const onUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setErr('');
    try {
      const body = new FormData();
      body.append('file', file);
      body.append('taskId', id);
      if (task.clientId?._id) body.append('clientId', task.clientId._id);
      await api.post('/documents', body, { headers: { 'Content-Type': 'multipart/form-data' } });
      await load();
    } catch {
      setErr('Upload failed');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const downloadDoc = async (doc) => {
    const res = await api.get(`/documents/${doc._id}/download`, { responseType: 'blob' });
    const url = window.URL.createObjectURL(res.data);
    const a = document.createElement('a');
    a.href = url;
    a.download = doc.originalName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);
  };

  if (err && !task) return <div className="error">{err}</div>;
  if (!task) return <div className="muted">Loading…</div>;

  return (
    <div>
      <h2 style={{ marginTop: 0 }}>{task.title}</h2>
      {err && <div className="error">{err}</div>}
      <p className="muted">
        Client: {task.clientId?.name} · Deadline: {new Date(task.deadline).toLocaleString()} · Source:{' '}
        {task.source} · Priority: <span className="badge">{task.priority || 'normal'}</span>
      </p>
      <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1rem' }}>
        <div className="card">
          <h3 style={{ marginTop: 0 }}>Checklist</h3>
          <ul style={{ paddingLeft: '1.1rem', margin: 0 }}>
            {task.checklist.map((c, idx) => (
              <li key={idx} style={{ marginBottom: '0.5rem' }}>
                <label style={{ cursor: 'pointer', color: 'var(--text)' }}>
                  <input
                    type="checkbox"
                    checked={!!c.done}
                    onChange={() => toggleStep(idx)}
                    style={{ width: 'auto', marginRight: 8 }}
                  />
                  {c.stepName}
                  {c.isMandatory && <span className="muted"> (required)</span>}
                </label>
              </li>
            ))}
          </ul>
        </div>
        <div className="card">
          <h3 style={{ marginTop: 0 }}>Status & priority</h3>
          <div className="form-row">
            <label>Status</label>
            <select value={status} onChange={(e) => setStatus(e.target.value)}>
              {['pending', 'in_progress', 'blocked', 'completed', 'cancelled'].map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          {status === 'blocked' && (
            <div className="form-row">
              <label>Blocked reason</label>
              <textarea
                rows={3}
                value={blockedReason}
                onChange={(e) => setBlockedReason(e.target.value)}
                placeholder="e.g. Waiting on client documents"
              />
            </div>
          )}
          <div className="form-row">
            <label>Priority</label>
            <select value={priority} onChange={(e) => setPriority(e.target.value)}>
              <option value="low">Low</option>
              <option value="normal">Normal</option>
              <option value="high">High</option>
            </select>
          </div>
          <button type="button" className="btn btn-primary" onClick={saveTaskMeta}>
            Save status & priority
          </button>
          <h4 style={{ marginTop: '1.25rem' }}>Documents</h4>
          <input type="file" onChange={onUpload} disabled={uploading} />
          <ul style={{ marginTop: '0.75rem', paddingLeft: '1.1rem' }}>
            {docs.map((d) => (
              <li key={d._id}>
                <button type="button" className="btn btn-ghost" style={{ padding: '0.2rem 0.5rem' }} onClick={() => downloadDoc(d)}>
                  {d.originalName}
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
