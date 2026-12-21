"use client";

import { useState } from "react";
import { assignTutor } from "@/actions/contracts";
import SubmitButton from "@/components/SubmitButton";

type TutorOption = {
  id: string;
  name: string;
  area: string;
  subjects: string[];
  hourlyRate: string;
};

export default function AssignmentForm({
  requestId,
  tutors,
  commission,
  currency,
  today,
}: {
  requestId: string;
  tutors: TutorOption[];
  commission: string;
  currency: string;
  today: string;
}) {
  const [selectedId, setSelectedId] = useState("");
  const [rate, setRate] = useState("");
  const [search, setSearch] = useState("");
  const [subjectFilter, setSubjectFilter] = useState("");
  const [areaFilter, setAreaFilter] = useState("");
  const [isOpen, setIsOpen] = useState(false);

  function chooseTutor(id: string) {
    setSelectedId(id);

    const selected = tutors.find(
      (tutor) => tutor.id === id
    );

    setRate(selected?.hourlyRate || "");
  }

  function resetSelection() {
    setSelectedId("");
    setRate("");
  }

  const normalize = (value: string) =>
    value.trim().toLowerCase();

  const subjects = [...new Set(
    tutors.flatMap((tutor) => tutor.subjects)
  )].sort((a, b) => a.localeCompare(b));

  const areas = [...new Set(
    tutors.flatMap((tutor) =>
      tutor.area.split(/[,;]/)
        .map((area) => area.trim())
        .filter(Boolean)
    )
  )].sort((a, b) => a.localeCompare(b));

  const filteredTutors = tutors.filter((tutor) => {
    const query = normalize(search);

    const matchesSearch = !query || [
      tutor.name,
      tutor.area,
      ...tutor.subjects,
    ].some((value) => normalize(value).includes(query));

    const matchesSubject = !subjectFilter ||
      tutor.subjects.some((subject) =>
        normalize(subject) === normalize(subjectFilter)
      );

    const matchesArea = !areaFilter ||
      tutor.area.split(/[,;]/).some((area) =>
        normalize(area) === normalize(areaFilter)
      );

    return matchesSearch && matchesSubject && matchesArea;
  });

  const hasSearchTerm = normalize(search).length > 0;

  return (
    <>
      <button
        type="button"
        className="btn"
        onClick={() => setIsOpen(true)}
      >
        Assign tutor
      </button>

      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
          role="presentation"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby={`assignment-title-${requestId}`}
            className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2
                  id={`assignment-title-${requestId}`}
                  className="text-xl font-bold"
                >
                  Assign an approved tutor
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Select a registered tutor and set the contract details.
                </p>
              </div>

              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setIsOpen(false)}
              >
                Close
              </button>
            </div>

            <form action={assignTutor} className="mt-6 space-y-5">

              <input
                type="hidden"
                name="requestId"
                value={requestId}
              />

              <div className="grid gap-4 md:grid-cols-3">
                <label>
                  Search tutors

                  <input
                    type="search"
                    value={search}
                    onChange={(event) => {
                      setSearch(event.target.value);
                      resetSelection();
                    }}
                    placeholder="Name, area or subject"
                  />
                </label>

                <label>
                  Filter by subject

                  <select
                    value={subjectFilter}
                    onChange={(event) => {
                      setSubjectFilter(event.target.value);
                      resetSelection();
                    }}
                  >
                    <option value="">All subjects</option>
                    {subjects.map((subject) => (
                      <option key={subject} value={subject}>
                        {subject}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Filter by area

                  <select
                    value={areaFilter}
                    onChange={(event) => {
                      setAreaFilter(event.target.value);
                      resetSelection();
                    }}
                  >
                    <option value="">All areas</option>
                    {areas.map((area) => (
                      <option key={area} value={area}>
                        {area}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <fieldset>
                <legend className="mb-3 font-semibold">
                  Select a registered tutor
                </legend>

                {!hasSearchTerm ? (
                  <div className="rounded-xl bg-slate-50 p-4 text-slate-600">
                    Type a tutor name, area, or subject to see matching tutors.
                  </div>
                ) : filteredTutors.length === 0 ? (
                  <div className="rounded-xl bg-amber-50 p-4 text-amber-800">
                    No tutors match your search.
                  </div>
                ) : (
                  <div className="max-h-72 space-y-3 overflow-y-auto">
                    {filteredTutors.map((tutor) => (
                      <label
                        key={tutor.id}
                        className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 ${
                          selectedId === tutor.id
                            ? "border-teal-600 bg-teal-50"
                            : "border-slate-200"
                        }`}
                      >
                        <input
                          type="radio"
                          name="tutorId"
                          value={tutor.id}
                          checked={selectedId === tutor.id}
                          onChange={() =>
                            chooseTutor(tutor.id)
                          }
                          required
                          className="mt-1"
                        />

                        <span>
                          <span className="block font-semibold">
                            {tutor.name}
                          </span>

                          <span className="mt-1 block text-sm text-slate-600">
                            {tutor.area}
                          </span>

                          <span className="mt-1 block text-sm text-slate-500">
                            {tutor.subjects.join(", ")} · {currency} {tutor.hourlyRate}/hr
                          </span>
                        </span>
                      </label>
                    ))}
                  </div>
                )}
              </fieldset>

              <div className="grid gap-5 md:grid-cols-3">

                <label>
                  Hourly rate ({currency})

                  <input
                    name="hourlyRate"
                    type="number"
                    min="0.01"
                    max="999999999.99"
                    step="0.01"
                    value={rate}
                    onChange={(event) =>
                      setRate(event.target.value)
                    }
                    required
                  />
                </label>

                <label>
                  Commission (%)

                  <input
                    name="commissionPercent"
                    type="number"
                    defaultValue={commission}
                    min="0"
                    max="100"
                    step="0.01"
                    required
                  />
                </label>

                <label>
                  Start date

                  <input
                    name="startDate"
                    type="date"
                    defaultValue={today}
                    required
                  />
                </label>

              </div>

              <SubmitButton label="Assign tutor and create contract" />

            </form>
          </div>
        </div>
      )}
    </>
  );
}
