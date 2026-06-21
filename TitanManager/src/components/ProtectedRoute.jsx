import { Navigate, Outlet } from "react-router-dom";

import { isAuthenticated } from "../utils/session";

function ProtectedRoute({ children }) {
  if (!isAuthenticated()) {
    return <Navigate to="/" replace />;
  }

  return children || <Outlet />;
}

export default ProtectedRoute;
