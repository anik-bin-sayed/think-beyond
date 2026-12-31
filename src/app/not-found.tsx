import Link from "next/link";
export default function NotFound() {
  return <main className="grid min-h-[70vh] place-items-center bg-[#f7f5f0] px-5 text-[#20211f]"><div className="text-center"><div className="serif text-6xl">404</div><h1 className="serif mt-3 text-2xl">This page wandered off.</h1><p className="mt-2 text-sm text-[#89877f]">The page you requested could not be found.</p><Link href="/" className="mt-5 inline-flex rounded-full bg-[#20211f] px-4 py-2.5 text-xs font-bold text-white">Back to Think Beyond</Link></div></main>;
}
