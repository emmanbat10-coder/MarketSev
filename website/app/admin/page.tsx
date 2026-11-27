"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Loader2, ShieldCheck } from "lucide-react";
import { supabase } from "@/lib/supabase";

export default function AdminPage() {
  const router = useRouter();

  useEffect(() => {
    redirectByRole();
  }, []);

  async function redirectByRole() {
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session?.user) {
        router.replace("/auth/login");
        return;
      }

      const { data, error } = await supabase
        .from("roles")
        .select("role,status,is_suspended")
        .eq("user_id", session.user.id)
        .maybeSingle();

      if (error) {
        console.error("Erreur récupération rôle:", error);
        router.replace("/");
        return;
      }

      if (
        data?.status === "inactive" ||
        data?.is_suspended === true
      ) {
        router.replace("/");
        return;
      }

      if (data?.role === "super_admin") {
        router.replace("/admin/dashboard");
        return;
      }

      if (data?.role === "admin") {
        router.replace("/admin/admin-dashboard");
        return;
      }

      router.replace("/");
    } catch (error) {
      console.error("Erreur redirection administration:", error);
      router.replace("/");
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center">
      <div className="flex flex-col items-center">
        <div className="w-16 h-16 rounded-2xl bg-green-500 flex items-center justify-center shadow-lg mb-5">
          <ShieldCheck
            size={30}
            className="text-white"
            strokeWidth={2.2}
          />
        </div>

        <div className="flex items-center gap-2 text-slate-600">
          <Loader2 size={18} className="animate-spin" />
          <span className="text-sm font-medium">
            Ouverture de votre espace...
          </span>
        </div>
      </div>
    </div>
  );
}