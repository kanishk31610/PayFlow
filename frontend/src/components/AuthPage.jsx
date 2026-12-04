import { useState } from "react";
import { GoogleLogin } from "@react-oauth/google";
import {
  Wallet,
  Mail,
  Lock,
  User,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
} from "lucide-react";
import api from "../services/api";

export default function AuthPage({ onLogin }) {
  const [isRegister, setIsRegister] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setSuccess("");

    try {
      if (isRegister) {
        await api.post("/auth/register", {
          name,
          email,
          password,
        });

        setSuccess("Account created successfully! Please sign in.");
        setIsRegister(false);
        setPassword("");
      } else {
        const response = await api.post("/auth/login", {
          email,
          password,
        });

        onLogin(response.data);
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Something went wrong. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSuccess = async (credentialResponse) => {
    setLoading(true);
    setError("");

    try {
      const response = await api.post("/auth/google", {
        credential: credentialResponse.credential,
      });

      onLogin(response.data);
    } catch (err) {
      setError(err.response?.data?.message || "Google authentication failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#080b14] px-4 py-10 text-white">
      <div className="grid w-full max-w-5xl overflow-hidden rounded-3xl border border-white/10 bg-[#111827] shadow-2xl lg:grid-cols-2">
        <div className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-violet-700 via-violet-600 to-indigo-800 p-12 lg:flex">
          <div className="absolute -right-32 -top-20 h-96 w-96 rounded-full border-[50px] border-white/10" />

          <div className="relative flex items-center gap-3">
            <div className="rounded-2xl bg-white/15 p-3">
              <Wallet size={30} />
            </div>
            <div>
              <h1 className="text-2xl font-bold">PayFlow</h1>
              <p className="text-sm text-violet-200">Digital Finance</p>
            </div>
          </div>

          <div className="relative">
            <h2 className="text-4xl font-bold leading-tight">
              Your money.
              <br />
              Your control.
              <br />
              Your future.
            </h2>

            <p className="mt-6 max-w-sm leading-7 text-violet-100">
              Manage your wallet, track transactions and experience a smarter
              way to manage your finances.
            </p>

            <div className="mt-10 flex items-center gap-3 rounded-2xl border border-white/15 bg-white/10 p-4">
              <ShieldCheck size={28} />
              <div>
                <p className="font-semibold">Secure by design</p>
                <p className="text-xs text-violet-200">
                  Protected authentication and wallet operations
                </p>
              </div>
            </div>
          </div>

          <p className="relative text-xs text-violet-200">
            © 2026 PayFlow. Digital Finance Experience.
          </p>
        </div>

        <div className="flex items-center justify-center p-6 sm:p-10 lg:p-12">
          <div className="w-full max-w-md">
            <div className="mb-8 flex items-center gap-3 lg:hidden">
              <div className="rounded-xl bg-violet-600 p-3">
                <Wallet size={24} />
              </div>
              <h1 className="text-2xl font-bold">PayFlow</h1>
            </div>

            <p className="text-sm font-medium text-violet-400">
              {isRegister ? "GET STARTED" : "WELCOME BACK"}
            </p>

            <h2 className="mt-2 text-3xl font-bold">
              {isRegister ? "Create account" : "Sign in to PayFlow"}
            </h2>

            <p className="mt-3 text-sm text-slate-400">
              {isRegister
                ? "Create your account to get started."
                : "Enter your details to access your wallet."}
            </p>

            {error && (
              <div className="mt-5 rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-400">
                {error}
              </div>
            )}

            {success && (
              <div className="mt-5 rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-3 text-sm text-emerald-400">
                {success}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-7 space-y-5">
              {isRegister && (
                <div>
                  <label className="mb-2 block text-sm text-slate-300">
                    Full name
                  </label>
                  <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#080b14] px-4">
                    <User size={18} className="text-slate-500" />
                    <input
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Enter your name"
                      className="w-full bg-transparent py-3.5 text-sm outline-none"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="mb-2 block text-sm text-slate-300">
                  Email address
                </label>
                <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#080b14] px-4">
                  <Mail size={18} className="text-slate-500" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full bg-transparent py-3.5 text-sm outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm text-slate-300">
                  Password
                </label>
                <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#080b14] px-4">
                  <Lock size={18} className="text-slate-500" />
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full bg-transparent py-3.5 text-sm outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="text-slate-500"
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              <button
                disabled={loading}
                type="submit"
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-violet-600 py-3.5 font-semibold transition hover:bg-violet-500 disabled:opacity-50"
              >
                {loading
                  ? "Please wait..."
                  : isRegister
                    ? "Create account"
                    : "Sign in"}
                {!loading && <ArrowRight size={18} />}
              </button>
            </form>

            <div className="my-6 flex items-center gap-4">
              <div className="h-px flex-1 bg-white/10" />
              <span className="text-xs text-slate-500">OR CONTINUE WITH</span>
              <div className="h-px flex-1 bg-white/10" />
            </div>

            <div className="flex justify-center">
              <GoogleLogin
                onSuccess={handleGoogleSuccess}
                onError={() =>
                  setError("Google sign-in was cancelled or failed.")
                }
                theme="filled_black"
                shape="rectangular"
                size="large"
                text="continue_with"
                width="320"
              />
            </div>

            <p className="mt-8 text-center text-sm text-slate-400">
              {isRegister
                ? "Already have an account?"
                : "Don't have an account?"}
              <button
                type="button"
                onClick={() => {
                  setIsRegister(!isRegister);
                  setError("");
                  setSuccess("");
                }}
                className="ml-2 font-semibold text-violet-400 hover:text-violet-300"
              >
                {isRegister ? "Sign in" : "Create account"}
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
