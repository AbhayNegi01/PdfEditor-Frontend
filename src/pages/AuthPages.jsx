import { useState } from "react";
import { Link, useLocation, useNavigate /*, useSearchParams */ } from "react-router-dom";
import { Eye, EyeOff, FileText, Loader2 } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { /* authApi, */ getErrorMessage } from "../services/api";

const PasswordInput = ({
  id,
  value,
  onChange,
  placeholder = "••••••••",
  required = true,
  minLength,
  autoComplete,
}) => {
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative">
      <input
        id={id}
        type={visible ? "text" : "password"}
        required={required}
        minLength={minLength}
        autoComplete={autoComplete}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        className="w-full pl-3.5 pr-10 py-2.5 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? "Hide password" : "Show password"}
        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 rounded-md transition-colors"
      >
        {visible ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
      </button>
    </div>
  );
};

const AuthShell = ({ title, subtitle, children }) => (
  <div className="flex-1 w-full px-4 sm:px-6 lg:px-10 py-8 flex items-stretch bg-slate-50">
    <div className="w-full bg-white rounded-2xl border border-slate-200 shadow-lg overflow-hidden grid grid-cols-1 lg:grid-cols-2">
      {/* Left Brand Showcase Panel */}
      <div className="hidden lg:flex flex-col justify-between p-10 xl:p-14 bg-gradient-to-br from-indigo-600 via-indigo-700 to-slate-900 text-white">
        <div className="space-y-4">
          <div className="inline-flex items-center gap-2.5 px-3 py-1.5 rounded-full bg-white/10 text-xs font-semibold backdrop-blur">
            <FileText className="w-4 h-4" />
            <span>pdfEase Document Platform</span>
          </div>
          <h2 className="text-3xl xl:text-4xl font-bold leading-tight">
            Edit, sign, and organize PDFs in one unified workspace.
          </h2>
          <p className="text-indigo-100 text-sm xl:text-base max-w-lg leading-relaxed">
            Place precision form fields, capture reusable electronic signatures, manage multi-page layouts, and export clean PDFs directly from your browser.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-4 pt-8 border-t border-white/15 text-xs text-indigo-100">
          <div>
            <p className="font-semibold text-white text-sm">Smart Form Builder</p>
            <p className="mt-1">Text, dates, dropdowns, checkboxes, radio groups & images.</p>
          </div>
          <div>
            <p className="font-semibold text-white text-sm">Multi-Page & Tools</p>
            <p className="mt-1">Rotate, reorder, extract, merge, split, and compress PDFs.</p>
          </div>
        </div>
      </div>

      {/* Right Form Panel */}
      <div className="flex items-center justify-center p-7 sm:p-10 lg:p-14">
        <div className="w-full max-w-md space-y-6">
          <div className="space-y-2">
            <div className="inline-flex lg:hidden items-center justify-center w-11 h-11 rounded-xl bg-indigo-600 text-white shadow-sm">
              <FileText className="w-5 h-5" />
            </div>
            <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
            <p className="text-sm text-slate-500">{subtitle}</p>
          </div>
          {children}
        </div>
      </div>
    </div>
  </div>
);

export const Login = () => {
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      await login({ email, password });
      toast.success("Welcome back!");
      const dest = location.state?.from?.pathname || "/dashboard";
      navigate(dest, { replace: true });
    } catch (err) {
      toast.error(getErrorMessage(err, "Invalid email or password"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell title="Sign in to pdfEase" subtitle="Access your documents, templates, and saved signatures">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="login-email" className="block text-xs font-medium text-slate-700 mb-1">
            Email address
          </label>
          <input
            id="login-email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@company.com"
            className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
          />
        </div>
        <div>
          <div className="flex justify-between items-center mb-1">
            <label htmlFor="login-password" className="block text-xs font-medium text-slate-700">
              Password
            </label>
            {/* <Link to="/forgot-password" className="text-xs font-medium text-indigo-600 hover:underline">
              Forgot password?
            </Link> */}
          </div>
          <PasswordInput
            id="login-password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        <button
          type="submit"
          disabled={submitting}
          className="w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition"
        >
          {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
          <span>{submitting ? "Signing in..." : "Sign in"}</span>
        </button>
      </form>
      <p className="text-center text-xs text-slate-600">
        Don&apos;t have an account?{" "}
        <Link to="/register" className="font-semibold text-indigo-600 hover:underline">
          Create one
        </Link>
      </p>
    </AuthShell>
  );
};

export const Register = () => {
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (password.length < 8) {
      toast.error("Password must be at least 8 characters long.");
      return;
    }
    try {
      setSubmitting(true);
      await register({ name, email, password });
      toast.success("Account created! Welcome to pdfEase.");
      navigate("/dashboard", { replace: true });
    } catch (err) {
      toast.error(getErrorMessage(err, "Registration failed"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell title="Create your account" subtitle="Start editing, signing, and organizing PDFs in seconds">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="reg-name" className="block text-xs font-medium text-slate-700 mb-1">
            Full name
          </label>
          <input
            id="reg-name"
            type="text"
            required
            minLength={2}
            autoComplete="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Alex Rivera"
            className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none"
          />
        </div>
        <div>
          <label htmlFor="reg-email" className="block text-xs font-medium text-slate-700 mb-1">
            Email address
          </label>
          <input
            id="reg-email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="alex@company.com"
            className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none"
          />
        </div>
        <div>
          <label htmlFor="reg-password" className="block text-xs font-medium text-slate-700 mb-1">
            Password (min. 8 characters)
          </label>
          <PasswordInput
            id="reg-password"
            minLength={8}
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        <button
          type="submit"
          disabled={submitting}
          className="w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition"
        >
          {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
          <span>{submitting ? "Creating account..." : "Create account"}</span>
        </button>
      </form>
      <p className="text-center text-xs text-slate-600">
        Already have an account?{" "}
        <Link to="/login" className="font-semibold text-indigo-600 hover:underline">
          Sign in
        </Link>
      </p>
    </AuthShell>
  );
};

/*
export const ForgotPassword = () => {
  const toast = useToast();
  const navigate = useNavigate();
  const [step, setStep] = useState("email"); // "email" | "otp" | "reset"
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [devOtpHint, setDevOtpHint] = useState("");

  const handleRequestOtp = async (e) => {
    e?.preventDefault();
    try {
      setSubmitting(true);
      const res = await authApi.forgotPassword(email);
      const data = res.data?.data;
      setDevOtpHint(data?.devOtp || "");
      setOtp("");
      setStep("otp");
      toast.success(
        data?.emailSent
          ? "A 6-digit verification code has been sent to your email."
          : "If an account exists, a 6-digit verification code has been generated."
      );
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to send verification code"));
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(otp.trim())) {
      toast.error("Please enter the 6-digit code sent to your email.");
      return;
    }
    try {
      setSubmitting(true);
      const res = await authApi.verifyOtp({ email, otp: otp.trim() });
      const token = res.data?.data?.resetToken;
      if (!token) {
        throw new Error("Verification failed");
      }
      setResetToken(token);
      setDevOtpHint("");
      setStep("reset");
      toast.success("Email verified! Enter your new password.");
    } catch (err) {
      toast.error(getErrorMessage(err, "Invalid or expired verification code"));
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdatePassword = async (e) => {
    e.preventDefault();
    if (password.length < 8) {
      toast.error("Password must be at least 8 characters.");
      return;
    }
    if (password !== confirmPassword) {
      toast.error("Passwords do not match.");
      return;
    }
    try {
      setSubmitting(true);
      await authApi.resetPassword({ token: resetToken, password });
      toast.success("Password updated successfully! Please sign in.");
      navigate("/login", { replace: true });
    } catch (err) {
      toast.error(getErrorMessage(err, "Reset session expired. Please try again."));
    } finally {
      setSubmitting(false);
    }
  };

  const titles = {
    email: {
      title: "Forgot your password?",
      subtitle: "Enter your email to receive a 6-digit verification code",
    },
    otp: {
      title: "Verify your email",
      subtitle: `Enter the 6-digit code sent to ${email}`,
    },
    reset: {
      title: "Set a new password",
      subtitle: "Choose a strong password of at least 8 characters",
    },
  };

  return (
    <AuthShell title={titles[step].title} subtitle={titles[step].subtitle}>
      {step === "email" && (
        <form onSubmit={handleRequestOtp} className="space-y-4">
          <div>
            <label htmlFor="forgot-email" className="block text-xs font-medium text-slate-700 mb-1">
              Email address
            </label>
            <input
              id="forgot-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.com"
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition"
          >
            {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{submitting ? "Sending code..." : "Send OTP"}</span>
          </button>
        </form>
      )}

      {step === "otp" && (
        <form onSubmit={handleVerifyOtp} className="space-y-4">
          <div>
            <div className="flex items-center justify-between mb-1">
              <label htmlFor="forgot-otp" className="block text-xs font-medium text-slate-700">
                6-digit verification code
              </label>
              <button
                type="button"
                onClick={() => {
                  setStep("email");
                  setOtp("");
                  setDevOtpHint("");
                }}
                className="text-xs font-medium text-indigo-600 hover:underline"
              >
                Change email
              </button>
            </div>
            <input
              id="forgot-otp"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              required
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
              placeholder="123456"
              className="w-full px-3.5 py-2.5 text-center text-lg font-semibold tracking-[0.4em] border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none"
            />
          </div>

          {devOtpHint && (
            <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-900">
              <span className="font-semibold">Dev mode (SMTP not configured):</span> OTP is{" "}
              <span className="font-mono font-bold">{devOtpHint}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || otp.length !== 6}
            className="w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition"
          >
            {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{submitting ? "Verifying..." : "Verify OTP"}</span>
          </button>

          <div className="text-center">
            <button
              type="button"
              disabled={submitting}
              onClick={handleRequestOtp}
              className="text-xs font-medium text-indigo-600 hover:underline disabled:opacity-50"
            >
              Resend code
            </button>
          </div>
        </form>
      )}

      {step === "reset" && (
        <form onSubmit={handleUpdatePassword} className="space-y-4">
          <div>
            <label htmlFor="forgot-new-password" className="block text-xs font-medium text-slate-700 mb-1">
              New password
            </label>
            <PasswordInput
              id="forgot-new-password"
              minLength={8}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="forgot-confirm-password" className="block text-xs font-medium text-slate-700 mb-1">
              Confirm new password
            </label>
            <PasswordInput
              id="forgot-confirm-password"
              minLength={8}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition"
          >
            {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{submitting ? "Updating password..." : "Update password"}</span>
          </button>
        </form>
      )}

      <p className="text-center text-xs text-slate-600">
        Remembered your password?{" "}
        <Link to="/login" className="font-semibold text-indigo-600 hover:underline">
          Back to login
        </Link>
      </p>
    </AuthShell>
  );
};

export const ResetPassword = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [token, setToken] = useState(searchParams.get("token") || "");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (password.length < 8) {
      toast.error("Password must be at least 8 characters.");
      return;
    }
    try {
      setSubmitting(true);
      await authApi.resetPassword({ token, password });
      toast.success("Password reset successfully! Please sign in.");
      navigate("/login", { replace: true });
    } catch (err) {
      toast.error(getErrorMessage(err, "Invalid or expired reset token"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell title="Choose a new password" subtitle="Set a strong password of at least 8 characters">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="reset-token" className="block text-xs font-medium text-slate-700 mb-1">
            Reset token
          </label>
          <input
            id="reset-token"
            type="text"
            required
            value={token}
            onChange={(e) => setToken(e.target.value)}
            className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none"
          />
        </div>
        <div>
          <label htmlFor="reset-password" className="block text-xs font-medium text-slate-700 mb-1">
            New password
          </label>
          <PasswordInput
            id="reset-password"
            minLength={8}
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        <button
          type="submit"
          disabled={submitting}
          className="w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition"
        >
          {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
          <span>Reset password</span>
        </button>
      </form>
    </AuthShell>
  );
};
*/
