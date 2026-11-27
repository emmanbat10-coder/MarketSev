"use client";

import { FormEvent, ReactNode, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Store,
  User,
  Mail,
  Lock,
  MapPin,
  Building2,
  Map,
  Navigation,
  Phone,
  CheckCircle2,
  ChevronRight,
  Eye,
  EyeOff,
  Loader2,
  AlertCircle,
  ArrowLeft,
  ShieldCheck,
} from "lucide-react";
import { supabase } from "@/lib/supabase";

type FieldProps = {
  icon: ReactNode;
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  helper?: string;
  type?: string;
  disabled?: boolean;
  rightElement?: ReactNode;
};

function FormField({
  icon,
  label,
  placeholder,
  value,
  onChange,
  required,
  helper,
  type = "text",
  disabled = false,
  rightElement,
}: FieldProps) {
  return (
    <div className="mb-5">
      <label className="mb-2 flex items-center gap-1 text-[13px] font-bold text-slate-700">
        {label}
        {required && <span className="text-red-500">*</span>}
      </label>

      <div className="flex min-h-[54px] items-center rounded-[14px] border border-slate-200 bg-slate-50 transition focus-within:border-green-500 focus-within:bg-white focus-within:ring-4 focus-within:ring-green-500/10">
        <span className="flex w-12 shrink-0 items-center justify-center text-slate-500">
          {icon}
        </span>

        <input
          type={type}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          disabled={disabled}
          required={required}
          autoCapitalize="none"
          autoCorrect="off"
          className="min-w-0 flex-1 bg-transparent py-3 pr-3 text-[15px] text-slate-900 outline-none placeholder:text-slate-400 disabled:cursor-not-allowed disabled:text-slate-500"
        />

        {rightElement && (
          <div className="flex w-12 shrink-0 items-center justify-center">
            {rightElement}
          </div>
        )}
      </div>

      {helper && (
        <p className="mt-1.5 px-1 text-[11px] leading-4 text-slate-400">
          {helper}
        </p>
      )}
    </div>
  );
}

function SectionHeader({
  number,
  title,
  subtitle,
}: {
  number: string;
  title: string;
  subtitle: string;
}) {
  return (
    <div className="mb-3 mt-2 flex items-center gap-3">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-green-100 text-[15px] font-extrabold text-green-600">
        {number}
      </div>

      <div>
        <h2 className="text-[17px] font-extrabold text-slate-900">
          {title}
        </h2>
        <p className="mt-0.5 text-xs text-slate-400">{subtitle}</p>
      </div>
    </div>
  );
}

export default function CreateStorePage() {
  const router = useRouter();

  const [loading, setLoading] = useState(false);
  const [locationLoading, setLocationLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const [nomProprietaire, setNomProprietaire] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [nomBoutique, setNomBoutique] = useState("");
  const [ville] = useState("Bukavu");
  const [commune, setCommune] = useState("");
  const [quartier, setQuartier] = useState("");
  const [avenue, setAvenue] = useState("");
  const [numeroMagasin, setNumeroMagasin] = useState("");
  const [whatsapp, setWhatsapp] = useState("");

  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);

  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  function formatWhatsApp(value: string) {
    let phone = value.replace(/\D/g, "");

    if (phone.startsWith("243")) {
      phone = phone.slice(3);
    }

    if (phone.startsWith("0")) {
      phone = phone.slice(1);
    }

    phone = phone.slice(0, 9);

    return `+243${phone}`;
  }

  async function checkNewMerchantsAllowed(): Promise<boolean> {
    const { data, error } = await supabase.rpc(
      "is_new_merchant_allowed"
    );

    if (error) {
      throw new Error(
        "Impossible de vérifier si la création des boutiques est autorisée. Veuillez réessayer."
      );
    }

    if (data !== true) {
      throw new Error(
        "La création de nouvelles boutiques est actuellement désactivée par l'administration de MARCHIVA."
      );
    }

    return true;
  }

  async function localiserBoutique() {
    setErrorMessage("");
    setSuccessMessage("");

    if (!navigator.geolocation) {
      setErrorMessage(
        "La localisation GPS n'est pas prise en charge par ce navigateur."
      );
      return;
    }

    setLocationLoading(true);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLatitude(position.coords.latitude);
        setLongitude(position.coords.longitude);
        setLocationLoading(false);

        setSuccessMessage(
          "Position GPS enregistrée. Assurez-vous d'être actuellement dans votre boutique."
        );
      },
      (error) => {
        setLocationLoading(false);

        if (error.code === error.PERMISSION_DENIED) {
          setErrorMessage(
            "Autorisez la localisation dans votre navigateur pour enregistrer la position de votre boutique."
          );
        } else if (error.code === error.TIMEOUT) {
          setErrorMessage(
            "La localisation a pris trop de temps. Réessayez."
          );
        } else {
          setErrorMessage(
            "Impossible de récupérer votre position. Activez la localisation et réessayez."
          );
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 20000,
        maximumAge: 0,
      }
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (loading) return;

    setErrorMessage("");
    setSuccessMessage("");

    if (
      !nomProprietaire.trim() ||
      !email.trim() ||
      !password ||
      !nomBoutique.trim() ||
      !whatsapp.trim()
    ) {
      setErrorMessage(
        "Veuillez remplir votre nom, votre email, votre mot de passe, le nom de votre boutique et votre numéro WhatsApp."
      );
      return;
    }

    if (password.length < 6) {
      setErrorMessage(
        "Le mot de passe doit contenir au moins 6 caractères."
      );
      return;
    }

    const formattedWhatsapp = formatWhatsApp(whatsapp);

    if (formattedWhatsapp.length !== 13) {
      setErrorMessage(
        "Veuillez entrer un numéro WhatsApp congolais valide de 9 chiffres."
      );
      return;
    }

    setLoading(true);

    try {
      // 1. Vérification des autorisations de création.
      await checkNewMerchantsAllowed();

      // 2. Utiliser la session existante ou créer le compte.
      const {
        data: sessionData,
        error: sessionError,
      } = await supabase.auth.getSession();

      if (sessionError) throw sessionError;

      let user = sessionData.session?.user ?? null;

      if (!user) {
        const {
          data: signUpData,
          error: signUpError,
        } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              full_name: nomProprietaire.trim(),
              role: "merchant",
            },
          },
        });

        if (signUpError) throw signUpError;

        user = signUpData.user;

        if (!user) {
          throw new Error("Impossible de créer le compte commerçant.");
        }

        // Si l'inscription n'a pas créé de session, tenter la connexion.
        if (!signUpData.session) {
          const {
            data: loginData,
            error: loginError,
          } = await supabase.auth.signInWithPassword({
            email: email.trim(),
            password,
          });

          if (loginError) {
            throw new Error(
              "Le compte a peut-être été créé, mais la connexion automatique a échoué. Vérifiez votre email et les paramètres de confirmation de compte."
            );
          }

          if (!loginData.user || !loginData.session) {
            throw new Error(
              "Le compte a été créé, mais aucune session active n'a été obtenue."
            );
          }

          user = loginData.user;
        }
      }

      if (!user) {
        throw new Error("Utilisateur introuvable.");
      }

      // 3. Vérifier que ce compte ne possède pas déjà une boutique.
      const {
        data: existingStore,
        error: existingStoreError,
      } = await supabase
        .from("stores")
        .select("id, nom_boutique")
        .eq("user_id", user.id)
        .maybeSingle();

      if (existingStoreError) throw existingStoreError;

      if (existingStore) {
        throw new Error(
          `Vous possédez déjà une boutique : ${existingStore.nom_boutique}.`
        );
      }

      // 4. Nouvelle vérification avant la création.
      await checkNewMerchantsAllowed();

      // 5. Créer la boutique.
      const {
        data: storeData,
        error: storeError,
      } = await supabase
        .from("stores")
        .insert({
          user_id: user.id,
          nom_boutique: nomBoutique.trim(),
          ville: ville,
          commune: commune.trim(),
          quartier: quartier.trim(),
          avenue: avenue.trim(),
          numero_magasin: numeroMagasin.trim(),
          whatsapp: formattedWhatsapp,
          latitude,
          longitude,
        })
        .select("id")
        .single();

      if (storeError) {
        if (storeError.code === "23505") {
          throw new Error(
            "Ce numéro WhatsApp ou cette boutique est déjà enregistré dans MARCHIVA."
          );
        }

        throw storeError;
      }

      if (!storeData) {
        throw new Error("La boutique n'a pas pu être créée.");
      }

      // 6. Accorder automatiquement 30 jours Premium.
      const startDate = new Date();
      const endDate = new Date(startDate);
      endDate.setDate(endDate.getDate() + 30);

      const {
        data: subscriptionData,
        error: subscriptionError,
      } = await supabase
        .from("subscriptions")
        .insert({
          store_id: storeData.id,
          plan: "Premium",
          amount: 5,
          currency: "USD",
          start_date: startDate.toISOString(),
          end_date: endDate.toISOString(),
          status: "active",
          payment_method: null,
        })
        .select("id")
        .single();

      if (subscriptionError || !subscriptionData) {
        // Même logique générale que l'APK : tenter d'annuler la boutique
        // si l'abonnement ne peut pas être créé.
        const { error: cleanupError } = await supabase
          .from("stores")
          .delete()
          .eq("id", storeData.id);

        if (cleanupError) {
          console.error(
            "La suppression de la boutique après l'échec de l'abonnement a échoué :",
            cleanupError
          );
        }

        throw new Error(
          cleanupError
            ? "La boutique a été créée, mais l'abonnement a échoué et la suppression automatique a été refusée. Ne recommencez pas immédiatement : contactez l'administration MARCHIVA pour vérifier la boutique."
            : "L'abonnement n'a pas pu être activé. La création de la boutique a été annulée."
        );
      }

      // 7. Vérification finale de l'abonnement actif.
      const {
        data: finalSubscription,
        error: finalCheckError,
      } = await supabase
        .from("subscriptions")
        .select("id, status, start_date, end_date")
        .eq("store_id", storeData.id)
        .eq("status", "active")
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (finalCheckError) {
        throw new Error(
          "La boutique et l'abonnement ont été envoyés, mais leur vérification finale a échoué. Ne créez pas une deuxième boutique avant d'avoir vérifié votre compte."
        );
      }

      if (!finalSubscription) {
        throw new Error(
          "Aucun abonnement actif n'a été trouvé après la création. Ne recommencez pas immédiatement : faites vérifier votre boutique."
        );
      }

      setSuccessMessage(
        "Boutique créée avec succès ! Votre abonnement Premium est actif pendant 30 jours."
      );

      window.setTimeout(() => {
        router.replace("/merchant");
        router.refresh();
      }, 1600);
    } catch (error: unknown) {
      console.error("Erreur création boutique MARCHIVA :", error);

      const message =
        error instanceof Error
          ? error.message
          : "Une erreur est survenue pendant la création de votre boutique.";

      setErrorMessage(message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#F8FAFC] px-4 pb-10 pt-5 sm:px-6">
      <div className="mx-auto w-full max-w-[560px]">
        <Link
          href="/merchant"
          className="mb-5 inline-flex items-center gap-2 rounded-xl px-2 py-2 text-sm font-semibold text-slate-600 transition hover:bg-white hover:text-green-600"
        >
          <ArrowLeft size={18} />
          Retour
        </Link>

        {/* En-tête repris de l'APK */}
        <header className="mb-[22px] flex flex-col items-center text-center">
          <div className="mb-3.5 flex h-[68px] w-[68px] items-center justify-center rounded-[22px] bg-[#22C55E] text-white shadow-lg shadow-green-500/20">
            <Store size={32} />
          </div>

          <h1 className="text-[28px] font-extrabold leading-tight text-[#0F172A]">
            Créer ma boutique
          </h1>

          <p className="mt-2 max-w-[340px] px-3 text-sm leading-[21px] text-slate-500">
            Présentez votre activité et commencez à vendre sur MARCHIVA.
          </p>
        </header>

        {/* Carte d'information */}
        <div className="mb-[27px] flex items-center gap-3 rounded-[18px] border border-green-200 bg-[#ECFDF5] p-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-green-500">
            <CheckCircle2 size={21} />
          </div>

          <div>
            <p className="text-sm font-extrabold text-green-800">
              Création de votre boutique
            </p>
            <p className="mt-1 text-xs leading-[18px] text-green-700">
              Quelques informations suffisent pour commencer.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          {/* SECTION 1 : COMPTE */}
          <SectionHeader
            number="1"
            title="Votre compte"
            subtitle="Informations du propriétaire"
          />

          <section className="mb-6 rounded-[20px] border border-slate-200 bg-white p-4 shadow-sm">
            <FormField
              icon={<User size={19} />}
              label="Nom du propriétaire"
              placeholder="Ex. John Kafobo"
              value={nomProprietaire}
              onChange={setNomProprietaire}
              required
            />

            <FormField
              icon={<Mail size={19} />}
              label="Adresse email"
              placeholder="exemple@email.com"
              value={email}
              onChange={setEmail}
              type="email"
              required
            />

            <FormField
              icon={<Lock size={19} />}
              label="Mot de passe"
              placeholder="Minimum 6 caractères"
              value={password}
              onChange={setPassword}
              type={showPassword ? "text" : "password"}
              required
              helper="Ce mot de passe sera utilisé pour vous connecter."
              rightElement={
                <button
                  type="button"
                  onClick={() => setShowPassword((previous) => !previous)}
                  className="flex h-11 w-11 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100"
                  aria-label={
                    showPassword
                      ? "Masquer le mot de passe"
                      : "Afficher le mot de passe"
                  }
                >
                  {showPassword ? <EyeOff size={21} /> : <Eye size={21} />}
                </button>
              }
            />
          </section>

          {/* SECTION 2 : BOUTIQUE */}
          <SectionHeader
            number="2"
            title="Votre boutique"
            subtitle="Présentez votre activité"
          />

          <section className="mb-6 rounded-[20px] border border-slate-200 bg-white p-4 shadow-sm">
            <FormField
              icon={<Store size={19} className="text-green-500" />}
              label="Nom de la boutique"
              placeholder="Ex. La Gloire Store"
              value={nomBoutique}
              onChange={setNomBoutique}
              required
              helper="C'est le nom qui sera visible par les clients."
            />
          </section>

          {/* SECTION 3 : LOCALISATION */}
          <SectionHeader
            number="3"
            title="Localisation"
            subtitle="La ville est obligatoire, le reste est facultatif."
          />

          <section className="mb-6 rounded-[20px] border border-slate-200 bg-white p-4 shadow-sm">
            <FormField
              icon={<MapPin size={19} className="text-blue-500" />}
              label="Ville"
              placeholder="Bukavu"
              value={ville}
              onChange={() => undefined}
              disabled
              required
              helper="Pour le moment, MARCHIVA accepte uniquement les boutiques situées à Bukavu."
            />

            <FormField
              icon={<Map size={19} className="text-blue-500" />}
              label="Commune"
              placeholder="Ex. Ibanda"
              value={commune}
              onChange={setCommune}
            />

            <FormField
              icon={<Navigation size={19} className="text-blue-500" />}
              label="Quartier"
              placeholder="Ex. Ndendere"
              value={quartier}
              onChange={setQuartier}
            />

            <FormField
              icon={<Navigation size={19} className="text-blue-500" />}
              label="Avenue et description de l'adresse"
              placeholder="Ex. Avenue de la Paix"
              value={avenue}
              onChange={setAvenue}
            />

            <FormField
              icon={<Building2 size={19} className="text-blue-500" />}
              label="Immeuble et numéro du magasin"
              placeholder="Ex. Galerie Furaha, magasin 12"
              value={numeroMagasin}
              onChange={setNumeroMagasin}
              helper="Facultatif. Indiquez l'immeuble et le numéro si vous les connaissez."
            />

            {/* GPS comme dans l'APK */}
            <div className="mt-1 rounded-[17px] border border-slate-300 bg-slate-50 p-3.5">
              <div className="flex items-start gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-green-50 text-green-600">
                  <MapPin size={22} />
                </div>

                <div className="min-w-0 flex-1">
                  <h3 className="text-sm font-extrabold text-slate-900">
                    Position GPS de la boutique
                  </h3>
                  <p className="mt-1 text-[11px] leading-[17px] text-slate-500">
                    Vous n'avez pas besoin de connaître vos coordonnées.
                    MARCHIVA peut récupérer automatiquement la position de
                    votre boutique.
                  </p>
                </div>
              </div>

              <div className="mt-3 flex items-start gap-2.5 rounded-[14px] border border-amber-200 bg-amber-50 p-3">
                <MapPin
                  size={18}
                  className="mt-0.5 shrink-0 text-amber-600"
                />

                <div>
                  <p className="text-xs font-extrabold text-amber-800">
                    Important avant de vous localiser
                  </p>
                  <p className="mt-1 text-[11px] leading-[17px] text-amber-900">
                    Utilisez cette fonctionnalité uniquement si vous êtes
                    actuellement dans votre boutique. MARCHIVA utilisera
                    votre position actuelle comme localisation de votre
                    boutique.
                  </p>
                  <p className="mt-1 text-[11px] leading-[17px] text-amber-900">
                    Si vous êtes chez vous ou ailleurs, ne vous localisez
                    pas maintenant. Vous pourrez le faire plus tard.
                  </p>
                </div>
              </div>

              {latitude !== null && longitude !== null ? (
                <div className="mt-3 flex items-center gap-2 text-sm font-semibold text-green-700">
                  <CheckCircle2 size={19} />
                  Position de la boutique enregistrée
                </div>
              ) : (
                <p className="mt-3 text-[11px] leading-[17px] text-slate-500">
                  Facultatif. Cette position permettra à MARCHIVA de
                  proposer votre boutique aux clients qui recherchent des
                  commerces autour d'eux.
                </p>
              )}

              {latitude !== null && longitude !== null && (
                <p className="mt-1 text-[11px] text-slate-400">
                  {latitude.toFixed(6)}, {longitude.toFixed(6)}
                </p>
              )}

              <button
                type="button"
                onClick={localiserBoutique}
                disabled={locationLoading}
                className={`mt-3 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[13px] px-4 text-sm font-bold text-white transition disabled:cursor-not-allowed disabled:opacity-70 ${
                  latitude !== null && longitude !== null
                    ? "bg-green-600 hover:bg-green-700"
                    : "bg-[#208AEF] hover:bg-blue-600"
                }`}
              >
                {locationLoading ? (
                  <>
                    <Loader2 size={19} className="animate-spin" />
                    Localisation en cours...
                  </>
                ) : (
                  <>
                    <MapPin size={19} />
                    {latitude !== null && longitude !== null
                      ? "Actualiser ma position"
                      : "Localiser ma boutique"}
                  </>
                )}
              </button>

              <p className="mt-2 text-[10px] leading-4 text-slate-400">
                Sur le site, la localisation GPS fonctionne lorsque le
                navigateur autorise la position et que la connexion est
                sécurisée (HTTPS ou localhost).
              </p>
            </div>
          </section>

          {/* SECTION 4 : CONTACT */}
          <SectionHeader
            number="4"
            title="Contact"
            subtitle="Permettez aux clients de vous contacter"
          />

          <section className="mb-6 rounded-[20px] border border-slate-200 bg-white p-4 shadow-sm">
            <FormField
              icon={<Phone size={19} className="text-green-500" />}
              label="Numéro WhatsApp"
              placeholder="Ex. 099 155 6743"
              value={whatsapp}
              onChange={setWhatsapp}
              required
              helper="Entrez votre numéro normalement. Il sera enregistré au format +243."
            />
          </section>

          {/* AVANTAGES PREMIUM */}
          <div className="mb-5 flex items-start gap-3 rounded-[18px] border border-green-200 bg-green-50 p-4">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white text-green-500">
              <ShieldCheck size={23} />
            </div>

            <div>
              <h3 className="text-sm font-extrabold text-green-900">
                Votre boutique sera active
              </h3>
              <p className="mt-1 text-xs leading-[19px] text-green-800">
                Après la création, votre boutique bénéficiera
                automatiquement d'un abonnement Premium de 30 jours,
                sans paiement pendant cette période de lancement.
              </p>
            </div>
          </div>

          {/* ERREUR / SUCCÈS */}
          {errorMessage && (
            <div
              role="alert"
              className="mb-4 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm leading-5 text-red-700"
            >
              <AlertCircle size={19} className="mt-0.5 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {successMessage && (
            <div
              role="status"
              className="mb-4 flex items-start gap-2.5 rounded-xl border border-green-200 bg-green-50 p-3.5 text-sm leading-5 text-green-800"
            >
              <CheckCircle2 size={19} className="mt-0.5 shrink-0" />
              <span>{successMessage}</span>
            </div>
          )}

          {/* BOUTON PRINCIPAL */}
          <button
            type="submit"
            disabled={loading}
            className="flex min-h-[58px] w-full items-center justify-between rounded-[16px] bg-[#22C55E] px-5 text-white shadow-lg shadow-green-500/15 transition hover:bg-green-600 focus:outline-none focus:ring-4 focus:ring-green-500/20 disabled:cursor-not-allowed disabled:opacity-70"
          >
            <span className="flex flex-1 items-center justify-center gap-2 text-[15px] font-extrabold">
              {loading ? (
                <>
                  <Loader2 size={19} className="animate-spin" />
                  Création en cours...
                </>
              ) : (
                "Créer ma boutique"
              )}
            </span>

            {!loading && (
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white">
                <ChevronRight size={20} className="text-green-500" />
              </span>
            )}
          </button>

          <p className="mx-auto mt-4 max-w-[360px] px-3 text-center text-xs leading-[19px] text-slate-400">
            En créant votre boutique, vous pourrez ajouter vos produits
            et les rendre visibles aux clients de MARCHIVA.
          </p>
        </form>
      </div>
    </main>
  );
}