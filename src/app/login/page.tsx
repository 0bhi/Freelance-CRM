import { redirect } from "next/navigation";
import { Sparkles } from "lucide-react";
import { isAuthEnabled, isAuthenticated } from "@/lib/auth";
import { LoginForm } from "@/components/auth/login-form";

export default async function LoginPage() {
  if (!isAuthEnabled()) {
    redirect("/");
  }

  if (await isAuthenticated()) {
    redirect("/");
  }

  return (
    <div className="w-full max-w-sm">
      <div className="mb-8 text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-600 shadow-lg shadow-indigo-600/30">
          <Sparkles className="h-6 w-6 text-white" />
        </div>
        <h1 className="text-xl font-semibold text-white">Freelance CRM</h1>
        <p className="mt-1 text-sm text-slate-400">Sign in to your command center</p>
      </div>
      <div className="rounded-xl border border-slate-700/50 bg-slate-800/60 p-6 shadow-xl backdrop-blur-sm">
        <LoginForm />
      </div>
    </div>
  );
}
