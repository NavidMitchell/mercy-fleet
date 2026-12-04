import { StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { Kinotic, SessionEndType } from "@kinotic-ai/core";
// Registers <kinotic-use>, the "Ask Kinotic" button and its chat drawer (User Specific Experience)
import "@kinotic-ai/app-api/use";
import { appLogin } from "./kinotic/login";
import { AuthShell, Portal } from "./portal";
import { SignIn, SignUp, VerifySignUp } from "./auth";

/** Who is signed in, from the open connection's participant and what the person typed. */
function accountFrom(info, typedEmail, typedName) {
  const p = info?.participant ?? Kinotic.session.connectedInfo?.participant;
  const md = p?.metadata ?? {};
  const id = p?.id ?? "";
  const email = typedEmail || md.email || md.username || (id.includes("@") ? id : "") || id;
  const name = typedName || md.displayName || md.name || email.split("@")[0];
  return { email, name };
}

// Reported once per session that ended without the page asking; Root listens
const endedListeners = new Set();
Kinotic.session.ended.subscribe(({ type, cause }) => {
  if (type !== SessionEndType.SIGNED_OUT) console.warn("The connection was lost", cause);
  endedListeners.forEach((fn) => fn(type));
});

// Opens the connection on the session cookie, once, before the first render
const resumed = appLogin.resume().then((info) => accountFrom(info), () => null);

function Root() {
  const [path, setPath] = useState(window.location.pathname);
  const [account, setAccount] = useState(undefined);
  const [notice, setNotice] = useState(new URLSearchParams(window.location.search).get("created") ? "Your account is ready. Sign in with your new password." : "");

  const go = (to) => {
    window.history.pushState(null, "", to);
    setPath(window.location.pathname);
  };

  useEffect(() => {
    const onPop = () => setPath(window.location.pathname);
    window.addEventListener("popstate", onPop);
    const onEnded = (type) => {
      setAccount(null);
      setNotice(type === SessionEndType.SIGNED_OUT ? "You were signed out." : "Your connection was lost. Sign in again.");
      go("/login");
    };
    endedListeners.add(onEnded);
    resumed.then((a) => setAccount((cur) => (cur === undefined ? a : cur)));
    return () => { window.removeEventListener("popstate", onPop); endedListeners.delete(onEnded); };
  }, []);

  const signedIn = (email, name) => {
    setAccount(accountFrom(null, email, name));
    setNotice("");
    go("/");
  };
  const signOut = async () => {
    await Kinotic.session.logout();
    setAccount(null);
    setNotice("You signed out.");
    go("/login");
  };

  if (account === undefined) {
    return <AuthShell><div className="eyebrow">Loading</div><h2 style={{ fontSize: "1.5rem", margin: "6px 0 18px" }}>Opening the portal…</h2></AuthShell>;
  }
  if (path === "/signup/verify") return <VerifySignUp onSignedIn={signedIn} go={go} />;
  if (path === "/signup") return <SignUp go={go} />;
  if (!account) return <SignIn onSignedIn={signedIn} go={go} notice={notice} />;
  if (path !== "/") { window.history.replaceState(null, "", "/"); }
  return <Portal key={account.email} account={account} onSignOut={signOut} />;
}

createRoot(document.getElementById("root")).render(<StrictMode><Root /></StrictMode>);
