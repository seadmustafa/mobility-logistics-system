import enCommon from "./locales/en/common.json";
import enAuth from "./locales/en/auth.json";
import enDashboard from "./locales/en/dashboard.json";
import enJourneys from "./locales/en/journeys.json";
import enReservations from "./locales/en/reservations.json";
import enCheckin from "./locales/en/checkin.json";
import enManagement from "./locales/en/management.json";
import enReports from "./locales/en/reports.json";
import enSettings from "./locales/en/settings.json";
import enErrors from "./locales/en/errors.json";
import sqCommon from "./locales/sq/common.json";
import sqAuth from "./locales/sq/auth.json";
import sqDashboard from "./locales/sq/dashboard.json";
import sqJourneys from "./locales/sq/journeys.json";
import sqReservations from "./locales/sq/reservations.json";
import sqCheckin from "./locales/sq/checkin.json";
import sqManagement from "./locales/sq/management.json";
import sqReports from "./locales/sq/reports.json";
import sqSettings from "./locales/sq/settings.json";
import sqErrors from "./locales/sq/errors.json";
import itCommon from "./locales/it/common.json";
import itAuth from "./locales/it/auth.json";
import itDashboard from "./locales/it/dashboard.json";
import itJourneys from "./locales/it/journeys.json";
import itReservations from "./locales/it/reservations.json";
import itCheckin from "./locales/it/checkin.json";
import itManagement from "./locales/it/management.json";
import itReports from "./locales/it/reports.json";
import itSettings from "./locales/it/settings.json";
import itErrors from "./locales/it/errors.json";
import frCommon from "./locales/fr/common.json";
import frAuth from "./locales/fr/auth.json";
import frDashboard from "./locales/fr/dashboard.json";
import frJourneys from "./locales/fr/journeys.json";
import frReservations from "./locales/fr/reservations.json";
import frCheckin from "./locales/fr/checkin.json";
import frManagement from "./locales/fr/management.json";
import frReports from "./locales/fr/reports.json";
import frSettings from "./locales/fr/settings.json";
import frErrors from "./locales/fr/errors.json";
import enShipments from "./locales/en/shipments.json";
import sqShipments from "./locales/sq/shipments.json";
import itShipments from "./locales/it/shipments.json";
import frShipments from "./locales/fr/shipments.json";

export const resources = {
  en: {
    common: enCommon,
    auth: enAuth,
    dashboard: enDashboard,
    journeys: enJourneys,
    reservations: enReservations,
    checkin: enCheckin,
    management: enManagement,
    reports: enReports,
    settings: enSettings,
    errors: enErrors,
    shipments: enShipments,
  },
  sq: {
    common: sqCommon,
    auth: sqAuth,
    dashboard: sqDashboard,
    journeys: sqJourneys,
    reservations: sqReservations,
    checkin: sqCheckin,
    management: sqManagement,
    reports: sqReports,
    settings: sqSettings,
    errors: sqErrors,
    shipments: sqShipments,
  },
  it: {
    common: itCommon,
    auth: itAuth,
    dashboard: itDashboard,
    journeys: itJourneys,
    reservations: itReservations,
    checkin: itCheckin,
    management: itManagement,
    reports: itReports,
    settings: itSettings,
    errors: itErrors,
    shipments: itShipments,
  },
  fr: {
    common: frCommon,
    auth: frAuth,
    dashboard: frDashboard,
    journeys: frJourneys,
    reservations: frReservations,
    checkin: frCheckin,
    management: frManagement,
    reports: frReports,
    settings: frSettings,
    errors: frErrors,
    shipments: frShipments,
  },
} as const;
