import { useMemo, useState } from "react";
import {
  Link,
  NavLink,
  useLocation,
  useNavigate,
} from "react-router-dom";
import {
  clearSession,
  getStoredUser,
  getUserName,
  getUserStatus,
} from "../utils/session";

import "../styles/layout.css";

const navItems = [
  { path: "/dashboard", label: "Dashboard", icon: "🏠" },
  { path: "/sports", label: "Sports", icon: "🏀" },
  { path: "/tournaments", label: "Tournaments", icon: "🏆" },
  { path: "/matches", label: "Matches", icon: "⚽" },
  { path: "/profile", label: "Profile", icon: "👤" },
];

const pageTitles = {
  "/dashboard": "Overview",
  "/sports": "Sports Events",
  "/tournaments": "Tournaments",
  "/matches": "Match Fixtures",
  "/profile": "Your Profile",
};

function Layout({ children }) {
  const [open, setOpen] = useState(true);
  const navigate = useNavigate();
  const location = useLocation();

  const user = getStoredUser();
  const userName = getUserName(user);
  const userStatus = getUserStatus(user);

  const pageTitle = useMemo(() => {
    if (location.pathname.startsWith("/sports/")) {
      return "Sports Registration";
    }

    return pageTitles[location.pathname] || "Titan Manager";
  }, [location.pathname]);

  const handleLogout = () => {
    clearSession();
    navigate("/");
  };

  return (
    <div className={`layout ${open ? "sidebar-open" : "sidebar-closed"}`}>
      <aside className={`sidebar ${open ? "" : "closed"}`}>
        <div className="sidebar-top">
          <Link to="/dashboard" className="logo">
            TITAN <span>MANAGER</span>
          </Link>

          <button
            type="button"
            className="sidebar-toggle"
            onClick={() => setOpen(!open)}
          >
            {open ? "←" : "☰"}
          </button>
        </div>

        <nav className="sidebar-menu">
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                isActive ? "nav-link active" : "nav-link"
              }
              end={item.path === "/sports"}
            >
              <span className="nav-icon">{item.icon}</span>
              <span className="label">{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-user">
            <div className="user-avatar">
              {userName.charAt(0).toUpperCase()}
            </div>
            <div className="user-meta">
              <span>{userName}</span>
              <small>{userStatus}</small>
            </div>
          </div>

          <button
            type="button"
            className="logout-btn"
            onClick={handleLogout}
          >
            Logout
          </button>
        </div>
      </aside>

      {open && <div className="sidebar-backdrop" onClick={() => setOpen(false)} />}

      <div className="content">
        <div className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="menu-btn"
              onClick={() => setOpen(!open)}
            >
              ☰
            </button>
            <div>
              <p className="topbar-label">Dashboard</p>
              <h1>{pageTitle}</h1>
            </div>
          </div>

          <div className="topbar-right">
            <div className="topbar-status">
              <span>{userName}</span>
              <small>{userStatus}</small>
            </div>
          </div>
        </div>

        <div className="page-content">{children}</div>
      </div>
    </div>
  );
}

export default Layout;
