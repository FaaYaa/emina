import { Suspense } from "react";
import SearchPageClient from "./SearchPageClient";

export default function SearchPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="h-8 w-48 bg-sky/10 rounded-lg animate-pulse mb-6" />
          <div className="h-12 w-full bg-sky/10 rounded-2xl animate-pulse" />
        </div>
      }
    >
      <SearchPageClient />
    </Suspense>
  );
}
