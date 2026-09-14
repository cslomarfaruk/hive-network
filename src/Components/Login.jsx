import React, { useState } from "react";
import { auth } from "../firebase";
import { signInWithEmailAndPassword } from "firebase/auth";
import { Mail, Lock, LogIn, Loader2, ArrowRight } from "lucide-react";
import { useNavigate, Link } from "react-router-dom";
import { loginWithEmail } from "./FirebaseOperations";

export default function Login({ setIsLoggedIn }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [botField, setBotField] = useState(""); // Honeypot field
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    // Bot protection: If honeypot is filled, ignore the request
    if (botField) {
      console.warn("Bot detected via honeypot.");
      return;
    }

    if (!email || !password) {
      setError("Credentials required for authentication.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      await loginWithEmail({ email, password, navigate, setIsLoggedIn });
    } catch (e) {
      setError(e.message || "Authentication failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleGuestLogin = async () => {
    setLoading(true);
    setError("");
    try {
      // Demo credentials - User should ensure this account exists in Firebase
      await loginWithEmail({ 
        email: "guest@hive.com", 
        password: "guestpassword123", 
        navigate, 
        setIsLoggedIn 
      });
    } catch (e) {
      setError("Guest access is currently unavailable. Please try again later.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex items-center justify-center p-6 relative overflow-hidden">
      {/* SEO metadata would normally go here via Helmet, but we'll stick to HTML tags for now */}
      <div className="absolute top-0 left-0 w-full h-full pointer-events-none opacity-20 dark:opacity-10">
        <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-emerald-500 rounded-full blur-[150px]" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-cyan-500 rounded-full blur-[150px]" />
      </div>

      <div className="w-full max-w-md z-10 animate-fade-in">
        <div className="text-center mb-10">
          <div className="inline-block p-4 rounded-3xl bg-emerald-600 shadow-md mb-4 text-white">
            <LogIn size={32} />
          </div>
          <h1 className="text-3xl font-bold text-gray-950 dark:text-white tracking-tight mb-2">Welcome Back</h1>
          <p className="text-gray-500 dark:text-gray-400 font-medium">Log in to Hive Social Media.</p>
        </div>

        <div className="premium-card bg-white dark:bg-gray-900 p-8 md:p-10 shadow-xl border border-gray-100 dark:border-gray-800">
          {error && (
            <div className="mb-6 p-4 rounded-xl bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 text-red-600 dark:text-red-400 text-sm font-bold animate-fade-in flex items-center gap-3">
              <span className="w-2 h-2 rounded-full bg-red-500 shrink-0" />
              {error}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-6">
            {/* Honeypot field - hidden from users, but bots might fill it */}
            <div className="hidden">
              <input 
                type="text" 
                value={botField} 
                onChange={(e) => setBotField(e.target.value)} 
                tabIndex="-1" 
                autoComplete="off" 
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] font-bold tracking-widest text-gray-400 ml-1">Email Address</label>
              <div className="relative group">
                <Mail size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-emerald-500 transition-colors" />
                <input
                  type="email"
                  value={email}
                  placeholder="name@email.com"
                  className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl py-3 pl-12 pr-4 text-sm outline-none focus:border-emerald-500 transition-all font-medium"
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between items-center ml-1">
                <label className="text-[10px] font-bold tracking-widest text-gray-400">Password</label>
                <Link to="/forgot-password" text-size={18} className="text-[10px] font-bold text-emerald-600 hover:underline">Forgot?</Link>
              </div>
              <div className="relative group">
                <Lock size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-emerald-500 transition-colors" />
                <input
                  type="password"
                  value={password}
                  placeholder="••••••••"
                  className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl py-3 pl-12 pr-4 text-sm outline-none focus:border-emerald-500 transition-all font-medium"
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || !email || !password}
              className={`btn-primary w-full py-4 text-sm shadow-md mt-2 flex items-center justify-center gap-2 transition-all ${(!email || !password) ? 'opacity-50 cursor-not-allowed grayscale' : 'opacity-100 hover:scale-[1.02]'}`}
            >
              {loading ? (
                <Loader2 size={18} className="animate-spin text-white" />
              ) : (
                <>
                  <span className="font-bold uppercase tracking-widest">Log In</span>
                  <ArrowRight size={18} />
                </>
              )}
            </button>
          </form>

          <div className="relative my-8">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-gray-100 dark:border-gray-800"></div>
            </div>
            <div className="relative flex justify-center text-[10px] font-bold uppercase tracking-widest">
              <span className="bg-white dark:bg-gray-900 px-4 text-gray-400">Or</span>
            </div>
          </div>

          <button
            onClick={handleGuestLogin}
            disabled={loading}
            className="w-full py-4 px-6 rounded-xl border-2 border-dashed border-gray-200 dark:border-gray-700 hover:border-emerald-500/50 dark:hover:border-emerald-500/50 hover:bg-emerald-50/50 dark:hover:bg-emerald-500/5 transition-all group flex items-center justify-center gap-3 mb-6"
          >
            <div className="w-8 h-8 rounded-lg bg-gray-100 dark:bg-gray-800 flex items-center justify-center group-hover:bg-emerald-500 group-hover:text-white transition-colors">
              <LogIn size={16} />
            </div>
            <div className="text-left">
              <p className="text-sm font-bold text-gray-900 dark:text-white leading-tight">Try as Guest</p>
              <p className="text-[10px] text-gray-500 dark:text-gray-400 font-medium">Full demo access, no signup</p>
            </div>
          </button>

          <div className="text-center">
            <p className="text-gray-400 text-[10px] font-bold tracking-widest mb-2 uppercase">New here?</p>
            <Link to="/signup" className="text-emerald-600 dark:text-emerald-400 text-sm font-bold hover:underline transition-colors">
              Create an account →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
