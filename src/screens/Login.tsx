"use client";

import React, { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Mail, Lock, ArrowRight, Shield, Lock as LockIcon, Zap } from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";

const Login = () => {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrorMessage("");
    try {
      const supabase = getSupabaseBrowserClient();
      const { error, data } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error || !data.session) {
        setErrorMessage("Đăng nhập không thành công. Vui lòng kiểm tra email và mật khẩu.");
        return;
      }

      router.replace("/dashboard");
    } catch {
      setErrorMessage("Đăng nhập không thành công. Vui lòng kiểm tra email và mật khẩu.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="bg-surface-container-low text-on-surface min-h-screen flex items-center justify-center p-6 relative">
      {/* Background decoration */}
      <div className="fixed inset-0 -z-10 overflow-hidden pointer-events-none">
        <div
          className="absolute top-[10%] right-[5%] w-[40%] h-[80%] rounded-full opacity-5"
          style={{ background: "radial-gradient(circle, hsl(24 81% 52%) 0%, transparent 70%)" }}
        />
      </div>

      <main className="w-full max-w-md relative">
        {/* Decorative blurs */}
        <div className="absolute -top-12 -left-12 w-24 h-24 bg-primary-fixed opacity-30 rounded-full blur-3xl" />
        <div className="absolute -bottom-8 -right-8 w-32 h-32 bg-secondary-container opacity-20 rounded-full blur-2xl" />

        <div className="relative bg-surface-container-lowest rounded-xl custom-shadow overflow-hidden">
          {/* Logo */}
          <div className="pt-10 pb-6 px-8 flex flex-col items-center">
            <div className="flex items-center gap-2 mb-2">
              <div className="signature-gradient w-10 h-10 rounded-lg flex items-center justify-center shadow-lg">
                <Zap className="w-5 h-5 text-primary-foreground fill-current" />
              </div>
              <span className="font-headline text-3xl font-black tracking-tight text-navy">SaleKit</span>
            </div>
            <p className="font-headline text-on-surface-variant/70 text-sm font-medium tracking-wide">Sales made simpler</p>
          </div>

          {/* Form */}
          <div className="px-10 pb-12">
            <form className="space-y-6" onSubmit={handleSubmit}>
              {/* Email */}
              <div className="space-y-1.5">
                <label className="font-label text-xs font-bold uppercase tracking-widest text-on-surface-variant" htmlFor="email">
                  Email Address
                </label>
                <div className="relative group">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Mail className="w-5 h-5 text-on-surface-variant/40 group-focus-within:text-primary transition-colors" />
                  </div>
                  <input
                    className="w-full pl-10 pr-4 py-3 bg-surface-container-low border-b-2 border-outline-variant/20 focus:border-primary focus:ring-0 focus:outline-none transition-all text-on-surface placeholder:text-on-surface-variant/30 rounded-t-lg"
                    id="email"
                    type="email"
                    placeholder="name@company.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
              </div>

              {/* Password */}
              <div className="space-y-1.5">
                <div className="flex justify-between items-center">
                  <label className="font-label text-xs font-bold uppercase tracking-widest text-on-surface-variant" htmlFor="password">
                    Password
                  </label>
                  <a className="text-[0.7rem] font-bold text-primary hover:opacity-80 transition-opacity cursor-pointer">Forgot?</a>
                </div>
                <div className="relative group">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Lock className="w-5 h-5 text-on-surface-variant/40 group-focus-within:text-primary transition-colors" />
                  </div>
                  <input
                    className="w-full pl-10 pr-10 py-3 bg-surface-container-low border-b-2 border-outline-variant/20 focus:border-primary focus:ring-0 focus:outline-none transition-all text-on-surface placeholder:text-on-surface-variant/30 rounded-t-lg"
                    id="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-on-surface-variant/40 hover:text-on-surface-variant"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
              </div>

              {errorMessage ? (
                <p className="rounded-lg border border-error/20 bg-error/10 px-4 py-3 text-sm font-medium text-error" role="alert">
                  {errorMessage}
                </p>
              ) : null}

              {/* Submit */}
              <div className="pt-4">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="signature-gradient w-full py-4 rounded-lg text-primary-foreground font-headline font-bold text-base shadow-[0_4px_12px_rgba(232,119,34,0.3)] hover:shadow-[0_8px_20px_rgba(232,119,34,0.4)] active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:cursor-not-allowed disabled:opacity-70"
                >
                  <span>{isSubmitting ? "Signing in..." : "Sign in"}</span>
                  <ArrowRight className="w-5 h-5" />
                </button>
              </div>
            </form>

            <div className="mt-10 text-center">
              <p className="text-on-surface-variant/60 font-body text-sm">
                Don't have an account?{" "}
                <a className="text-primary font-bold hover:underline decoration-2 underline-offset-4 ml-1 cursor-pointer">Sign up</a>
              </p>
            </div>
          </div>
        </div>

        {/* Trust indicators */}
        <div className="mt-8 flex justify-center gap-8 opacity-40">
          <div className="flex items-center gap-1.5">
            <Shield className="w-3.5 h-3.5" />
            <span className="text-[10px] uppercase font-bold tracking-tighter">Enterprise Grade</span>
          </div>
          <div className="flex items-center gap-1.5">
            <LockIcon className="w-3.5 h-3.5" />
            <span className="text-[10px] uppercase font-bold tracking-tighter">256-bit AES</span>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Login;
