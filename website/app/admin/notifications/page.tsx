"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Bell,
  Send,
  Loader2,
  AlertCircle,
  Info,
  Megaphone,
  Sparkles,
  RefreshCw,
} from "lucide-react";
import { supabase } from "@/lib/supabase";

type NotificationType =
  | "announcement"
  | "warning"
  | "info"
  | "feature";

type Notification = {
  id: number;
  title: string;
  message: string;
  type: NotificationType;
  created_at: string;
};

export default function NotificationsPage() {
  const router = useRouter();

  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [type, setType] =
    useState<NotificationType>("announcement");

  const [notifications, setNotifications] = useState<
    Notification[]
  >([]);

  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    checkAccess();
  }, []);

  async function checkAccess() {
    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (!session?.user) {
      router.replace("/auth/login");
      return;
    }

    const { data } = await supabase
      .from("roles")
      .select("role,status,is_suspended")
      .eq("user_id", session.user.id)
      .maybeSingle();

    const allowed =
      (data?.role === "admin" || data?.role === "super_admin") &&
      data?.status !== "inactive" &&
      data?.is_suspended !== true;

    if (!allowed) {
      router.replace("/");
      return;
    }

    loadNotifications();
  }

  async function loadNotifications() {
    setLoading(true);

    const { data, error } = await supabase
      .from("notifications")
      .select("id,title,message,type,created_at")
      .is("user_id", null)
      .order("created_at", { ascending: false })
      .limit(20);

    if (error) {
      console.error(error);
      setError("Impossible de charger l'historique.");
    } else {
      setNotifications((data || []) as Notification[]);
    }

    setLoading(false);
  }

  async function sendNotification() {
    setError("");
    setSuccess("");

    const cleanTitle = title.trim();
    const cleanMessage = message.trim();

    if (!cleanTitle) {
      setError("Le titre est obligatoire.");
      return;
    }

    if (cleanTitle.length > 100) {
      setError("Le titre ne doit pas dépasser 100 caractères.");
      return;
    }

    if (!cleanMessage) {
      setError("Le message est obligatoire.");
      return;
    }

    if (cleanMessage.length > 1000) {
      setError("Le message ne doit pas dépasser 1000 caractères.");
      return;
    }

    setSending(true);

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session?.user) {
        router.replace("/auth/login");
        return;
      }

      const { data: role } = await supabase
        .from("roles")
        .select("role,status,is_suspended")
        .eq("user_id", session.user.id)
        .maybeSingle();

      const allowed =
        (role?.role === "admin" ||
          role?.role === "super_admin") &&
        role?.status !== "inactive" &&
        role?.is_suspended !== true;

      if (!allowed) {
        router.replace("/");
        return;
      }

      const { error } = await supabase
        .from("notifications")
        .insert({
          user_id: null,
          title: cleanTitle,
          message: cleanMessage,
          type,
          is_read: false,
        });

      if (error) throw error;

      setTitle("");
      setMessage("");
      setSuccess(
        "Notification envoyée à tous les utilisateurs."
      );

      await loadNotifications();
    } catch (err) {
      console.error(err);
      setError("Impossible d'envoyer la notification.");
    } finally {
      setSending(false);
    }
  }

  function TypeButton({
    value,
    label,
    icon,
  }: {
    value: NotificationType;
    label: string;
    icon: React.ReactNode;
  }) {
    const selected = type === value;

    return (
      <button
        type="button"
        onClick={() => setType(value)}
        className={`flex-1 min-w-[130px] p-3 rounded-xl border text-sm font-semibold flex items-center justify-center gap-2 ${
          selected
            ? "border-green-500 bg-green-50 text-green-700"
            : "border-slate-200 bg-white text-slate-600"
        }`}
      >
        {icon}
        {label}
      </button>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <Loader2
          size={25}
          className="animate-spin text-green-500"
        />
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 p-4 sm:p-6 lg:p-8">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center justify-between gap-4 mb-7">
          <div>
            <p className="text-green-600 text-sm font-bold uppercase">
              Administration
            </p>
            <h1 className="text-3xl font-bold text-slate-900">
              Notifications
            </h1>
            <p className="text-slate-500 mt-1">
              Informez les utilisateurs de MARCHIVA.
            </p>
          </div>

          <button
            onClick={loadNotifications}
            className="w-11 h-11 rounded-xl bg-white border border-slate-200 flex items-center justify-center"
          >
            <RefreshCw size={18} />
          </button>
        </div>

        {error && (
          <div className="mb-5 p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 flex gap-2">
            <AlertCircle size={19} />
            {error}
          </div>
        )}

        {success && (
          <div className="mb-5 p-4 bg-green-50 border border-green-200 rounded-xl text-green-700">
            {success}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <section className="bg-white border border-slate-200 rounded-2xl p-5">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-11 h-11 rounded-xl bg-green-50 text-green-600 flex items-center justify-center">
                <Bell size={21} />
              </div>

              <div>
                <h2 className="font-bold text-slate-900">
                  Nouvelle notification
                </h2>
                <p className="text-xs text-slate-500">
                  Envoyée à tous les utilisateurs
                </p>
              </div>
            </div>

            <label className="block text-sm font-semibold text-slate-700 mb-2">
              Type
            </label>

            <div className="flex flex-wrap gap-2 mb-5">
              <TypeButton
                value="announcement"
                label="Annonce"
                icon={<Megaphone size={16} />}
              />
              <TypeButton
                value="warning"
                label="Avertissement"
                icon={<AlertCircle size={16} />}
              />
              <TypeButton
                value="info"
                label="Information"
                icon={<Info size={16} />}
              />
              <TypeButton
                value="feature"
                label="Nouveauté"
                icon={<Sparkles size={16} />}
              />
            </div>

            <label className="block text-sm font-semibold text-slate-700 mb-2">
              Titre
            </label>

            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={100}
              placeholder="Ex. Nouvelle fonctionnalité"
              className="w-full h-12 px-4 rounded-xl border border-slate-200 outline-none focus:border-green-500 mb-4"
            />

            <label className="block text-sm font-semibold text-slate-700 mb-2">
              Message
            </label>

            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              maxLength={1000}
              rows={6}
              placeholder="Écrivez votre message..."
              className="w-full px-4 py-3 rounded-xl border border-slate-200 outline-none focus:border-green-500 resize-none"
            />

            <p className="text-xs text-slate-400 text-right mt-1">
              {message.length}/1000
            </p>

            <button
              onClick={sendNotification}
              disabled={sending}
              className="w-full mt-4 h-12 rounded-xl bg-green-500 hover:bg-green-600 text-white font-bold flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {sending ? (
                <Loader2 size={18} className="animate-spin" />
              ) : (
                <Send size={18} />
              )}
              Envoyer à tous
            </button>
          </section>

          <section className="bg-white border border-slate-200 rounded-2xl p-5">
            <h2 className="font-bold text-slate-900 mb-5">
              Aperçu
            </h2>

            <div className="border border-slate-200 rounded-2xl p-4 shadow-sm">
              <div className="flex gap-3">
                <div className="w-11 h-11 rounded-xl bg-green-500 text-white flex items-center justify-center shrink-0">
                  <Bell size={20} />
                </div>

                <div className="min-w-0">
                  <h3 className="font-bold text-slate-900">
                    {title.trim() || "Titre de la notification"}
                  </h3>

                  <p className="text-sm text-slate-600 mt-1 whitespace-pre-wrap">
                    {message.trim() ||
                      "Votre message apparaîtra ici."}
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-5 p-4 rounded-xl bg-slate-50 text-sm text-slate-500">
              Cette notification sera créée comme notification
              globale et pourra être affichée aux utilisateurs
              dans leur espace notifications.
            </div>
          </section>
        </div>

        <section className="mt-6 bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="p-5 border-b border-slate-100">
            <h2 className="font-bold text-slate-900">
              Historique
            </h2>
          </div>

          {notifications.length === 0 ? (
            <div className="p-10 text-center text-slate-500">
              Aucune notification globale.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {notifications.map((notification) => (
                <div
                  key={notification.id}
                  className="p-5"
                >
                  <div className="flex gap-3">
                    <div className="w-10 h-10 rounded-xl bg-green-50 text-green-600 flex items-center justify-center shrink-0">
                      <Bell size={18} />
                    </div>

                    <div className="min-w-0">
                      <div className="flex flex-wrap gap-2 items-center">
                        <h3 className="font-semibold text-slate-900">
                          {notification.title}
                        </h3>

                        <span className="px-2 py-0.5 rounded-full bg-slate-100 text-xs text-slate-500">
                          {notification.type}
                        </span>
                      </div>

                      <p className="text-sm text-slate-600 mt-1">
                        {notification.message}
                      </p>

                      <p className="text-xs text-slate-400 mt-2">
                        {new Date(
                          notification.created_at
                        ).toLocaleString("fr-FR")}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}