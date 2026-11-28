import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, Github, ShieldCheck } from "lucide-react";
import { useForm } from "react-hook-form";
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";

const authSchema = z.object({
  email: z.email("Enter a valid email address."),
  password: z.string().min(8, "Use at least 8 characters."),
});

type AuthFormValues = z.infer<typeof authSchema>;
type AuthScreenProps = {
  client: SupabaseClient;
  initialError?: string;
  onContinueDemo: () => void;
};

export default function AuthScreen({ client, initialError, onContinueDemo }: AuthScreenProps) {
  const [mode, setMode] = useState<"sign-in" | "sign-up">("sign-in");
  const [message, setMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState(initialError ?? "");
  const [loadingProvider, setLoadingProvider] = useState("");
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<AuthFormValues>({ resolver: zodResolver(authSchema) });

  async function submit(values: AuthFormValues) {
    setMessage("");
    setErrorMessage("");
    const result = mode === "sign-in"
      ? await client.auth.signInWithPassword(values)
      : await client.auth.signUp({
          ...values,
          options: { emailRedirectTo: window.location.origin },
        });

    if (result.error) {
      setErrorMessage(result.error.message);
      return;
    }

    if (mode === "sign-up" && !result.data.session) {
      setMessage("Account created. Check your email to confirm your address, then sign in.");
    }
  }

  async function signInWithProvider(provider: "google" | "github") {
    setLoadingProvider(provider);
    setErrorMessage("");
    const { error } = await client.auth.signInWithOAuth({
      provider,
      options: { redirectTo: window.location.origin },
    });
    if (error) {
      setErrorMessage(error.message);
      setLoadingProvider("");
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-story">
        <a className="brand auth-brand" href="#" aria-label="PharmaGuard home">
          <span className="brand-mark"><ShieldCheck size={21} strokeWidth={2.2} /></span>
          <span className="brand-name">pharma<span>guard</span></span>
        </a>
        <div className="auth-story-content">
          <span className="auth-story-kicker"><span /> TRUST, ALL THE WAY THROUGH</span>
          <h1>Every dose has a story.<br /><span>Make sure it’s a safe one.</span></h1>
          <p>One verifiable passport for medicine authenticity, cold-chain integrity, and every handoff in between.</p>
          <div className="auth-proof">
            <span><ShieldCheck size={16} /> Tamper-evident provenance</span>
            <span><span className="auth-proof-dot" /> Continuous temperature proof</span>
            <span><ArrowRight size={15} /> One scan. Complete confidence.</span>
          </div>
        </div>
        <div className="auth-story-foot"><span>PharmaGuard integrity network</span><span>DEMO ENVIRONMENT</span></div>
      </section>
      <section className="auth-form-side">
        <div className="auth-form-wrap">
          <div className="auth-form-heading">
            <div className="auth-form-icon"><ShieldCheck size={21} /></div>
            <span className="auth-kicker">SECURE WORKSPACE</span>
            <h2>{mode === "sign-in" ? "Welcome back" : "Create your account"}</h2>
            <p>{mode === "sign-in" ? "Sign in to your PharmaGuard workspace." : "Get started with your medicine integrity workspace."}</p>
          </div>
          <div className="auth-socials">
            <button type="button" onClick={() => void signInWithProvider("google")} disabled={Boolean(loadingProvider)}>
              <span className="google-g">G</span>{loadingProvider === "google" ? "Connecting…" : "Continue with Google"}
            </button>
            <button type="button" onClick={() => void signInWithProvider("github")} disabled={Boolean(loadingProvider)}>
              <Github size={16} />{loadingProvider === "github" ? "Connecting…" : "GitHub"}
            </button>
          </div>
          <div className="auth-separator"><span />or continue with email<span /></div>
          <form className="auth-form" onSubmit={handleSubmit(submit)} noValidate>
            <label htmlFor="auth-email">Work email</label>
            <input id="auth-email" type="email" placeholder="you@organization.com" autoComplete="email" {...register("email")} />
            {errors.email && <span className="auth-field-error">{errors.email.message}</span>}
            <div className="auth-password-label"><label htmlFor="auth-password">Password</label>{mode === "sign-in" && <span>At least 8 characters</span>}</div>
            <input id="auth-password" type="password" placeholder="Enter your password" autoComplete={mode === "sign-in" ? "current-password" : "new-password"} {...register("password")} />
            {errors.password && <span className="auth-field-error">{errors.password.message}</span>}
            {errorMessage && <div className="auth-error" role="alert">{errorMessage}</div>}
            {message && <div className="auth-success" role="status">{message}</div>}
            <button className="button button-primary auth-submit" type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Please wait…" : mode === "sign-in" ? "Sign in securely" : "Create account"} <ArrowRight size={15} />
            </button>
          </form>
          <p className="auth-mode-toggle">
            {mode === "sign-in" ? "New to PharmaGuard?" : "Already have an account?"}
            <button onClick={() => { setMode(mode === "sign-in" ? "sign-up" : "sign-in"); setMessage(""); setErrorMessage(""); }}>
              {mode === "sign-in" ? "Create an account" : "Sign in"}
            </button>
          </p>
          <button className="auth-demo-link" onClick={onContinueDemo}>Continue in demo mode <ArrowRight size={13} /></button>
          <div className="auth-privacy"><ShieldCheck size={13} /> Your credentials are handled securely by Supabase Auth.</div>
        </div>
      </section>
    </main>
  );
}
