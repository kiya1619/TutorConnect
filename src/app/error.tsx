"use client";

export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto max-w-lg px-5 py-20">
      <div className="card text-center">
        <h1 className="text-2xl font-bold">
          Something went wrong
        </h1>

        <p className="mt-4 text-slate-500">
          The request could not be completed.
          Please try again.
        </p>

        <button
          onClick={reset}
          className="btn mt-6"
        >
          Try again
        </button>
      </div>
    </div>
  );
}
