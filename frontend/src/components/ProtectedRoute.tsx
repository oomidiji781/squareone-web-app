import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import App from "../App";
import StudentPortal from "./StudentPortal";
import apiClient from "../api/client";

export default function ProtectedRoute() {
  const token = localStorage.getItem("access_token");

  const [role, setRole] = useState<string | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!token) return;

    apiClient.get("/profile/")
      .then(response => {
        setRole(response.data.role);
      })
      .catch(() => {
        setError(true);
      });
  }, [token]);

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  if (error) {
    return (
      <div style={{ padding: "40px", textAlign: "center" }}>
        <h2>Unable to verify your account</h2>
        <button onClick={() => {
          localStorage.removeItem("access_token");
          localStorage.removeItem("refresh_token");
          window.location.href = "/login";
        }}>
          Return to Login
        </button>
      </div>
    );
  }

  if (!role) {
    return (
      <div style={{ padding: "40px", textAlign: "center" }}>
        Loading your SquareOne workspace...
      </div>
    );
  }

  if (role === "Student") {
    return <StudentPortal />;
  }

  if (role === "Administrator" || role === "Staff" || role === "Mentor") {
    return <App />;
  }

  return (
    <div style={{ padding: "40px", textAlign: "center" }}>
      <h2>Access denied</h2>
      <p>Your account does not have a recognized portal role.</p>
    </div>
  );
}
