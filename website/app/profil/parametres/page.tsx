"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Settings,
  Bell,
  Moon,
  Globe,
  ChevronRight,
  Loader2,
} from "lucide-react";

export default function ParametresPage() {
  const router = useRouter();

  const [darkMode, setDarkMode] = useState(false);
  const [notifications, setNotifications] = useState(true);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    try {
      const savedDark = localStorage.getItem("marketsev_dark_mode");
      const savedNotifications =
        localStorage.getItem("marketsev_notifications");

      setDarkMode(savedDark === "true");

      if (savedNotifications !== null) {
        setNotifications(savedNotifications !== "false");
      }
    } catch (error) {
      console.error(error);
    }

    setLoading(false);
  }, []);

  function toggleDarkMode() {
    const value = !darkMode;

    setDarkMode(value);
    localStorage.setItem("marketsev_dark_mode", String(value));
  }

  function toggleNotifications() {
    const value = !notifications;

    setNotifications(value);
    localStorage.setItem(
      "marketsev_notifications",
      String(value)
    );
  }

  if (loading) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-slate-50">
        <Loader2 className="w-8 h-8 text-green-500 animate-spin" />
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6">

        <button
          onClick={() => router.back()}
          className="w-11 h-11 rounded-full bg-white border border-slate-200 flex items-center justify-center shadow-sm"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-4 mt-7 mb-8">
          <div className="w-14 h-14 rounded-2xl bg-green-100 flex items-center justify-center">
            <Settings className="w-7 h-7 text-green-600" />
          </div>

          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
              Paramètres
            </h1>
            <p className="text-slate-500">
              Personnalisez votre expérience MARCHIVA.
            </p>
          </div>
        </div>

        <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm">

          <SettingRow
            icon={<Bell className="w-5 h-5" />}
            title="Notifications"
            description="Recevoir les notifications MARCHIVA"
            right={
              <Toggle
                enabled={notifications}
                onClick={toggleNotifications}
              />
            }
          />

          <SettingRow
            icon={<Moon className="w-5 h-5" />}
            title="Mode sombre"
            description="Modifier l'apparence de l'application"
            right={
              <Toggle
                enabled={darkMode}
                onClick={toggleDarkMode}
              />
            }
          />

          <button
            onClick={() => router.push("/profil/langue")}
            className="w-full flex items-center gap-4 p-5 hover:bg-slate-50 transition text-left"
          >
            <div className="w-11 h-11 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600">
              <Globe className="w-5 h-5" />
            </div>

            <div className="flex-1">
              <p className="font-bold text-slate-800">
                Langue
              </p>
              <p className="text-sm text-slate-500">
                Français
              </p>
            </div>

            <ChevronRight className="w-5 h-5 text-slate-400" />
          </button>

        </div>

      </div>
    </main>
  );
}

function SettingRow({
  icon,
  title,
  description,
  right,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  right: React.ReactNode;
}) {
  return (
    <div className="flex items-center gap-4 p-5 border-b border-slate-100">
      <div className="w-11 h-11 rounded-xl bg-slate-100 flex items-center justify-center text-slate-700">
        {icon}
      </div>

      <div className="flex-1">
        <p className="font-bold text-slate-800">
          {title}
        </p>

        <p className="text-sm text-slate-500 mt-1">
          {description}
        </p>
      </div>

      {right}
    </div>
  );
}

function Toggle({
  enabled,
  onClick,
}: {
  enabled: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`w-12 h-7 rounded-full p-1 transition ${
        enabled ? "bg-green-500" : "bg-slate-300"
      }`}
    >
      <div
        className={`w-5 h-5 rounded-full bg-white transition ${
          enabled ? "translate-x-5" : "translate-x-0"
        }`}
      />
    </button>
  );
}