"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import axios from "axios";
import { toast } from "sonner";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Eye,
  EyeOff,
  LockKeyhole,
  ShieldCheck,
  Wallet,
} from "lucide-react";

import styles from "./Login.module.css";

interface LoginResponse {
  message?: string;
}

interface ErrorResponse {
  message?: string;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL;

const LoginPage = () => {
  const router = useRouter();

  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const email = formData.email.trim().toLowerCase();
    const password = formData.password;

    if (!email || !password) {
      toast.error("Please enter your email and password.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      toast.error("Please enter a valid email address.");
      return;
    }

    if (!API_URL) {
      toast.error("API URL is not configured.");
      return;
    }

    try {
      setLoading(true);

      const response = await axios.post<LoginResponse>(
        `${API_URL}/api/auth/login`,
        {
          email,
          password,
        },
        {
          withCredentials: true,
          headers: {
            "Content-Type": "application/json",
          },
        },
      );

      toast.success(response.data.message || "Login successful!");

      router.replace("/");
      router.refresh();
    } catch (err: unknown) {
      if (axios.isAxiosError<ErrorResponse>(err)) {
        if (err.response) {
          toast.error(
            err.response.data?.message || "Login failed. Please try again.",
          );
        } else {
          toast.error(
            "Unable to connect to the server. Please check your connection.",
          );
        }
      } else {
        toast.error("Something went wrong. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className={styles.page}>
      <div className={styles.container}>
        {/* Visual Panel */}

        <motion.section
          className={styles.visualPanel}
          initial={{ opacity: 0, x: -24 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6 }}
        >
          <Link href="/" className={styles.brand}>
            <span className={styles.brandIcon}>
              <Wallet size={22} strokeWidth={2.2} />
            </span>
            bankly<span>.</span>
          </Link>

          <div className={styles.visualContent}>
            <span className={styles.eyebrow}>
              <span className={styles.eyebrowDot} />
              YOUR FINANCIAL SPACE
            </span>

            <h1>
              Your money.
              <br />
              Your control.
              <br />
              <span>Your Bankly.</span>
            </h1>

            <p>
              Welcome back. Sign in to manage your accounts, track transactions
              and stay in control of your finances.
            </p>

            <div className={styles.featureList}>
              <div className={styles.feature}>
                <span className={styles.featureIcon}>
                  <ShieldCheck size={19} />
                </span>

                <div>
                  <strong>Secure access</strong>
                  <span>Your financial information stays protected.</span>
                </div>
              </div>

              <div className={styles.feature}>
                <span className={styles.featureIcon}>
                  <LockKeyhole size={19} />
                </span>

                <div>
                  <strong>Everything in one place</strong>
                  <span>Manage your money with confidence.</span>
                </div>
              </div>
            </div>
          </div>

          <div className={styles.visualFooter}>
            <span>Banking made straightforward.</span>
            <span>© 2026 Bankly</span>
          </div>
        </motion.section>

        {/* Form Panel */}

        <motion.section
          className={styles.formPanel}
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
        >
          <div className={styles.formWrapper}>
            <div className={styles.mobileBrand}>
              <Link href="/" className={styles.brand}>
                <span className={styles.brandIcon}>
                  <Wallet size={21} />
                </span>
                bankly<span>.</span>
              </Link>
            </div>

            <div className={styles.formHeading}>
              <span className={styles.formEyebrow}>WELCOME BACK</span>
              <h2>Sign in to Bankly</h2>
              <p>Enter your credentials to access your account.</p>
            </div>

            <form className={styles.form} onSubmit={handleSubmit}>
              <div className={styles.field}>
                <label htmlFor="email">Email address</label>

                <input
                  id="email"
                  name="email"
                  type="email"
                  placeholder="you@example.com"
                  autoComplete="email"
                  value={formData.email}
                  onChange={handleChange}
                  disabled={loading}
                />
              </div>

              <div className={styles.field}>
                <label htmlFor="password">Password</label>

                <div className={styles.passwordWrapper}>
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    value={formData.password}
                    onChange={handleChange}
                    disabled={loading}
                  />

                  <button
                    type="button"
                    className={styles.passwordToggle}
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                  >
                    {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className={styles.submitButton}
                disabled={loading}
              >
                {loading ? (
                  <>
                    <span className={styles.spinner} />
                    Signing in...
                  </>
                ) : (
                  <>
                    Sign in
                    <ArrowRight size={18} />
                  </>
                )}
              </button>
            </form>

            <p className={styles.registerText}>
              Don&apos;t have an account?{" "}
              <Link href="/register">Create account</Link>
            </p>

            <div className={styles.securityNote}>
              <ShieldCheck size={16} />
              <span>Your information is handled securely.</span>
            </div>
          </div>
        </motion.section>
      </div>
    </main>
  );
};

export default LoginPage;
