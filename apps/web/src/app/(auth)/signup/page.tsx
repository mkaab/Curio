"use client";

import { useState, Suspense } from "react";
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Input } from "@curio/ui";
import { createClient } from "@/lib/supabase/client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Logo } from "@/components/Logo";
import { useTranslation } from "@/lib/i18n/client";

function SignupForm() {
  const router = useRouter();
  const supabase = createClient();
  const { t } = useTranslation();
  
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      });

      if (error) {
        setMessage(`Error: ${error.message}`);
        setLoading(false);
        return;
      }

      if (data.user) {
        setMessage("Account created! Populating profile...");

        const { error: userError } = await supabase
          .from("user")
          .insert({
            id: data.user.id,
            name: fullName,
            email: email,
            email_verified: false,
          });

        if (userError) {
          setMessage(`User Table Warning: ${userError.message}. Continuing...`);
        }

        setMessage("Account registered successfully! Redirecting to setup...");
        setTimeout(() => {
          router.push("/");
        }, 1500);
      }
    } catch (err) {
      setMessage("Error: Registration failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setLoading(true);
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
        },
      });
      if (error) throw error;
    } catch (err: any) {
      setMessage(`Error: ${err.message || "Unable to connect to Google."}`);
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-surface md:bg-surface-dim px-6 py-12">
      <div className="w-full max-w-[420px] animate-fade-in">
        <div className="flex justify-center mb-10">
           <Logo className="text-3xl tracking-[0.1em]" />
        </div>

        <Card className="border-none shadow-none md:shadow-2xl md:border md:border-surface-container/50 rounded-[24px]">
          <CardContent className="p-0 md:p-10">
            <h1 className="text-2xl font-serif font-medium text-on-surface text-center mb-2">{t("auth.signupTitle")}</h1>
            <p className="text-sm text-surface-tint text-center mb-8 font-light tracking-wide">{t("auth.signupSubtitle")}</p>

            <Button
              type="button"
              onClick={handleGoogleLogin}
              disabled={loading}
              variant="outline"
              size="lg"
              className="w-full h-14 text-base font-semibold border-surface-container text-on-surface hover:bg-surface-dim/50 flex items-center justify-center gap-3 mb-6"
            >
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" className="w-5 h-5">
                <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
                <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
                <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
                <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
                <path fill="none" d="M0 0h48v48H0z"/>
              </svg>
              {t("auth.continueGoogle")}
            </Button>

            <div className="relative flex items-center py-5">
              <div className="flex-grow border-t border-surface-container"></div>
              <span className="flex-shrink-0 mx-4 text-surface-tint text-sm">{t("auth.orRegisterEmail")}</span>
              <div className="flex-grow border-t border-surface-container"></div>
            </div>

            <form onSubmit={handleSignup} className="space-y-5">
              <Input
                label={t("auth.fullName")}
                type="text"
                placeholder=""
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
              <Input
                label={t("auth.emailAddress")}
                type="email"
                placeholder=""
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
              <Input
                label={t("auth.password")}
                type="password"
                placeholder=""
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              
              <Button
                type="submit"
                variant="primary"
                size="lg"
                className="w-full h-14 text-base font-bold shadow-lg shadow-primary/20"
                disabled={loading}
              >
                {loading ? t("auth.creatingAccount") : t("auth.createAccount")}
              </Button>
            </form>

            {message && (
              <div className={cn(
                "p-4 mt-6 rounded-xl text-sm font-medium text-center animate-spring",
                message.startsWith("Error") ? "bg-red-50 text-red-600 border border-red-100" : "bg-primary/10 text-primary border border-primary/20"
              )}>
                {message}
              </div>
            )}

            <div className="mt-8 text-center">
               <p className="text-sm text-surface-tint">
                 {t("auth.haveAccount")}{' '}
                 <Link href="/login" className="text-primary font-bold hover:underline">
                   {t("auth.logIn")}
                 </Link>
               </p>
            </div>
            
            <p className="mt-8 text-center text-xs text-surface-tint/60 px-6 leading-relaxed">
              {t("auth.byJoining")} <Link href="/terms" className="underline hover:text-primary">{t("auth.terms")}</Link> {t("auth.and")} <Link href="/privacy" className="underline hover:text-primary">{t("auth.privacy")}</Link>.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default function SignupPage() {
  return (
    <Suspense fallback={
      <div className="flex min-h-screen items-center justify-center bg-surface-dim">
        <div className="text-primary font-bold animate-pulse">Loading Signup...</div>
      </div>
    }>
      <SignupForm />
    </Suspense>
  );
}

function cn(...inputs: any[]) {
  return inputs.filter(Boolean).join(" ");
}

