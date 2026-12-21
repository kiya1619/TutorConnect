"use client";

import { useId, useState, type ReactNode } from "react";

type SessionReviewModalProps = {
  subject: string;
  childName: string;
  childGrade: string;
  tutorName: string;
  tutorPhone: string;
  parentName: string;
  parentPhone: string;
  date: string;
  hours: string;
  mode: string;
  schedule: string;
  lesson: string;
  extraNotes?: string | null;
  approvalNote?: string | null;
  currency: string;
  financialTitle?: string;
  rate?: string;
  commission?: string;
  billed?: string;
  tutorAmount?: string;
  adminAmount?: string;
  approvedAt?: string;
  review: boolean;
  children?: ReactNode;
};

export default function SessionReviewModal({
  subject,
  childName,
  childGrade,
  tutorName,
  tutorPhone,
  parentName,
  parentPhone,
  date,
  hours,
  mode,
  schedule,
  lesson,
  extraNotes,
  approvalNote,
  currency,
  financialTitle,
  rate,
  commission,
  billed,
  tutorAmount,
  adminAmount,
  approvedAt,
  review,
  children,
}: SessionReviewModalProps) {
  const [isOpen, setIsOpen] = useState(false);
  const titleId = useId();

  return (
    <>
      <button
        type="button"
        className="btn"
        onClick={() => setIsOpen(true)}
      >
        {review ? "View log & review" : "View session log"}
      </button>

      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
          role="presentation"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            className="max-h-[90vh] w-full max-w-5xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2
                  id={titleId}
                  className="text-2xl font-bold"
                >
                  {subject}
                </h2>

                <p className="mt-1 text-slate-500">
                  {childName} · {childGrade}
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

            <div className="mt-6 grid gap-5 rounded-xl bg-slate-50 p-5 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <p className="text-sm text-slate-500">Tutor</p>
                <p className="mt-2 font-semibold">{tutorName}</p>
                <p className="mt-1 text-sm">{tutorPhone}</p>
              </div>

              <div>
                <p className="text-sm text-slate-500">Parent</p>
                <p className="mt-2 font-semibold">{parentName}</p>
                <p className="mt-1 text-sm">{parentPhone}</p>
              </div>

              <div>
                <p className="text-sm text-slate-500">Teaching date</p>
                <p className="mt-2 font-semibold">{date}</p>
                <p className="mt-1 text-sm">{mode}</p>
              </div>

              <div>
                <p className="text-sm text-slate-500">Hours taught</p>
                <p className="mt-2 text-2xl font-bold">{hours}</p>
              </div>
            </div>

            <div className="mt-6">
              <h3 className="font-semibold">Preferred schedule</h3>
              <p className="mt-2 whitespace-pre-wrap text-sm text-slate-500">
                {schedule}
              </p>
            </div>

            <div className="mt-6">
              <h3 className="font-semibold">Lesson taught</h3>
              <p className="mt-2 whitespace-pre-wrap leading-7 text-slate-600">
                {lesson}
              </p>
            </div>

            {extraNotes && (
              <div className="mt-5">
                <h3 className="font-semibold">Tutor notes</h3>
                <p className="mt-2 whitespace-pre-wrap text-slate-600">
                  {extraNotes}
                </p>
              </div>
            )}

            {approvalNote && (
              <div className="mt-5 rounded-xl bg-blue-50 p-4 text-blue-900">
                <p className="font-semibold">Review note</p>
                <p className="mt-2 whitespace-pre-wrap">{approvalNote}</p>
              </div>
            )}

            {financialTitle && (
              <section className="mt-6 rounded-xl border border-teal-100 bg-teal-50 p-5">
                <h3 className="font-bold text-teal-900">{financialTitle}</h3>
                <p className="mt-2 text-sm text-teal-800">
                  Hourly rate: {currency} {rate} · Commission: {commission}%
                </p>

                <div className="mt-5 grid gap-5 md:grid-cols-3">
                  <div>
                    <p className="text-sm text-teal-800">Parent charge</p>
                    <p className="mt-2 text-lg font-bold">
                      {currency} {billed}
                    </p>
                  </div>

                  <div>
                    <p className="text-sm text-teal-800">Tutor earnings</p>
                    <p className="mt-2 text-lg font-bold">
                      {currency} {tutorAmount}
                    </p>
                  </div>

                  <div>
                    <p className="text-sm text-teal-800">Admin commission</p>
                    <p className="mt-2 text-lg font-bold">
                      {currency} {adminAmount}
                    </p>
                  </div>
                </div>
              </section>
            )}

            {approvedAt && (
              <p className="mt-5 text-xs text-slate-500">
                Approved on {approvedAt}
              </p>
            )}

            {children && (
              <div className="mt-7 border-t border-slate-200 pt-6">
                {children}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
