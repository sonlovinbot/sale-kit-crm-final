"use client";

import React, { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  Eye,
  EyeOff,
  Mail,
  Lock,
  ArrowRight,
	  Shield,
	  Lock as LockIcon,
	  Zap,
	  User,
	  CheckCircle2,
	} from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";

type AuthMode = "signin" | "signup";

function getSignInErrorMessage(error: { message?: string } | null) {
  const message = error?.message?.toLowerCase() ?? "";

  if (message.includes("email not confirmed")) {
    return "Email chưa được xác nhận. Vui lòng mở email xác nhận từ Supabase trước khi đăng nhập.";
  }

  if (message.includes("invalid login credentials")) {
    return "Email hoặc mật khẩu không đúng. Vui lòng kiểm tra lại.";
  }

  return "Đăng nhập không thành công. Vui lòng kiểm tra email và mật khẩu.";
}

const Login = () => {
  const router = useRouter();
  const [authMode, setAuthMode] = useState<AuthMode>("signin");
  const [showPassword, setShowPassword] = useState(false);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
	  const [isSubmitting, setIsSubmitting] = useState(false);
	  const [errorMessage, setErrorMessage] = useState("");
	  const [successMessage, setSuccessMessage] = useState("");
	  const [pendingConfirmationEmail, setPendingConfirmationEmail] = useState("");

  const isSignUp = authMode === "signup";

	  const switchAuthMode = (mode: AuthMode) => {
	    setAuthMode(mode);
	    setErrorMessage("");
	    setSuccessMessage("");
	    setPendingConfirmationEmail("");
	    setPassword("");
	    setConfirmPassword("");
	  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrorMessage("");
    setSuccessMessage("");
    try {
      const supabase = getSupabaseBrowserClient();

      if (isSignUp) {
        if (password !== confirmPassword) {
          setErrorMessage("Mật khẩu xác nhận không khớp.");
          return;
        }

        const { error, data } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              full_name: fullName.trim(),
            },
          },
        });

        if (error || !data.user) {
          setErrorMessage("Đăng ký không thành công. Vui lòng kiểm tra thông tin và thử lại.");
          return;
        }

        if (data.session) {
          router.replace("/dashboard");
          return;
        }

	        setPendingConfirmationEmail(email);
	        setPassword("");
	        setConfirmPassword("");
	        setSuccessMessage("Đăng ký thành công. Vui lòng kiểm tra email để xác nhận tài khoản.");
	        return;
	      }

      const { error, data } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error || !data.session) {
        setErrorMessage(getSignInErrorMessage(error));
        return;
      }

      router.replace("/dashboard");
    } catch (error) {
      setErrorMessage(
        getSignInErrorMessage(error instanceof Error ? error : null),
      );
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
            <p className="font-headline text-on-surface-variant/70 text-sm font-medium tracking-wide">Quản lý sales gọn hơn</p>
          </div>

          {/* Form */}
          <div className="px-10 pb-12">
	            {pendingConfirmationEmail ? (
	              <div className="space-y-6">
	                <div
	                  className="rounded-xl border border-primary/20 bg-primary/10 p-6 text-center"
	                  role="status"
	                >
	                  <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-primary text-primary-foreground">
	                    <CheckCircle2 className="h-6 w-6" />
	                  </div>
	                  <h2 className="font-headline text-xl font-bold text-navy">
	                    Kiểm tra email để xác nhận tài khoản
	                  </h2>
	                  <p className="mt-3 text-sm leading-6 text-on-surface-variant">
	                    Tài khoản <span className="font-bold text-on-surface">{pendingConfirmationEmail}</span> đã được tạo.
	                    Vui lòng mở email xác nhận từ Supabase, nhấn link xác nhận rồi quay lại đăng nhập.
	                  </p>
	                </div>

	                <button
	                  type="button"
	                  className="signature-gradient flex w-full items-center justify-center gap-2 rounded-lg py-4 font-headline text-base font-bold text-primary-foreground shadow-[0_4px_12px_rgba(232,119,34,0.3)] transition-all hover:shadow-[0_8px_20px_rgba(232,119,34,0.4)] active:scale-[0.98]"
	                  onClick={() => {
	                    setPendingConfirmationEmail("");
	                    setAuthMode("signin");
	                    setSuccessMessage("");
	                    setPassword("");
	                    setConfirmPassword("");
	                  }}
	                >
	                  Tôi đã xác nhận, đăng nhập
	                  <ArrowRight className="h-5 w-5" />
	                </button>
	              </div>
	            ) : (
	            <>
	            <div className="mb-8 grid grid-cols-2 rounded-lg bg-surface-container-low p-1">
              <button
                type="button"
                className={`rounded-md px-4 py-2 text-sm font-bold transition-colors ${
                  !isSignUp
                    ? "bg-surface-container-lowest text-primary custom-shadow"
                    : "text-on-surface-variant hover:text-on-surface"
                }`}
                onClick={() => switchAuthMode("signin")}
              >
                Đăng nhập
              </button>
              <button
                type="button"
                className={`rounded-md px-4 py-2 text-sm font-bold transition-colors ${
                  isSignUp
                    ? "bg-surface-container-lowest text-primary custom-shadow"
                    : "text-on-surface-variant hover:text-on-surface"
                }`}
                onClick={() => switchAuthMode("signup")}
              >
                Đăng ký
              </button>
            </div>

            <form className="space-y-6" onSubmit={handleSubmit}>
              {isSignUp ? (
                <div className="space-y-1.5">
                  <label
                    className="font-label text-xs font-bold uppercase tracking-widest text-on-surface-variant"
                    htmlFor="fullName"
                  >
                    Họ và tên
                  </label>
                  <div className="relative group">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <User className="w-5 h-5 text-on-surface-variant/40 group-focus-within:text-primary transition-colors" />
                    </div>
                    <input
                      className="w-full pl-10 pr-4 py-3 bg-surface-container-low border-b-2 border-outline-variant/20 focus:border-primary focus:ring-0 focus:outline-none transition-all text-on-surface placeholder:text-on-surface-variant/30 rounded-t-lg"
                      id="fullName"
                      type="text"
                      placeholder="Nguyễn Văn A"
                      value={fullName}
                      onChange={(event) => setFullName(event.target.value)}
                      required={isSignUp}
                    />
                  </div>
                </div>
              ) : null}

              {/* Email */}
              <div className="space-y-1.5">
                <label className="font-label text-xs font-bold uppercase tracking-widest text-on-surface-variant" htmlFor="email">
                  Email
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
                    required
                  />
                </div>
              </div>

              {/* Password */}
              <div className="space-y-1.5">
                <div className="flex justify-between items-center">
                  <label className="font-label text-xs font-bold uppercase tracking-widest text-on-surface-variant" htmlFor="password">
                    Mật khẩu
                  </label>
                  <a className="text-[0.7rem] font-bold text-primary hover:opacity-80 transition-opacity cursor-pointer">Quên mật khẩu?</a>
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
                    required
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

              {isSignUp ? (
                <div className="space-y-1.5">
                  <label
                    className="font-label text-xs font-bold uppercase tracking-widest text-on-surface-variant"
                    htmlFor="confirmPassword"
                  >
                    Xác nhận mật khẩu
                  </label>
                  <div className="relative group">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <Lock className="w-5 h-5 text-on-surface-variant/40 group-focus-within:text-primary transition-colors" />
                    </div>
                    <input
                      className="w-full pl-10 pr-4 py-3 bg-surface-container-low border-b-2 border-outline-variant/20 focus:border-primary focus:ring-0 focus:outline-none transition-all text-on-surface placeholder:text-on-surface-variant/30 rounded-t-lg"
                      id="confirmPassword"
                      type={showPassword ? "text" : "password"}
                      placeholder="••••••••"
                      value={confirmPassword}
                      onChange={(event) => setConfirmPassword(event.target.value)}
                      required={isSignUp}
                    />
                  </div>
                </div>
              ) : null}

              {errorMessage ? (
                <p className="rounded-lg border border-error/20 bg-error/10 px-4 py-3 text-sm font-medium text-error" role="alert">
                  {errorMessage}
                </p>
              ) : null}

              {successMessage ? (
                <p
                  className="rounded-lg border border-primary/20 bg-primary/10 px-4 py-3 text-sm font-medium text-primary"
                  role="status"
                >
                  {successMessage}
                </p>
              ) : null}

              {/* Submit */}
              <div className="pt-4">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="signature-gradient w-full py-4 rounded-lg text-primary-foreground font-headline font-bold text-base shadow-[0_4px_12px_rgba(232,119,34,0.3)] hover:shadow-[0_8px_20px_rgba(232,119,34,0.4)] active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:cursor-not-allowed disabled:opacity-70"
                >
                  <span>
                    {isSubmitting
                      ? isSignUp
                        ? "Đang đăng ký..."
                        : "Đang đăng nhập..."
                      : isSignUp
                        ? "Tạo tài khoản"
                        : "Đăng nhập"}
                  </span>
                  <ArrowRight className="w-5 h-5" />
                </button>
              </div>
	            </form>

	            <div className="mt-10 text-center">
              <p className="text-on-surface-variant/60 font-body text-sm">
                {isSignUp ? "Đã có tài khoản?" : "Chưa có tài khoản?"}{" "}
                <button
                  type="button"
                  className="text-primary font-bold hover:underline decoration-2 underline-offset-4 ml-1 cursor-pointer"
                  onClick={() => switchAuthMode(isSignUp ? "signin" : "signup")}
                >
                  {isSignUp ? "Đăng nhập" : "Đăng ký"}
	                </button>
	              </p>
	            </div>
	            </>
	            )}
	          </div>
        </div>

        {/* Trust indicators */}
        <div className="mt-8 flex justify-center gap-8 opacity-40">
          <div className="flex items-center gap-1.5">
            <Shield className="w-3.5 h-3.5" />
            <span className="text-[10px] uppercase font-bold tracking-tighter">Tiêu chuẩn doanh nghiệp</span>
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
