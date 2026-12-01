
import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import axios from 'axios';
import apiClient, {
  getPrograms,
  getSemesters,
} from '../api/client';
import type { Program, Semester } from '../api/client';

type SemesterRecord = Semester & {
  start_date: string | null;
  end_date: string | null;
  is_active: boolean;
};

const emptyProgram = {
  name: '',
  code: '',
  description: '',
  is_active: true,
};

const emptySemester = {
  program: '',
  season: 'Fall',
  year: new Date().getFullYear(),
  start_date: '',
  end_date: '',
  is_active: true,
};

function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error) && error.response?.data) {
    const data = error.response.data;

    if (typeof data === 'string') return data;

    return Object.entries(data)
      .map(([key, value]) =>
        `${key}: ${Array.isArray(value) ? value.join(', ') : String(value)}`
      )
      .join(' ');
  }

  return 'Something went wrong. Please try again.';
}

export default function ProgramManagement() {
  const [programs, setPrograms] = useState<Program[]>([]);
  const [semesters, setSemesters] = useState<SemesterRecord[]>([]);

  const [programForm, setProgramForm] = useState(emptyProgram);
  const [semesterForm, setSemesterForm] = useState(emptySemester);

  const [editingProgram, setEditingProgram] = useState<number | null>(null);
  const [editingSemester, setEditingSemester] = useState<number | null>(null);

  const [selectedProgram, setSelectedProgram] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  async function loadData() {
    setLoading(true);

    try {
      const [programData, semesterData] = await Promise.all([
        getPrograms(),
        getSemesters(),
      ]);

      setPrograms(programData);
      setSemesters(semesterData as SemesterRecord[]);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadData();
  }, []);

  async function saveProgram(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError('');
    setMessage('');

    try {
      const payload = {
        ...programForm,
        name: programForm.name.trim(),
        code: programForm.code.trim().toUpperCase(),
      };

      if (editingProgram !== null) {
        await apiClient.patch(
          `/programs/${editingProgram}/`,
          payload
        );
        setMessage('Program updated successfully.');
      } else {
        await apiClient.post('/programs/', payload);
        setMessage('Program created successfully.');
      }

      setProgramForm(emptyProgram);
      setEditingProgram(null);
      await loadData();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function saveSemester(event: FormEvent) {
    event.preventDefault();
    setError('');
    setMessage('');

    if (
      semesterForm.start_date &&
      semesterForm.end_date &&
      semesterForm.end_date < semesterForm.start_date
    ) {
      setError('End date cannot be before start date.');
      return;
    }

    setSaving(true);

    try {
      const payload = {
        ...semesterForm,
        program: Number(semesterForm.program),
        year: Number(semesterForm.year),
        start_date: semesterForm.start_date || null,
        end_date: semesterForm.end_date || null,
      };

      if (editingSemester !== null) {
        await apiClient.patch(
          `/semesters/${editingSemester}/`,
          payload
        );
        setMessage('Semester updated successfully.');
      } else {
        await apiClient.post('/semesters/', payload);
        setMessage('Semester created successfully.');
      }

      setSemesterForm(emptySemester);
      setEditingSemester(null);
      await loadData();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  function editProgram(program: Program) {
    setEditingProgram(program.id);
    setProgramForm({
      name: program.name,
      code: program.code,
      description: program.description,
      is_active: program.is_active,
    });
  }

  function editSemester(semester: SemesterRecord) {
    setEditingSemester(semester.id);
    setSemesterForm({
      program: String(semester.program),
      season: semester.season,
      year: semester.year,
      start_date: semester.start_date || '',
      end_date: semester.end_date || '',
      is_active: semester.is_active,
    });
  }

  async function toggleStatus(
    resource: 'programs' | 'semesters',
    id: number,
    active: boolean
  ) {
    const action = active ? 'deactivate' : 'activate';

    if (!window.confirm(`Are you sure you want to ${action} this record?`)) {
      return;
    }

    setSaving(true);
    setError('');
    setMessage('');

    try {
      await apiClient.patch(`/${resource}/${id}/`, {
        is_active: !active,
      });

      setMessage('Status updated successfully.');
      await loadData();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  function programName(id: number) {
    return programs.find((program) => program.id === id)?.name
      || 'Unknown Program';
  }

  const filteredPrograms = programs.filter((program) =>
    `${program.name} ${program.code}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const filteredSemesters = semesters.filter((semester) =>
    !selectedProgram ||
    semester.program === Number(selectedProgram)
  );

  return (
    <div className="program-management">
      <div className="pm-heading">
        <div>
          <h1>Program & Semester Management</h1>
          <p>Organize programs, academic terms, and student cohorts.</p>
        </div>

        <button onClick={loadData} disabled={loading || saving}>
          Refresh
        </button>
      </div>

      {error && <div className="pm-error" role="alert">{error}</div>}
      {message && <div className="pm-success" role="status">{message}</div>}

      <div className="pm-stats">
        <div className="pm-card">
          <p>Total Programs</p>
          <h2>{programs.length}</h2>
        </div>

        <div className="pm-card">
          <p>Active Programs</p>
          <h2>{programs.filter((p) => p.is_active).length}</h2>
        </div>

        <div className="pm-card">
          <p>Total Semesters</p>
          <h2>{semesters.length}</h2>
        </div>

        <div className="pm-card">
          <p>Active Semesters</p>
          <h2>{semesters.filter((s) => s.is_active).length}</h2>
        </div>
      </div>

      <div className="pm-forms">
        <form className="pm-card" onSubmit={saveProgram}>
          <h2>{editingProgram !== null ? 'Edit Program' : 'Create Program'}</h2>

          <label>
            Program Name
            <input
              required
              maxLength={150}
              placeholder="Enter program name"
              value={programForm.name}
              onChange={(e) =>
                setProgramForm({ ...programForm, name: e.target.value })
              }
            />
          </label>

          <label>
            Program Code
            <input
              required
              maxLength={20}
              placeholder="Enter program code"
              value={programForm.code}
              onChange={(e) =>
                setProgramForm({ ...programForm, code: e.target.value })
              }
            />
          </label>

          <label>
            Description
            <textarea
              rows={3}
              placeholder="Describe the program"
              value={programForm.description}
              onChange={(e) =>
                setProgramForm({
                  ...programForm,
                  description: e.target.value,
                })
              }
            />
          </label>

          <label className="pm-checkbox">
            <input
              type="checkbox"
              checked={programForm.is_active}
              onChange={(e) =>
                setProgramForm({
                  ...programForm,
                  is_active: e.target.checked,
                })
              }
            />
            Active Program
          </label>

          <div className="pm-actions">
            <button type="submit" disabled={saving}>
              {editingProgram !== null ? 'Save Changes' : 'Create Program'}
            </button>

            {editingProgram !== null && (
              <button
                type="button"
                onClick={() => {
                  setEditingProgram(null);
                  setProgramForm(emptyProgram);
                }}
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        <form className="pm-card" onSubmit={saveSemester}>
          <h2>{editingSemester !== null ? 'Edit Semester' : 'Create Semester'}</h2>

          <label>
            Program
            <select
              required
              value={semesterForm.program}
              onChange={(e) =>
                setSemesterForm({
                  ...semesterForm,
                  program: e.target.value,
                })
              }
            >
              <option value="">Select a program</option>
              {programs.map((program) => (
                <option key={program.id} value={program.id}>
                  {program.name}
                  {!program.is_active ? ' (Inactive)' : ''}
                </option>
              ))}
            </select>
          </label>

          <label>
            Season
            <select
              value={semesterForm.season}
              onChange={(e) =>
                setSemesterForm({
                  ...semesterForm,
                  season: e.target.value,
                })
              }
            >
              {['Winter', 'Spring', 'Summer', 'Fall'].map((season) => (
                <option key={season} value={season}>{season}</option>
              ))}
            </select>
          </label>

          <label>
            Year
            <input
              type="number"
              required
              min={2000}
              max={2100}
              value={semesterForm.year}
              onChange={(e) =>
                setSemesterForm({
                  ...semesterForm,
                  year: Number(e.target.value),
                })
              }
            />
          </label>

          <div className="pm-dates">
            <label>
              Start Date
              <input
                type="date"
                value={semesterForm.start_date}
                onChange={(e) =>
                  setSemesterForm({
                    ...semesterForm,
                    start_date: e.target.value,
                  })
                }
              />
            </label>

            <label>
              End Date
              <input
                type="date"
                value={semesterForm.end_date}
                onChange={(e) =>
                  setSemesterForm({
                    ...semesterForm,
                    end_date: e.target.value,
                  })
                }
              />
            </label>
          </div>

          <label className="pm-checkbox">
            <input
              type="checkbox"
              checked={semesterForm.is_active}
              onChange={(e) =>
                setSemesterForm({
                  ...semesterForm,
                  is_active: e.target.checked,
                })
              }
            />
            Active Semester
          </label>

          <div className="pm-actions">
            <button
              type="submit"
              disabled={saving || programs.length === 0}
            >
              {editingSemester !== null ? 'Save Changes' : 'Create Semester'}
            </button>

            {editingSemester !== null && (
              <button
                type="button"
                onClick={() => {
                  setEditingSemester(null);
                  setSemesterForm(emptySemester);
                }}
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>

      <section className="pm-card">
        <div className="pm-heading">
          <h2>Existing Programs</h2>

          <input
            placeholder="Search programs..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="pm-table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Program</th>
                <th>Code</th>
                <th>Description</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {filteredPrograms.map((program) => (
                <tr key={program.id}>
                  <td>{program.name}</td>
                  <td>{program.code}</td>
                  <td>{program.description || 'None'}</td>
                  <td>
                    <span className={program.is_active ? 'pm-active' : 'pm-inactive'}>
                      {program.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td>
                    <div className="pm-actions">
                      <button onClick={() => editProgram(program)}>
                        Edit
                      </button>
                      <button
                        disabled={saving}
                        onClick={() =>
                          toggleStatus('programs', program.id, program.is_active)
                        }
                      >
                        {program.is_active ? 'Deactivate' : 'Activate'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {filteredPrograms.length === 0 && (
                <tr>
                  <td colSpan={5}>
                    {loading ? 'Loading programs...' : 'No programs found.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="pm-card">
        <div className="pm-heading">
          <h2>Existing Semesters</h2>

          <select
            value={selectedProgram}
            onChange={(e) => setSelectedProgram(e.target.value)}
          >
            <option value="">All Programs</option>
            {programs.map((program) => (
              <option key={program.id} value={program.id}>
                {program.name}
              </option>
            ))}
          </select>
        </div>

        <div className="pm-table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Program</th>
                <th>Semester</th>
                <th>Start Date</th>
                <th>End Date</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {filteredSemesters.map((semester) => (
                <tr key={semester.id}>
                  <td>{programName(semester.program)}</td>
                  <td>{semester.season} {semester.year}</td>
                  <td>{semester.start_date || 'Not set'}</td>
                  <td>{semester.end_date || 'Not set'}</td>
                  <td>
                    <span className={semester.is_active ? 'pm-active' : 'pm-inactive'}>
                      {semester.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td>
                    <div className="pm-actions">
                      <button onClick={() => editSemester(semester)}>
                        Edit
                      </button>
                      <button
                        disabled={saving}
                        onClick={() =>
                          toggleStatus('semesters', semester.id, semester.is_active)
                        }
                      >
                        {semester.is_active ? 'Deactivate' : 'Activate'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {filteredSemesters.length === 0 && (
                <tr>
                  <td colSpan={6}>
                    {loading ? 'Loading semesters...' : 'No semesters found.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
