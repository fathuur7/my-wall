"use client";

import { useId, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search } from "lucide-react";

interface SearchFormProps {
  initialQuery: string;
}

function SearchForm({ initialQuery }: SearchFormProps) {
  const router = useRouter();
  const inputId = useId();
  const [query, setQuery] = useState(initialQuery);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = query.trim();
    const params = new URLSearchParams();
    if (trimmed.length > 0) {
      params.set("q", trimmed);
    }
    const qs = params.toString();
    router.push(qs ? `/?${qs}` : "/");
  };

  return (
    <form className="wall-search" role="search" onSubmit={handleSubmit}>
      <label htmlFor={inputId} className="sr-only">
        Search wall notes
      </label>
      <input
        id={inputId}
        name="q"
        type="search"
        className="wall-search-input"
        placeholder="Search wall notes..."
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        autoComplete="off"
      />
      <button
        type="submit"
        className="wall-search-btn"
        aria-label="Search wall notes"
      >
        <Search size={14} aria-hidden="true" />
      </button>
    </form>
  );
}

export function TopNavSearch() {
  const searchParams = useSearchParams();
  const urlQuery = searchParams.get("q") ?? "";

  return <SearchForm key={urlQuery} initialQuery={urlQuery} />;
}
