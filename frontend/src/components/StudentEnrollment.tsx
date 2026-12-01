import { useState } from "react";

export type EnrollmentProgram = {
  id: number;
  name: string;
  code: string;
  is_active: boolean;
};

export type EnrollmentSemester = {
  id: number;
  program: number;
  season: string;
  year: number;
  is_active: boolean;
};

type Props = {
  programs: EnrollmentProgram[];
  semesters: EnrollmentSemester[];
  value: number | null;
  onChange: (semesterId: number | null) => void;
  disabled?: boolean;
};

export default function StudentEnrollment({
  programs,
  semesters,
  value,
  onChange,
  disabled = false,
}: Props) {
  const selectedSemester = semesters.find(
    (semester) => semester.id === value
  );

  const [selectedProgram, setSelectedProgram] =
    useState<number | null>(
      selectedSemester?.program ?? null
    );

  const programId =
    selectedSemester?.program ?? selectedProgram;

  const availablePrograms = programs.filter(
    (program) =>
      program.is_active || program.id === programId
  );

  const availableSemesters = semesters.filter(
    (semester) =>
      semester.program === programId &&
      (semester.is_active || semester.id === value)
  );

  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns:
          "repeat(auto-fit, minmax(150px, 1fr))",
        gap: "12px",
        width: "100%",
      }}
    >
      <label
        style={{
          display: "flex",
          flexDirection: "column",
          gap: "6px",
        }}
      >
        Program

        <select
          value={programId ?? ""}
          disabled={disabled}
          onChange={(event) => {
            const id = event.target.value
              ? Number(event.target.value)
              : null;

            setSelectedProgram(id);
            onChange(null);
          }}
          style={{
            width: "100%",
            height: "44px",
minHeight: "44px",
maxHeight: "44px",
boxSizing: "border-box",
            padding: "10px",
            border: "1px solid #d5ddd8",
            borderRadius: "8px",
            backgroundColor: "#ffffff",
            color: "#18382e",
          }}
        >
          <option value="">Select program</option>

          {availablePrograms.map((program) => (
            <option
              key={program.id}
              value={program.id}
            >
              {program.name}
              {!program.is_active
                ? " (Inactive)"
                : ""}
            </option>
          ))}
        </select>
      </label>

      <label
        style={{
          display: "flex",
          flexDirection: "column",
          gap: "6px",
        }}
      >
        Semester

        <select
          value={value ?? ""}
          disabled={disabled || !programId}
          onChange={(event) =>
            onChange(
              event.target.value
                ? Number(event.target.value)
                : null
            )
          }
          style={{
            width: "100%",
            height: "44px",
minHeight: "44px",
maxHeight: "44px",
boxSizing: "border-box",
            padding: "10px",
            border: "1px solid #d5ddd8",
            borderRadius: "8px",
            backgroundColor: "#ffffff",
            color: "#18382e",
          }}
        >
          <option value="">
            {programId
              ? "Select semester"
              : "Select program first"}
          </option>

          {availableSemesters.map((semester) => (
            <option
              key={semester.id}
              value={semester.id}
            >
              {semester.season} {semester.year}
              {!semester.is_active
                ? " (Inactive)"
                : ""}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}