import { registerTutor } from "@/actions/register";
import EducationFields from "@/components/EducationFields";
import SubmitButton from "@/components/SubmitButton";

export default async function TutorRegistration({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const params = await searchParams;

  return (
    <div className="mx-auto max-w-4xl px-5 py-10">

      <div className="mb-8">
        <p className="mb-2 text-sm font-semibold uppercase tracking-widest text-teal-700">
          Tutor application
        </p>

        <h1 className="text-3xl font-bold">
          Become a Tutor
        </h1>

        <p className="mt-3 text-slate-500">
          Complete your profile and submit your
          documents for administrator review.
        </p>
      </div>

      {params.error && (
        <div className="alert-error mb-6">
          {params.error}
        </div>
      )}

      <form
        action={registerTutor}
        className="space-y-6"
      >
        <section className="card">
          <h2 className="mb-6 text-xl font-bold">
            1. Personal information
          </h2>

          <div className="grid gap-5 md:grid-cols-2">
            <label>
              Full name
              <input
                name="name"
                placeholder="Your full name"
                minLength={2}
                maxLength={100}
                required
              />
            </label>

            <label>
              Email address
              <input
                type="email"
                name="email"
                placeholder="you@example.com"
                maxLength={254}
                required
              />
            </label>

            <label className="md:col-span-2">
              Phone number
              <input
                name="phone"
                type="tel"
                placeholder="+1234567890"
                maxLength={25}
                required
              />
            </label>

            <label>
              Password
              <input
                name="password"
                type="password"
                autoComplete="new-password"
                minLength={10}
                maxLength={72}
                placeholder="At least 10 characters"
                required
              />
            </label>

            <label>
              Confirm password
              <input
                name="confirmPassword"
                type="password"
                autoComplete="new-password"
                minLength={10}
                maxLength={72}
                required
              />
            </label>
          </div>
        </section>

        <section className="card">
          <h2 className="mb-6 text-xl font-bold">
            2. Teaching profile
          </h2>

          <div className="space-y-5">

            <label>
              About you
              <textarea
                name="bio"
                rows={5}
                minLength={20}
                maxLength={2500}
                placeholder="Tell us about your teaching experience and approach."
                required
              />
            </label>

            <label>
              Subjects
              <input
                name="subjects"
                placeholder="Mathematics, Physics, English"
                maxLength={1600}
                required
              />

              <span className="mt-2 block text-xs font-normal text-slate-500">
                Separate subjects with commas.
              </span>
            </label>

            <div className="grid gap-5 md:grid-cols-2">
              <label>
                Service area
                <input
                  name="area"
                  placeholder="City or neighborhood"
                  maxLength={150}
                  required
                />
              </label>

              <label>
                Hourly rate ({process.env.DEFAULT_CURRENCY || "USD"})
                <input
                  name="hourlyRate"
                  type="number"
                  min="0.01"
                  max="999999999.99"
                  step="0.01"
                  placeholder="25.00"
                  required
                />
              </label>
            </div>
          </div>
        </section>

        <section className="card">
          <h2 className="mb-6 text-xl font-bold">
            3. Education history
          </h2>

          <EducationFields />
        </section>

        <section className="card">
          <h2 className="mb-3 text-xl font-bold">
            4. Supporting documents
          </h2>

          <div className="mb-6 rounded-xl bg-teal-50 p-4 text-sm leading-6 text-teal-800">
            Documents are private and available only
            to platform administrators through the portal.
            Maximum file size: 10 MB per document.
          </div>

          <div className="space-y-5">

            <label>
              Government-issued ID
              <input
                type="file"
                name="idDocument"
                accept=".pdf,.jpg,.jpeg,.png"
                required
              />
            </label>

            <label>
              Educational certificates (one or two)
              <input
                type="file"
                name="certificates"
                accept=".pdf,.jpg,.jpeg,.png"
                multiple
                required
              />
            </label>

            <label>
              CV / Resume (PDF only)
              <input
                type="file"
                name="cvDocument"
                accept=".pdf"
                required
              />
            </label>

          </div>
        </section>

        <SubmitButton label="Submit tutor application" />

        <p className="text-center text-sm text-slate-500">
          Your application will remain pending until
          reviewed by the administrator.
        </p>
      </form>
    </div>
  );
}
