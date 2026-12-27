"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  Apple,
  Car,
  ChevronRight,
  Compass,
  Crosshair,
  Home,
  MapPin,
  PackageOpen,
  Radar as RadarIcon,
  Search,
  Shirt,
  Smartphone,
  Sparkles,
  Store,
  UserRound,
  Wrench,
  Zap,
} from "lucide-react";

import { supabase } from "../../lib/supabase";

/* =========================================================
   TYPES
========================================================= */

type RadarCategory = {
  label: string;
  angle: number;
  icon: React.ElementType;
};

type NearbyStore = {
  id: number;
  nom_boutique: string;
  image: string | null;
  ville: string | null;
  commune: string | null;
  quartier: string | null;
  latitude: number;
  longitude: number;
  distanceKm: number;
};

/* =========================================================
   CONSTANTES
========================================================= */

const GREEN = "#22C55E";

const categories: RadarCategory[] = [
  {
    label: "Téléphones",
    icon: Smartphone,
    angle: -90,
  },
  {
    label: "Mode",
    icon: Shirt,
    angle: -50,
  },
  {
    label: "Maison",
    icon: Home,
    angle: -10,
  },
  {
    label: "Alimentation",
    icon: Apple,
    angle: 30,
  },
  {
    label: "Automobile",
    icon: Car,
    angle: 70,
  },
  {
    label: "Électronique",
    icon: Smartphone,
    angle: 110,
  },
  {
    label: "Beauté",
    icon: Sparkles,
    angle: 150,
  },
  {
    label: "Services",
    icon: Wrench,
    angle: 190,
  },
  {
    label: "Autres",
    icon: PackageOpen,
    angle: 230,
  },
];

/* =========================================================
   HELPERS
========================================================= */

function normalizeActiveIds(data: any): number[] {
  if (!Array.isArray(data)) return [];

  return data
    .map((item) => {
      if (typeof item === "number") return item;

      if (typeof item === "string") {
        const value = Number(item);
        return Number.isFinite(value) ? value : null;
      }

      if (item && typeof item === "object") {
        const raw =
          item.id ??
          item.store_id ??
          item.storeId;

        const value = Number(raw);

        return Number.isFinite(value) ? value : null;
      }

      return null;
    })
    .filter((value): value is number => value !== null);
}

function haversineDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
) {
  const R = 6371;

  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;

  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function formatDistance(distance: number) {
  if (distance < 1) {
    return `${Math.round(distance * 1000)} m`;
  }

  if (distance < 10) {
    return `${distance.toFixed(1)} km`;
  }

  return `${Math.round(distance)} km`;
}

/* =========================================================
   PAGE
========================================================= */

export default function AutourDeMoiPage() {
  const [darkMode, setDarkMode] = useState(true);

  const [locationDetected, setLocationDetected] = useState(false);
  const [locationLoading, setLocationLoading] = useState(false);

  const [nearbyStores, setNearbyStores] = useState<NearbyStore[]>([]);
  const [locationError, setLocationError] = useState("");

  const [pulseKey, setPulseKey] = useState(0);

  /* =======================================================
     DETECTER LES BOUTIQUES
  ======================================================= */

  const detectNearbyStores = useCallback(async () => {
    setLocationLoading(true);
    setLocationError("");

    try {
      if (!navigator.geolocation) {
        throw new Error(
          "La géolocalisation n'est pas disponible sur cet appareil."
        );
      }

      const position = await new Promise<GeolocationPosition>(
        (resolve, reject) => {
          navigator.geolocation.getCurrentPosition(
            resolve,
            reject,
            {
              enableHighAccuracy: true,
              timeout: 15000,
              maximumAge: 0,
            }
          );
        }
      );

      const userLatitude = position.coords.latitude;
      const userLongitude = position.coords.longitude;

      const { data: activeData, error: activeError } =
        await supabase.rpc("get_active_store_ids");

      if (activeError) {
        throw activeError;
      }

      const activeIds = normalizeActiveIds(activeData);

      if (activeIds.length === 0) {
        setNearbyStores([]);
        setLocationDetected(true);
        return;
      }

      const { data: storesData, error: storesError } =
        await supabase
          .from("stores")
          .select(
            `
              id,
              nom_boutique,
              image,
              ville,
              commune,
              quartier,
              latitude,
              longitude
            `
          )
          .in("id", activeIds);

      if (storesError) {
        throw storesError;
      }

      const storesWithDistance: NearbyStore[] = (storesData || [])
        .filter(
          (store: any) =>
            store.latitude !== null &&
            store.longitude !== null
        )
        .map((store: any) => ({
          id: Number(store.id),
          nom_boutique:
            store.nom_boutique || "Boutique sans nom",
          image: store.image || null,
          ville: store.ville || null,
          commune: store.commune || null,
          quartier: store.quartier || null,
          latitude: Number(store.latitude),
          longitude: Number(store.longitude),
          distanceKm: haversineDistance(
            userLatitude,
            userLongitude,
            Number(store.latitude),
            Number(store.longitude)
          ),
        }))
        .sort(
          (a, b) =>
            a.distanceKm - b.distanceKm
        )
        .slice(0, 15);

      setNearbyStores(storesWithDistance);
      setLocationDetected(true);
    } catch (error: any) {
      console.error(
        "Erreur Radar MarketSev:",
        error
      );

      setLocationDetected(false);

      let message =
        "Impossible de détecter votre position.";

      if (error?.code === 1) {
        message =
          "Autorisez la localisation dans votre navigateur pour utiliser le Radar.";
      } else if (error?.code === 2) {
        message =
          "Votre position n'a pas pu être déterminée.";
      } else if (error?.code === 3) {
        message =
          "La détection de votre position a pris trop de temps.";
      }

      setLocationError(message);
    } finally {
      setLocationLoading(false);
    }
  }, []);

  /* =======================================================
     RESET RADAR
  ======================================================= */

  const refreshRadar = () => {
    setPulseKey((value) => value + 1);

    if (locationDetected) {
      detectNearbyStores();
    }
  };

  /* =======================================================
     POSITION DES CATEGORIES
  ======================================================= */

  const radarCategories = useMemo(() => {
    return categories.map((category) => {
      const angle =
        (category.angle * Math.PI) / 180;

      const radius = 42;

      const x =
        50 + Math.cos(angle) * radius;

      const y =
        50 + Math.sin(angle) * radius;

      return {
        ...category,
        left: `${x}%`,
        top: `${y}%`,
      };
    });
  }, []);

  /* =======================================================
     THEME
  ======================================================= */

  const theme = darkMode
    ? {
        background: "#06110B",
        card: "#0E1C15",
        card2: "#102219",
        text: "#FFFFFF",
        secondary: "#9FB1A6",
        muted: "#718277",
        border: "#1B3025",
        radarBackground: "#081810",
        radarRing: "rgba(34,197,94,0.18)",
        radarLine: "rgba(34,197,94,0.32)",
      }
    : {
        background: "#F5F9F6",
        card: "#FFFFFF",
        card2: "#F0F7F2",
        text: "#102018",
        secondary: "#6B7B71",
        muted: "#87958D",
        border: "#E2EBE5",
        radarBackground: "#EDF7F0",
        radarRing: "rgba(34,197,94,0.20)",
        radarLine: "rgba(34,197,94,0.30)",
      };

  return (
    <>
      <style jsx global>{`
        * {
          box-sizing: border-box;
        }

        body {
          margin: 0;
          background: ${theme.background};
        }

        .radar-page {
          min-height: calc(100vh - 72px);
          background: ${theme.background};
          color: ${theme.text};
          transition:
            background 0.25s ease,
            color 0.25s ease;
        }

        .radar-container {
          width: 100%;
          max-width: 1180px;
          margin: 0 auto;
          padding: 28px 22px 110px;
        }

        /* ================= HEADER ================= */

        .radar-header {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 20px;
          margin-bottom: 24px;
        }

        .brand-row {
          display: flex;
          align-items: center;
          gap: 9px;
          margin-bottom: 9px;
        }

        .brand-dot {
          width: 9px;
          height: 9px;
          border-radius: 50%;
          background: ${GREEN};
          box-shadow: 0 0 14px rgba(34,197,94,0.6);
        }

        .brand-name {
          font-size: 13px;
          font-weight: 900;
          letter-spacing: 1.8px;
          color: ${GREEN};
        }

        .header-title {
          margin: 0;
          font-size: clamp(31px, 5vw, 48px);
          line-height: 0.98;
          font-weight: 900;
          letter-spacing: -1.8px;
        }

        .header-subtitle {
          margin: 14px 0 0;
          max-width: 510px;
          color: ${theme.secondary};
          font-size: 15px;
          line-height: 1.6;
        }

        .theme-button {
          width: 48px;
          height: 48px;
          flex-shrink: 0;
          border-radius: 16px;
          border: 1px solid ${theme.border};
          background: ${theme.card};
          color: ${theme.text};
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          transition: 0.2s ease;
        }

        .theme-button:hover {
          transform: translateY(-2px);
          border-color: ${GREEN};
        }

        /* ================= SEARCH ================= */

        .search-card {
          display: flex;
          align-items: center;
          gap: 13px;
          min-height: 68px;
          padding: 0 20px;
          margin-bottom: 30px;
          border: 1px solid ${theme.border};
          background: ${theme.card};
          border-radius: 22px;
          box-shadow: 0 15px 40px rgba(0,0,0,0.08);
        }

        .search-icon-box {
          width: 40px;
          height: 40px;
          flex-shrink: 0;
          border-radius: 13px;
          display: flex;
          align-items: center;
          justify-content: center;
          background: rgba(34,197,94,0.12);
          color: ${GREEN};
        }

        .search-content {
          flex: 1;
          min-width: 0;
        }

        .search-label {
          display: block;
          margin-bottom: 3px;
          font-size: 12px;
          font-weight: 800;
          color: ${theme.muted};
        }

        .search-link {
          color: ${theme.text};
          font-size: 15px;
          font-weight: 700;
          text-decoration: none;
        }

        .search-link:hover {
          color: ${GREEN};
        }

        /* ================= RADAR SECTION ================= */

        .radar-section {
          display: grid;
          grid-template-columns: minmax(0, 1fr) 360px;
          gap: 30px;
          align-items: center;
          margin-top: 12px;
        }

        .radar-intro {
          margin-bottom: 16px;
        }

        .section-heading {
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .section-icon {
          width: 38px;
          height: 38px;
          border-radius: 13px;
          display: flex;
          align-items: center;
          justify-content: center;
          background: rgba(34,197,94,0.12);
          color: ${GREEN};
        }

        .section-heading h2 {
          margin: 0;
          font-size: 21px;
          font-weight: 900;
        }

        .section-subtitle {
          margin: 6px 0 0 48px;
          color: ${theme.secondary};
          font-size: 14px;
        }

        .live-badge {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          margin-top: 11px;
          margin-left: 48px;
          padding: 6px 10px;
          border-radius: 999px;
          background: rgba(34,197,94,0.10);
          color: ${GREEN};
          font-size: 10px;
          font-weight: 900;
          letter-spacing: 1px;
        }

        .live-dot {
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background: ${GREEN};
          animation: livePulse 1.4s infinite;
        }

        /* ================= RADAR ================= */

        .radar-wrapper {
          width: min(100%, 540px);
          margin: 0 auto;
          aspect-ratio: 1;
          position: relative;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .radar-circle {
          position: relative;
          width: 88%;
          aspect-ratio: 1;
          border-radius: 50%;
          background:
            radial-gradient(
              circle at center,
              rgba(34,197,94,0.09) 0%,
              transparent 34%
            ),
            ${theme.radarBackground};
          border: 1px solid ${theme.radarRing};
          overflow: hidden;
          box-shadow:
            0 0 0 1px rgba(34,197,94,0.03),
            0 30px 80px rgba(0,0,0,0.18);
        }

        .radar-grid-line-horizontal {
          position: absolute;
          left: 5%;
          right: 5%;
          top: 50%;
          height: 1px;
          background: ${theme.radarLine};
        }

        .radar-grid-line-vertical {
          position: absolute;
          top: 5%;
          bottom: 5%;
          left: 50%;
          width: 1px;
          background: ${theme.radarLine};
        }

        .radar-ring {
          position: absolute;
          left: 50%;
          top: 50%;
          transform: translate(-50%, -50%);
          border: 1px solid ${theme.radarRing};
          border-radius: 50%;
          pointer-events: none;
        }

        .ring-1 {
          width: 29%;
          height: 29%;
        }

        .ring-2 {
          width: 51%;
          height: 51%;
        }

        .ring-3 {
          width: 72%;
          height: 72%;
        }

        .ring-4 {
          width: 84%;
          height: 84%;
        }

        .radar-sweep {
          position: absolute;
          left: 50%;
          top: 50%;
          width: 50%;
          height: 50%;
          transform-origin: 0% 0%;
          background: conic-gradient(
            from 0deg,
            rgba(34,197,94,0.30),
            rgba(34,197,94,0.04) 38deg,
            transparent 70deg
          );
          clip-path: polygon(
            0 0,
            100% 0,
            100% 100%
          );
          animation: radarRotate 6s linear infinite;
        }

        .radar-center-glow {
          position: absolute;
          left: 50%;
          top: 50%;
          width: 120px;
          height: 120px;
          transform: translate(-50%, -50%);
          border-radius: 50%;
          background: rgba(34,197,94,0.09);
          filter: blur(14px);
          pointer-events: none;
        }

        .radar-pulse {
          position: absolute;
          left: 50%;
          top: 50%;
          width: 88px;
          height: 88px;
          transform: translate(-50%, -50%);
          border: 1px solid rgba(34,197,94,0.5);
          border-radius: 50%;
          animation: radarPulse 2.8s ease-out infinite;
          pointer-events: none;
        }

        .pulse-2 {
          animation-delay: 0.9s;
        }

        .pulse-3 {
          animation-delay: 1.8s;
        }

        .radar-category {
          position: absolute;
          transform: translate(-50%, -50%);
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 5px;
          width: 90px;
          pointer-events: none;
        }

        .category-icon {
          width: 42px;
          height: 42px;
          border-radius: 15px;
          display: flex;
          align-items: center;
          justify-content: center;
          color: ${GREEN};
          background: ${theme.card};
          border: 1px solid ${theme.border};
          box-shadow: 0 8px 20px rgba(0,0,0,0.16);
        }

        .category-label {
          max-width: 90px;
          text-align: center;
          color: ${theme.text};
          font-size: 10px;
          line-height: 1.2;
          font-weight: 800;
        }

        .radar-center-button {
          position: absolute;
          left: 50%;
          top: 50%;
          width: 88px;
          height: 88px;
          transform: translate(-50%, -50%);
          border: none;
          border-radius: 50%;
          background: ${GREEN};
          color: white;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 3px;
          cursor: pointer;
          box-shadow:
            0 0 0 8px rgba(34,197,94,0.10),
            0 14px 35px rgba(34,197,94,0.30);
          z-index: 5;
          transition: transform 0.2s ease;
        }

        .radar-center-button:hover {
          transform: translate(-50%, -50%) scale(1.06);
        }

        .radar-center-button span {
          font-size: 10px;
          font-weight: 900;
        }

        /* ================= SIDE ACTION ================= */

        .launch-card {
          border: 1px solid ${theme.border};
          background: ${theme.card};
          border-radius: 25px;
          padding: 24px;
          box-shadow: 0 20px 55px rgba(0,0,0,0.10);
        }

        .launch-icon {
          width: 54px;
          height: 54px;
          border-radius: 18px;
          display: flex;
          align-items: center;
          justify-content: center;
          color: ${GREEN};
          background: rgba(34,197,94,0.11);
          margin-bottom: 18px;
        }

        .launch-card h3 {
          margin: 0;
          font-size: 20px;
          font-weight: 900;
        }

        .launch-card p {
          margin: 9px 0 20px;
          color: ${theme.secondary};
          font-size: 14px;
          line-height: 1.6;
        }

        .launch-button {
          width: 100%;
          min-height: 52px;
          border: none;
          border-radius: 17px;
          background: ${GREEN};
          color: white;
          font-size: 14px;
          font-weight: 900;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 9px;
          transition: 0.2s ease;
        }

        .launch-button:hover {
          transform: translateY(-2px);
          box-shadow: 0 12px 25px rgba(34,197,94,0.22);
        }

        .launch-button:disabled {
          opacity: 0.65;
          cursor: wait;
          transform: none;
        }

        .error-box {
          margin-top: 14px;
          padding: 12px 14px;
          border-radius: 14px;
          background: rgba(239,68,68,0.08);
          border: 1px solid rgba(239,68,68,0.18);
          color: #ef4444;
          font-size: 12px;
          line-height: 1.5;
        }

        /* ================= NEARBY ================= */

        .nearby-section {
          margin-top: 42px;
        }

        .nearby-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 15px;
          margin-bottom: 17px;
        }

        .nearby-title-area {
          display: flex;
          align-items: center;
          gap: 11px;
        }

        .nearby-title-area h2 {
          margin: 0;
          font-size: 21px;
          font-weight: 900;
        }

        .nearby-title-area p {
          margin: 4px 0 0;
          color: ${theme.secondary};
          font-size: 13px;
        }

        .count-badge {
          min-width: 38px;
          height: 30px;
          padding: 0 10px;
          border-radius: 999px;
          background: rgba(34,197,94,0.11);
          color: ${GREEN};
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 12px;
          font-weight: 900;
        }

        .store-list {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 13px;
        }

        .store-card {
          display: flex;
          align-items: center;
          gap: 13px;
          min-width: 0;
          padding: 13px;
          border: 1px solid ${theme.border};
          background: ${theme.card};
          border-radius: 20px;
          text-decoration: none;
          color: inherit;
          transition: 0.2s ease;
        }

        .store-card:hover {
          transform: translateY(-3px);
          border-color: rgba(34,197,94,0.35);
          box-shadow: 0 15px 35px rgba(0,0,0,0.10);
        }

        .rank-box {
          width: 30px;
          height: 30px;
          flex-shrink: 0;
          border-radius: 10px;
          background: rgba(34,197,94,0.10);
          color: ${GREEN};
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 11px;
          font-weight: 900;
        }

        .store-image {
          width: 56px;
          height: 56px;
          flex-shrink: 0;
          border-radius: 18px;
          object-fit: cover;
          background: ${theme.card2};
          border: 1px solid ${theme.border};
        }

        .store-placeholder {
          width: 56px;
          height: 56px;
          flex-shrink: 0;
          border-radius: 18px;
          background: ${theme.card2};
          border: 1px solid ${theme.border};
          display: flex;
          align-items: center;
          justify-content: center;
          color: ${GREEN};
        }

        .store-info {
          min-width: 0;
          flex: 1;
        }

        .store-name {
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
          font-size: 14px;
          font-weight: 900;
        }

        .store-active {
          display: flex;
          align-items: center;
          gap: 5px;
          margin-top: 4px;
          color: ${GREEN};
          font-size: 10px;
          font-weight: 800;
        }

        .active-dot {
          width: 5px;
          height: 5px;
          border-radius: 50%;
          background: ${GREEN};
        }

        .store-location {
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
          margin-top: 4px;
          color: ${theme.secondary};
          font-size: 11px;
        }

        .store-distance {
          margin-top: 4px;
          color: ${theme.muted};
          font-size: 11px;
          font-weight: 800;
        }

        .store-arrow {
          color: ${theme.muted};
          flex-shrink: 0;
        }

        /* ================= EMPTY ================= */

        .empty-card {
          border: 1px dashed ${theme.border};
          background: ${theme.card};
          border-radius: 22px;
          padding: 38px 20px;
          text-align: center;
        }

        .empty-icon {
          width: 58px;
          height: 58px;
          margin: 0 auto 14px;
          border-radius: 19px;
          display: flex;
          align-items: center;
          justify-content: center;
          background: rgba(34,197,94,0.10);
          color: ${GREEN};
        }

        .empty-card h3 {
          margin: 0;
          font-size: 17px;
          font-weight: 900;
        }

        .empty-card p {
          max-width: 470px;
          margin: 8px auto 0;
          color: ${theme.secondary};
          font-size: 13px;
          line-height: 1.6;
        }

        /* ================= DISCOVERY ================= */

        .discovery-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 16px;
          margin-top: 30px;
        }

        .discovery-card {
          min-height: 170px;
          padding: 23px;
          border-radius: 24px;
          border: 1px solid ${theme.border};
          background: ${theme.card};
        }

        .discovery-card.green {
          background:
            linear-gradient(
              135deg,
              rgba(34,197,94,0.12),
              ${theme.card}
            );
        }

        .discovery-card.blue {
          background:
            linear-gradient(
              135deg,
              rgba(37,99,235,0.10),
              ${theme.card}
            );
        }

        .discovery-card-icon {
          width: 45px;
          height: 45px;
          border-radius: 15px;
          display: flex;
          align-items: center;
          justify-content: center;
          background: rgba(34,197,94,0.12);
          color: ${GREEN};
          margin-bottom: 18px;
        }

        .discovery-card.blue .discovery-card-icon {
          background: rgba(37,99,235,0.10);
          color: #2563EB;
        }

        .discovery-card h3 {
          margin: 0;
          font-size: 17px;
          font-weight: 900;
        }

        .discovery-card p {
          margin: 7px 0 0;
          color: ${theme.secondary};
          font-size: 13px;
          line-height: 1.55;
        }

        /* ================= QUICK ACTIONS ================= */

        .quick-section {
          margin-top: 30px;
        }

        .quick-title {
          margin: 0 0 14px;
          font-size: 18px;
          font-weight: 900;
        }

        .quick-grid {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 12px;
        }

        .quick-action {
          min-height: 92px;
          border: 1px solid ${theme.border};
          border-radius: 19px;
          background: ${theme.card};
          color: ${theme.text};
          text-decoration: none;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 7px;
          cursor: pointer;
          font-size: 12px;
          font-weight: 800;
          transition: 0.2s ease;
        }

        .quick-action:hover {
          transform: translateY(-3px);
          border-color: rgba(34,197,94,0.35);
        }

        .quick-action svg {
          color: ${GREEN};
        }

        /* ================= RESPONSIVE ================= */

        @media (max-width: 900px) {
          .radar-section {
            grid-template-columns: 1fr;
          }

          .launch-card {
            max-width: 540px;
            margin: 0 auto;
          }

          .radar-wrapper {
            max-width: 570px;
          }

          .store-list {
            grid-template-columns: 1fr;
          }
        }

        @media (max-width: 650px) {
          .radar-container {
            padding: 20px 15px 105px;
          }

          .radar-header {
            margin-bottom: 20px;
          }

          .header-title {
            font-size: 34px;
          }

          .header-subtitle {
            font-size: 13px;
          }

          .search-card {
            min-height: 60px;
            border-radius: 18px;
            padding: 0 14px;
          }

          .radar-section {
            gap: 18px;
          }

          .radar-wrapper {
            width: 100%;
          }

          .category-icon {
            width: 36px;
            height: 36px;
            border-radius: 12px;
          }

          .radar-category {
            width: 75px;
          }

          .category-label {
            font-size: 9px;
          }

          .radar-center-button {
            width: 78px;
            height: 78px;
          }

          .radar-pulse {
            width: 78px;
            height: 78px;
          }

          .discovery-grid {
            grid-template-columns: 1fr;
          }

          .quick-grid {
            grid-template-columns: repeat(2, 1fr);
          }
        }

        @keyframes radarRotate {
          from {
            transform: rotate(0deg);
          }

          to {
            transform: rotate(360deg);
          }
        }

        @keyframes radarPulse {
          0% {
            transform: translate(-50%, -50%) scale(0.55);
            opacity: 0.8;
          }

          100% {
            transform: translate(-50%, -50%) scale(4.2);
            opacity: 0;
          }
        }

        @keyframes livePulse {
          0%,
          100% {
            opacity: 1;
            transform: scale(1);
          }

          50% {
            opacity: 0.35;
            transform: scale(0.7);
          }
        }
      `}</style>

      <main
        className="radar-page"
        style={{
          background: theme.background,
          color: theme.text,
        }}
      >
        <div className="radar-container">

          {/* =================================================
              HEADER
          ================================================= */}

          <header className="radar-header">
            <div>
              <div className="brand-row">
                <span className="brand-dot" />
                <span className="brand-name">
                  MARKETSEV
                </span>
              </div>

              <h1 className="header-title">
                Découvrez autour
                <br />
                de vous.
              </h1>

              <p className="header-subtitle">
                Trouvez les produits et boutiques
                disponibles près de votre position.
              </p>
            </div>

            <button
              className="theme-button"
              onClick={() =>
                setDarkMode((value) => !value)
              }
              aria-label="Changer le thème"
              title="Changer le thème"
            >
              {darkMode ? (
                <Sparkles size={21} />
              ) : (
                <Activity size={21} />
              )}
            </button>
          </header>

          {/* =================================================
              SEARCH
          ================================================= */}

          <div className="search-card">
            <div className="search-icon-box">
              <Search size={20} />
            </div>

            <div className="search-content">
              <span className="search-label">
                Que cherchez-vous ?
              </span>

              <Link
                href="/recherche"
                className="search-link"
              >
                Rechercher autour de vous
              </Link>
            </div>

            <ChevronRight
              size={19}
              color={theme.muted}
            />
          </div>

          {/* =================================================
              RADAR
          ================================================= */}

          <section className="radar-section">

            <div>
              <div className="radar-intro">
                <div className="section-heading">
                  <div className="section-icon">
                    <RadarIcon size={20} />
                  </div>

                  <h2>Radar</h2>
                </div>

                <p className="section-subtitle">
                  Explorez ce qui vous entoure
                </p>

                <div className="live-badge">
                  <span className="live-dot" />
                  EN DIRECT
                </div>
              </div>

              <div
                className="radar-wrapper"
                key={pulseKey}
              >
                <div className="radar-circle">

                  <div className="radar-grid-line-horizontal" />

                  <div className="radar-grid-line-vertical" />

                  <div className="radar-ring ring-1" />
                  <div className="radar-ring ring-2" />
                  <div className="radar-ring ring-3" />
                  <div className="radar-ring ring-4" />

                  <div className="radar-sweep" />

                  <div className="radar-center-glow" />

                  <div className="radar-pulse" />
                  <div className="radar-pulse pulse-2" />
                  <div className="radar-pulse pulse-3" />

                  {radarCategories.map(
                    (category) => {
                      const Icon =
                        category.icon;

                      return (
                        <div
                          key={category.label}
                          className="radar-category"
                          style={{
                            left: category.left,
                            top: category.top,
                          }}
                        >
                          <div className="category-icon">
                            <Icon size={18} />
                          </div>

                          <span className="category-label">
                            {category.label}
                          </span>
                        </div>
                      );
                    }
                  )}

                  <button
                    className="radar-center-button"
                    onClick={detectNearbyStores}
                    disabled={locationLoading}
                  >
                    {locationLoading ? (
                      <Activity
                        size={25}
                        className="spin"
                      />
                    ) : (
                      <UserRound size={25} />
                    )}

                    <span>
                      {locationLoading
                        ? "Recherche..."
                        : "Moi"}
                    </span>
                  </button>
                </div>
              </div>
            </div>

            {/* =================================================
                LANCEMENT
            ================================================= */}

            <aside className="launch-card">
              <div className="launch-icon">
                <Crosshair size={26} />
              </div>

              {!locationDetected ? (
                <>
                  <h3>
                    Lancez le Radar
                  </h3>

                  <p>
                    Touchez « Moi » pour découvrir
                    les boutiques proches de votre
                    position.
                  </p>

                  <button
                    className="launch-button"
                    onClick={detectNearbyStores}
                    disabled={locationLoading}
                  >
                    {locationLoading ? (
                      <>
                        <Activity
                          size={18}
                          className="spin"
                        />
                        Détection...
                      </>
                    ) : (
                      <>
                        <MapPin size={18} />
                        Détecter ma position
                      </>
                    )}
                  </button>
                </>
              ) : (
                <>
                  <h3>
                    Position détectée
                  </h3>

                  <p>
                    Le Radar recherche maintenant
                    les boutiques actives situées
                    autour de vous.
                  </p>

                  <button
                    className="launch-button"
                    onClick={refreshRadar}
                    disabled={locationLoading}
                  >
                    <RadarIcon size={18} />
                    Actualiser le Radar
                  </button>
                </>
              )}

              {locationError && (
                <div className="error-box">
                  {locationError}
                </div>
              )}
            </aside>
          </section>

          {/* =================================================
              BOUTIQUES PROCHES
          ================================================= */}

          <section className="nearby-section">

            <div className="nearby-header">
              <div className="nearby-title-area">
                <div className="section-icon">
                  <Store size={19} />
                </div>

                <div>
                  <h2>
                    À proximité
                  </h2>

                  <p>
                    Boutiques les plus proches
                  </p>
                </div>
              </div>

              <div className="count-badge">
                {nearbyStores.length}
              </div>
            </div>

            {locationLoading ? (
              <div className="empty-card">
                <div className="empty-icon">
                  <Activity
                    size={25}
                    className="spin"
                  />
                </div>

                <h3>
                  Recherche en cours...
                </h3>

                <p>
                  MarketSev recherche les boutiques
                  actives proches de votre position.
                </p>
              </div>
            ) : nearbyStores.length > 0 ? (
              <div className="store-list">
                {nearbyStores.map(
                  (store, index) => {
                    const location =
                      [
                        store.quartier,
                        store.commune,
                        store.ville,
                      ]
                        .filter(Boolean)
                        .join(", ") ||
                      "Localisation non précisée";

                    return (
                      <Link
                        key={store.id}
                        href={`/boutiques/${store.id}`}
                        className="store-card"
                      >
                        <div className="rank-box">
                          {index === 0 ? (
                            <Zap size={15} />
                          ) : (
                            index + 1
                          )}
                        </div>

                        {store.image ? (
                          <img
                            src={store.image}
                            alt={
                              store.nom_boutique
                            }
                            className="store-image"
                          />
                        ) : (
                          <div className="store-placeholder">
                            <Store size={23} />
                          </div>
                        )}

                        <div className="store-info">
                          <div className="store-name">
                            {store.nom_boutique}
                          </div>

                          <div className="store-active">
                            <span className="active-dot" />
                            Active maintenant
                          </div>

                          <div className="store-location">
                            {location}
                          </div>

                          <div className="store-distance">
                            {formatDistance(
                              store.distanceKm
                            )}
                          </div>
                        </div>

                        <ChevronRight
                          className="store-arrow"
                          size={19}
                        />
                      </Link>
                    );
                  }
                )}
              </div>
            ) : (
              <div className="empty-card">
                <div className="empty-icon">
                  <MapPin size={25} />
                </div>

                <h3>
                  Rien de localisé pour le moment
                </h3>

                <p>
                  Lancez le Radar pour rechercher
                  les boutiques actives autour de
                  votre position.
                </p>
              </div>
            )}
          </section>

          {/* =================================================
              DISCOVERY
          ================================================= */}

          <section className="discovery-grid">

            <div className="discovery-card green">
              <div className="discovery-card-icon">
                <Compass size={22} />
              </div>

              <h3>
                Découvrez autour de vous
              </h3>

              <p>
                Explorez les produits, boutiques
                et catégories disponibles près de
                votre position.
              </p>
            </div>

            <div className="discovery-card blue">
              <div className="discovery-card-icon">
                <MapPin size={22} />
              </div>

              <h3>
                Explorer autour de moi
              </h3>

              <p>
                Activez la détection pour voir les
                boutiques proches de votre position.
              </p>
            </div>

          </section>

          {/* =================================================
              QUICK ACTIONS
          ================================================= */}

          <section className="quick-section">

            <h2 className="quick-title">
              Accès rapide
            </h2>

            <div className="quick-grid">

              <Link
                href="/produits"
                className="quick-action"
              >
                <PackageOpen size={22} />
                <span>Produits</span>
              </Link>

              <Link
                href="/boutiques"
                className="quick-action"
              >
                <Store size={22} />
                <span>Boutiques</span>
              </Link>

              <Link
                href="/favoris"
                className="quick-action"
              >
                <Sparkles size={22} />
                <span>Favoris</span>
              </Link>

              <button
                className="quick-action"
                onClick={refreshRadar}
                disabled={locationLoading}
              >
                <RadarIcon size={22} />
                <span>Actualiser</span>
              </button>

            </div>
          </section>

        </div>
      </main>

      <style jsx global>{`
        .spin {
          animation: marketsevSpin 1s linear infinite;
        }

        @keyframes marketsevSpin {
          from {
            transform: rotate(0deg);
          }

          to {
            transform: rotate(360deg);
          }
        }
      `}</style>
    </>
  );
}