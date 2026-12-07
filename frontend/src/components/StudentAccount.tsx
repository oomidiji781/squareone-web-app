import { useState, type FormEvent } from "react";

type Props = {
  student: {
    id: number;
    name: string;
    user?: number | null;
  };
  onCreated: () => void;
};

export default function StudentAccount({
  student,
  onCreated,
}: Props) {
  const [open, setOpen] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [created, setCreated] = useState(false);

  async function createAccount(event: FormEvent) {
    event.preventDefault();
    setError("");

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setBusy(true);

    try {
      const token = localStorage.getItem("access_token");

      const response = await fetch(
        `http://localhost:8000/api/students/${student.id}/create-account/`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            username: username.trim(),
            password,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          Array.isArray(data.detail)
            ? data.detail.join(" ")
            : typeof data.detail === "string"
              ? data.detail
              : JSON.stringify(data)
        );
      }

      setCreated(true);
      setOpen(false);
      setPassword("");
      setConfirmPassword("");
      onCreated();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to create account."
      );
    } finally {
      setBusy(false);
    }
  }

  if (student.user || created) {
    return (
      <span style={{
        color: "#23834a",
        fontSize: "12px",
        fontWeight: 600,
      }}>
        Account Created
      </span>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setError("");
          setOpen(true);
        }}
      >
        Create Account
      </button>

      {open && (
        <div style={{
          position: "fixed",
          inset: 0,
          background: "rgba(0,0,0,0.45)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          zIndex: 9999,
          padding: "20px",
        }}>
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Create Student Account"
            style={{
              background: "#ffffff",
              color: "#1f2937",
              borderRadius: "14px",
              padding: "28px",
              width: "420px",
              maxWidth: "100%",
              textAlign: "left",
              boxShadow: "0 10px 40px rgba(0,0,0,0.2)",
            }}
          >
            <h2>Create Student Account</h2>

            <p>Create login credentials for {student.name}.</p>

            <form
              onSubmit={createAccount}
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "12px",
              }}
            >
              <label>Username</label>
              <input className="student-account-input"
                aria-label="Username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="off"
                required
                style={{ height: "44px", boxSizing: "border-box" }}
              />

              <label>Password</label>
              <input className="student-account-input"
                aria-label="Password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="new-password"
                minLength={8}
                required
                style={{ height: "44px", boxSizing: "border-box" }}
              />

              <label>Confirm Password</label>
              <input className="student-account-input"
                aria-label="Confirm Password"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                autoComplete="new-password"
                required
                style={{ height: "44px", boxSizing: "border-box" }}
              />

              {error && (
                <p role="alert" style={{ color: "#b42318" }}>
                  {error}
                </p>
              )}

              <div style={{
                display: "flex",
                justifyContent: "flex-end",
                gap: "10px",
                marginTop: "12px",
              }}>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    setOpen(false);
                    setPassword("");
                    setConfirmPassword("");
                    setError("");
                  }}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={busy}
                  style={{
                    background: "#23834a",
                    color: "white",
                    border: "none",
                  }}
                >
                  {busy ? "Creating..." : "Create Account"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
