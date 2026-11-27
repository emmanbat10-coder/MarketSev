"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  Bell,
  CheckCircle2,
  CreditCard,
  Loader2,
  Lock,
  Mail,
  MessageCircle,
  Phone,
  RefreshCw,
  Save,
  Settings,
  Smartphone,
  Store,
  Wrench,
} from "lucide-react";
import { supabase } from "@/lib/supabase";

type PlatformSettings = {
  platform_name: string;
  maintenance_mode: boolean;

  allow_new_merchants: boolean;
  allow_new_clients: boolean;

  subscription_usd: number;
  subscription_cdf: number;
  usd_to_cdf_rate: number;
  expiration_notice_days: number;

  airtel_enabled: boolean;
  airtel_number: string;

  orange_enabled: boolean;
  orange_number: string;

  mpesa_enabled: boolean;
  mpesa_number: string;

  notifications_enabled: boolean;

  support_phone: string;
  support_whatsapp: string;
  support_email: string;
};

const defaultSettings: PlatformSettings = {
  platform_name: "MARCHIVA",
  maintenance_mode: false,

  allow_new_merchants: true,
  allow_new_clients: true,

  subscription_usd: 5,
  subscription_cdf: 15000,
  usd_to_cdf_rate: 3000,
  expiration_notice_days: 5,

  airtel_enabled: true,
  airtel_number: "",

  orange_enabled: true,
  orange_number: "",

  mpesa_enabled: true,
  mpesa_number: "",

  notifications_enabled: true,

  support_phone: "",
  support_whatsapp: "",
  support_email: "",
};

export default function AdminSettingsPage() {
  const [settings, setSettings] =
    useState<PlatformSettings>(defaultSettings);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const [message, setMessage] = useState("");
  const [messageType, setMessageType] =
    useState<"success" | "error">("success");

  useEffect(() => {
    checkAccessAndLoad();
  }, []);

  async function checkAccessAndLoad() {
    setLoading(true);

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session?.user) {
        window.location.href = "/auth/login";
        return;
      }

      const { data, error } = await supabase
        .from("roles")
        .select("role,status,is_suspended")
        .eq("user_id", session.user.id)
        .maybeSingle();

      if (
        error ||
        data?.role !== "super_admin" ||
        data?.status === "inactive" ||
        data?.is_suspended === true
      ) {
        window.location.href = "/";
        return;
      }

      await loadSettings();
    } catch (error) {
      console.error("Erreur accès paramètres:", error);
      window.location.href = "/";
    } finally {
      setLoading(false);
    }
  }

  async function verifySuperAdmin() {
    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (!session?.user) {
      return false;
    }

    const { data, error } = await supabase
      .from("roles")
      .select("role,status,is_suspended")
      .eq("user_id", session.user.id)
      .maybeSingle();

    if (error) {
      console.error("Erreur vérification rôle:", error);
      return false;
    }

    return (
      data?.role === "super_admin" &&
      data?.status !== "inactive" &&
      data?.is_suspended !== true
    );
  }

  async function loadSettings(showRefresh = false) {
    if (showRefresh) {
      setRefreshing(true);
    }

    try {
      const { data, error } = await supabase.rpc(
        "get_platform_settings"
      );

      if (error) {
        throw error;
      }

      const raw =
        Array.isArray(data) && data.length > 0
          ? data[0]
          : data;

      if (raw) {
        setSettings({
          platform_name:
            raw.platform_name ?? defaultSettings.platform_name,

          maintenance_mode:
            raw.maintenance_mode ??
            defaultSettings.maintenance_mode,

          allow_new_merchants:
            raw.allow_new_merchants ??
            defaultSettings.allow_new_merchants,

          allow_new_clients:
            raw.allow_new_clients ??
            defaultSettings.allow_new_clients,

          subscription_usd:
            Number(
              raw.subscription_usd ??
                defaultSettings.subscription_usd
            ),

          subscription_cdf:
            Number(
              raw.subscription_cdf ??
                defaultSettings.subscription_cdf
            ),

          usd_to_cdf_rate:
            Number(
              raw.usd_to_cdf_rate ??
                defaultSettings.usd_to_cdf_rate
            ),

          expiration_notice_days:
            Number(
              raw.expiration_notice_days ??
                defaultSettings.expiration_notice_days
            ),

          airtel_enabled:
            raw.airtel_enabled ??
            defaultSettings.airtel_enabled,

          airtel_number:
            raw.airtel_number ??
            defaultSettings.airtel_number,

          orange_enabled:
            raw.orange_enabled ??
            defaultSettings.orange_enabled,

          orange_number:
            raw.orange_number ??
            defaultSettings.orange_number,

          mpesa_enabled:
            raw.mpesa_enabled ??
            defaultSettings.mpesa_enabled,

          mpesa_number:
            raw.mpesa_number ??
            defaultSettings.mpesa_number,

          notifications_enabled:
            raw.notifications_enabled ??
            defaultSettings.notifications_enabled,

          support_phone:
            raw.support_phone ??
            defaultSettings.support_phone,

          support_whatsapp:
            raw.support_whatsapp ??
            defaultSettings.support_whatsapp,

          support_email:
            raw.support_email ??
            defaultSettings.support_email,
        });
      }
    } catch (error) {
      console.error("Erreur chargement paramètres:", error);

      showMessage(
        error instanceof Error
          ? error.message
          : "Impossible de charger les paramètres.",
        "error"
      );
    } finally {
      setRefreshing(false);
    }
  }

  function showMessage(
    text: string,
    type: "success" | "error" = "success"
  ) {
    setMessage(text);
    setMessageType(type);

    window.setTimeout(() => {
      setMessage("");
    }, 5000);
  }

  function updateSetting<K extends keyof PlatformSettings>(
    key: K,
    value: PlatformSettings[K]
  ) {
    setSettings((current) => ({
      ...current,
      [key]: value,
    }));
  }

  async function saveSettings() {
    setSaving(true);

    try {
      const authorized = await verifySuperAdmin();

      if (!authorized) {
        showMessage(
          "Votre session n'est plus autorisée à modifier les paramètres.",
          "error"
        );
        return;
      }

      if (!settings.platform_name.trim()) {
        showMessage(
          "Le nom de la plateforme est obligatoire.",
          "error"
        );
        return;
      }

      if (
        !Number.isFinite(settings.subscription_usd) ||
        settings.subscription_usd < 0
      ) {
        showMessage(
          "Le prix de l'abonnement en USD est invalide.",
          "error"
        );
        return;
      }

      if (
        !Number.isFinite(settings.subscription_cdf) ||
        settings.subscription_cdf < 0
      ) {
        showMessage(
          "Le prix de l'abonnement en CDF est invalide.",
          "error"
        );
        return;
      }

      if (
        !Number.isFinite(settings.usd_to_cdf_rate) ||
        settings.usd_to_cdf_rate <= 0
      ) {
        showMessage(
          "Le taux USD → CDF doit être supérieur à 0.",
          "error"
        );
        return;
      }

      if (
        !Number.isFinite(settings.expiration_notice_days) ||
        settings.expiration_notice_days < 0
      ) {
        showMessage(
          "Le nombre de jours de rappel est invalide.",
          "error"
        );
        return;
      }

      const { data, error } = await supabase.rpc(
        "update_platform_settings",
        {
          p_platform_name: settings.platform_name.trim(),
          p_maintenance_mode: settings.maintenance_mode,

          p_allow_new_merchants:
            settings.allow_new_merchants,

          p_allow_new_clients:
            settings.allow_new_clients,

          p_subscription_usd:
            settings.subscription_usd,

          p_subscription_cdf:
            settings.subscription_cdf,

          p_usd_to_cdf_rate:
            settings.usd_to_cdf_rate,

          p_expiration_notice_days:
            settings.expiration_notice_days,

          p_airtel_enabled:
            settings.airtel_enabled,

          p_airtel_number:
            settings.airtel_number.trim(),

          p_orange_enabled:
            settings.orange_enabled,

          p_orange_number:
            settings.orange_number.trim(),

          p_mpesa_enabled:
            settings.mpesa_enabled,

          p_mpesa_number:
            settings.mpesa_number.trim(),

          p_notifications_enabled:
            settings.notifications_enabled,

          p_support_phone:
            settings.support_phone.trim(),

          p_support_whatsapp:
            settings.support_whatsapp.trim(),

          p_support_email:
            settings.support_email.trim(),
        }
      );

      if (error) {
        throw error;
      }

      console.log("Paramètres sauvegardés:", data);

      showMessage(
        "Les paramètres MARCHIVA ont été enregistrés avec succès.",
        "success"
      );

      await loadSettings();
    } catch (error) {
      console.error("Erreur sauvegarde paramètres:", error);

      showMessage(
        error instanceof Error
          ? error.message
          : "Impossible d'enregistrer les paramètres.",
        "error"
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-14 h-14 rounded-2xl bg-green-500 flex items-center justify-center shadow-lg">
            <Settings
              size={28}
              className="text-white"
            />
          </div>

          <div className="flex items-center gap-2 text-slate-600">
            <Loader2
              size={18}
              className="animate-spin"
            />
            <span className="text-sm font-medium">
              Chargement des paramètres...
            </span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
        {/* HEADER */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 mb-7">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <div className="w-11 h-11 rounded-xl bg-green-500 flex items-center justify-center shadow-sm">
                <Settings
                  size={22}
                  className="text-white"
                />
              </div>

              <div>
                <p className="text-xs font-bold tracking-wider text-green-600 uppercase">
                  Super Administration
                </p>

                <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
                  Paramètres
                </h1>
              </div>
            </div>

            <p className="text-sm text-slate-500">
              Configurez le fonctionnement global de MARCHIVA.
            </p>
          </div>

          <button
            type="button"
            onClick={() => loadSettings(true)}
            disabled={refreshing || saving}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-white border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition disabled:opacity-60"
          >
            <RefreshCw
              size={17}
              className={
                refreshing ? "animate-spin" : ""
              }
            />
            Actualiser
          </button>
        </div>

        {/* MESSAGE */}
        {message && (
          <div
            className={`mb-6 rounded-xl border px-4 py-3 flex items-start gap-3 ${
              messageType === "success"
                ? "bg-green-50 border-green-200 text-green-800"
                : "bg-red-50 border-red-200 text-red-800"
            }`}
          >
            {messageType === "success" ? (
              <CheckCircle2
                size={20}
                className="shrink-0 mt-0.5"
              />
            ) : (
              <AlertCircle
                size={20}
                className="shrink-0 mt-0.5"
              />
            )}

            <p className="text-sm font-medium">
              {message}
            </p>
          </div>
        )}

        <div className="space-y-5">
          {/* GENERAL */}
          <SettingsSection
            icon={<Settings size={20} />}
            title="Général"
            description="Informations principales et accès à la plateforme."
          >
            <Field
              label="Nom de la plateforme"
              value={settings.platform_name}
              onChange={(value) =>
                updateSetting("platform_name", value)
              }
              placeholder="MARCHIVA"
            />

            <ToggleRow
              icon={<Wrench size={19} />}
              title="Mode maintenance"
              description="Désactive temporairement l'utilisation normale de la plateforme."
              checked={settings.maintenance_mode}
              onChange={(value) =>
                updateSetting("maintenance_mode", value)
              }
              danger
            />

            <ToggleRow
              icon={<Store size={19} />}
              title="Autoriser les nouvelles boutiques"
              description="Permet aux nouveaux marchands de créer leur boutique."
              checked={settings.allow_new_merchants}
              onChange={(value) =>
                updateSetting(
                  "allow_new_merchants",
                  value
                )
              }
            />

            <ToggleRow
              icon={<Smartphone size={19} />}
              title="Autoriser les nouveaux clients"
              description="Permet aux nouveaux utilisateurs de créer un compte client."
              checked={settings.allow_new_clients}
              onChange={(value) =>
                updateSetting(
                  "allow_new_clients",
                  value
                )
              }
            />
          </SettingsSection>

          {/* SUBSCRIPTION */}
          <SettingsSection
            icon={<CreditCard size={20} />}
            title="Abonnement"
            description="Prix, conversion monétaire et rappels d'expiration."
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <NumberField
                label="Prix abonnement USD"
                value={settings.subscription_usd}
                onChange={(value) =>
                  updateSetting(
                    "subscription_usd",
                    value
                  )
                }
                suffix="$"
              />

              <NumberField
                label="Prix abonnement CDF"
                value={settings.subscription_cdf}
                onChange={(value) =>
                  updateSetting(
                    "subscription_cdf",
                    value
                  )
                }
                suffix="FC"
              />

              <NumberField
                label="Taux USD → CDF"
                value={settings.usd_to_cdf_rate}
                onChange={(value) =>
                  updateSetting(
                    "usd_to_cdf_rate",
                    value
                  )
                }
                suffix="FC / $"
              />

              <NumberField
                label="Rappel avant expiration"
                value={settings.expiration_notice_days}
                onChange={(value) =>
                  updateSetting(
                    "expiration_notice_days",
                    value
                  )
                }
                suffix="jours"
              />
            </div>

            <div className="mt-4 rounded-xl bg-slate-50 border border-slate-200 p-4">
              <p className="text-xs text-slate-500">
                Exemple de conversion
              </p>

              <p className="text-sm font-bold text-slate-800 mt-1">
                1 $ ={" "}
                {Number(
                  settings.usd_to_cdf_rate || 0
                ).toLocaleString("fr-FR")}{" "}
                FC
              </p>
            </div>
          </SettingsSection>

          {/* MOBILE MONEY */}
          <SettingsSection
            icon={<Smartphone size={20} />}
            title="Mobile Money"
            description="Configurez les moyens de paiement disponibles pour les abonnements."
          >
            <PaymentProvider
              name="Airtel Money"
              enabled={settings.airtel_enabled}
              number={settings.airtel_number}
              onEnabledChange={(value) =>
                updateSetting(
                  "airtel_enabled",
                  value
                )
              }
              onNumberChange={(value) =>
                updateSetting(
                  "airtel_number",
                  value
                )
              }
            />

            <PaymentProvider
              name="Orange Money"
              enabled={settings.orange_enabled}
              number={settings.orange_number}
              onEnabledChange={(value) =>
                updateSetting(
                  "orange_enabled",
                  value
                )
              }
              onNumberChange={(value) =>
                updateSetting(
                  "orange_number",
                  value
                )
              }
            />

            <PaymentProvider
              name="M-Pesa"
              enabled={settings.mpesa_enabled}
              number={settings.mpesa_number}
              onEnabledChange={(value) =>
                updateSetting(
                  "mpesa_enabled",
                  value
                )
              }
              onNumberChange={(value) =>
                updateSetting(
                  "mpesa_number",
                  value
                )
              }
            />
          </SettingsSection>

          {/* NOTIFICATIONS */}
          <SettingsSection
            icon={<Bell size={20} />}
            title="Notifications"
            description="Contrôlez les notifications générales de la plateforme."
          >
            <ToggleRow
              icon={<Bell size={19} />}
              title="Notifications activées"
              description="Autorise l'envoi des notifications MARCHIVA."
              checked={settings.notifications_enabled}
              onChange={(value) =>
                updateSetting(
                  "notifications_enabled",
                  value
                )
              }
            />
          </SettingsSection>

          {/* SUPPORT */}
          <SettingsSection
            icon={<MessageCircle size={20} />}
            title="Support"
            description="Coordonnées utilisées pour contacter l'équipe MARCHIVA."
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Field
                label="Téléphone"
                value={settings.support_phone}
                onChange={(value) =>
                  updateSetting(
                    "support_phone",
                    value
                  )
                }
                placeholder="+243..."
                icon={<Phone size={17} />}
              />

              <Field
                label="WhatsApp"
                value={settings.support_whatsapp}
                onChange={(value) =>
                  updateSetting(
                    "support_whatsapp",
                    value
                  )
                }
                placeholder="+243..."
                icon={<MessageCircle size={17} />}
              />

              <div className="md:col-span-2">
                <Field
                  label="Email support"
                  value={settings.support_email}
                  onChange={(value) =>
                    updateSetting(
                      "support_email",
                      value
                    )
                  }
                  placeholder="support@MARCHIVA.com"
                  type="email"
                  icon={<Mail size={17} />}
                />
              </div>
            </div>
          </SettingsSection>

          {/* SECURITY */}
          <div className="rounded-2xl border border-green-200 bg-green-50 p-5">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center text-green-600 shrink-0">
                <Lock size={20} />
              </div>

              <div>
                <h3 className="font-bold text-green-900">
                  Zone sécurisée
                </h3>

                <p className="text-sm text-green-800 mt-1">
                  Seul un compte{" "}
                  <strong>Super Admin</strong> actif et
                  non suspendu peut modifier ces paramètres.
                  Chaque modification vérifie à nouveau votre
                  rôle avant d'être enregistrée.
                </p>
              </div>
            </div>
          </div>

          {/* SAVE */}
          <div className="sticky bottom-4 z-20">
            <div className="bg-white/95 backdrop-blur border border-slate-200 rounded-2xl shadow-lg p-3">
              <button
                type="button"
                onClick={saveSettings}
                disabled={saving}
                className="w-full h-12 rounded-xl bg-green-500 text-white font-bold inline-flex items-center justify-center gap-2 hover:bg-green-600 transition disabled:opacity-60"
              >
                {saving ? (
                  <Loader2
                    size={19}
                    className="animate-spin"
                  />
                ) : (
                  <Save size={19} />
                )}

                {saving
                  ? "Enregistrement..."
                  : "Enregistrer les paramètres"}
              </button>
            </div>
          </div>
        </div>

        <div className="mt-8 pt-5 border-t border-slate-200 text-center">
          <p className="text-xs text-slate-400">
            MARCHIVA • Paramètres de la plateforme • Super Administration
          </p>
        </div>
      </main>
    </div>
  );
}

function SettingsSection({
  icon,
  title,
  description,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
      <div className="px-5 py-5 border-b border-slate-100">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-green-50 text-green-600 flex items-center justify-center shrink-0">
            {icon}
          </div>

          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {title}
            </h2>

            <p className="text-sm text-slate-500 mt-0.5">
              {description}
            </p>
          </div>
        </div>
      </div>

      <div className="p-5 space-y-5">
        {children}
      </div>
    </section>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
  icon,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: string;
  icon?: React.ReactNode;
}) {
  return (
    <div>
      <label className="block text-sm font-semibold text-slate-700 mb-2">
        {label}
      </label>

      <div className="relative">
        {icon && (
          <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
            {icon}
          </div>
        )}

        <input
          type={type}
          value={value}
          onChange={(event) =>
            onChange(event.target.value)
          }
          placeholder={placeholder}
          className={`w-full h-11 rounded-xl border border-slate-200 bg-slate-50 text-sm text-slate-800 outline-none focus:border-green-500 focus:ring-2 focus:ring-green-100 ${
            icon ? "pl-11 pr-4" : "px-4"
          }`}
        />
      </div>
    </div>
  );
}

function NumberField({
  label,
  value,
  onChange,
  suffix,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
  suffix?: string;
}) {
  return (
    <div>
      <label className="block text-sm font-semibold text-slate-700 mb-2">
        {label}
      </label>

      <div className="relative">
        <input
          type="number"
          min="0"
          step="any"
          value={value}
          onChange={(event) =>
            onChange(Number(event.target.value))
          }
          className="w-full h-11 rounded-xl border border-slate-200 bg-slate-50 px-4 pr-20 text-sm text-slate-800 outline-none focus:border-green-500 focus:ring-2 focus:ring-green-100"
        />

        {suffix && (
          <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-400">
            {suffix}
          </span>
        )}
      </div>
    </div>
  );
}

function ToggleRow({
  icon,
  title,
  description,
  checked,
  onChange,
  danger = false,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  checked: boolean;
  onChange: (value: boolean) => void;
  danger?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 p-4">
      <div className="flex items-start gap-3 min-w-0">
        <div
          className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
            danger
              ? "bg-amber-50 text-amber-600"
              : "bg-slate-100 text-slate-600"
          }`}
        >
          {icon}
        </div>

        <div>
          <h3 className="text-sm font-bold text-slate-800">
            {title}
          </h3>

          <p className="text-xs text-slate-500 mt-1 max-w-xl">
            {description}
          </p>
        </div>
      </div>

      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative w-12 h-7 rounded-full transition shrink-0 ${
          checked ? "bg-green-500" : "bg-slate-300"
        }`}
      >
        <span
          className={`absolute top-1 w-5 h-5 rounded-full bg-white shadow-sm transition ${
            checked ? "left-6" : "left-1"
          }`}
        />
      </button>
    </div>
  );
}

function PaymentProvider({
  name,
  enabled,
  number,
  onEnabledChange,
  onNumberChange,
}: {
  name: string;
  enabled: boolean;
  number: string;
  onEnabledChange: (value: boolean) => void;
  onNumberChange: (value: string) => void;
}) {
  return (
    <div className="rounded-xl border border-slate-200 p-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center text-slate-600">
            <Smartphone size={19} />
          </div>

          <div>
            <h3 className="text-sm font-bold text-slate-800">
              {name}
            </h3>

            <p className="text-xs text-slate-500 mt-0.5">
              {enabled ? "Activé" : "Désactivé"}
            </p>
          </div>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={enabled}
          onClick={() => onEnabledChange(!enabled)}
          className={`relative w-12 h-7 rounded-full transition ${
            enabled ? "bg-green-500" : "bg-slate-300"
          }`}
        >
          <span
            className={`absolute top-1 w-5 h-5 rounded-full bg-white shadow-sm transition ${
              enabled ? "left-6" : "left-1"
            }`}
          />
        </button>
      </div>

      <div className="mt-4">
        <label className="block text-xs font-semibold text-slate-600 mb-2">
          Numéro de paiement
        </label>

        <input
          type="text"
          value={number}
          onChange={(event) =>
            onNumberChange(event.target.value)
          }
          placeholder="+243..."
          className="w-full h-11 rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm text-slate-800 outline-none focus:border-green-500 focus:ring-2 focus:ring-green-100"
        />
      </div>
    </div>
  );
}