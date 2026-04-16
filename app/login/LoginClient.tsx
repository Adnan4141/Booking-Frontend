"use client";

import { useCallback, useState, type FormEvent } from "react";
import { signIn } from "next-auth/react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

export function LoginClient() {
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl") ?? "/admin/resources";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const onSubmit = useCallback(
    async (e: FormEvent) => {
      e.preventDefault();
      setError(null);
      setPending(true);
      try {
        const res = await signIn("credentials", {
          email,
          password,
          redirect: false,
          callbackUrl,
        });
        if (res?.error) {
          setError("Invalid email or password.");
          return;
        }
        window.location.assign(res?.url ?? callbackUrl);
      } finally {
        setPending(false);
      }
    },
    [email, password, callbackUrl],
  );

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F6F7F9] px-4 py-12">
      <div className="w-full max-w-md rounded-3xl bg-white p-8 shadow-sm ring-1 ring-slate-200/80">
        <h1 className="text-2xl font-black tracking-tight text-slate-900">Sign in</h1>
        <p className="mt-2 text-sm font-medium text-slate-500">
          Admin accounts use email and password from the database seed. Staff and guests use the same form; only{" "}
          <span className="font-semibold text-slate-700">ADMIN</span> may open admin routes.
        </p>

        <form className="mt-8 space-y-4" onSubmit={onSubmit}>
          <div>
            <label htmlFor="email" className="text-xs font-bold uppercase tracking-widest text-slate-400">
              Email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="username"
              required
              value={email}
              onChange={(ev) => setEmail(ev.target.value)}
              className="mt-1.5 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium text-slate-900 outline-none ring-blue-600/0 transition focus:border-blue-500 focus:bg-white focus:ring-4"
            />
          </div>
          <div>
            <label htmlFor="password" className="text-xs font-bold uppercase tracking-widest text-slate-400">
              Password
            </label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(ev) => setPassword(ev.target.value)}
              className="mt-1.5 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium text-slate-900 outline-none ring-blue-600/0 transition focus:border-blue-500 focus:bg-white focus:ring-4"
            />
          </div>
          {error ? <p className="text-sm font-medium text-red-700">{error}</p> : null}
          <button
            type="submit"
            disabled={pending}
            className="w-full rounded-2xl bg-slate-900 py-3.5 text-sm font-bold text-white shadow-md transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {pending ? "Signing in…" : "Continue"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-500">
          <Link href="/dashboard" className="font-semibold text-blue-600 hover:underline">
            Back to dashboard
          </Link>
        </p>
      </div>
    </div>
  );
}
