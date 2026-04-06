"use client";

import { useEffect, useMemo, useState } from "react";
import { Gift, Loader2, Lock, LogOut, ShieldAlert, Slack } from "lucide-react";
import { getProviders, signIn, signOut, useSession } from "next-auth/react";
import clsx from "clsx";

import { CodeReveal } from "@/components/code-reveal";
import type { ClaimStatusPayload } from "@/types/claim";

type AuthProviderEntry = {
  id: string;
  name: string;
};

const baseCardBodyText =
  "Enter your Slack name to receive your exclusive Breville discount code.";

const providerPriority = ["slack", "internal-sso", "dev-credentials"];

function isOAuthProvider(id: string) {
  return id !== "dev-credentials";
}

function stateDescription(payload: ClaimStatusPayload | null) {
  switch (payload?.state) {
    case "already_claimed":
      return "You already have a code assigned. It will always stay reserved for your account.";
    case "assigned":
      return "Success. Your code is now reserved for this authenticated account.";
    case "no_codes_left":
      return "All Breville codes are currently allocated. Please contact the internal owner for support.";
    case "unauthorized":
      return "This page is restricted to approved OpenAI identities.";
    case "system_error":
      return payload.message ?? "We hit a system error while loading your code status.";
    default:
      return baseCardBodyText;
  }
}

export function ClaimCard() {
  const { data: session, status } = useSession();
  const [statusPayload, setStatusPayload] = useState<ClaimStatusPayload | null>(null);
  const [providers, setProviders] = useState<AuthProviderEntry[]>([]);
  const [slackUsername, setSlackUsername] = useState("");
  const [devEmail, setDevEmail] = useState("");
  const [devPasscode, setDevPasscode] = useState("");
  const [loadingStatus, setLoadingStatus] = useState(false);
  const [claiming, setClaiming] = useState(false);
  const [authBusyId, setAuthBusyId] = useState<string | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    const loadProviders = async () => {
      const providerMap = await getProviders();
      const values = Object.values(providerMap ?? {})
        .map((provider) => ({ id: provider.id, name: provider.name }))
        .sort((a, b) => providerPriority.indexOf(a.id) - providerPriority.indexOf(b.id));
      setProviders(values);
    };

    loadProviders();
  }, []);

  useEffect(() => {
    if (session?.user?.slackUsername) {
      setSlackUsername(session.user.slackUsername);
    }

    if (session?.user?.email) {
      setDevEmail(session.user.email);
    }
  }, [session?.user?.email, session?.user?.slackUsername]);

  useEffect(() => {
    if (status !== "authenticated") {
      setStatusPayload({ state: "signed_out" });
      return;
    }

    const loadStatus = async () => {
      setLoadingStatus(true);
      setLocalError(null);
      try {
        const response = await fetch("/api/status", { method: "GET", cache: "no-store" });
        const payload: ClaimStatusPayload = await response.json();
        setStatusPayload(payload);
      } catch {
        setStatusPayload({
          state: "system_error",
          message: "Unable to fetch your status right now.",
        });
      } finally {
        setLoadingStatus(false);
      }
    };

    loadStatus();
  }, [status]);

  const isSignedIn = status === "authenticated";
  const showClaimButton = isSignedIn && statusPayload?.state === "eligible";

  const primaryButtonLabel = useMemo(() => {
    if (loadingStatus || claiming) return "Loading...";
    if (!isSignedIn) return "Sign in to continue";
    if (statusPayload?.state === "eligible") return "Get My Code";
    if (statusPayload?.state === "already_claimed") return "Code already assigned";
    if (statusPayload?.state === "assigned") return "Code reserved";
    if (statusPayload?.state === "no_codes_left") return "No codes left";
    if (statusPayload?.state === "unauthorized") return "Unauthorized account";
    return "Try again";
  }, [claiming, isSignedIn, loadingStatus, statusPayload?.state]);

  async function handleClaim() {
    setClaiming(true);
    setLocalError(null);

    try {
      const response = await fetch("/api/claim", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slackUsername }),
      });
      const payload: ClaimStatusPayload = await response.json();
      setStatusPayload(payload);
    } catch {
      setStatusPayload({
        state: "system_error",
        message: "Unable to claim a code right now.",
      });
    } finally {
      setClaiming(false);
    }
  }

  async function handleProviderSignIn(providerId: string) {
    setLocalError(null);
    setAuthBusyId(providerId);

    try {
      if (providerId === "dev-credentials") {
        const result = await signIn(providerId, {
          email: devEmail,
          slackUsername,
          devPasscode,
          redirect: false,
        });

        if (result?.error) {
          setLocalError("Local dev login failed. Check your passcode and email.");
        }
      } else {
        await signIn(providerId, { callbackUrl: "/" });
      }
    } finally {
      setAuthBusyId(null);
    }
  }

  return (
    <div className="rounded-[30px] border border-white/60 bg-[#f8f7f5]/95 p-7 shadow-[0_22px_60px_rgba(23,26,33,0.08)] backdrop-blur sm:p-8">
      <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-[#f0efed] text-[#2b3038]">
        <Gift className="h-8 w-8" />
      </div>

      <h2 className="text-center font-serif-display text-[2.85rem] leading-none text-[#232831]">Claim Your Code</h2>
      <p className="mx-auto mt-3 max-w-[30ch] text-center text-[1.18rem] leading-relaxed text-[#6a6460]">
        {stateDescription(statusPayload)}
      </p>

      <div className="mt-7 space-y-4">
        <label htmlFor="slack-username" className="sr-only">
          Slack username
        </label>
        <div className="relative">
          <Slack className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-[#77716c]" />
          <input
            id="slack-username"
            value={slackUsername}
            onChange={(event) => setSlackUsername(event.target.value)}
            disabled={loadingStatus || claiming}
            placeholder="e.g. @alex"
            className="h-14 w-full rounded-2xl border border-[#d8d5d2] bg-[#fbfaf8] pl-11 pr-4 text-[1.15rem] text-[#353941] outline-none transition focus:border-[#848086] focus:ring-2 focus:ring-[#b7b3b0]/50 disabled:cursor-not-allowed disabled:opacity-70"
          />
        </div>

        {showClaimButton ? (
          <button
            type="button"
            onClick={handleClaim}
            disabled={claiming || loadingStatus}
            className={clsx(
              "group flex h-[60px] w-full items-center justify-center gap-3 rounded-[20px] bg-[#1e2430] text-[1.95rem] font-medium text-white transition",
              "shadow-[inset_0_0_0_1px_rgba(255,255,255,0.06),0_8px_24px_rgba(18,21,28,0.32)]",
              "hover:translate-y-[-1px] hover:bg-[#1f2633] disabled:cursor-not-allowed disabled:opacity-65",
            )}
          >
            {claiming || loadingStatus ? <Loader2 className="h-5 w-5 animate-spin" /> : null}
            <span className="text-[2rem] leading-none">{primaryButtonLabel}</span>
            <span aria-hidden className="text-[2rem] leading-none transition group-hover:translate-x-1">
              →
            </span>
          </button>
        ) : (
          <div className="rounded-2xl border border-[#dddad7] bg-[#f4f3f2] p-4 text-center text-sm text-[#5f5954]">
            {loadingStatus ? "Loading account status..." : primaryButtonLabel}
          </div>
        )}
      </div>

      {!isSignedIn ? (
        <div className="mt-6 space-y-3">
          {providers.length === 0 ? (
            <div className="rounded-2xl border border-[#e4dfdb] bg-[#f6f4f1] px-4 py-3 text-sm text-[#615b56]">
              <p className="font-medium text-[#47413c]">No auth provider configured.</p>
              <p className="mt-1">
                Add Slack or internal SSO environment variables. For local development, enable <code>ALLOW_DEV_AUTH=true</code>.
              </p>
            </div>
          ) : (
            <>
              {providers.map((provider) => (
                <button
                  key={provider.id}
                  type="button"
                  onClick={() => handleProviderSignIn(provider.id)}
                  disabled={Boolean(authBusyId)}
                  className="flex w-full items-center justify-center rounded-2xl border border-[#d8d5d2] bg-white/80 px-4 py-3 text-sm font-medium text-[#2d333e] transition hover:bg-white disabled:opacity-60"
                >
                  {authBusyId === provider.id ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <Lock className="mr-2 h-4 w-4" />
                  )}
                  {isOAuthProvider(provider.id) ? `Continue with ${provider.name}` : "Continue in local dev mode"}
                </button>
              ))}
              {providers.some((provider) => provider.id === "dev-credentials") ? (
                <div className="grid gap-3 rounded-2xl border border-[#dedad7] bg-[#f8f6f4] p-3 sm:grid-cols-2">
                  <input
                    type="email"
                    value={devEmail}
                    onChange={(event) => setDevEmail(event.target.value)}
                    placeholder="name@openai.com"
                    className="h-11 rounded-xl border border-[#d5d1cc] bg-white px-3 text-sm text-[#2d333e] outline-none focus:border-[#8b8680]"
                  />
                  <input
                    type="password"
                    value={devPasscode}
                    onChange={(event) => setDevPasscode(event.target.value)}
                    placeholder="Dev passcode"
                    className="h-11 rounded-xl border border-[#d5d1cc] bg-white px-3 text-sm text-[#2d333e] outline-none focus:border-[#8b8680]"
                  />
                </div>
              ) : null}
            </>
          )}
        </div>
      ) : (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-2 text-sm text-[#5f5954]">
          <span>{session.user?.email}</span>
          <button
            type="button"
            onClick={() => signOut({ callbackUrl: "/" })}
            className="inline-flex items-center gap-1 rounded-full border border-[#d4d1ce] px-3 py-1.5 text-[#3a414d] transition hover:bg-[#eceae8]"
          >
            <LogOut className="h-4 w-4" />
            Sign out
          </button>
        </div>
      )}

      {statusPayload?.code ? <div className="mt-6"><CodeReveal code={statusPayload.code} claimedAt={statusPayload.claimedAt} /></div> : null}

      {statusPayload?.remainingCodes !== undefined ? (
        <div className="mt-5 rounded-2xl border border-[#dedad6] bg-[#f4f2ef] px-4 py-3 text-sm text-[#5a544f]">
          Admin view: <span className="font-semibold text-[#2f343d]">{statusPayload.remainingCodes}</span> codes remaining.
        </div>
      ) : null}

      {statusPayload?.state === "unauthorized" ? (
        <div className="mt-5 flex items-start gap-2 rounded-2xl border border-[#ebd7d7] bg-[#fff2f2] px-4 py-3 text-sm text-[#6b3b3b]">
          <ShieldAlert className="mt-0.5 h-4 w-4" />
          Your authenticated account is not allow-listed for this internal page.
        </div>
      ) : null}

      {localError ? <p className="mt-3 text-sm text-[#9b3f3f]">{localError}</p> : null}
    </div>
  );
}
