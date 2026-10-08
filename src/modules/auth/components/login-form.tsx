"use client";

import { GoogleAuthProvider, signInWithPopup } from "firebase/auth";
import { useState } from "react";
import { getAuthErrorMessage } from "@/lib/auth-errors";
import { auth } from "@/lib/firebase";

export default function LoginForm() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [user, setUser] = useState<string | null>(null);

  async function handleGoogleLogin() {
    setLoading(true);
    setError(null);
    setUser(null);

    try {
      const result = await signInWithPopup(auth, new GoogleAuthProvider());
      setUser(result.user.email ?? result.user.uid);
    } catch (err) {
      setError(getAuthErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <h1>Iniciar sesión</h1>

      <button type="button" onClick={handleGoogleLogin} disabled={loading}>
        {loading ? "Iniciando sesión…" : "Iniciar sesión con Google"}
      </button>

      {user && <p>Sesión iniciada como {user}</p>}
      {error && <p>{error}</p>}
    </div>
  );
}
