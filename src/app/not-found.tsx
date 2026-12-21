import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#F8F9FC] px-4 text-center">
      <div className="max-w-sm rounded-2xl border border-gray-200 bg-white p-8 shadow-xs">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#4500A0]">
          404
        </p>
        <h1 className="mt-2 text-lg font-bold text-gray-900">Page not found</h1>
        <p className="mt-1.5 text-xs text-gray-500">
          The page you are looking for does not exist or was moved.
        </p>
        <Link
          href="/"
          className="mt-5 inline-flex rounded-lg bg-[#4500A0] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#36007D]"
        >
          Back to Dashboard
        </Link>
      </div>
    </main>
  );
}
