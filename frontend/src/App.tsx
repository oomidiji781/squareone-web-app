import OverdueIndicator from "./components/OverdueIndicator";
import Messages from "./components/Messages";
import StudentAccount from "./components/StudentAccount";
import DocumentReviews from "./components/DocumentReviews";
import DashboardAnalytics from "./components/DashboardAnalytics";



import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import "./App.css";
import UserManagement from "./components/UserManagement";
import ProgramManagement from "./components/ProgramManagement";
import StudentEnrollment, {
  type EnrollmentProgram,
  type EnrollmentSemester,
} from "./components/StudentEnrollment";

type Profile = { id: number; username: string; first_name: string; last_name: string; email: string; full_name: string; role: string; date_joined: string };

type Page = "Dashboard" | "Students" | "Assignments" | "Document Reviews" | "Messages" | "Progress" | "User Management" | "Programs & Semesters";

type Student = {
  id: number;
  user?: number | null;
  name: string;
  email: string;
  semester?: number | null;
  semester_name?: string | null;
  program_name?: string | null;
  progress: number;
  status: string;
};

type Assignment = {
  id: number;
  week?: number | null;
  title: string;
  student: number;
  student_name: string;
  semester?: number | null;
  semester_name?: string | null;
  program_name?: string | null;
  due_date: string;
  status: string;
};

type ProgressSort =
  | "name-asc"
  | "name-desc"
  | "progress-asc"
  | "progress-desc";

type ApiResponse<T> = { results: T[] };

const API_URL = "http://localhost:8000/api";

const colors = {
  green: "#23834a",
  blue: "#2874c7",
  amber: "#d69b22",
  red: "#c62828",
  gray: "#e9edf2",
};

function unpackData<T>(data: ApiResponse<T> | T[]): T[] {
    return Array.isArray(data) ? data : data.results;
  }

function App() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const menuToggle = useRef<HTMLButtonElement>(null);
  const navigate = useNavigate();
  const [accountOpen, setAccountOpen] = useState(false);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [accountView, setAccountView] = useState<"profile" | "edit" | "password" | null>(null);
  const [accountError, setAccountError] = useState("");
  const [accountSuccess, setAccountSuccess] = useState("");
  const [accountBusy, setAccountBusy] = useState(false);
  const [profileForm, setProfileForm] = useState({ first_name: "", last_name: "", email: "" });
  const [passwordForm, setPasswordForm] = useState({ current_password: "", new_password: "", confirm_password: "" });
  const location = useLocation();

  const logout = useCallback(() => {
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");
    navigate("/login", { replace: true });
  }, [navigate]);

  const authenticatedFetch = useCallback(async (
    url: string,
    options: RequestInit = {}
  ) => {
    const token = localStorage.getItem("access_token");

    if (!token) {
      logout();
      throw new Error("Please sign in again.");
    }

    const headers = new Headers(options.headers);
    headers.set("Authorization", `Bearer ${token}`);

    const response = await fetch(url, {
      ...options,
      headers,
    });

    if (response.status === 401) {
      logout();
      throw new Error("Your session has expired.");
    }

    return response;
  }, [logout]);

  const loadProfile = useCallback(async () => {
    const response = await authenticatedFetch(`${API_URL}/profile/`);
    if (!response.ok) throw new Error("Unable to load your profile.");
    const data: Profile = await response.json();
    setProfile(data);
    setProfileForm({ first_name: data.first_name, last_name: data.last_name, email: data.email });
  }, [authenticatedFetch]);
  useEffect(() => { loadProfile().catch((e: unknown) => setAccountError(e instanceof Error ? e.message : "Unable to load profile.")); }, [loadProfile]);

  function openAccount(view: "profile" | "edit" | "password") {
    setAccountOpen(false);
    setAccountView(view);
    setAccountError("");
    setAccountSuccess("");
    setPasswordForm({ current_password: "", new_password: "", confirm_password: "" });
    if (profile) setProfileForm({ first_name: profile.first_name, last_name: profile.last_name, email: profile.email });
    if (!profile && view !== "password") loadProfile().catch((e: unknown) => setAccountError(e instanceof Error ? e.message : "Unable to load profile."));
  }
  async function saveAccount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAccountBusy(true); setAccountError(""); setAccountSuccess("");
    const password = accountView === "password";
    try {
      const response = await authenticatedFetch(`${API_URL}/${password ? "change-password" : "profile"}/`, {
        method: password ? "POST" : "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(password ? passwordForm : profileForm),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || Object.values(data).flat().join(" ") || "Unable to save changes.");
      if (password) {
        setPasswordForm({ current_password: "", new_password: "", confirm_password: "" });
        logout();
      } else { setProfile(data); setAccountView("profile"); setAccountSuccess("Profile updated successfully."); }
    } catch (e: unknown) { setAccountError(e instanceof Error ? e.message : "Unable to save changes."); }
    finally { setAccountBusy(false); }
  }


  const routes: Record<Page, string> = {
    Dashboard: "/",
    Students: "/students",
    Assignments: "/assignments",
    "Document Reviews": "/document-reviews",
    "Messages": "/messages",
    Progress: "/progress",
    "User Management": "/users",
    "Programs & Semesters": "/programs",
  };

  const page: Page =
    (Object.keys(routes) as Page[]).find(
      (item) => routes[item] === location.pathname
    ) ?? "Dashboard";
  const [students, setStudents] = useState<Student[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [programs, setPrograms] = useState<EnrollmentProgram[]>([]);
  const [semesters, setSemesters] = useState<EnrollmentSemester[]>([]);
  const [newSemester, setNewSemester] = useState<number | null>(null);
  const [editSemester, setEditSemester] = useState<number | null>(null);
  const [enrollmentKey, setEnrollmentKey] = useState(0);

  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [studentSearch, setStudentSearch] = useState("");
const [studentProgramFilter, setStudentProgramFilter] = useState("");
  const [progressProgramFilter, setProgressProgramFilter] = useState("");
  const [dashboardProgramFilter, setDashboardProgramFilter] = useState("");
  const [dashboardSemesterFilter, setDashboardSemesterFilter] = useState("");
  const [progressSemesterFilter, setProgressSemesterFilter] = useState("");
const [studentSemesterFilter, setStudentSemesterFilter] = useState("");
  const [editingStudentId, setEditingStudentId] = useState<number | null>(null);
  const [editName, setEditName] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [savingStudentId, setSavingStudentId] = useState<number | null>(null);
  const [deletingStudentId, setDeletingStudentId] = useState<number | null>(null);

  const [assignmentTitle, setAssignmentTitle] = useState("");
  const [assignmentStudent, setAssignmentStudent] = useState("");
  const [assignmentDueDate, setAssignmentDueDate] = useState("");
  const [assignmentStatus, setAssignmentStatus] = useState("Pending");
  const [assignmentSearch, setAssignmentSearch] = useState("");
  const [assignmentFilter, setAssignmentFilter] = useState("All");
  const [assignmentProgramFilter, setAssignmentProgramFilter] = useState("");
  const [assignmentSemesterFilter, setAssignmentSemesterFilter] = useState("");

  const [editingAssignmentId, setEditingAssignmentId] = useState<number | null>(
    null
  );
  const [editAssignmentTitle, setEditAssignmentTitle] = useState("");
  const [editAssignmentWeek, setEditAssignmentWeek] = useState("");
  const [editAssignmentStudent, setEditAssignmentStudent] = useState("");
  const [editAssignmentDueDate, setEditAssignmentDueDate] = useState("");
  const [editAssignmentStatus, setEditAssignmentStatus] = useState("Pending");
  const [savingAssignmentId, setSavingAssignmentId] = useState<number | null>(
    null
  );
  const [deletingAssignmentId, setDeletingAssignmentId] = useState<number | null>(
    null
  );

  const [progressSearch, setProgressSearch] = useState("");
  const [progressFilter, setProgressFilter] = useState("All");
  const [progressSort, setProgressSort] = useState<ProgressSort>("name-asc");
  const [expandedStudentId, setExpandedStudentId] = useState<number | null>(
    null
  );



  const refreshData = useCallback(async () => {
    const [studentResponse, assignmentResponse] = await Promise.all([
      authenticatedFetch(`${API_URL}/students/`),
      authenticatedFetch(`${API_URL}/assignments/`),
    ]);

    if (!studentResponse.ok || !assignmentResponse.ok) {
      throw new Error("Unable to load SquareOne records.");
    }

    const studentData: ApiResponse<Student> | Student[] = await studentResponse.json();
    const assignmentData: ApiResponse<Assignment> | Assignment[] = await assignmentResponse.json();
    setStudents(unpackData(studentData));
    setAssignments(unpackData(assignmentData));
  }, [authenticatedFetch]);

  useEffect(() => {
    refreshData().catch((err: unknown) => {
      setError(err instanceof Error ? err.message : "Could not connect to the Django backend.");
    });
  }, [refreshData]);

  useEffect(() => {
    if (page !== "Students" && page !== "Assignments" && page !== "Progress" && page !== "Dashboard") return;

    async function loadEnrollmentOptions() {
      const [programResponse, semesterResponse] = await Promise.all([
        authenticatedFetch(`${API_URL}/programs/`),
        authenticatedFetch(`${API_URL}/semesters/`),
      ]);

      if (!programResponse.ok || !semesterResponse.ok) {
        throw new Error("Unable to load programs and semesters.");
      }

      setPrograms(unpackData<EnrollmentProgram>(
        await programResponse.json()
      ));

      setSemesters(unpackData<EnrollmentSemester>(
        await semesterResponse.json()
      ));
    }

    loadEnrollmentOptions().catch((err: unknown) => {
      setError(err instanceof Error ? err.message : "Unable to load enrollment options.");
    });
  }, [page, authenticatedFetch]);




  function changePage(nextPage: Page) {
    if (mobileMenuOpen && menuToggle.current?.offsetWidth) menuToggle.current.focus();
    setMobileMenuOpen(false);
    navigate(routes[nextPage]);
    setError("");
    setSuccess("");
    setEditingStudentId(null);
    setEditingAssignmentId(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function clearMessages() {
    setError("");
    setSuccess("");
  }

  async function addStudent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    clearMessages();

    try {
      const response = await authenticatedFetch(`${API_URL}/students/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newName.trim(),
          email: newEmail.trim(),
          semester: newSemester,
          progress: 0,
          status: "Active",
        }),
      });

      if (!response.ok) throw new Error("Student creation failed.");

      await refreshData();
      setNewName("");
      setNewEmail("");
      setNewSemester(null);
      setEnrollmentKey((key) => key + 1);
      setSuccess("Student added successfully!");
    } catch {
      setError("Unable to add student. Please try again.");
    }
  }

  function startEditingStudent(student: Student) {
    setEditingStudentId(student.id);
    setEditName(student.name);
    setEditEmail(student.email);
    setEditSemester(student.semester ?? null);
    clearMessages();
  }

  function cancelEditingStudent() {
    setEditingStudentId(null);
    setEditName("");
    setEditEmail("");
    setEditSemester(null);
  }

  async function saveStudent(studentId: number) {
    clearMessages();

    if (!editName.trim() || !editEmail.trim()) {
      setError("Student name and email are required.");
      return;
    }

    setSavingStudentId(studentId);

    try {
      const response = await authenticatedFetch(`${API_URL}/students/${studentId}/`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editName.trim(),
          email: editEmail.trim(),
          semester: editSemester,
        }),
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(
          data.detail ||
          Object.values(data).flat().join(" ") ||
          "Student update failed."
        );
      }

      await refreshData();
      cancelEditingStudent();
      setSuccess("Student updated successfully!");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Unable to update student.");
    } finally {
      setSavingStudentId(null);
    }
  }

  async function deleteStudent(student: Student) {
    const related = assignments.filter(
      (assignment) => assignment.student === student.id
    );

    if (related.length > 0) {
      setSuccess("");
      setError(
        `Cannot delete ${student.name} while they have ${related.length} assignment(s).`
      );
      return;
    }

    if (
      !window.confirm(
        `Are you sure you want to permanently delete ${student.name}?`
      )
    ) {
      return;
    }

    clearMessages();
    setDeletingStudentId(student.id);

    try {
      const response = await authenticatedFetch(`${API_URL}/students/${student.id}/`, {
        method: "DELETE",
      });

      if (!response.ok) throw new Error("Student deletion failed.");

      await refreshData();

      if (editingStudentId === student.id) {
        cancelEditingStudent();
      }

      setSuccess(`${student.name} deleted successfully!`);
    } catch {
      setError("Unable to delete student. Please try again.");
    } finally {
      setDeletingStudentId(null);
    }
  }

  async function addAssignment(event: FormEvent<HTMLFormElement>) {
    const week = Number(new FormData(event.currentTarget).get('week'));
    event.preventDefault();
    clearMessages();

    if (!assignmentStudent) {
      setError("Please select a student.");
      return;
    }

    try {
      const response = await authenticatedFetch(`${API_URL}/assignments/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: assignmentTitle.trim(),
          week,
          student: Number(assignmentStudent),
          due_date: assignmentDueDate,
          status: assignmentStatus,
        }),
      });

      if (!response.ok) throw new Error("Assignment creation failed.");

      await refreshData();
      setAssignmentTitle("");
      setAssignmentStudent("");
      setAssignmentDueDate("");
      setAssignmentStatus("Pending");
      setSuccess("Assignment added successfully!");
    } catch {
      setError("Unable to add assignment. Please try again.");
    }
  }

  function startEditingAssignment(assignment: Assignment) {
    setEditingAssignmentId(assignment.id);
    setEditAssignmentTitle(assignment.title);
    setEditAssignmentWeek(String(assignment.week ?? ""));
    setEditAssignmentStudent(String(assignment.student));
    setEditAssignmentDueDate(assignment.due_date);
    setEditAssignmentStatus(assignment.status);
    clearMessages();
  }

  function cancelEditingAssignment() {
    setEditingAssignmentId(null);
    setEditAssignmentTitle("");
    setEditAssignmentWeek("");
    setEditAssignmentStudent("");
    setEditAssignmentDueDate("");
    setEditAssignmentStatus("Pending");
  }

  async function saveAssignment(assignmentId: number) {
    clearMessages();

    if (
      !editAssignmentTitle.trim() ||
      !editAssignmentStudent ||
      !editAssignmentDueDate
    ) {
      setError("Complete all assignment fields before saving.");
      return;
    }

    const week = Number(editAssignmentWeek);

    if (!Number.isInteger(week) || week < 1 || week > 52) {
      setError("Enter a valid assignment week between 1 and 52.");
      return;
    }

    setSavingAssignmentId(assignmentId);

    try {
      const response = await authenticatedFetch(`${API_URL}/assignments/${assignmentId}/`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: editAssignmentTitle.trim(),
          week,
          student: Number(editAssignmentStudent),
          due_date: editAssignmentDueDate,
          status: editAssignmentStatus,
        }),
      });

      if (!response.ok) throw new Error("Assignment update failed.");

      await refreshData();
      cancelEditingAssignment();
      setSuccess("Assignment updated successfully!");
    } catch {
      setError("Unable to update assignment. Please try again.");
    } finally {
      setSavingAssignmentId(null);
    }
  }

  async function deleteAssignment(assignment: Assignment) {
    if (
      !window.confirm(
        `Are you sure you want to permanently delete "${assignment.title}"?`
      )
    ) {
      return;
    }

    clearMessages();
    setDeletingAssignmentId(assignment.id);

    try {
      const response = await authenticatedFetch(
        `${API_URL}/assignments/${assignment.id}/`,
        { method: "DELETE" }
      );

      if (!response.ok) throw new Error("Assignment deletion failed.");

      await refreshData();

      if (editingAssignmentId === assignment.id) {
        cancelEditingAssignment();
      }

      setSuccess("Assignment deleted successfully!");
    } catch {
      setError("Unable to delete assignment. Please try again.");
    } finally {
      setDeletingAssignmentId(null);
    }
  }

  async function updateAssignmentStatus(id: number, newStatus: string) {
    clearMessages();
    setSavingAssignmentId(id);

    try {
      const response = await authenticatedFetch(`${API_URL}/assignments/${id}/`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });

      if (!response.ok) throw new Error("Status update failed.");

      await refreshData();
      setSuccess("Assignment status updated successfully!");
    } catch {
      setError("Unable to update assignment status. Please try again.");
    } finally {
      setSavingAssignmentId(null);
    }
  }

  function getStudentProgress(studentId: number) {
    const studentAssignments = assignments.filter(
      (assignment) => assignment.student === studentId
    );

    const total = studentAssignments.length;
    const completed = studentAssignments.filter(
      (assignment) => assignment.status === "Completed"
    ).length;

    const percentage =
      total === 0 ? 0 : Math.round((completed / total) * 100);

    const status =
      total === 0
        ? "Not Started"
        : completed === total
        ? "Completed"
        : "In Progress";

    return { total, completed, percentage, status };
  }

  const now = new Date();
  const today = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("-");

  const dashboardFilterSemesters = semesters.filter(
    (semester) =>
      !dashboardProgramFilter ||
      String(semester.program) === dashboardProgramFilter
  );

  const matchesDashboardCohort = (
    semesterId: number | null | undefined
  ) => {
    const semester = semesters.find(
      (item) => item.id === semesterId
    );

    const matchesProgram =
      !dashboardProgramFilter ||
      (dashboardProgramFilter === "unassigned"
        ? semesterId == null
        : String(semester?.program) === dashboardProgramFilter);

    const matchesSemester =
      !dashboardSemesterFilter ||
      String(semesterId) === dashboardSemesterFilter;

    return matchesProgram && matchesSemester;
  };

  const dashboardStudents = students.filter(
    (student) => matchesDashboardCohort(student.semester)
  );

  const dashboardAssignments = assignments.filter(
    (assignment) => matchesDashboardCohort(assignment.semester)
  );

  const completedTasks = dashboardAssignments.filter(
    (assignment) => assignment.status === "Completed"
  ).length;

  const pendingTasks = dashboardAssignments.filter(
    (assignment) => assignment.status === "Pending"
  ).length;

  const inProgressTasks = dashboardAssignments.filter(
    (assignment) => assignment.status === "In Progress"
  ).length;

  const completionRate =
    dashboardAssignments.length === 0
      ? 0
      : Math.round((completedTasks / dashboardAssignments.length) * 100);

  const overdueAssignments = dashboardAssignments.filter(
    (assignment) =>
      assignment.status !== "Completed" &&
      assignment.due_date < today
  );

  const upcomingAssignments = dashboardAssignments
    .filter(
      (assignment) =>
        assignment.status !== "Completed" &&
        assignment.due_date >= today
    )
    .sort((a, b) => a.due_date.localeCompare(b.due_date))
    .slice(0, 5);

  const availableFilterSemesters = semesters.filter(
  (semester) =>
    !studentProgramFilter ||
    String(semester.program) === studentProgramFilter
);

const filteredStudents = students.filter((student) => {
  const matchesSearch = `${student.name} ${student.email}`
    .toLowerCase()
    .includes(studentSearch.trim().toLowerCase());

  const enrolledSemester = semesters.find(
    (semester) => semester.id === student.semester
  );

  const matchesProgram =
    studentProgramFilter === "" ||
    (studentProgramFilter === "unenrolled"
      ? student.semester == null
      : String(enrolledSemester?.program) === studentProgramFilter);

  const matchesSemester =
    studentSemesterFilter === "" ||
    String(student.semester) === studentSemesterFilter;

  return matchesSearch && matchesProgram && matchesSemester;
});

  const assignmentFilterSemesters = semesters.filter(
    (semester) =>
      !assignmentProgramFilter ||
      String(semester.program) === assignmentProgramFilter
  );

  const filteredAssignments = assignments.filter((assignment) => {
    const matchesSearch = `${assignment.title} ${assignment.student_name}`
      .toLowerCase()
      .includes(assignmentSearch.trim().toLowerCase());

    const matchesFilter =
      assignmentFilter === "All" ||
      assignment.status === assignmentFilter;

    const assignedSemester = semesters.find(
      (semester) => semester.id === assignment.semester
    );

    const matchesProgram =
      !assignmentProgramFilter ||
      (assignmentProgramFilter === "unassigned"
        ? assignment.semester == null
        : String(assignedSemester?.program) === assignmentProgramFilter);

    const matchesSemester =
      !assignmentSemesterFilter ||
      String(assignment.semester) === assignmentSemesterFilter;

    return matchesSearch && matchesFilter &&
      matchesProgram && matchesSemester;
  });

  const progressFilterSemesters = semesters.filter(
    (semester) =>
      !progressProgramFilter ||
      String(semester.program) === progressProgramFilter
  );

  const filteredProgressStudents = students
    .filter((student) => {
      const progress = getStudentProgress(student.id);

      const matchesSearch = `${student.name} ${student.email}`
        .toLowerCase()
        .includes(progressSearch.trim().toLowerCase());

      const matchesFilter =
        progressFilter === "All" || progress.status === progressFilter;

      const enrolledSemester = semesters.find(
        (semester) => semester.id === student.semester
      );

      const matchesProgram =
        !progressProgramFilter ||
        (progressProgramFilter === "unenrolled"
          ? student.semester == null
          : String(enrolledSemester?.program) === progressProgramFilter);

      const matchesSemester =
        !progressSemesterFilter ||
        String(student.semester) === progressSemesterFilter;

      return matchesSearch && matchesFilter &&
        matchesProgram && matchesSemester;
    })
    .sort((a, b) => {
      if (progressSort === "name-asc") {
        return a.name.localeCompare(b.name);
      }

      if (progressSort === "name-desc") {
        return b.name.localeCompare(a.name);
      }

      const aProgress = getStudentProgress(a.id).percentage;
      const bProgress = getStudentProgress(b.id).percentage;

      if (progressSort === "progress-asc") {
        return aProgress - bProgress || a.name.localeCompare(b.name);
      }

      return bProgress - aProgress || a.name.localeCompare(b.name);
    });

  const studentPerformance = dashboardStudents
    .map((student) => ({
      student,
      progress: getStudentProgress(student.id),
    }))
    .sort(
      (a, b) =>
        a.progress.percentage - b.progress.percentage ||
        a.student.name.localeCompare(b.student.name)
    );

  const studentsNeedingAttention = studentPerformance.filter(
    ({ student, progress }) => {
      const hasOverdue = overdueAssignments.some(
        (assignment) => assignment.student === student.id
      );

      return progress.percentage < 100 || hasOverdue;
    }
  );

  const assignmentBreakdown = [
    {
      label: "Completed",
      count: completedTasks,
      color: colors.green,
    },
    {
      label: "In Progress",
      count: inProgressTasks,
      color: colors.blue,
    },
    {
      label: "Pending",
      count: pendingTasks,
      color: colors.amber,
    },
  ];

  function progressBarStyle(percentage: number) {
    return {
      width: `${percentage}%`,
      height: "100%",
      backgroundColor:
        percentage === 100
          ? colors.green
          : percentage >= 50
          ? colors.blue
          : colors.amber,
      borderRadius: "8px",
      transition: "width 0.3s ease",
    };
  }

  function statusColor(status: string) {
    if (status === "Completed") return colors.green;
    if (status === "In Progress") return colors.blue;
    return "#a16b11";
  }

  function exportProgressCSV() {
    const headers = [
      "Student ID",
      "Student Name",
      "Student Email",
      "Program",
      "Semester",
      "Assignment ID",
      "Assignment Title",
      "Due Date",
      "Assignment Status",
      "Completed Assignments",
      "Total Assignments",
      "Completion Percentage",
      "Progress Status",
    ];

    function escapeCSV(value: string | number) {
      const text = String(value);
      const safeText = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
      return `"${safeText.replace(/"/g, '""')}"`;
    }

    const rows: (string | number)[][] = [];

    filteredProgressStudents.forEach((student) => {
      const progress = getStudentProgress(student.id);

      const related = assignments
        .filter((assignment) => assignment.student === student.id)
        .sort((a, b) => a.due_date.localeCompare(b.due_date));

      if (related.length === 0) {
        rows.push([
          student.id,
          student.name,
          student.email,
          student.program_name || "Not enrolled",
          student.semester_name || "Not assigned",
          "",
          "",
          "",
          "",
          progress.completed,
          progress.total,
          progress.percentage,
          progress.status,
        ]);
      } else {
        related.forEach((assignment) => {
          rows.push([
            student.id,
            student.name,
            student.email,
            student.program_name || "Not enrolled",
            student.semester_name || "Not assigned",
            assignment.id,
            assignment.title,
            assignment.due_date,
            assignment.status,
            progress.completed,
            progress.total,
            progress.percentage,
            progress.status,
          ]);
        });
      }
    });

    if (rows.length === 0) {
      setError("There are no student records to export.");
      setSuccess("");
      return;
    }

    const csv = [
      headers.map(escapeCSV).join(","),
      ...rows.map((row) => row.map(escapeCSV).join(",")),
    ].join("\r\n");

    const blob = new Blob(["\uFEFF", csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `squareone-student-progress-${today}.csv`;

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    setTimeout(() => URL.revokeObjectURL(url), 1000);

    setError("");
    setSuccess("Student progress report exported successfully!");
  }

  return (
    <div className="app-layout">
      <aside
        className={`sidebar ${mobileMenuOpen ? "mobile-menu-open" : ""}`}
        onKeyDown={event => {
          if (event.key === "Escape" && mobileMenuOpen && menuToggle.current?.offsetWidth) {
            setMobileMenuOpen(false);
            menuToggle.current.focus();
          }
        }}
      >
        <h2><span className="brand-mark">S</span> SquareOne</h2>
        <p>Staff Portal</p>

        <button
            ref={menuToggle}
            type="button"
            className="mobile-menu-toggle"
            aria-label={mobileMenuOpen ? "Close navigation" : "Open navigation"}
            aria-expanded={mobileMenuOpen}
            aria-controls="portal-navigation"
            onClick={() => setMobileMenuOpen(open => !open)}
          >
            {mobileMenuOpen ? "✕" : "☰"}
          </button>

        <nav id="portal-navigation" aria-label="Staff portal">
          {(["Dashboard", "Students", "Assignments", "Document Reviews", "Messages", "Progress", ...(profile?.role === "Administrator" ? ["Programs & Semesters", "User Management"] : [])] as Page[]).map(
            (item) => (
              <button
                key={item}
                className={page === item ? "active" : ""}
                aria-current={page === item ? "page" : undefined}
                onClick={() => changePage(item)}
              >
                <span className="nav-icon" aria-hidden="true">{({ "Programs & Semesters": "▣", Dashboard: "▦", Students: "♙", Assignments: "▤", "Document Reviews": "▧", "Messages": "✉", Progress: "↗", "User Management": "⚙" })[item]}</span>{item}
              </button>
            )
          )}

        </nav>
      </aside>

      <main className="main-content">
        <header className="portal-header">
          <div><span className="eyebrow">WORKSPACE / {page.toUpperCase()}</span><h1>{page === "Dashboard" ? "Staff Dashboard" : page}</h1><p className="subtitle">SquareOne Student Progress Management</p></div>
          <div className="account" onKeyDown={(event) => { if (event.key === "Escape") setAccountOpen(false); }}>
            <button type="button" className="account-trigger" aria-expanded={accountOpen} aria-controls="account-menu" onClick={() => setAccountOpen(!accountOpen)}><span className="avatar">{profile?.full_name?.slice(0, 1).toUpperCase() || "S"}</span><span><strong>{profile?.full_name || "Staff account"}</strong><small>{profile?.role || "SquareOne portal"}</small></span><span aria-hidden="true">⌄</span></button>
            {accountOpen && <div className="account-menu" id="account-menu"><span>{profile?.email || "Signed in"}</span><button type="button" style={{color:"#176b4d",background:"#edf5ef"}} onClick={() => openAccount("profile")}>My Profile</button><button type="button" style={{color:"#176b4d",background:"#edf5ef"}} onClick={() => openAccount("edit")}>Edit Profile</button><button type="button" style={{color:"#176b4d",background:"#edf5ef"}} onClick={() => openAccount("password")}>Change Password</button><button type="button" onClick={logout}>Sign Out</button></div>}
          </div>
        </header>
        {accountView && <section className="panel" style={{marginBottom:24}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}><h2>{accountView === "profile" ? "My Profile" : accountView === "edit" ? "Edit Profile" : "Change Password"}</h2><button type="button" disabled={accountBusy} onClick={() => {setAccountView(null);setPasswordForm({current_password:"",new_password:"",confirm_password:""});}}>Close</button></div>
          {accountError && <p role="alert" style={{color:colors.red}}>{accountError}</p>}
          {accountSuccess && <p role="status" style={{color:colors.green}}>{accountSuccess}</p>}
          {accountView === "profile" && (profile ? <><dl style={{lineHeight:2}}><dt>Full name</dt><dd>{profile.full_name}</dd><dt>Username</dt><dd>{profile.username}</dd><dt>Email</dt><dd>{profile.email || "Not provided"}</dd><dt>Role</dt><dd>{profile.role}</dd><dt>Member since</dt><dd>{new Date(profile.date_joined).toLocaleDateString()}</dd></dl><button type="button" onClick={() => openAccount("edit")}>Edit Profile</button></> : <p>Profile unavailable or loading.</p>)}
          {accountView !== "profile" && <form onSubmit={saveAccount} style={{display:"grid",gap:14,maxWidth:480}}>
            {accountView === "edit" ? ([ ["first_name","First name"], ["last_name","Last name"], ["email","Email address"] ] as const).map(([key,label]) => <label key={key} style={{display:"grid",gap:6}}>{label}<input type={key === "email" ? "email" : "text"} value={profileForm[key]} onChange={e => setProfileForm({...profileForm,[key]:e.target.value})} /></label>) : ([ ["current_password","Current password"], ["new_password","New password"], ["confirm_password","Confirm new password"] ] as const).map(([key,label]) => <label key={key} style={{display:"grid",gap:6}}>{label}<input type="password" required autoComplete={key === "current_password" ? "current-password" : "new-password"} value={passwordForm[key]} onChange={e => setPasswordForm({...passwordForm,[key]:e.target.value})} /></label>)}
            {accountView === "password" && <small>You will be signed out after changing your password.</small>}
            <button type="submit" disabled={accountBusy || (accountView === "edit" && !profile)}>{accountBusy ? "Saving…" : "Save Changes"}</button>
          </form>}
        </section>}

        {error && (
          <p role="alert" style={{ color: colors.red }}>
            {error}
          </p>
        )}

        {success && (
          <p role="status" style={{ color: colors.green }}>
            {success}
          </p>
        )}

        {page === "Programs & Semesters" && (
          profile?.role === "Administrator" ? (
            <ProgramManagement />
          ) : (
            <section className="panel">
              <h2>{profile ? "Access Denied" : "Checking Permissions"}</h2>
              <p>Only administrators can manage programs and semesters.</p>
            </section>
          )
        )}

        {page === "User Management" && (
          profile?.role === "Administrator" ? <UserManagement /> : (
            <section className="panel">
              <h2>{profile ? "Access Denied" : "Checking Permissions"}</h2>
              <p>{profile ? "Only administrators can manage user accounts." : "Verifying your account permissions."}</p>
            </section>
          )
        )}

        {page === "Dashboard" && (
          <>
            <section className="panel">
                <h2>Dashboard Filters</h2>
                <p>Review performance by program and semester.</p>

                <div style={{
                  display: "flex",
                  gap: "12px",
                  flexWrap: "wrap"
                }}>
                  <select
                    name="dashboard_program"
                    aria-label="Dashboard program"
                    value={dashboardProgramFilter}
                    onChange={(event) => {
                      setDashboardProgramFilter(event.target.value);
                      setDashboardSemesterFilter("");
                    }}
                    style={{
                      flex: "1 1 180px",
                      height: "44px",
                      minHeight: "44px",
                      maxHeight: "44px",
                      boxSizing: "border-box"
                    }}
                  >
                    <option value="">All Programs</option>
                    <option value="unassigned">Not Assigned</option>
                    {programs.map((program) => (
                      <option key={program.id} value={program.id}>
                        {program.name}
                      </option>
                    ))}
                  </select>

                  <select
                    name="dashboard_semester"
                    aria-label="Dashboard semester"
                    value={dashboardSemesterFilter}
                    disabled={dashboardProgramFilter === "unassigned"}
                    onChange={(event) =>
                      setDashboardSemesterFilter(event.target.value)
                    }
                    style={{
                      flex: "1 1 180px",
                      height: "44px",
                      minHeight: "44px",
                      maxHeight: "44px",
                      boxSizing: "border-box"
                    }}
                  >
                    <option value="">All Semesters</option>
                    {dashboardFilterSemesters.map((semester) => (
                      <option key={semester.id} value={semester.id}>
                        {semester.season} {semester.year}
                        {!dashboardProgramFilter
                          ? ` (${programs.find(
                              (program) => program.id === semester.program
                            )?.name || "Unknown Program"})`
                          : ""}
                      </option>
                    ))}
                  </select>

                  <button className="dashboard-secondary-button"
                    type="button"
                    onClick={() => {
                      setDashboardProgramFilter("");
                      setDashboardSemesterFilter("");
                    }}
                  >
                    Clear Filters
                  </button>
                </div>
              </section>

              <div className="stats">
              {[
                ["Total Students", dashboardStudents.length],
                ["Total Assignments", dashboardAssignments.length],
                ["Completed Tasks", completedTasks],
                ["Pending Tasks", pendingTasks],
                ["Completion Rate", `${completionRate}%`],
                ["Overdue Tasks", overdueAssignments.length],
              ].map(([label, value]) => (
                <div className="stat-card" key={label}>
                  <span className="metric-icon" aria-hidden="true">{({"Total Students":"♙", "Total Assignments":"▤", "Completed Tasks":"✓", "Pending Tasks":"◷", "Completion Rate":"↗", "Overdue Tasks":"!"} as Record<string, string>)[label]}</span><h3>{label}</h3>
                  <strong>{value}</strong>
                </div>
              ))}
            </div>

            
              <DashboardAnalytics
                assignmentBreakdown={assignmentBreakdown}
                studentPerformance={studentPerformance}
              />

              

            

            <section className="panel">
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: "12px",
                }}
              >
                <h2>Students Needing Attention</h2>

                <button className="dashboard-secondary-button"
                  type="button"
                  onClick={() => changePage("Progress")}
                >
                  View All Progress
                </button>
              </div>

              {studentsNeedingAttention.length === 0 ? (
                <p style={{ color: colors.green }}>
                  {dashboardStudents.length === 0
                    ? "No students have been added yet."
                    : "All students have completed their assigned work."}
                </p>
              ) : (
                <div style={{ overflowX: "auto" }}>
                  <table>
                    <thead>
                      <tr>
                        <th>Student</th>
                        <th>Completion</th>
                        <th>Outstanding Work</th>
                        <th>Attention Reason</th>
                      </tr>
                    </thead>

                    <tbody>
                      {studentsNeedingAttention.map(
                        ({ student, progress }) => {
                          const overdueCount = overdueAssignments.filter(
                            (assignment) =>
                              assignment.student === student.id
                          ).length;

                          const outstanding =
                            progress.total - progress.completed;

                          const reason =
                            overdueCount > 0
                              ? `${overdueCount} overdue assignment(s)`
                              : progress.total === 0
                              ? "No assignments assigned"
                              : "Incomplete assignments";

                          return (
                            <tr key={student.id}>
                              <td>{student.name}</td>
                              <td>
                                <strong>{progress.percentage}%</strong>
                              </td>
                              <td>{outstanding}</td>
                              <td
                                style={{
                                  color:
                                    overdueCount > 0
                                      ? colors.red
                                      : "#a16b11",
                                }}
                              >
                                {reason}
                              </td>
                            </tr>
                          );
                        }
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <section className="panel">
              <h2>Student Performance Summary</h2>
              <p>
                Compare individual student completion rates, starting with
                the lowest.
              </p>

              {studentPerformance.length === 0 ? (
                <p>No student records available.</p>
              ) : (
                studentPerformance.map(({ student, progress }) => (
                  <div
                    key={student.id}
                    style={{ marginBottom: "24px" }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        gap: "12px",
                        marginBottom: "8px",
                      }}
                    >
                      <strong>{student.name}</strong>
                      <strong>{progress.percentage}%</strong>
                    </div>

                    <div
                      style={{
                        width: "100%",
                        height: "14px",
                        borderRadius: "8px",
                        overflow: "hidden",
                        backgroundColor: colors.gray,
                      }}
                    >
                      <div
                        style={progressBarStyle(progress.percentage)}
                      />
                    </div>

                    <p
                      style={{
                        color: "#777",
                        fontSize: "13px",
                        marginTop: "7px",
                      }}
                    >
                      {progress.completed} of {progress.total} completed
                      {" | "}
                      {progress.status}
                    </p>
                  </div>
                ))
              )}
            </section>

            <section className="panel">
              <h2>Upcoming Deadlines</h2>

              {upcomingAssignments.length === 0 ? (
                <p>No upcoming incomplete assignments.</p>
              ) : (
                <div style={{ overflowX: "auto" }}>
                  <table>
                    <thead>
                      <tr>
                        <th>Assignment</th>
                        <th>Student</th>
                        <th>Due Date</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {upcomingAssignments.map((assignment) => (
                        <tr key={assignment.id}>
                          <td>{assignment.title}</td>
                          <td>{assignment.student_name}</td>
                          <td>{assignment.due_date}</td>
                          <td>{assignment.status}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <section className="panel">
              <h2>Overdue Assignments</h2>

              {overdueAssignments.length === 0 ? (
                <p>No overdue assignments.</p>
              ) : (
                <div style={{ overflowX: "auto" }}>
                  <table>
                    <thead>
                      <tr>
                        <th>Assignment</th>
                        <th>Student</th>
                        <th>Due Date</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {overdueAssignments.map((assignment) => (
                        <tr key={assignment.id}>
                          <td>{assignment.title}</td>
                          <td>{assignment.student_name}</td>
                          <td>{assignment.due_date}</td>
                          <td style={{ color: colors.red }}>
                            {assignment.status}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <section className="panel">
              <h2>Recent Activity</h2>
              <p>Activity across all programs and semesters.</p>

              {dashboardAssignments.length === 0 ? (
                <p>No assignment records available.</p>
              ) : (
                <>
                  <p style={{ color: "#777", fontSize: "13px" }}>
                    Recently listed assignments
                  </p>

                  {assignments
                    .slice(-5)
                    .reverse()
                    .map((assignment) => (
                      <p key={assignment.id}>
                        {assignment.student_name}: {assignment.title} (
                        {assignment.status})
                      </p>
                    ))}
                </>
              )}
            </section>
          </>
        )}

        {page === "Students" && (
          <>
            <section className="panel">
              <h2>Add New Student</h2>

              <form onSubmit={addStudent}>
                <input
                  type="text"
                  placeholder="Student Name"
                  value={newName}
                  onChange={(event) => setNewName(event.target.value)}
                  required
                />

                <input
                  type="email"
                  placeholder="Student Email"
                  value={newEmail}
                  onChange={(event) => setNewEmail(event.target.value)}
                  required
                />

                <StudentEnrollment
                  key={enrollmentKey}
                  programs={programs}
                  semesters={semesters}
                  value={newSemester}
                  onChange={setNewSemester}
                />

                <button type="submit">Add Student</button>
              </form>
            </section>

            <section className="panel">
              <h2>Student List</h2>
<div
  style={{
    display: "flex",
    gap: "12px",
    flexWrap: "wrap",
    marginBottom: "16px",
  }}
>
  <select
    aria-label="Filter students by program"
    value={studentProgramFilter}
    onChange={(event) => {
      setStudentProgramFilter(event.target.value);
      setStudentSemesterFilter("");
    }}
    style={{ flex: "1 1 180px", padding: "12px" }}
  >
    <option value="">All Programs</option>
    <option value="unenrolled">Not Enrolled</option>

    {programs.map((program) => (
      <option key={program.id} value={program.id}>
        {program.name}
      </option>
    ))}
  </select>

  <select
    aria-label="Filter students by semester"
    value={studentSemesterFilter}
    disabled={studentProgramFilter === "unenrolled"}
    onChange={(event) =>
      setStudentSemesterFilter(event.target.value)
    }
    style={{ flex: "1 1 180px", padding: "12px" }}
  >
    <option value="">All Semesters</option>

    {availableFilterSemesters.map((semester) => (
      <option key={semester.id} value={semester.id}>
        {semester.season} {semester.year}
        {!studentProgramFilter
          ? ` (${programs.find(
              (program) => program.id === semester.program
            )?.name || "Unknown Program"})`
          : ""}
      </option>
    ))}
  </select>

  <button className="dashboard-secondary-button"
    type="button"
    onClick={() => {
      setStudentSearch("");
      setStudentProgramFilter("");
      setStudentSemesterFilter("");
    }}
  >
    Clear Filters
  </button>
</div>

<p style={{ color: "#777", marginBottom: "12px" }}>
  Showing {filteredStudents.length} of {students.length} students
</p>
              <input
                type="search"
                placeholder="Search students by name or email"
                value={studentSearch}
                onChange={(event) => setStudentSearch(event.target.value)}
                style={{
                  width: "100%",
                  padding: "12px",
                  marginBottom: "20px",
                  border: "1px solid #ccc",
                  borderRadius: "6px",
                  boxSizing: "border-box",
                  backgroundColor: "#fff",
                  color: "#222",
                }}
              />

              <div style={{ overflowX: "auto" }}>
                <table>
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Program</th>
                      <th>Semester</th>
                      <th>Progress</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>

                  <tbody>
                    {filteredStudents.map((student) => {
                      const progress = getStudentProgress(student.id);
                      const isEditing = editingStudentId === student.id;
                      const isSaving = savingStudentId === student.id;
                      const isDeleting = deletingStudentId === student.id;

                      return (
                        <tr key={student.id}>
                          <td>
                            {isEditing ? (
                              <input
                                type="text"
                                aria-label="Edit student name"
                                value={editName}
                                onChange={(event) =>
                                  setEditName(event.target.value)
                                }
                                required
                              />
                            ) : (
                              <span className="student-identity"><span className="student-avatar">{student.name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase()}</span>{student.name}</span>
                            )}
                          </td>

                          <td>
                            {isEditing ? (
                              <input
                                type="email"
                                aria-label="Edit student email"
                                value={editEmail}
                                onChange={(event) =>
                                  setEditEmail(event.target.value)
                                }
                                required
                              />
                            ) : (
                              student.email
                            )}
                          </td>

                          <td>{student.program_name || "Not enrolled"}</td>

                          <td>
                            {isEditing ? (
                              <StudentEnrollment
                                key={student.id}
                                programs={programs}
                                semesters={semesters}
                                value={editSemester}
                                onChange={setEditSemester}
                                disabled={isSaving}
                              />
                            ) : (
                              student.semester_name || "Not assigned"
                            )}
                          </td>

                          <td>{progress.percentage}%</td>
                          <td><span className="status-pill" data-status={progress.status}>{progress.status}</span></td>

                          <td>
                            <div
                              style={{
                                display: "flex",
                                gap: "8px",
                                flexWrap: "wrap",
                              }}
                            >
                              {isEditing ? (
                                <>
                                  <button
                                    type="button"
                                    disabled={isSaving}
                                    onClick={() =>
                                      saveStudent(student.id)
                                    }
                                  >
                                    {isSaving ? "Saving..." : "Save"}
                                  </button>

                                  <button
                                    type="button"
                                    disabled={isSaving}
                                    onClick={cancelEditingStudent}
                                  >
                                    Cancel
                                  </button>
                                </>
                              ) : (
                                <>
                                  <button
                                    type="button"
                                    disabled={
                                      editingStudentId !== null ||
                                      deletingStudentId !== null
                                    }
                                    onClick={() =>
                                      startEditingStudent(student)
                                    }
                                  >
                                    Edit
                                  </button>

                                  
{profile?.role === "Administrator" && (
  <StudentAccount
    student={student}
    onCreated={() => window.location.reload()}
  />
)}

<button
                                    type="button"
                                    disabled={
                                      editingStudentId !== null ||
                                      deletingStudentId !== null
                                    }
                                    onClick={() => deleteStudent(student)}
                                    style={{ color: "#b42318" }}
                                  >
                                    {isDeleting ? "Deleting..." : "Delete"}
                                  </button>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {filteredStudents.length === 0 && (
                <p>No students found.</p>
              )}
            </section>
          </>
        )}

        {page === "Assignments" && (
          <>
            <section className="panel">
              <h2>Add New Assignment</h2>

              <form className="assignment-create-form" onSubmit={addAssignment}>
                <label className="assignment-title-field">
                  Assignment title
                  <input
                    type="text"
                    name="title"
                    placeholder="Enter assignment title"
                    value={assignmentTitle}
                    onChange={event => setAssignmentTitle(event.target.value)}
                    required
                  />
                </label>

                <label>
                  Assigned student
                  <select
                    name="student"
                    value={assignmentStudent}
                    onChange={event => setAssignmentStudent(event.target.value)}
                    required
                  >
                    <option value="">Select Student</option>
                    {students.map(student => (
                      <option key={student.id} value={student.id}>
                        {student.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Assignment week
                  <input
                    type="number"
                    name="week"
                    min={1}
                    max={52}
                    defaultValue={1}
                    required
                  />
                </label>

                <label>
                  Due date
                  <input
                    type="date"
                    name="due_date"
                    value={assignmentDueDate}
                    onChange={event => setAssignmentDueDate(event.target.value)}
                    required
                  />
                </label>

                <label>
                  Status
                  <select
                    name="status"
                    value={assignmentStatus}
                    onChange={event => setAssignmentStatus(event.target.value)}
                  >
                    <option value="Pending">Pending</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Completed">Completed</option>
                  </select>
                </label>

                <button type="submit">Add Assignment</button>
              </form>
            </section>

            <section className="panel">
              <h2>Assignment List</h2>

              <div style={{
                display: "flex",
                gap: "12px",
                flexWrap: "wrap",
                marginBottom: "16px"
              }}>
                <select
                  aria-label="Filter assignments by program"
                  value={assignmentProgramFilter}
                  onChange={(event) => {
                    setAssignmentProgramFilter(event.target.value);
                    setAssignmentSemesterFilter("");
                  }}
                  style={{
                    flex: "1 1 180px",
                    height: "44px",
                    minHeight: "44px",
                    maxHeight: "44px",
                    boxSizing: "border-box"
                  }}
                >
                  <option value="">All Programs</option>
                  <option value="unassigned">Not Assigned</option>
                  {programs.map((program) => (
                    <option key={program.id} value={program.id}>
                      {program.name}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Filter assignments by semester"
                  value={assignmentSemesterFilter}
                  disabled={assignmentProgramFilter === "unassigned"}
                  onChange={(event) =>
                    setAssignmentSemesterFilter(event.target.value)
                  }
                  style={{
                    flex: "1 1 180px",
                    height: "44px",
                    minHeight: "44px",
                    maxHeight: "44px",
                    boxSizing: "border-box"
                  }}
                >
                  <option value="">All Semesters</option>
                  {assignmentFilterSemesters.map((semester) => (
                    <option key={semester.id} value={semester.id}>
                      {semester.season} {semester.year}
                      {!assignmentProgramFilter
                        ? ` (${programs.find(
                            (program) => program.id === semester.program
                          )?.name || "Unknown Program"})`
                        : ""}
                    </option>
                  ))}
                </select>

                <button className="dashboard-secondary-button"
                  type="button"
                  onClick={() => {
                    setAssignmentProgramFilter("");
                    setAssignmentSemesterFilter("");
                    setAssignmentSearch("");
                    setAssignmentFilter("All");
                  }}
                >
                  Clear Filters
                </button>
              </div>

              <div
                style={{
                  display: "flex",
                  gap: "12px",
                  marginBottom: "20px",
                  flexWrap: "wrap",
                }}
              >
                <input
                  type="search"
                  placeholder="Search by assignment or student"
                  aria-label="Search assignments"
                  value={assignmentSearch}
                  onChange={(event) =>
                    setAssignmentSearch(event.target.value)
                  }
                  style={{
                    flex: "1 1 250px",
                    minWidth: "200px",
                    padding: "12px",
                    border: "1px solid #ccc",
                    borderRadius: "6px",
                    boxSizing: "border-box",
                    backgroundColor: "#fff",
                    color: "#222",
                  }}
                />

                <select
                  aria-label="Filter assignments by status"
                  value={assignmentFilter}
                  onChange={(event) =>
                    setAssignmentFilter(event.target.value)
                  }
                  style={{
                    padding: "12px",
                    border: "1px solid #ccc",
                    borderRadius: "6px",
                    backgroundColor: "#fff",
                    color: "#222",
                  }}
                >
                  <option value="All">All Statuses</option>
                  <option value="Pending">Pending</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Completed">Completed</option>
                </select>
              </div>

              <p>
                Showing {filteredAssignments.length} of{" "}
                {assignments.length} assignments
              </p>

              <div style={{ overflowX: "auto" }}>
                <table>
                  <thead>
                    <tr>
                      <th>Assignment</th>
                      <th>Week</th>
                      <th>Assigned To</th>
                      <th>Program</th>
                      <th>Semester</th>
                      <th>Due Date</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>

                  <tbody>
                    {filteredAssignments.map((assignment) => {
                      const isEditing =
                        editingAssignmentId === assignment.id;
                      const isSaving =
                        savingAssignmentId === assignment.id;
                      const isDeleting =
                        deletingAssignmentId === assignment.id;

                      return (
                        <tr key={assignment.id}>
                          <td>
                            {isEditing ? (
                              <input
                                type="text"
                                aria-label="Edit assignment title"
                                value={editAssignmentTitle}
                                onChange={(event) =>
                                  setEditAssignmentTitle(event.target.value)
                                }
                              />
                            ) : (
                              assignment.title
                            )}
                          </td>

                          <td>
                            {isEditing ? (
                              <input
                                type="number"
                                min={1}
                                max={52}
                                aria-label="Edit assignment week"
                                value={editAssignmentWeek}
                                onChange={event => setEditAssignmentWeek(event.target.value)}
                                style={{ width: "80px" }}
                                required
                              />
                            ) : (
                              assignment.week ?? "Not set"
                            )}
                          </td>

                          <td>
                            {isEditing ? (
                              <select
                                aria-label="Edit assigned student"
                                value={editAssignmentStudent}
                                onChange={(event) =>
                                  setEditAssignmentStudent(event.target.value)
                                }
                              >
                                {students.map((student) => (
                                  <option
                                    key={student.id}
                                    value={student.id}
                                  >
                                    {student.name}
                                  </option>
                                ))}
                              </select>
                            ) : (
                              assignment.student_name
                            )}
                          </td>

                          <td>
                            {assignment.program_name || "Not assigned"}
                          </td>

                          <td>
                            {assignment.semester_name || "Not assigned"}
                          </td>

                          <td>
                            {isEditing ? (
                              <input
                                type="date"
                                aria-label="Edit assignment due date"
                                value={editAssignmentDueDate}
                                onChange={(event) =>
                                  setEditAssignmentDueDate(event.target.value)
                                }
                              />
                            ) : (
                              assignment.due_date
                            )}
                          </td>

                          <td>
                            <select
                              aria-label={`Status for ${assignment.title}`}
                              value={
                                isEditing
                                  ? editAssignmentStatus
                                  : assignment.status
                              }
                              disabled={!isEditing && isSaving}
                              onChange={(event) => {
                                if (isEditing) {
                                  setEditAssignmentStatus(event.target.value);
                                } else {
                                  updateAssignmentStatus(
                                    assignment.id,
                                    event.target.value
                                  );
                                }
                              }}
                            >
                              <option value="Pending">Pending</option>
                              <option value="In Progress">In Progress</option>
                              <option value="Completed">Completed</option>
                            </select>
                            <OverdueIndicator
                              dueDate={assignment.due_date}
                              status={assignment.status}
                            />
                          </td>

                          <td>
                            <div
                              style={{
                                display: "flex",
                                gap: "8px",
                                flexWrap: "wrap",
                              }}
                            >
                              {isEditing ? (
                                <>
                                  <button
                                    type="button"
                                    disabled={isSaving}
                                    onClick={() =>
                                      saveAssignment(assignment.id)
                                    }
                                  >
                                    {isSaving ? "Saving..." : "Save"}
                                  </button>

                                  <button
                                    type="button"
                                    disabled={isSaving}
                                    onClick={cancelEditingAssignment}
                                  >
                                    Cancel
                                  </button>
                                </>
                              ) : (
                                <>
                                  <button
                                    type="button"
                                    disabled={
                                      editingAssignmentId !== null ||
                                      deletingAssignmentId !== null ||
                                      savingAssignmentId !== null
                                    }
                                    onClick={() =>
                                      startEditingAssignment(assignment)
                                    }
                                  >
                                    Edit
                                  </button>

                                  <button
                                    type="button"
                                    disabled={
                                      editingAssignmentId !== null ||
                                      deletingAssignmentId !== null ||
                                      savingAssignmentId !== null
                                    }
                                    onClick={() =>
                                      deleteAssignment(assignment)
                                    }
                                    style={{ color: "#b42318" }}
                                  >
                                    {isDeleting ? "Deleting..." : "Delete"}
                                  </button>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {filteredAssignments.length === 0 && (
                <p>No assignments match your search or filter.</p>
              )}
            </section>
          </>
        )}

        {page === "Document Reviews" && <DocumentReviews />}
        {page === "Messages" && <Messages />}

        {page === "Progress" && (
          <>
            <section className="panel">
              <h2>Student Progress Details</h2>

              <div style={{
                display: "flex",
                gap: "12px",
                flexWrap: "wrap",
                marginBottom: "16px"
              }}>
                <select
                  aria-label="Filter progress by program"
                  value={progressProgramFilter}
                  onChange={(event) => {
                    setProgressProgramFilter(event.target.value);
                    setProgressSemesterFilter("");
                  }}
                  style={{
                    flex: "1 1 180px",
                    height: "44px",
                    minHeight: "44px",
                    maxHeight: "44px",
                    boxSizing: "border-box"
                  }}
                >
                  <option value="">All Programs</option>
                  <option value="unenrolled">Not Enrolled</option>
                  {programs.map((program) => (
                    <option key={program.id} value={program.id}>
                      {program.name}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Filter progress by semester"
                  value={progressSemesterFilter}
                  disabled={progressProgramFilter === "unenrolled"}
                  onChange={(event) =>
                    setProgressSemesterFilter(event.target.value)
                  }
                  style={{
                    flex: "1 1 180px",
                    height: "44px",
                    minHeight: "44px",
                    maxHeight: "44px",
                    boxSizing: "border-box"
                  }}
                >
                  <option value="">All Semesters</option>
                  {progressFilterSemesters.map((semester) => (
                    <option key={semester.id} value={semester.id}>
                      {semester.season} {semester.year}
                      {!progressProgramFilter
                        ? ` (${programs.find(
                            (program) => program.id === semester.program
                          )?.name || "Unknown Program"})`
                        : ""}
                    </option>
                  ))}
                </select>

                <button className="dashboard-secondary-button"
                  type="button"
                  onClick={() => {
                    setProgressProgramFilter("");
                    setProgressSemesterFilter("");
                    setProgressSearch("");
                    setProgressFilter("All");
                  }}
                >
                  Clear Filters
                </button>
              </div>

              <p>
                Monitor each student's assignments, completion rate,
                and outstanding work.
              </p>

              <div
                style={{
                  display: "flex",
                  gap: "12px",
                  flexWrap: "wrap",
                  marginBottom: "20px",
                }}
              >
                <input
                  type="search"
                  placeholder="Search students by name or email"
                  aria-label="Search student progress"
                  value={progressSearch}
                  onChange={(event) =>
                    setProgressSearch(event.target.value)
                  }
                  style={{
                    flex: "1 1 250px",
                    minWidth: "200px",
                    padding: "12px",
                    border: "1px solid #ccc",
                    borderRadius: "6px",
                    backgroundColor: "#fff",
                    color: "#222",
                  }}
                />

                <select
                  aria-label="Filter students by progress"
                  value={progressFilter}
                  onChange={(event) =>
                    setProgressFilter(event.target.value)
                  }
                  style={{
                    padding: "12px",
                    border: "1px solid #ccc",
                    borderRadius: "6px",
                    backgroundColor: "#fff",
                    color: "#222",
                  }}
                >
                  <option value="All">All Progress</option>
                  <option value="Not Started">Not Started</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Completed">Completed</option>
                </select>

                <select
                  aria-label="Sort students"
                  value={progressSort}
                  onChange={(event) =>
                    setProgressSort(event.target.value as ProgressSort)
                  }
                  style={{
                    padding: "12px",
                    border: "1px solid #ccc",
                    borderRadius: "6px",
                    backgroundColor: "#fff",
                    color: "#222",
                  }}
                >
                  <option value="name-asc">Name A–Z</option>
                  <option value="name-desc">Name Z–A</option>
                  <option value="progress-asc">Lowest Progress First</option>
                  <option value="progress-desc">Highest Progress First</option>
                </select>
              </div>

              <p>
                Showing {filteredProgressStudents.length} of{" "}
                {students.length} students
              </p>

              <button
                type="button"
                onClick={exportProgressCSV}
                style={{
                  backgroundColor: colors.green,
                  color: "#fff",
                  padding: "12px 20px",
                  border: "none",
                  borderRadius: "6px",
                  fontWeight: "bold",
                  cursor: "pointer",
                  marginTop: "10px",
                }}
              >
                Export Progress Report (CSV)
              </button>

              <p style={{ color: "#777", fontSize: "13px" }}>
                The report follows your current search, filter,
                and sorting selections.
              </p>
            </section>

            {filteredProgressStudents.map((student) => {
              const progress = getStudentProgress(student.id);

              const studentAssignments = assignments
                .filter(
                  (assignment) => assignment.student === student.id
                )
                .sort((a, b) =>
                  a.due_date.localeCompare(b.due_date)
                );

              const isExpanded = expandedStudentId === student.id;

              return (
                <section className="panel" key={student.id}>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: "16px",
                      flexWrap: "wrap",
                    }}
                  >
                    <div>
                      <h2 style={{ marginBottom: "6px" }}>
                        {student.name}
                      </h2>
                      <p style={{ color: "#777" }}>
                        {student.email}
                      </p>
                    </div>

                    <span
                      style={{
                        color: statusColor(progress.status),
                        fontWeight: "bold",
                        padding: "8px 12px",
                        backgroundColor: "#f5f6f8",
                        borderRadius: "6px",
                      }}
                    >
                      {progress.status}
                    </span>
                  </div>

                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      marginBottom: "8px",
                    }}
                  >
                    <strong>Assignment Completion</strong>
                    <strong>{progress.percentage}%</strong>
                  </div>

                  <div
                    style={{
                      width: "100%",
                      height: "14px",
                      backgroundColor: colors.gray,
                      borderRadius: "8px",
                      overflow: "hidden",
                    }}
                  >
                    <div
                      style={progressBarStyle(progress.percentage)}
                    />
                  </div>

                  <p style={{ marginTop: "12px" }}>
                    {progress.completed} of {progress.total} assignments
                    completed
                  </p>

                  <button className="dashboard-secondary-button"
                    type="button"
                    onClick={() =>
                      setExpandedStudentId(
                        isExpanded ? null : student.id
                      )
                    }
                    aria-expanded={isExpanded}
                  >
                    {isExpanded
                      ? "Hide Assignments"
                      : "View Assignments"}
                  </button>

                  {isExpanded && (
                    <div style={{ marginTop: "20px" }}>
                      <h3>Assignment Breakdown</h3>

                      {studentAssignments.length === 0 ? (
                        <p>
                          No assignments have been assigned to this
                          student yet.
                        </p>
                      ) : (
                        <div style={{ overflowX: "auto" }}>
                          <table>
                            <thead>
                              <tr>
                                <th>Assignment</th>
                                <th>Due Date</th>
                                <th>Status</th>
                              </tr>
                            </thead>

                            <tbody>
                              {studentAssignments.map((assignment) => {
                                const isOverdue =
                                  assignment.status !== "Completed" &&
                                  assignment.due_date < today;

                                return (
                                  <tr key={assignment.id}>
                                    <td>{assignment.title}</td>
                                    <td>{assignment.due_date}</td>
                                    <td>
                                      <span
                                        style={{
                                          color: isOverdue
                                            ? colors.red
                                            : statusColor(assignment.status),
                                          fontWeight: "bold",
                                        }}
                                      >
                                        {assignment.status}
                                        {isOverdue ? " (Overdue)" : ""}
                                      </span>
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  )}
                </section>
              );
            })}

            {filteredProgressStudents.length === 0 && (
              <section className="panel">
                <p>No students match your search or progress filter.</p>
              </section>
            )}
          </>
        )}
      </main>
    </div>
  );
}

export default App;




