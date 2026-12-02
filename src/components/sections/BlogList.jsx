'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';

// Format tanggal Indonesia ("15 Mar 2026"), bukan ISO mentah.
// Kalau tanggal tidak bisa diparse, tampilkan apa adanya.
function formatIdDate(raw) {
  const d = new Date(String(raw || ''));
  if (Number.isNaN(d.getTime())) return String(raw || '');
  return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
}

export default function BlogList({ initialPosts = null, limit = 0 }) {
  const [posts, setPosts] = useState(initialPosts || []);
  // Kalau halaman sudah membawa data dari server, tidak perlu fetch lagi.
  const [isLoading, setIsLoading] = useState(!initialPosts);

  useEffect(() => {
    if (initialPosts) return;
    // Sumber data blog HANYA Google Sheets via /api/blog.
    fetch('/api/blog')
      .then((res) => res.json())
      .then((data) => {
        if (data.ok && Array.isArray(data.data)) {
          setPosts(data.data);
        }
      })
      .catch(() => {})
      .finally(() => setIsLoading(false));
  }, [initialPosts]);

  const displayedPosts = limit > 0 ? posts.slice(0, limit) : posts;

  if (isLoading) {
    return (
      <div className="max-w-5xl mx-auto text-center relative z-10">
        <p className="text-slate-500 text-sm">Memuat artikel blog...</p>
      </div>
    );
  }

  if (!posts.length) {
    return (
      <div className="max-w-5xl mx-auto text-center relative z-10">
        <p className="text-slate-600 text-sm">
          Data blog belum tersedia. Silakan isi tab &apos;Blog&apos; di Google Sheets.
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 relative z-10">
      {displayedPosts.map((post) => (
        <Link
          key={post.slug}
          href={`/blog/${post.slug}`}
          className="group bg-white rounded-2xl overflow-hidden border border-[rgba(160,210,235,0.2)] shadow-[0_4px_20px_rgba(0,0,0,0.04)] hover:shadow-[0_12px_36px_rgba(0,0,0,0.08)] transition-all duration-300 hover:-translate-y-1 flex flex-col"
        >
          {/* Accent bar */}
          <div className="h-1 w-full bg-primary" />

          <div className="p-6 flex flex-col flex-1">
            <span className="text-[11px] font-semibold tracking-wide uppercase text-[var(--color-accent)] mb-2">
              {post.service}
            </span>
            <h2 className="text-[1.05rem] font-bold text-[var(--color-text-dark)] leading-snug mb-3 group-hover:text-[var(--color-accent)] transition-colors duration-200">
              {post.title}
            </h2>
            <p className="text-[0.85rem] text-[var(--color-text-light)] leading-relaxed mb-4 flex-1">
              {post.description}
            </p>
            <div className="flex items-center justify-between text-[0.78rem] text-[var(--color-text-light)]">
              <span>{formatIdDate(post.date)}</span>
              <span>{post.readTime}</span>
            </div>
          </div>
        </Link>
      ))}
    </div>
  );
}
