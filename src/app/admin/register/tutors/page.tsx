import Link from "next/link";
import { createAdminTutor } from "@/actions/admin-register";
import SubmitButton from "@/components/SubmitButton";
import EducationFields from "@/components/EducationFields";
import { TUTOR_SUBJECTS } from "@/lib/subjects";

export default async function AdminRegisterTutorPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; success?: string }>;
}) {
  const params = await searchParams;
  return (
    <div className="mx-auto max-w-4xl space-y-6 px-5 py-8">
      <Link href="/admin" className="text-sm font-semibold text-teal-800 hover:text-teal-950">← Admin dashboard</Link>
      <header><p className="text-sm font-bold uppercase tracking-widest text-teal-700">Admin registration</p><h1 className="mt-2 text-3xl font-bold text-slate-950">Create tutor account</h1><p className="mt-2 text-slate-600">Admin-created tutor accounts are active and approved immediately.</p></header>
      {params.error && <p role="alert" className="alert-error">{params.error}</p>}
      {params.success && <p role="status" className="alert-success">Tutor account created and approved successfully.</p>}
      <form action={createAdminTutor} className="space-y-6">
        <section className="card space-y-5">
          <h2 className="text-xl font-bold">Tutor account</h2>
          <div className="grid gap-5 sm:grid-cols-2">
            <label>Full name<input name="name" autoComplete="name" minLength={2} maxLength={100} required /></label>
            <label>Phone number<input name="phone" type="tel" autoComplete="tel" maxLength={25} required /></label>
            <label className="sm:col-span-2">Email address<input name="email" type="email" autoComplete="email" maxLength={254} required /></label>
            <label>Password<input name="password" type="password" autoComplete="new-password" minLength={3} maxLength={72} required /></label>
            <label>Confirm password<input name="confirmPassword" type="password" autoComplete="new-password" minLength={3} maxLength={72} required /></label>
          </div>
        </section>
        <section className="card space-y-5">
          <h2 className="text-xl font-bold">Tutor profile</h2>
          <label>About the tutor<textarea name="bio" rows={5} minLength={20} maxLength={2500} required /></label>
          <div>
            <p className="mb-2 text-sm font-semibold text-slate-700">Subjects</p>
            <div className="grid gap-2 sm:grid-cols-2">
              {TUTOR_SUBJECTS.map((subject) => <label key={subject} className="flex items-center gap-2 rounded-lg border border-slate-200 p-3 text-sm"><input type="checkbox" name="subjects" value={subject} className="!m-0 !h-4 !w-4 accent-teal-700" />{subject}</label>)}
            </div>
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <label>Service area<input name="area" maxLength={150} required /></label>
            <label>Hourly rate ({process.env.DEFAULT_CURRENCY || "USD"})<input name="hourlyRate" type="number" min="0.01" max="999999999.99" step="0.01" required /></label>
          </div>
        </section>
        <section className="card space-y-5">
          <h2 className="text-xl font-bold">Education and qualifications</h2>
          <EducationFields />
        </section>
        <SubmitButton label="Create tutor account" />
      </form>
    </div>
  );
}
