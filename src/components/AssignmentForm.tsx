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

  return (
    <form action={assignTutor} className="space-y-5">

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

      <label>
        Select an approved tutor

        <select
          name="tutorId"
          value={selectedId}
          onChange={(event) =>
            chooseTutor(event.target.value)
          }
          required
        >
          <option value="" disabled>
            {filteredTutors.length === 0
              ? "No tutors match these filters"
              : "Choose a tutor"}
          </option>

          {filteredTutors.map((tutor) => (
            <option
              key={tutor.id}
              value={tutor.id}
            >
              {tutor.name} — {tutor.area} — {currency} {tutor.hourlyRate}/hr
            </option>
          ))}
        </select>
      </label>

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
  );
}
