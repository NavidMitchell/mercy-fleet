import { useState } from "react";
import { SignUpStartedType } from "@kinotic-ai/app-api";
import { appLogin } from "./kinotic/login";
import { AuthShell } from "./portal";

const ERRORS = {
  no_user: "There's no account for that sign-in yet. Create one below.",
  user_disabled: "Your account is turned off. Ask your administrator to turn it back on.",
  user_exists: "That email already has an account. Sign in with your password.",
};

function Field({ label, ...props }) {
  return (
    <>
      <label className="lbl">{label}</label>
      <input className="input" style={{ margin: "5px 0 14px" }} {...props} />
    </>
  );
}

function ErrorText({ children }) {
  return children ? <div style={{ color: "var(--red-dark)", fontSize: ".8rem", marginBottom: 10, fontWeight: 600 }}>{children}</div> : null;
}

function Notice({ children }) {
  return children ? <div className="card" style={{ padding: "10px 14px", marginBottom: 14, fontSize: ".84rem", borderLeft: "3px solid var(--ok)" }}>{children}</div> : null;
}

const linkBtn = { background: "none", border: "none", color: "var(--red-dark)", fontWeight: 700, padding: 0, cursor: "pointer", fontFamily: "var(--display)" };

export function SignIn({ onSignedIn, go, notice }) {
  const params = new URLSearchParams(window.location.search);
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [err, setErr] = useState(ERRORS[params.get("error")] || (params.get("error") ? "That sign-in didn't work. Try again." : ""));
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    if (!email.trim() || !pw) { setErr("Enter your email and password."); return; }
    setBusy(true); setErr("");
    try {
      await appLogin.login(email.trim(), pw);
      onSignedIn(email.trim());
    } catch (x) {
      setErr(x?.message === "Invalid credentials" ? "That email and password don't match. Try again." : (x?.message || "Couldn't sign in. Try again."));
    } finally { setBusy(false); }
  };
  return (
    <AuthShell>
      <div className="eyebrow">Sign in</div>
      <h2 style={{ fontSize: "1.5rem", margin: "6px 0 18px" }}>Welcome back</h2>
      <Notice>{notice}</Notice>
      <form className="card" style={{ padding: 20 }} onSubmit={submit}>
        <Field label="Email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@bobsauto.us" />
        <Field label="Password" type="password" autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} placeholder="••••••••" />
        <ErrorText>{err}</ErrorText>
        <button className="btn btn-red" style={{ width: "100%", justifyContent: "center" }} disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
      </form>
      <p style={{ marginTop: 16, fontSize: ".86rem" }}>New to the portal? <button style={linkBtn} onClick={() => go("/signup")}>Create an account</button></p>
    </AuthShell>
  );
}

export function SignUp({ go }) {
  const [email, setEmail] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(null);
  const submit = async (e) => {
    e.preventDefault();
    if (!email.trim()) { setErr("Enter your email."); return; }
    setBusy(true); setErr("");
    try {
      setSent(await appLogin.startSignUp(email.trim()));
    } catch (x) {
      setErr(x?.message || "Couldn't start your sign-up. Try again.");
    } finally { setBusy(false); }
  };
  return (
    <AuthShell>
      <div className="eyebrow">Create account</div>
      <h2 style={{ fontSize: "1.5rem", margin: "6px 0 18px" }}>Get access to the portal</h2>
      {sent?.type === SignUpStartedType.LINK ? (
        <div className="card" style={{ padding: 20 }}>
          <p style={{ marginBottom: 14 }}>Choose a password to finish creating your account.</p>
          <a className="btn btn-red" style={{ width: "100%", justifyContent: "center", textDecoration: "none" }} href={sent.verificationUrl}>Continue</a>
        </div>
      ) : sent ? (
        <div className="card" style={{ padding: 20 }}>
          <p>Check your inbox at <b>{email.trim()}</b> and open the link to choose your password.</p>
        </div>
      ) : (
        <form className="card" style={{ padding: 20 }} onSubmit={submit}>
          <Field label="Email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@bobsauto.us" />
          <ErrorText>{err}</ErrorText>
          <button className="btn btn-red" style={{ width: "100%", justifyContent: "center" }} disabled={busy}>{busy ? "Sending…" : "Continue"}</button>
        </form>
      )}
      <p style={{ marginTop: 16, fontSize: ".86rem" }}>Already have an account? <button style={linkBtn} onClick={() => go("/login")}>Sign in</button></p>
    </AuthShell>
  );
}

export function VerifySignUp({ onSignedIn, go }) {
  const token = new URLSearchParams(window.location.search).get("token") || "";
  const [name, setName] = useState("");
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [err, setErr] = useState(token ? "" : "This link is incomplete. Start your sign-up again.");
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    if (!name.trim()) { setErr("Enter your name."); return; }
    if (pw.length < 8) { setErr("Choose a password of at least 8 characters."); return; }
    if (pw !== pw2) { setErr("The two passwords don't match."); return; }
    setBusy(true); setErr("");
    try {
      const connected = await appLogin.completeSignUp(token, pw, name.trim());
      if (connected) onSignedIn(null, name.trim());
      else go("/login?created=1");
    } catch (x) {
      setErr(x?.message || "Couldn't finish your sign-up. Start again.");
    } finally { setBusy(false); }
  };
  return (
    <AuthShell>
      <div className="eyebrow">Create account</div>
      <h2 style={{ fontSize: "1.5rem", margin: "6px 0 18px" }}>Choose your password</h2>
      <form className="card" style={{ padding: 20 }} onSubmit={submit}>
        <Field label="Full name" autoComplete="name" value={name} maxLength={200} onChange={(e) => setName(e.target.value)} />
        <Field label="Password" type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} />
        <Field label="Confirm password" type="password" autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)} />
        <ErrorText>{err}</ErrorText>
        <button className="btn btn-red" style={{ width: "100%", justifyContent: "center" }} disabled={busy || !token}>{busy ? "Creating account…" : "Create account"}</button>
      </form>
      <p style={{ marginTop: 16, fontSize: ".86rem" }}><button style={linkBtn} onClick={() => go("/signup")}>Start over</button></p>
    </AuthShell>
  );
}
