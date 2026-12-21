"use client";

import { useState } from "react";

export default function EducationFields() {
  const [count, setCount] = useState(1);

  return (
    <div className="space-y-5">
      {Array.from(
        { length: count },
        (_, index) => (
          <div
            key={index}
            className="rounded-xl border border-slate-200 p-4"
          >
            <p className="mb-4 font-semibold">
              Qualification {index + 1}
            </p>

            <div className="grid gap-4 md:grid-cols-3">

              <label>
                Degree / Diploma
                <input
                  name={`degree_${index}`}
                  placeholder="BSc Mathematics"
                  maxLength={150}
                  required
                />
              </label>

              <label>
                Institution
                <input
                  name={`institution_${index}`}
                  placeholder="University name"
                  maxLength={180}
                  required
                />
              </label>

              <label>
                Graduation year
                <input
                  name={`year_${index}`}
                  type="number"
                  min={1950}
                  max={new Date().getFullYear()}
                  required
                />
              </label>
            </div>
          </div>
        )
      )}

      <div className="flex flex-wrap gap-3">
        {count < 5 && (
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setCount(count + 1)}
          >
            + Add education
          </button>
        )}

        {count > 1 && (
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setCount(count - 1)}
          >
            Remove last qualification
          </button>
        )}
      </div>
    </div>
  );
}
