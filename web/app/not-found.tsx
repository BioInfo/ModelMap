import Link from "next/link";

export const metadata = { title: "Page not found · ModelMap" };

export default function NotFound() {
  return (
    <main className="shell">
      <div className="notfound">
        <h1>There&rsquo;s no page here</h1>
        <p>
          <Link href="/">Find a genomic AI model</Link>
        </p>
      </div>
    </main>
  );
}
