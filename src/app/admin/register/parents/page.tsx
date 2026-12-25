import Link from "next/link";
import { createAdminParent } from "@/actions/admin-register";
import SubmitButton from "@/components/SubmitButton";

export default async function AdminRegisterParentPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; success?: string }>;
}) {
  const params = await searchParams;
  return (
    <div className="mx-auto max-w-3xl space-y-6 px-5 py-8">
      <Link href="/admin" className="text-sm font-semibold text-teal-800 hover:text-teal-950">← Admin dashboard</Link>
      <header><p className="text-sm font-bold uppercase tracking-widest text-teal-700">Admin registration</p><h1 className="mt-2 text-3xl font-bold text-slate-950">Create parent account</h1><p className="mt-2 text-slate-600">Create a parent login and add their contact and home location details.</p></header>
      {params.error && <p role="alert" className="alert-error">{params.error}</p>}
      {params.success && <p role="status" className="alert-success">Parent account created successfully.</p>}
      <form action={createAdminParent} className="space-y-6">
        <section className="card space-y-5">
          <h2 className="text-xl font-bold">Parent details</h2>
          <div className="grid gap-5 sm:grid-cols-2">
            <label>Full name<input name="name" autoComplete="name" minLength={2} maxLength={100} required /></label>
            <label>Phone number<input name="phone" type="tel" autoComplete="tel" maxLength={25} required /></label>
            <label className="sm:col-span-2">Email address<input name="email" type="email" autoComplete="email" maxLength={254} required /></label>
            <label>City<input name="city" maxLength={100} required /></label>
            <label>Address / neighborhood<input name="address" maxLength={300} required /></label>
          </div>
        </section>
        <section className="card space-y-5">
          <h2 className="text-xl font-bold">Sign-in password</h2>
          <div className="grid gap-5 sm:grid-cols-2">
            <label>Password<input name="password" type="password" autoComplete="new-password" minLength={3} maxLength={72} required /></label>
            <label>Confirm password<input name="confirmPassword" type="password" autoComplete="new-password" minLength={3} maxLength={72} required /></label>
          </div>
          <p className="text-sm text-slate-500">Share the password securely and ask the parent to change it after signing in.</p>
        </section>
        <SubmitButton label="Create parent account" />
      </form>
    </div>
  );
}
