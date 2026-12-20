import {
  reviewSession,
  correctSession,
} from "@/actions/session-review";

import SubmitButton from "@/components/SubmitButton";

type ReviewProps = {
  logId: string;
  status: "SUBMITTED" | "DISPUTED";
  date: string;
  hours: string;
  lesson: string;
  minimumDate: string;
  maximumDate: string;
};

export default function SessionReviewForm({
  logId,
  status,
  date,
  hours,
  lesson,
  minimumDate,
  maximumDate,
}: ReviewProps) {

  if (status === "DISPUTED") {
    return (
      <div className="mt-7 border-t border-slate-200 pt-6">

        <h3 className="mb-5 text-lg font-bold">
          Correct disputed session
        </h3>

        <form
          action={correctSession}
          className="space-y-5"
        >
          <input
            type="hidden"
            name="logId"
            value={logId}
          />

          <div className="grid gap-5 md:grid-cols-2">

            <label>
              Corrected session date

              <input
                type="date"
                name="date"
                defaultValue={date}
                min={minimumDate}
                max={maximumDate}
                required
              />
            </label>

            <label>
              Corrected hours

              <input
                type="number"
                name="hours"
                defaultValue={hours}
                min="0.01"
                max="24"
                step="0.01"
                required
              />
            </label>

          </div>

          <label>
            Corrected lesson description

            <textarea
              name="lessonTaught"
              defaultValue={lesson}
              rows={5}
              maxLength={5000}
              required
            />
          </label>

          <label>
            Correction reason

            <textarea
              name="note"
              rows={3}
              minLength={3}
              maxLength={2000}
              placeholder="Explain what was corrected."
              required
            />
          </label>

          <SubmitButton label="Save correction and return to review" />

        </form>

        <details className="mt-7 rounded-xl border border-red-200 p-5">

          <summary className="cursor-pointer font-semibold text-red-700">
            Reject this session
          </summary>

          <form
            action={reviewSession}
            className="mt-5 space-y-4"
          >

            <input
              type="hidden"
              name="logId"
              value={logId}
            />

            <input
              type="hidden"
              name="decision"
              value="REJECT"
            />

            <label>
              Rejection reason

              <textarea
                name="note"
                rows={3}
                minLength={3}
                maxLength={2000}
                required
              />
            </label>

            <button
              type="submit"
              className="btn btn-danger"
            >
              Reject session
            </button>

          </form>
        </details>

      </div>
    );
  }

  return (
    <div className="mt-7 grid gap-5 border-t border-slate-200 pt-6 lg:grid-cols-2">

      <form
        action={reviewSession}
        className="space-y-5 rounded-xl border border-emerald-200 bg-emerald-50/50 p-5"
      >

        <input
          type="hidden"
          name="logId"
          value={logId}
        />

        <input
          type="hidden"
          name="decision"
          value="APPROVE"
        />

        <h3 className="text-lg font-bold text-emerald-800">
          Approve session
        </h3>

        <label>
          Approval note (optional)

          <textarea
            name="note"
            rows={3}
            placeholder="Confirmed by phone"
            maxLength={2000}
          />
        </label>

        <label className="flex items-start gap-3">

          <input
            type="checkbox"
            name="confirmed"
            value="yes"
            required
            style={{
              width: "18px",
              height: "18px",
              marginTop: "2px",
              flexShrink: 0,
            }}
          />

          <span className="text-sm font-medium">
            I have confirmed this session with
            the parent by phone.
          </span>

        </label>

        <SubmitButton label="Approve and record earnings" />

      </form>

      <form
        action={reviewSession}
        className="space-y-5 rounded-xl border border-amber-200 bg-amber-50/50 p-5"
      >

        <input
          type="hidden"
          name="logId"
          value={logId}
        />

        <input
          type="hidden"
          name="decision"
          value="DISPUTE"
        />

        <h3 className="text-lg font-bold text-amber-800">
          Dispute session
        </h3>

        <label>
          Reason for dispute

          <textarea
            name="note"
            rows={4}
            minLength={3}
            maxLength={2000}
            placeholder="Example: Parent confirmed only one hour."
            required
          />
        </label>

        <button
          type="submit"
          className="btn w-full"
          style={{
            background: "#b45309",
          }}
        >
          Mark as disputed
        </button>

      </form>

    </div>
  );
}
