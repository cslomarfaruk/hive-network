import React, { useState } from "react";
import google from "../images/google.svg";
import { createAccount, signInWithGoogle } from "./FirebaseOperations";
import { Mail, Lock, User, Camera, Loader2, UserPlus, ArrowRight, Plus } from "lucide-react";
import { useNavigate, Link } from "react-router-dom";

export default function SignUp({ setIsLoggedIn }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [botField, setBotField] = useState(""); // Honeypot field
  const navigate = useNavigate();

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setImageFile(file);
      const reader = new FileReader();
      reader.onload = () => setImagePreview(reader.result);
      reader.readAsDataURL(file);
    }
  };

  const handleSignUp = async (e) => {
    e.preventDefault();
    // Bot protection
    if (botField) return;

    if (!name || !email || !password) {
      setError("Please fill in all required fields.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      await createAccount({
        Image: imageFile,
        name,
        email,
        password,
        setIsLoggedIn,
        navigate,
      });
    } catch (err) {
      setError(err?.message || "Signup failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const getPasswordStrength = () => {
    if (!password) return { width: "0%", color: "bg-gray-200", label: "" };
    if (password.length < 4) return { width: "25%", color: "bg-red-500", label: "Weak" };
    if (password.length < 6) return { width: "50%", color: "bg-amber-500", label: "Fair" };
    if (password.length < 8) return { width: "75%", color: "bg-emerald-500", label: "Good" };
    return { width: "100%", color: "bg-emerald-500", label: "Strong" };
  };
  const strength = getPasswordStrength();

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex items-center justify-center p-6 relative overflow-hidden">
      {/* Background blobs */}
      <div className="absolute top-0 left-0 w-full h-full pointer-events-none opacity-20 dark:opacity-10">
        <div className="absolute top-[-10%] right-[-10%] w-[40%] h-[40%] bg-emerald-500 rounded-full blur-[120px]" />
        <div className="absolute bottom-[-10%] left-[-10%] w-[40%] h-[40%] bg-cyan-500 rounded-full blur-[120px]" />
      </div>

      <div className="w-full max-w-lg z-10 animate-fade-in">
        <div className="text-center mb-10">
          <div className="inline-block p-4 rounded-3xl bg-emerald-600 shadow-md mb-4 text-white">
            <UserPlus size={32} />
          </div>
          <h1 className="text-3xl font-bold text-gray-950 dark:text-white tracking-tight">Create Account</h1>
          <p className="text-gray-500 dark:text-gray-400 font-medium mt-2">Join our community today.</p>
        </div>

        <div className="premium-card bg-white dark:bg-gray-900 p-8 md:p-10 shadow-xl">
          {error && (
            <div className="mb-6 p-4 rounded-xl bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 text-red-600 dark:text-red-400 text-sm font-bold animate-fade-in flex items-center gap-3">
              <span className="w-2 h-2 rounded-full bg-red-500 shrink-0" />
              {error}
            </div>
          )}

          <form onSubmit={handleSignUp} className="space-y-6">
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

            {/* Avatar Selector */}
            <div className="flex flex-col items-center">
              <label htmlFor="pfp" className="cursor-pointer group relative">
                <div className="w-24 h-24 rounded-3xl border-2 border-dashed border-gray-200 dark:border-gray-800 flex items-center justify-center overflow-hidden transition-all group-hover:border-emerald-500 bg-gray-50 dark:bg-gray-800/50 shadow-inner">
                  {imagePreview ? (
                    <img src={imagePreview} className="w-full h-full object-cover" alt="Preview" />
                  ) : (
                    <Camera size={32} className="text-gray-400 group-hover:text-emerald-500 transition-colors" />
                  )}
                </div>
                <div className="absolute -bottom-2 -right-2 w-8 h-8 bg-emerald-600 rounded-xl border-4 border-white dark:border-gray-900 flex items-center justify-center text-white shadow-lg">
                  <Plus size={16} strokeWidth={3} />
                </div>
                <input type="file" id="pfp" className="hidden" accept="image/*" onChange={handleImageChange} />
              </label>
              <span className="text-[10px] font-bold   tracking-widest text-gray-400 mt-4">Profile Photo</span>
            </div>

            <div className="space-y-5">
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold   tracking-widest text-gray-400 ml-1">Full Name</label>
                <div className="relative group">
                  <User size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-emerald-500 transition-colors" />
                  <input
                    type="text"
                    value={name}
                    placeholder="John Doe"
                    className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl py-3 pl-12 pr-4 text-sm outline-none focus:border-emerald-500 transition-all font-medium"
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold   tracking-widest text-gray-400 ml-1">Email Address</label>
                <div className="relative group">
                  <Mail size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-emerald-500 transition-colors" />
                  <input
                    type="email"
                    value={email}
                    placeholder="john@example.com"
                    className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl py-3 pl-12 pr-4 text-sm outline-none focus:border-emerald-500 transition-all font-medium"
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold   tracking-widest text-gray-400 ml-1">Password</label>
                <div className="relative group">
                  <Lock size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-emerald-500 transition-colors" />
                  <input
                    type="password"
                    value={password}
                    placeholder="Min. 6 characters"
                    className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl py-3 pl-12 pr-4 text-sm outline-none focus:border-emerald-500 transition-all font-medium"
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>
                {password && (
                  <div className="px-1 pt-1 opacity-80">
                    <div className="h-1 w-full bg-gray-200 dark:bg-gray-800 rounded-full overflow-hidden">
                      <div className={`h-full ${strength.color} transition-all duration-500`} style={{ width: strength.width }} />
                    </div>
                    <div className="flex justify-between items-center mt-1">
                      <span className="text-[9px] font-bold   text-gray-400">Strength</span>
                      <span className={`text-[9px] font-bold   ${strength.color === 'bg-red-500' ? 'text-red-500' : strength.color === 'bg-amber-500' ? 'text-amber-500' : 'text-emerald-500'}`}>{strength.label}</span>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || !name || !email || !password || password.length < 6}
              className={`btn-primary w-full py-4 text-sm shadow-md transition-all ${(!name || !email || !password || password.length < 6) ? 'opacity-50 cursor-not-allowed grayscale' : 'opacity-100 hover:scale-[1.02]'}`}
            >
              {loading ? (
                <Loader2 size={18} className="animate-spin" />
              ) : (
                <>
                  <span className="font-bold">Create Account</span>
                  <ArrowRight size={18} />
                </>
              )}
            </button>
          </form>

          <div className="mt-8 pt-8 border-t border-gray-100 dark:border-gray-800">
            <button
              type="button"
              className="w-full py-3 rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 hover:border-emerald-500/50 transition-all flex items-center justify-center gap-3 active:scale-95 group shadow-sm text-gray-600 dark:text-gray-300"
              onClick={() => signInWithGoogle({ navigate, setIsLoggedIn })}
            >
              <img src={google} alt="Google" className="h-5 w-5 group-hover:scale-110 transition-transform" />
              <span className="text-xs font-bold   tracking-wider">Join with Google</span>
            </button>
          </div>

          <div className="mt-8 text-center">
            <p className="text-gray-400 text-[10px] font-bold   tracking-widest mb-2">Already have an account?</p>
            <Link to="/login" className="text-emerald-600 dark:text-emerald-400 text-sm font-bold hover:underline transition-colors">
              Log in instead →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
