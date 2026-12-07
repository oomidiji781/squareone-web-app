import { downloadDocument } from "../api/downloadDocument";
import { isAxiosError } from "axios";
import { useEffect, useState, type FormEvent } from "react";
import apiClient, { extractResults, type PaginatedResponse } from "../api/client";

type Assignment = { id: number; title: string };

type Submission = {
  id: number;
  title: string;
  filename: string;
  document_type: string;
  assignment: number | null;
  submitted_at: string;
  review_status: string;
  mentor_feedback: string;
  reviewed_at: string | null;
};

type SubmissionResponse = Submission[] | PaginatedResponse<Submission>;

const submissionsEndpoint = "/student-documents/";
const documentTypes = ["Resume", "Cover Letter", "Assignment"];
const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" });

function uploadError(error: unknown) {
  const data = isAxiosError(error) ? error.response?.data : undefined;
  if (!data || typeof data !== "object") return "Unable to upload your document. Try again.";

  const messages = ["title", "document_type", "assignment", "document", "non_field_errors", "detail"]
    .flatMap(field => {
      const value: unknown = data[field];
      return Array.isArray(value) ? value : [value];
    })
    .filter((value): value is string => typeof value === "string" && value.length > 0);
  return messages.join(" ") || "Unable to upload your document. Try again.";
}

export default function StudentDocuments({
  assignments,
  feedbackOnly,
}: {
  assignments: Assignment[];
  feedbackOnly: boolean;
}) {
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [uploadMessage, setUploadMessage] = useState("");
  const [uploadProblem, setUploadProblem] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (uploading) return;

    const form = event.currentTarget;
    const body = new FormData(form);
    const title = String(body.get("title") ?? "").trim();
    const file = body.get("document");
    setUploadMessage("");
    setUploadProblem("");

    if (!title) {
      setUploadProblem("Enter a document title.");
      return;
    }
    if (!(file instanceof File) || !/\.(pdf|docx)$/i.test(file.name) || file.size === 0) {
      setUploadProblem("Choose a nonempty PDF or DOCX file.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setUploadProblem("File size must not exceed 10 MB.");
      return;
    }

    body.set("title", title);
    if (!body.get("assignment")) body.delete("assignment");
    setUploading(true);
    try {
      await apiClient.post(submissionsEndpoint, body, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      form.reset();
      setUploadMessage("Document submitted.");
      setPage(1);
      setRevision(value => value + 1);
    } catch (error) {
      setUploadProblem(uploadError(error));
    } finally {
      setUploading(false);
    }
  }

  return (
    <>
      {!feedbackOnly && (
        <section className="sp-card">
          <h2>Upload a Document</h2>
          <form onSubmit={submit}>
            <fieldset className="sp-document-fields" disabled={uploading}>
              <label>
                Document type
                <select name="document_type">
                  {documentTypes.map(type => <option key={type}>{type}</option>)}
                </select>
              </label>
              <label>
                Title
                <input name="title" maxLength={200} required />
              </label>
              <label>
                Associated assignment (optional)
                <select name="assignment">
                  <option value="">None</option>
                  {assignments.map(assignment => (
                    <option key={assignment.id} value={assignment.id}>{assignment.title}</option>
                  ))}
                </select>
              </label>
              <label>
                File (PDF or DOCX, up to 10 MB)
                <input name="document" type="file" accept=".pdf,.docx" required />
              </label>
              <button className="sp-document-button" type="submit">
                {uploading ? "Uploading…" : "Upload document"}
              </button>
            </fieldset>
          </form>
          {uploadProblem && <p role="alert">{uploadProblem}</p>}
          {uploadMessage && <p role="status">{uploadMessage}</p>}
        </section>
      )}
      <SubmissionList
        key={`${page}-${revision}`}
        page={page}
        setPage={setPage}
        retry={() => setRevision(value => value + 1)}
        assignments={assignments}
        feedbackOnly={feedbackOnly}
      />
    </>
  );
}

function SubmissionList({
  page,
  setPage,
  retry,
  assignments,
  feedbackOnly,
}: {
  page: number;
  setPage: (page: number) => void;
  retry: () => void;
  assignments: Assignment[];
  feedbackOnly: boolean;
}) {
  const [data, setData] = useState<SubmissionResponse | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [downloading, setDownloading] = useState<number | null>(null);
  const [downloadProblem, setDownloadProblem] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    apiClient.get<SubmissionResponse>(submissionsEndpoint, {
      params: { page },
      signal: controller.signal,
    })
      .then(response => setData(response.data))
      .catch(() => {
        if (!controller.signal.aborted) setLoadFailed(true);
      });
    return () => controller.abort();
  }, [page]);

  async function download(submission: Submission) {
    setDownloading(submission.id);
    setDownloadProblem("");
    try {
      await downloadDocument(submission.id, submission.filename);
    } catch {
      setDownloadProblem(`Unable to download “${submission.title}”. Try again.`);
    } finally {
      setDownloading(null);
    }
  }

  const submissions = data ? extractResults(data) : [];
  const pagination = data && !Array.isArray(data) ? data : null;

  return (
    <section className="sp-card">
      <h2>{feedbackOnly ? "Feedback on Your Submissions" : "Submission History"}</h2>
      {!data && !loadFailed && <p role="status">Loading submissions…</p>}
      {loadFailed && (
        <>
          <p role="alert">Unable to load your submissions.</p>
          <button className="sp-document-button" onClick={retry}>Try again</button>
          {page > 1 && (
            <button className="sp-document-button" onClick={() => setPage(1)}>First page</button>
          )}
        </>
      )}
      {downloadProblem && <p role="alert">{downloadProblem}</p>}
      {data && submissions.length === 0 && <p>No documents submitted yet.</p>}
      {submissions.length > 0 && (
        <div className="sp-table-wrap">
          <table>
            <thead>
              <tr>
                <th scope="col">Document</th>
                <th scope="col">Submitted</th>
                <th scope="col">Review status</th>
                {feedbackOnly ? <th scope="col">Feedback</th> : <th scope="col">File</th>}
              </tr>
            </thead>
            <tbody>
              {submissions.map(submission => {
                const assignment = assignments.find(item => item.id === submission.assignment);
                return (
                  <tr key={submission.id}>
                    <td>
                      <strong>{submission.title}</strong>
                      <div>{submission.document_type}</div>
                      {submission.assignment !== null && (
                        <div>{assignment?.title ?? `Assignment #${submission.assignment}`}</div>
                      )}
                    </td>
                    <td>{dateFormat.format(new Date(submission.submitted_at))}</td>
                    <td>
                      {submission.review_status}
                      {feedbackOnly && submission.reviewed_at && (
                        <div>Reviewed {dateFormat.format(new Date(submission.reviewed_at))}</div>
                      )}
                    </td>
                    {feedbackOnly ? (
                      <td className="sp-document-feedback">
                        {submission.mentor_feedback || "No feedback yet."}
                      </td>
                    ) : (
                      <td>
                        <button
                          className="sp-document-button"
                          disabled={downloading !== null}
                          onClick={() => void download(submission)}
                          aria-label={`Download ${submission.filename}`}
                        >
                          {downloading === submission.id ? "Downloading…" : "Download"}
                        </button>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {pagination && (pagination.previous || pagination.next) && (
        <nav className="sp-document-pages" aria-label="Submission pages">
          <button className="sp-document-button" disabled={!pagination.previous} onClick={() => setPage(page - 1)}>
            Previous
          </button>
          <span>Page {page}</span>
          <button className="sp-document-button" disabled={!pagination.next} onClick={() => setPage(page + 1)}>
            Next
          </button>
        </nav>
      )}
    </section>
  );
}
