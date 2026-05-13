// language/fr.ts — Français
import { Translations } from "./tr";

const fr: Translations = {
  appName: "Guide Islamique",

  settings: {
    title: "Paramètres",
    language: "Langue",
    languageSubtitle: "Choisir la langue de l'application",
    calculationMethod: "Méthode de calcul des horaires de prière",
    calculationMethodSelected: "Sélectionné",
    theme: "Paramètre de thème",
    hadith: "Paramètre de hadith",
    hadithDesc: "1 par jour ou aléatoire à chaque lancement",
    hadithDaily: "Quotidien",
    hadithRandom: "Aléat.",
    updateLocation: "Mettre à jour la position",
    updateLocationDesc: "Actualiser les horaires de prière, la qibla et les mosquées",
    quranSource: "Choisir la source audio du Coran (bientôt…)",
    mealSource: "Choisir la source de tafsir (bientôt…)",
    contact: "Nous contacter",
    logout: "Se déconnecter",
    languageChanged: "langue sélectionnée.",
    locationUpdated: "Position mise à jour ✓",
    locationUpdatedDesc: "Les horaires de prière et la direction de la qibla ont été actualisés.",
    locationError: "Position indisponible",
    noMailApp: "Aucune application de messagerie trouvée sur cet appareil.",
  },

  prayer: {
    fajr: "Fajr",
    sunrise: "Lever",
    dhuhr: "Dhuhr",
    asr: "Asr",
    maghrib: "Maghrib",
    isha: "Isha",
    current: "EN CE MOMENT",
    remaining: "TEMPS RESTANT",
  },

  home: {
    greeting: "Bienvenue",
    today: "Aujourd'hui",
  },

  ui: {
    loading: "Chargement…",
    error: "Une erreur s'est produite.",
    retry: "Réessayer",
    save: "Enregistrer",
    cancel: "Annuler",
    close: "Fermer",
    back: "Retour",
    done: "Terminé",
    search: "Rechercher…",
    noData: "Aucune donnée trouvée.",
  },
};

export default fr;
