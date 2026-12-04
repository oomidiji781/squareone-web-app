import { Navigate } from "react-router-dom";
import App from "../App";

export default function ProtectedRoute() {
  const token = localStorage.getItem("access_token");

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  return <App />;
}
