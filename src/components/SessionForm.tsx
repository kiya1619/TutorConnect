"use client";

import { useState } from "react";
import { submitSession } from "@/actions/sessions";
import SubmitButton from "@/components/SubmitButton";

type ContractOption = {
  id: string;
  student: string;
  subject: string;
  startDate: string;
  endDate: string | null;
  schedule: string;
};

export default function SessionForm({
  contracts,
  today,
  submissionId,
}: {
  contracts: ContractOption[];
  today: string;
  submissionId: string;
}) {
  const [contractId, setContractId] = useState("");

  const selected = contracts.find(
    (contract) => contract.id === contractId
  );

  const minDate = selected?.startDate || today;

  const maxDate =
    selected?.endDate && selected.endDate < today
      ? selected.endDate
      : today;

  const invalidRange = Boolean(selected && minDate > maxDate);

  return (
    <form
      action={submitSession}
      className="card space-y-6"
    >

      <input
        type="hidden"
        name="submissionId"
        value={submissionId}
      />

      <label>
        Select student and contract

        <select
          name="contractId"
          value={contractId}
          onChange={(event) =>
            setContractId(event.target.value)
          }
          required
        >
          <option value="" disabled>
            Choose a student
          </option>

          {contracts.map((contract) => (
            <option
              key={contract.id}
              value={contract.id}
            >
              {contract.student} — {contract.subject}
            </option>
          ))}
        </select>
      </label>

      {selected && (
        <div className="rounded-xl bg-teal-50 p-5 text-sm text-teal-900">

          <p className="font-semibold">
            {selected.subject}
          </p>

          <p className="mt-2">
            Contract start: {selected.startDate}
          </p>

          <p className="mt-2 whitespace-pre-wrap">
            Schedule: {selected.schedule}
          </p>

        </div>
      )}

      <div className="grid gap-5 md:grid-cols-2">

        <label>
          Session date

          {invalidRange ? (
            <div className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
              This contract starts on {selected?.startDate}. Session logging will be available from that date.
            </div>
          ) : (
            <input
              key={contractId}
              name="date"
              type="date"
              defaultValue={maxDate}
              min={minDate}
              max={maxDate}
              required
            />
          )}
        </label>

        <label>
          Hours taught

          <input
            name="hours"
            type="number"
            min="0.01"
            max="24"
            step="0.01"
            placeholder="2.00"
            required
          />

          <span className="mt-2 block text-xs font-normal text-slate-500">
            Example: 1.5 hours means 1 hour and 30 minutes.
          </span>
        </label>

      </div>

      <label>
        Lesson taught *

        <textarea
          name="lessonTaught"
          rows={6}
          maxLength={5000}
          placeholder="Describe the topics taught, exercises completed and learning progress."
          required
        />
      </label>

      <label>
        Additional notes (optional)

        <textarea
          name="extraNotes"
          rows={4}
          maxLength={3000}
          placeholder="Optional notes for the administrator."
        />
      </label>

      <div className="rounded-xl bg-amber-50 p-5 text-sm leading-6 text-amber-900">
        This session will be submitted for administrator
        review. Earnings will be recorded only after approval.
      </div>

      <SubmitButton label="Submit session for approval" />

    </form>
  );
}
