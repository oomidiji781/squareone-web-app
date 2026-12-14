import OverdueIndicator from "./OverdueIndicator";
import Messages from "./Messages";
import { useEffect, useRef, useState } from "react";
import apiClient from "../api/client";
import StudentDocuments from "./StudentDocuments";
import "./StudentPortal.css";

type PortalData = {
  student: {
    id: number;
    name: string;
    email: string;
    program_name: string | null;
    semester_name: string | null;
    progress: number;
    status: string;
  };
  assignments: {
    id: number;
    title: string;
    week?: number | null;
    due_date: string;
    status: string;
  }[];
  summary: {
    total: number;
    completed: number;
    pending: number;
    in_progress: number;
  };
};

export default function StudentPortal() {
  const [data, setData] = useState<PortalData | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const menuToggle = useRef<HTMLButtonElement>(null);
  const [page, setPage] = useState("Dashboard");
  const [selectedAssignmentId, setSelectedAssignmentId] =
    useState<number | null>(null);


  const [error, setError] = useState("");

  function navigateTo(nextPage: string) {
    setSelectedAssignmentId(null);
    setPage(nextPage);
  }

  useEffect(() => {
    apiClient.get("/student-portal/")
      .then(response => setData(response.data))
      .catch(() => setError("Unable to load your student records."));
  }, []);

  function signOut() {
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");
    window.location.href = "/login";
  }

  return (
    <div className="sp-layout">
      <aside
        className={`sp-sidebar ${mobileMenuOpen ? "mobile-menu-open" : ""}`}
        onKeyDown={event => {
          if (event.key === "Escape" && mobileMenuOpen && menuToggle.current?.offsetWidth) {
            setMobileMenuOpen(false);
            menuToggle.current.focus();
          }
        }}
      >
        <h2>SquareOne</h2>
        <p>Student Portal</p>

        <button
          ref={menuToggle}
          type="button"
          className="mobile-menu-toggle"
          aria-label={mobileMenuOpen ? "Close navigation" : "Open navigation"}
          aria-expanded={mobileMenuOpen}
          aria-controls="student-navigation student-sign-out"
          onClick={() => setMobileMenuOpen(open => !open)}
        >
          {mobileMenuOpen ? "✕" : "☰"}
        </button>

        <nav id="student-navigation" aria-label="Student portal">
          {[
            "Dashboard",
            "My Assignments",
            "My Documents",
            "My Progress",
            "Document Feedback",
            "Messages",
          ].map(item => (
            <button
              key={item}
              className={page === item ? "sp-active" : ""}
              aria-current={page === item ? "page" : undefined}
              onClick={() => {
                navigateTo(item);
                if (mobileMenuOpen && menuToggle.current?.offsetWidth) menuToggle.current.focus();
                setMobileMenuOpen(false);
              }}
            >
              {item}
            </button>
          ))}
        </nav>

        <button id="student-sign-out" className="sp-sign-out" onClick={signOut}>Sign Out</button>
      </aside>

      <main className="sp-main">
        <header className="sp-header">
          <div>
            <small>STUDENT PORTAL / {page.toUpperCase()}</small>
            <h1>{page}</h1>
          </div>
          <div className="sp-profile">
            <strong>{data?.student.name || "Student"}</strong>
            <span>Student</span>
          </div>
        </header>

        {error && <p role="alert">{error}</p>}
        {!data && !error && <p>Loading your records...</p>}

        {data && (
          <>
            {page === "Dashboard" && (
              <>
                <section className="sp-welcome">
                  <h2>Welcome, {data.student.name.split(" ")[0]}!</h2>
                  <p>{data.student.program_name || "Not enrolled"}</p>
                  <p>{data.student.semester_name || "No semester assigned"}</p>
                </section>

                <div className="sp-grid">
                  {[
                    ["Total Assignments", data.summary.total],
                    ["Completed", data.summary.completed],
                    ["Pending", data.summary.pending],
                    ["In Progress", data.summary.in_progress]
                  ].map(([label, value]) => (
                    <section className="sp-card" key={label}>
                      <p>{label}</p>
                      <h2>{value}</h2>
                    </section>
                  ))}
                </div>
              </>
            )}

            {(page === "Dashboard" || page === "My Progress") && (
              <section className="sp-card">
                <h2>My Progress</h2>
                <h1>{data.student.progress}%</h1>
                <progress
                  value={data.student.progress}
                  max={100}
                />
                <p>{data.student.status}</p>
              </section>
            )}

            {(page === "Dashboard" || page === "My Assignments") && (
              <section className="sp-card">
                <h2>My Assignments</h2>
                {data.assignments.length === 0 ? (
                  <p>No assignments yet.</p>
                ) : (
                  <div style={{ display: "grid", gap: "16px" }}>
                    {Array.from(
                      new Set(data.assignments.map(a => a.week ?? 0))
                    ).sort((a, b) => (a || 999) - (b || 999)).map(week => (
                      <section
                        key={week}
                        style={{
                          border: "1px solid #dce5e1",
                          borderRadius: "10px",
                          padding: "16px"
                        }}
                      >
                        <h3>{week ? `Week ${week}` : "Uncategorized Assignments"}</h3>
                        {data.assignments.filter(a => (a.week ?? 0) === week).map(assignment => (
                          <div
                            key={assignment.id}
                            style={{
                              padding: "12px 0",
                              borderBottom: "1px solid #e5e7eb"
                            }}
                          >
                            <strong>{assignment.title}</strong>
                            <p>Due: {assignment.due_date}</p>
                            <p>Status: {assignment.status}</p>
                        <OverdueIndicator
                          dueDate={assignment.due_date}
                          status={assignment.status}
                        />
    {assignment.status !== "Completed" && (
      <button
        type="button"
        className="sp-document-button"
        onClick={() => {
          setSelectedAssignmentId(assignment.id);
          setPage("My Documents");
        }}
      >
        Submit Assignment
      </button>
    )}
                          </div>
                        ))}
                      </section>
                    ))}
                  </div>
                )}
              </section>
            )}

            {page === "Messages" && <Messages />}
          {(page === "My Documents" || page === "Document Feedback") && (
              <StudentDocuments
                key={`${page}-${selectedAssignmentId ?? "general"}`}
                assignments={
      page === "My Documents" && selectedAssignmentId !== null
        ? data.assignments.filter(a => a.id === selectedAssignmentId)
        : data.assignments
    }
                feedbackOnly={page === "Document Feedback"}
                  directSubmission={page === "My Documents" && selectedAssignmentId !== null}
              />
            )}
          </>
        )}
      </main>
    </div>
  );
}
