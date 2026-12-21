"use client";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#F8F9FC] px-4 text-center">
      <div className="max-w-sm rounded-2xl border border-gray-200 bg-white p-8 shadow-xs">
        <h1 className="text-lg font-bold text-gray-900">Something went wrong</h1>
        <p className="mt-2 text-xs text-gray-500">
          {error.message || "An unexpected error occurred."}
        </p>
        <button
          type="button"
          onClick={reset}
          className="mt-5 rounded-lg bg-[#4500A0] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#36007D] cursor-pointer"
        >
          Try again
        </button>
      </div>
    </main>
  );
}
