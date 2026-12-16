import {
  NavLink,
  Outlet,
  useNavigate,
} from "react-router-dom";

import { useAuth } from "../context/AuthContext";

export default function AppLayout() {
  const {
    user,
    logout,
    isAdmin,
  } = useAuth();

  const navigate = useNavigate();

  function handleLogout() {
    logout();

    navigate("/login", {
      replace: true,
    });
  }

  const links = [
    {
      label: "Overview",
      path: "/dashboard",
      show: true,
    },
    {
      label: "Daily Data Entry",
      path: "/data-entry",
      show: isAdmin,
    },
    {
      label: "Manage Vessels",
      path: "/vessels",
      show: isAdmin,
    },
    {
      label: "Manage Regions",
      path: "/regions",
      show: isAdmin,
    },
    {
      label: "Individual Performance",
      path: "/individual-performance",
      show: true,
    },
    {
      label: "Aggregated Performance",
      path: "/aggregated-performance",
      show: true,
    },
  ];

  return (
    <div className="app-shell">
      <header className="navbar">
        <div className="navbar-brand">
          <span className="brand-icon">MP</span>

          <div>
            <h2>Market Performance</h2>
            <span>Vessel Analytics Platform</span>
          </div>
        </div>

        <div className="user-section">
          <div className="user-details">
            <strong>{user?.username}</strong>

            <span>
              {user?.role === "ADMIN"
                ? "Administrator"
                : "Office User"}
            </span>
          </div>

          <button
            className="logout-button"
            onClick={handleLogout}
          >
            Logout
          </button>
        </div>
      </header>

      <div className="app-body">
        <aside className="sidebar">
          <p className="sidebar-heading">
            WORKSPACE
          </p>

          <nav>
            {links
              .filter((link) => link.show)
              .map((link) => (
                <NavLink
                  key={link.path}
                  to={link.path}
                  end={link.path === "/dashboard"}
                  className={({ isActive }) =>
                    isActive ? "nav-link active" : "nav-link"
                  }
                >
                  {link.label}
                </NavLink>
              ))}
          </nav>

          <div className="sidebar-footer">
            <span className="status-dot" />
            Connected to workspace
          </div>
        </aside>

        <main className="main-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}