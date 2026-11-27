"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Bell,
  Check,
  CheckCheck,
  Trash2,
  Loader2,
  Info,
  AlertCircle,
  Store,
  CreditCard,
} from "lucide-react";
import { supabase } from "@/lib/supabase";

type Notification = {
  id: number | string;
  user_id: string | null;
  title: string | null;
  message: string | null;
  type?: string | null;
  created_at: string;
  read?: boolean;
};

type ReadRecord = {
  notification_id: number | string;
};

export default function NotificationsPage() {
  const router = useRouter();

  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [markingAll, setMarkingAll] = useState(false);

  const [userId, setUserId] = useState<string | null>(null);

  useEffect(() => {
    loadNotifications();
  }, []);

  async function loadNotifications() {
    try {
      setLoading(true);

      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        router.push("/connexion");
        return;
      }

      setUserId(session.user.id);

      const { data, error } = await supabase
        .from("notifications")
        .select(`
          id,
          user_id,
          title,
          message,
          type,
          created_at
        `)
        .or(`user_id.eq.${session.user.id},user_id.is.null`)
        .order("created_at", { ascending: false })
        .limit(15);

      if (error) {
        console.error("Erreur notifications :", error);
        return;
      }

      const rows = (data || []) as Notification[];

      const personalIds = rows
        .filter((item) => item.user_id === session.user.id)
        .map((item) => item.id);

      const globalIds = rows
        .filter((item) => item.user_id === null)
        .map((item) => item.id);

      let personalReadIds = new Set<string>();
      let globalReadIds = new Set<string>();

      if (personalIds.length > 0) {
        const { data: personalReads } = await supabase
          .from("notifications")
          .select("id")
          .in("id", personalIds);

        if (personalReads) {
          personalReadIds = new Set(
            personalReads.map((item) => String(item.id))
          );
        }
      }

      if (globalIds.length > 0) {
        const { data: globalReads } = await supabase
          .from("notification_reads")
          .select("notification_id")
          .eq("user_id", session.user.id)
          .in("notification_id", globalIds);

        const reads = (globalReads || []) as ReadRecord[];

        globalReadIds = new Set(
          reads.map((item) => String(item.notification_id))
        );
      }

      const formatted = rows.map((notification) => {
        if (notification.user_id === null) {
          return {
            ...notification,
            read: globalReadIds.has(String(notification.id)),
          };
        }

        return {
          ...notification,
          read: false,
        };
      });

      setNotifications(formatted);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  }

  async function markAsRead(notification: Notification) {
    if (!userId || notification.read) return;

    try {
      if (notification.user_id === null) {
        const { error } = await supabase
          .from("notification_reads")
          .upsert(
            {
              notification_id: notification.id,
              user_id: userId,
            },
            {
              onConflict: "notification_id,user_id",
            }
          );

        if (error) {
          console.error(error);
          return;
        }
      } else {
        const { error } = await supabase
          .from("notifications")
          .update({ read: true })
          .eq("id", notification.id)
          .eq("user_id", userId);

        if (error) {
          console.error(error);
          return;
        }
      }

      setNotifications((current) =>
        current.map((item) =>
          item.id === notification.id
            ? { ...item, read: true }
            : item
        )
      );
    } catch (error) {
      console.error(error);
    }
  }

  async function markAllAsRead() {
    if (!userId || notifications.length === 0) return;

    try {
      setMarkingAll(true);

      const globalUnread = notifications.filter(
        (item) => item.user_id === null && !item.read
      );

      const personalUnread = notifications.filter(
        (item) => item.user_id === userId && !item.read
      );

      if (globalUnread.length > 0) {
        const rows = globalUnread.map((item) => ({
          notification_id: item.id,
          user_id: userId,
        }));

        const { error } = await supabase
          .from("notification_reads")
          .upsert(rows, {
            onConflict: "notification_id,user_id",
          });

        if (error) {
          console.error(error);
        }
      }

      if (personalUnread.length > 0) {
        const ids = personalUnread.map((item) => item.id);

        const { error } = await supabase
          .from("notifications")
          .update({ read: true })
          .in("id", ids)
          .eq("user_id", userId);

        if (error) {
          console.error(error);
        }
      }

      setNotifications((current) =>
        current.map((item) => ({
          ...item,
          read: true,
        }))
      );
    } catch (error) {
      console.error(error);
    } finally {
      setMarkingAll(false);
    }
  }

  async function deleteNotification(notification: Notification) {
    const confirmed = window.confirm(
      "Voulez-vous supprimer cette notification ?"
    );

    if (!confirmed) return;

    try {
      if (notification.user_id === null) {
        if (!userId) return;

        const { error } = await supabase
          .from("notification_reads")
          .upsert(
            {
              notification_id: notification.id,
              user_id: userId,
            },
            {
              onConflict: "notification_id,user_id",
            }
          );

        if (error) {
          console.error(error);
        }
      } else {
        const { error } = await supabase
          .from("notifications")
          .delete()
          .eq("id", notification.id)
          .eq("user_id", userId);

        if (error) {
          console.error(error);
          return;
        }
      }

      setNotifications((current) =>
        current.filter((item) => item.id !== notification.id)
      );
    } catch (error) {
      console.error(error);
    }
  }

  const unreadCount = notifications.filter(
    (item) => !item.read
  ).length;

  if (loading) {
    return (
      <main className="min-h-screen bg-slate-50 flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-green-500 animate-spin" />
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50">

      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6">

        <div className="flex items-center justify-between gap-4">

          <button
            onClick={() => router.back()}
            className="w-11 h-11 rounded-full bg-white border border-slate-200 flex items-center justify-center shadow-sm"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>

          {notifications.length > 0 && unreadCount > 0 && (
            <button
              onClick={markAllAsRead}
              disabled={markingAll}
              className="flex items-center gap-2 text-sm font-bold text-green-600 hover:text-green-700 disabled:opacity-50"
            >
              {markingAll ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <CheckCheck className="w-4 h-4" />
              )}

              Tout marquer comme lu
            </button>
          )}

        </div>

        <div className="flex items-center gap-4 mt-7 mb-8">

          <div className="relative w-14 h-14 rounded-2xl bg-green-100 flex items-center justify-center">
            <Bell className="w-7 h-7 text-green-600" />

            {unreadCount > 0 && (
              <span className="absolute -top-2 -right-2 min-w-6 h-6 px-1 rounded-full bg-red-500 text-white text-xs font-bold flex items-center justify-center">
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            )}
          </div>

          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
              Notifications
            </h1>

            <p className="text-slate-500">
              {unreadCount > 0
                ? `${unreadCount} notification${unreadCount > 1 ? "s" : ""} non lue${unreadCount > 1 ? "s" : ""}`
                : "Aucune nouvelle notification"}
            </p>
          </div>

        </div>

        {notifications.length === 0 ? (
          <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center shadow-sm">

            <div className="w-16 h-16 rounded-full bg-slate-100 mx-auto flex items-center justify-center">
              <Bell className="w-8 h-8 text-slate-400" />
            </div>

            <h2 className="text-xl font-bold text-slate-800 mt-5">
              Aucune notification
            </h2>

            <p className="text-slate-500 mt-2">
              Vous êtes à jour.
            </p>

          </div>
        ) : (
          <div className="space-y-4">

            {notifications.map((notification) => (
              <NotificationCard
                key={String(notification.id)}
                notification={notification}
                onRead={() => markAsRead(notification)}
                onDelete={() => deleteNotification(notification)}
              />
            ))}

          </div>
        )}

      </div>
    </main>
  );
}

function NotificationCard({
  notification,
  onRead,
  onDelete,
}: {
  notification: Notification;
  onRead: () => void;
  onDelete: () => void;
}) {
  const date = new Date(notification.created_at);

  const type = (notification.type || "").toLowerCase();

  let Icon = Info;

  if (
    type.includes("subscription") ||
    type.includes("abonnement") ||
    type.includes("payment") ||
    type.includes("paiement")
  ) {
    Icon = CreditCard;
  } else if (
    type.includes("store") ||
    type.includes("boutique") ||
    type.includes("merchant")
  ) {
    Icon = Store;
  } else if (
    type.includes("alert") ||
    type.includes("warning")
  ) {
    Icon = AlertCircle;
  }

  return (
    <div
      className={`bg-white rounded-3xl border shadow-sm p-5 transition ${
        notification.read
          ? "border-slate-200"
          : "border-green-200 bg-green-50/30"
      }`}
    >

      <div className="flex gap-4">

        <div
          className={`w-11 h-11 rounded-xl flex-shrink-0 flex items-center justify-center ${
            notification.read
              ? "bg-slate-100 text-slate-500"
              : "bg-green-100 text-green-600"
          }`}
        >
          <Icon className="w-5 h-5" />
        </div>

        <div className="flex-1 min-w-0">

          <div className="flex items-start justify-between gap-3">

            <div>
              <h2 className="font-bold text-slate-900">
                {notification.title || "Notification MARCHIVA"}
              </h2>

              <p className="text-sm text-slate-400 mt-1">
                {formatDate(date)}
              </p>
            </div>

            {!notification.read && (
              <span className="w-2.5 h-2.5 rounded-full bg-green-500 flex-shrink-0 mt-2" />
            )}

          </div>

          <p className="text-slate-600 mt-3 leading-relaxed whitespace-pre-line">
            {notification.message || ""}
          </p>

          <div className="flex items-center gap-4 mt-5">

            {!notification.read && (
              <button
                onClick={onRead}
                className="inline-flex items-center gap-2 text-sm font-bold text-green-600 hover:text-green-700"
              >
                <Check className="w-4 h-4" />
                Marquer comme lu
              </button>
            )}

            <button
              onClick={onDelete}
              className="inline-flex items-center gap-2 text-sm font-bold text-red-500 hover:text-red-600"
            >
              <Trash2 className="w-4 h-4" />
              Supprimer
            </button>

          </div>

        </div>

      </div>
    </div>
  );
}

function formatDate(date: Date) {
  if (Number.isNaN(date.getTime())) {
    return "";
  }

  return new Intl.DateTimeFormat("fr-FR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}