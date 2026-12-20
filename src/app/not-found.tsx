import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-5 py-20 text-center">
      <div className="card">
        <h1 className="text-4xl font-bold">
          404
        </h1>

        <p className="mt-4 text-slate-500">
          The requested page could not be found.
        </p>

        <Link href="/" className="btn mt-6">
          Return home
        </Link>
      </div>
    </div>
  );
}
