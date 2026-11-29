import Link from "next/link";

export const metadata = { title: "Page not found", robots: { index: false } };

export default function NotFound() {
  return (
    <div className="py-16">
      <h1 className="text-3xl font-semibold">Page not found</h1>
      <p className="mt-3 text-muted">That page does not exist. Try the home page or Visibility Lab.</p>
      <p className="mt-6 flex gap-4">
        <Link href="/" className="underline">
          Home
        </Link>
        <Link href="/lab" className="underline">
          Visibility Lab
        </Link>
      </p>
    </div>
  );
}
