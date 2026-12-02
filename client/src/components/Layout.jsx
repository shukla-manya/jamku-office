import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../authContext.jsx';
import Footer from './Footer.jsx';

export default function Layout() {
  const { user, logout } = useAuth();
  const admin = user?.role === 'admin';

  const linkCls = ({ isActive }) => (isActive ? 'active' : '');

  return (
    <div className="shell">
      <aside className="sidebar">
        <h1>Jamku Office</h1>
        <nav className="nav">
          <NavLink to="/" end className={linkCls}>
            Dashboard
          </NavLink>
          <NavLink to="/tasks" className={linkCls}>
            Tasks
          </NavLink>
          <NavLink to="/clients" className={linkCls}>
            Clients
          </NavLink>
          <NavLink to="/notifications" className={linkCls}>
            Notifications
          </NavLink>
          {admin && (
            <NavLink to="/services" className={linkCls}>
              Services
            </NavLink>
          )}
          {admin && (
            <NavLink to="/team" className={linkCls}>
              Team
            </NavLink>
          )}
          {admin && (
            <NavLink to="/reports" className={linkCls}>
              Reports
            </NavLink>
          )}
          <NavLink to="/support" className={linkCls}>
            Support
          </NavLink>
        </nav>
      </aside>
      <div className="main">
        <div className="topbar">
          <div>
            <span className="pill">{user?.role}</span>
            <span style={{ marginLeft: '0.75rem', fontWeight: 600 }}>{user?.name}</span>
            <span className="muted" style={{ marginLeft: '0.5rem' }}>
              {user?.mobile}
            </span>
          </div>
          <button type="button" className="btn btn-ghost" onClick={logout}>
            Log out
          </button>
        </div>
        <Outlet />
        <Footer />
      </div>
    </div>
  );
}
