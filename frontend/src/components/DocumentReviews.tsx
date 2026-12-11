import "./ResponsiveSubmissions.css";
import { useEffect, useState, type FormEvent } from "react";
import { isAxiosError } from "axios";
import apiClient, { type PaginatedResponse, type Program, type Semester } from "../api/client";
import { downloadDocument } from "../api/downloadDocument";
import "./DocumentReviews.css";

const statuses = ["Submitted", "Under Review", "Revision Requested", "Approved"] as const;
type ReviewStatus = typeof statuses[number];

type Submission = {
  id: number;
  student_name: string;
  title: string;
  document_type: string;
  filename: string;
  submitted_at: string;
  reviewed_at: string | null;
  review_status: ReviewStatus;
  mentor_feedback: string;
};

type Filters = { program: string; semester: string; review_status: string };
type EnrollmentOptions = { programs: Program[]; semesters: Semester[] };

function requestError(error: unknown, fallback: string) {
  if (isAxiosError(error)) {
    if (error.response?.status === 403) return "Your account cannot access this document or review.";
    if (error.response?.status === 404) return "The requested page or document is unavailable.";
  }
  return fallback;
}

async function loadOptions<T>(endpoint: string, signal: AbortSignal) {
  const options: T[] = [];
  let page = 1;
  while (true) {
    const { data } = await apiClient.get<T[] | PaginatedResponse<T>>(endpoint, {
      params: { page },
      signal,
    });
    if (Array.isArray(data)) return data;
    options.push(...data.results);
    if (!data.next) return options;
    page += 1;
  }
}

export default function DocumentReviews() {
  const [filters, setFilters] = useState<Filters>({ program: "", semester: "", review_status: "" });
  const [options, setOptions] = useState<EnrollmentOptions | null>(null);
  const [optionsError, setOptionsError] = useState(false);
  const [optionsAttempt, setOptionsAttempt] = useState(0);
  const [page, setPage] = useState(1);
  const [listAttempt, setListAttempt] = useState(0);
  const [message, setMessage] = useState("");
  const [selected, setSelected] = useState<Submission | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      loadOptions<Program>("/programs/", controller.signal),
      loadOptions<Semester>("/semesters/", controller.signal),
    ]).then(([programs, semesters]) => {
      if (!controller.signal.aborted) setOptions({ programs, semesters });
    }).catch(() => {
      if (!controller.signal.aborted) setOptionsError(true);
    });
    return () => controller.abort();
  }, [optionsAttempt]);

  function changeFilter(field: keyof Filters, value: string) {
    setFilters({ ...filters, [field]: value, ...(field === "program" ? { semester: "" } : {}) });
    setPage(1);
    setMessage("");
  }

  const semesters = options?.semesters.filter(semester =>
    !filters.program || String(semester.program) === filters.program
  );

  return (
    <section className="panel document-reviews">
      <h2>Student submissions</h2>
      <div className="document-review-filters">
        <label>Program
          <select name="program" value={filters.program} disabled={!options || selected !== null} onChange={event => changeFilter("program", event.target.value)}>
            <option value="">All programs</option>
            {options?.programs.map(program => <option key={program.id} value={program.id}>{program.name}</option>)}
          </select>
        </label>
        <label>Semester
          <select name="semester" value={filters.semester} disabled={!options || selected !== null} onChange={event => changeFilter("semester", event.target.value)}>
            <option value="">All semesters</option>
            {semesters?.map(semester => (
              <option key={semester.id} value={semester.id}>
                {semester.season} {semester.year}{!filters.program && ` · ${options?.programs.find(program => program.id === semester.program)?.name ?? "Program unavailable"}`}
              </option>
            ))}
          </select>
        </label>
        <label>Status
          <select name="review_status" value={filters.review_status} disabled={selected !== null} onChange={event => changeFilter("review_status", event.target.value)}>
            <option value="">All statuses</option>
            {statuses.map(status => <option key={status}>{status}</option>)}
          </select>
        </label>
      </div>
      {!options && !optionsError && <p role="status">Loading programs and semesters…</p>}
      {optionsError && <div>
        <p role="alert">Unable to load programs and semesters.</p>
        <button onClick={() => { setOptionsError(false); setOptionsAttempt(optionsAttempt + 1); }}>Retry filters</button>
      </div>}
      {message && <p className="document-review-success" role="status">{message}</p>}
      <ReviewList
        key={JSON.stringify([filters, page, listAttempt])}
        filters={filters}
        page={page}
        setPage={setPage}
        retry={() => setListAttempt(attempt => attempt + 1)}
        selected={selected}
        setSelected={setSelected}
        onSaved={() => {
          setSelected(null);
          setMessage("Review saved.");
          setPage(1);
          setListAttempt(attempt => attempt + 1);
        }}
      />
    </section>
  );
}

function ReviewList({ filters, page, setPage, retry, selected, setSelected, onSaved }: {
  filters: Filters;
  page: number;
  setPage: (page: number) => void;
  retry: () => void;
  selected: Submission | null;
  setSelected: (submission: Submission | null) => void;
  onSaved: () => void;
}) {
  const [data, setData] = useState<PaginatedResponse<Submission> | null>(null);
  const [error, setError] = useState("");
  const [downloading, setDownloading] = useState<number | null>(null);
  const [downloadError, setDownloadError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    apiClient.get<PaginatedResponse<Submission>>("/documents/", {
      params: {
        page,
        program: filters.program || undefined,
        semester: filters.semester || undefined,
        review_status: filters.review_status || undefined,
      },
      signal: controller.signal,
    }).then(({ data }) => {
      if (!controller.signal.aborted) setData(data);
    }).catch(error => {
      if (!controller.signal.aborted) setError(requestError(error, "Unable to load submissions."));
    });
    return () => controller.abort();
  }, [filters, page]);

  async function download(submission: Submission) {
    setDownloading(submission.id);
    setDownloadError("");
    try {
      await downloadDocument(submission.id, submission.filename);
    } catch (error) {
      setDownloadError(requestError(error, `Unable to download “${submission.title}”. Try again.`));
    } finally {
      setDownloading(null);
    }
  }

  if (error) return <div>
    <p role="alert">{error}</p>
    <button onClick={retry}>Retry submissions</button>
    {page > 1 && <button onClick={() => setPage(1)}>First page</button>}
  </div>;
  if (!data) return <p role="status">Loading submissions…</p>;
  if (!data.results.length) return <p>No submissions match these filters.</p>;

  return (
    <>
      {downloadError && <p role="alert">{downloadError}</p>}
      {selected && <ReviewEditor
        key={selected.id}
        submission={selected}
        close={() => setSelected(null)}
        onSaved={onSaved}
      />}
      <div className="document-review-table">
        <table className="submission-table" role="table" aria-label="Student submissions">
          <thead role="rowgroup">
            <tr role="row"><th role="columnheader" scope="col">Student</th><th role="columnheader" scope="col">Document</th><th role="columnheader" scope="col">Submitted</th><th role="columnheader" scope="col">Status</th><th role="columnheader" scope="col">Actions</th></tr>
          </thead>
          <tbody role="rowgroup">{data.results.map(submission => (
            <tr role="row" key={submission.id}>
              <td role="cell"><span className="submission-field-label" aria-hidden="true">Student</span>{submission.student_name}</td>
              <td role="cell"><span className="submission-field-label" aria-hidden="true">Document</span><strong>{submission.title}</strong><small>{submission.document_type} · {submission.filename}</small></td>
              <td role="cell"><span className="submission-field-label" aria-hidden="true">Submitted</span>{new Date(submission.submitted_at).toLocaleDateString()}</td>
              <td role="cell"><span className="submission-field-label" aria-hidden="true">Status</span><span className="status-pill" data-status={submission.review_status}>{submission.review_status}</span></td>
              <td role="cell"><span className="submission-field-label" aria-hidden="true">Actions</span><div className="document-review-actions">
                <button disabled={downloading !== null} onClick={() => void download(submission)} aria-label={`Download ${submission.title}`}>
                  {downloading === submission.id ? "Downloading…" : "Download"}
                </button>
                <button disabled={selected !== null} onClick={() => setSelected(submission)} aria-label={`Review ${submission.title}`}>Review</button>
              </div></td>
            </tr>
          ))}</tbody>
        </table>
      </div>
      <nav aria-label="Submission pages" className="document-review-actions">
        <button disabled={!data.previous || selected !== null} onClick={() => setPage(page - 1)}>Previous</button>
        <span>Page {page} · {data.count} {data.count === 1 ? "submission" : "submissions"}</span>
        <button disabled={!data.next || selected !== null} onClick={() => setPage(page + 1)}>Next</button>
      </nav>
    </>
  );
}

function ReviewEditor({ submission, close, onSaved }: {
  submission: Submission;
  close: () => void;
  onSaved: () => void;
}) {
  const [review, setReview] = useState<Submission | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const endpoint = `/documents/${submission.id}/review/`;

  useEffect(() => {
    const controller = new AbortController();
    apiClient.get<Submission>(endpoint, { signal: controller.signal }).then(({ data }) => {
      if (!controller.signal.aborted) setReview(data);
    }).catch(error => {
      if (!controller.signal.aborted) setError(requestError(error, "Unable to load the review."));
    });
    return () => controller.abort();
  }, [endpoint, attempt]);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!review || saving) return;
    setSaving(true);
    setError("");
    try {
      await apiClient.patch(endpoint, {
        review_status: review.review_status,
        mentor_feedback: review.mentor_feedback,
      });
      onSaved();
    } catch (error) {
      setError(requestError(error, "Unable to save the review. Try again."));
      setSaving(false);
    }
  }

  return (
    <section className="document-review-editor" aria-label="Edit review">
      <h3>Review {submission.title}</h3>
      <p>{submission.student_name}</p>
      {error && <p role="alert">{error}</p>}
      {!review && !error && <p role="status">Loading review…</p>}
      {!review && error && <button onClick={() => { setError(""); setAttempt(attempt + 1); }}>Retry review</button>}
      {review && <form onSubmit={save}>
        {review.reviewed_at && <small>Last reviewed {new Date(review.reviewed_at).toLocaleString()}</small>}
        <label>Review status
          <select name="review_status" value={review.review_status} disabled={saving} onChange={event => setReview({ ...review, review_status: event.target.value as ReviewStatus })}>
            {statuses.map(status => <option key={status}>{status}</option>)}
          </select>
        </label>
        <label>Reviewer Feedback
          <textarea name="mentor_feedback" rows={5} value={review.mentor_feedback} disabled={saving} onChange={event => setReview({ ...review, mentor_feedback: event.target.value })} />
        </label>
        <button disabled={saving} type="submit">{saving ? "Saving…" : "Save review"}</button>
      </form>}
      <button type="button" disabled={saving} onClick={close}>Close review</button>
    </section>
  );
}
