"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const [username, setUsername] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"username" | "code">("username");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();

  const handleSendCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/auth/send-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username }),
      });

      const data = await res.json();

      if (data.success) {
        setStep("code");
      } else {
        setError(data.message);
      }
    } catch (e) {
      setError("حدث خطأ في الاتصال");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/auth/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, code }),
      });

      const data = await res.json();

      if (data.success) {
        router.push("/dashboard");
      } else {
        setError(data.message);
      }
    } catch (e) {
      setError("حدث خطأ في الاتصال");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="card max-w-md w-full">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-discord-blurple mb-2">بوت ديسكورد</h1>
          <p className="text-gray-400">لوحة التحكم</p>
        </div>

        {step === "username" ? (
          <form onSubmit={handleSendCode}>
            <div className="mb-4">
              <label className="block text-sm font-medium mb-2">اسم المستخدم في ديسكورد</label>
              <input
                type="text"
                className="input"
                placeholder="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
              <p className="text-xs text-gray-500 mt-1">أدخل اسم المستخدم بدون #</p>
            </div>

            {error && <p className="text-discord-red text-sm mb-4">{error}</p>}

            <button type="submit" className="btn-primary w-full" disabled={loading}>
              {loading ? "جاري الإرسال..." : "إرسال رمز التحقق"}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyCode}>
            <div className="mb-4">
              <label className="block text-sm font-medium mb-2">رمز التحقق</label>
              <input
                type="text"
                className="input text-center text-2xl tracking-widest"
                placeholder="XXXXXX"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                maxLength={6}
                required
              />
              <p className="text-xs text-gray-500 mt-1">تحقق من رسائلك الخاصة في ديسكورد</p>
            </div>

            {error && <p className="text-discord-red text-sm mb-4">{error}</p>}

            <button type="submit" className="btn-primary w-full mb-2" disabled={loading}>
              {loading ? "جاري التحقق..." : "تسجيل الدخول"}
            </button>

            <button
              type="button"
              className="text-gray-400 text-sm w-full hover:text-white"
              onClick={() => setStep("username")}
            >
              العودة
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
