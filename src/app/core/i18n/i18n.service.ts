import { inject, Injectable, PLATFORM_ID, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

export type Idioma = 'es' | 'en' | 'fr';

export const IDIOMAS: { code: Idioma; flag: string; nombre: string }[] = [
  { code: 'es', flag: '🇪🇸', nombre: 'Español' },
  { code: 'en', flag: '🇬🇧', nombre: 'English' },
  { code: 'fr', flag: '🇫🇷', nombre: 'Français' },
];

type Dic = Record<string, string>;

const ES: Dic = {
  'nav.resumen': 'Resumen',
  'nav.itinerario': 'Itinerario',
  'nav.gastos': 'Gastos',
  'nav.votaciones': 'Votaciones',
  'sidebar.myTrip': 'MI VIAJE',
  'sidebar.backTrips': '← Mis viajes',
  'sidebar.tipTitle': 'Consejo viajero',
  'sidebar.logout': 'Cerrar sesión',
  'sidebar.themeDark': 'Tema oscuro',
  'sidebar.themeLight': 'Tema claro',
  'sidebar.language': 'IDIOMA',
  'login.eyebrow': 'TODOS TUS VIAJES, EN UN SOLO LUGAR',
  'login.hero1': 'Organiza el viaje.',
  'login.hero2': 'Vive la aventura.',
  'login.heroText': 'Planifica itinerarios, comparte gastos y decide en grupo sin perderte ningún detalle.',
  'login.previewTitle': 'Tu próxima aventura',
  'login.previewSub': 'Empieza a planificarla hoy',
  'login.kicker': 'BIENVENIDO DE NUEVO',
  'login.title': 'Inicia sesión',
  'login.subtitle': 'Accede a tus viajes y continúa organizando.',
  'login.email': 'Correo electrónico',
  'login.password': 'Contraseña',
  'login.remember': 'Recordarme',
  'login.forgot': '¿Has olvidado tu contraseña?',
  'login.submit': 'Entrar en Triplan',
  'login.submitting': 'Entrando…',
  'login.or': 'o',
  'login.noAccount': '¿Todavía no tienes cuenta?',
  'login.createAccount': 'Crear cuenta',
  'login.footer': '© 2026 Triplan · Tu compañero para viajar en grupo',
  'reg.eyebrow': 'EMPIEZA TU AVENTURA HOY',
  'reg.hero1': 'Crea tu cuenta.',
  'reg.hero2': 'Disfruta sin límites.',
  'reg.heroText': 'Únete a Triplan y comienza a planificar tus viajes en grupo de forma fácil y organizada.',
  'reg.previewTitle': 'Tu comunidad viajera',
  'reg.previewSub': 'Comparte momentos inolvidables',
  'reg.kicker': 'REGISTRO DE USUARIO',
  'reg.title': 'Crear cuenta',
  'reg.subtitle': 'Introduce tus datos para empezar a organizar.',
  'reg.name': 'Nombre completo',
  'reg.namePh': 'Tu nombre',
  'reg.passwordPh': 'Al menos 4 caracteres',
  'reg.repeat': 'Repite la contraseña',
  'reg.repeatPh': 'Vuelve a escribir la contraseña',
  'reg.terms': 'Acepto los términos y condiciones',
  'reg.submit': 'Registrarse en Triplan',
  'reg.submitting': 'Creando cuenta…',
  'reg.haveAccount': '¿Ya tienes una cuenta?',
  'reg.login': 'Inicia sesión',
  'reg.footer': '© 2026 Triplan · Planifica, comparte y disfruta',
};

const EN: Dic = {
  'nav.resumen': 'Overview',
  'nav.itinerario': 'Itinerary',
  'nav.gastos': 'Expenses',
  'nav.votaciones': 'Polls',
  'sidebar.myTrip': 'MY TRIP',
  'sidebar.backTrips': '← My trips',
  'sidebar.tipTitle': 'Travel tip',
  'sidebar.logout': 'Log out',
  'sidebar.themeDark': 'Dark theme',
  'sidebar.themeLight': 'Light theme',
  'sidebar.language': 'LANGUAGE',
  'login.eyebrow': 'ALL YOUR TRIPS, IN ONE PLACE',
  'login.hero1': 'Plan the trip.',
  'login.hero2': 'Live the adventure.',
  'login.heroText': 'Plan itineraries, split expenses and decide as a group without missing a thing.',
  'login.previewTitle': 'Your next adventure',
  'login.previewSub': 'Start planning it today',
  'login.kicker': 'WELCOME BACK',
  'login.title': 'Sign in',
  'login.subtitle': 'Access your trips and keep organizing.',
  'login.email': 'Email',
  'login.password': 'Password',
  'login.remember': 'Remember me',
  'login.forgot': 'Forgot your password?',
  'login.submit': 'Sign in to Triplan',
  'login.submitting': 'Signing in…',
  'login.or': 'or',
  'login.noAccount': "Don't have an account yet?",
  'login.createAccount': 'Create account',
  'login.footer': '© 2026 Triplan · Your group travel companion',
  'reg.eyebrow': 'START YOUR ADVENTURE TODAY',
  'reg.hero1': 'Create your account.',
  'reg.hero2': 'Enjoy without limits.',
  'reg.heroText': 'Join Triplan and start planning your group trips easily and neatly.',
  'reg.previewTitle': 'Your travel community',
  'reg.previewSub': 'Share unforgettable moments',
  'reg.kicker': 'USER SIGN-UP',
  'reg.title': 'Create account',
  'reg.subtitle': 'Enter your details to start organizing.',
  'reg.name': 'Full name',
  'reg.namePh': 'Your name',
  'reg.passwordPh': 'At least 4 characters',
  'reg.repeat': 'Repeat the password',
  'reg.repeatPh': 'Type the password again',
  'reg.terms': 'I accept the terms and conditions',
  'reg.submit': 'Sign up for Triplan',
  'reg.submitting': 'Creating account…',
  'reg.haveAccount': 'Already have an account?',
  'reg.login': 'Sign in',
  'reg.footer': '© 2026 Triplan · Plan, share and enjoy',
};

const FR: Dic = {
  'nav.resumen': 'Résumé',
  'nav.itinerario': 'Itinéraire',
  'nav.gastos': 'Dépenses',
  'nav.votaciones': 'Votes',
  'sidebar.myTrip': 'MON VOYAGE',
  'sidebar.backTrips': '← Mes voyages',
  'sidebar.tipTitle': 'Conseil voyage',
  'sidebar.logout': 'Se déconnecter',
  'sidebar.themeDark': 'Thème sombre',
  'sidebar.themeLight': 'Thème clair',
  'sidebar.language': 'LANGUE',
  'login.eyebrow': 'TOUS VOS VOYAGES, AU MÊME ENDROIT',
  'login.hero1': 'Organisez le voyage.',
  'login.hero2': "Vivez l'aventure.",
  'login.heroText': 'Planifiez des itinéraires, partagez les dépenses et décidez en groupe sans rien oublier.',
  'login.previewTitle': 'Votre prochaine aventure',
  'login.previewSub': 'Commencez à la planifier',
  'login.kicker': 'CONTENT DE VOUS REVOIR',
  'login.title': 'Se connecter',
  'login.subtitle': 'Accédez à vos voyages et continuez à organiser.',
  'login.email': 'E-mail',
  'login.password': 'Mot de passe',
  'login.remember': 'Se souvenir de moi',
  'login.forgot': 'Mot de passe oublié ?',
  'login.submit': 'Se connecter à Triplan',
  'login.submitting': 'Connexion…',
  'login.or': 'ou',
  'login.noAccount': "Vous n'avez pas encore de compte ?",
  'login.createAccount': 'Créer un compte',
  'login.footer': '© 2026 Triplan · Votre compagnon de voyage en groupe',
  'reg.eyebrow': "COMMENCEZ VOTRE AVENTURE AUJOURD'HUI",
  'reg.hero1': 'Créez votre compte.',
  'reg.hero2': 'Profitez sans limites.',
  'reg.heroText': 'Rejoignez Triplan et planifiez vos voyages en groupe facilement.',
  'reg.previewTitle': 'Votre communauté de voyageurs',
  'reg.previewSub': 'Partagez des moments inoubliables',
  'reg.kicker': "INSCRIPTION",
  'reg.title': 'Créer un compte',
  'reg.subtitle': 'Entrez vos informations pour commencer.',
  'reg.name': 'Nom complet',
  'reg.namePh': 'Votre nom',
  'reg.passwordPh': 'Au moins 4 caractères',
  'reg.repeat': 'Répétez le mot de passe',
  'reg.repeatPh': 'Saisissez à nouveau le mot de passe',
  'reg.terms': "J'accepte les conditions générales",
  'reg.submit': "S'inscrire sur Triplan",
  'reg.submitting': 'Création du compte…',
  'reg.haveAccount': 'Vous avez déjà un compte ?',
  'reg.login': 'Se connecter',
  'reg.footer': '© 2026 Triplan · Planifiez, partagez et profitez',
};

const DICCIONARIOS: Record<Idioma, Dic> = { es: ES, en: EN, fr: FR };

const CONSEJOS: Record<Idioma, string[]> = {
  es: [
    'Dejad un pequeño margen para gastos inesperados.',
    'Haced una foto de los documentos importantes por si acaso.',
    'Reservad lo esencial con antelación: ahorra y evita sustos.',
    'Llevad algo de efectivo en moneda local.',
    'Compartid la ubicación entre el grupo para no perderos.',
    'Apuntad los gastos al momento para cuadrar cuentas sin discusiones.',
    'Revisad la previsión del tiempo antes de hacer la maleta.',
    'Dejad un día sin planes para descansar o improvisar.',
    'Guardad los tickets: útiles para repartir gastos.',
    'Descargad los mapas offline del destino.',
  ],
  en: [
    'Leave a small margin for unexpected expenses.',
    'Take a photo of important documents just in case.',
    'Book the essentials in advance: it saves money and stress.',
    'Carry some cash in the local currency.',
    'Share your location within the group so no one gets lost.',
    'Log expenses right away to settle up without arguments.',
    'Check the weather forecast before packing.',
    'Leave one day with no plans to rest or improvise.',
    'Keep your receipts: handy for splitting costs.',
    'Download offline maps of your destination.',
  ],
  fr: [
    'Gardez une petite marge pour les dépenses imprévues.',
    'Prenez une photo des documents importants, au cas où.',
    "Réservez l'essentiel à l'avance : économies et sérénité.",
    'Emportez un peu de liquide en monnaie locale.',
    'Partagez votre position dans le groupe pour ne pas vous perdre.',
    'Notez les dépenses tout de suite pour régler les comptes sans disputes.',
    'Vérifiez la météo avant de faire votre valise.',
    'Laissez une journée libre pour vous reposer ou improviser.',
    'Gardez vos tickets : utiles pour partager les frais.',
    'Téléchargez les cartes hors ligne de votre destination.',
  ],
};

const STORAGE_KEY = 'triplan-idioma';

/** Traducción en tiempo real (ES/EN/FR). */
@Injectable({ providedIn: 'root' })
export class I18nService {
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  readonly idioma = signal<Idioma>(this.leerInicial());

  setIdioma(code: Idioma): void {
    this.idioma.set(code);
    if (this.isBrowser) {
      try {
        localStorage.setItem(STORAGE_KEY, code);
      } catch {
        /* se ignora */
      }
    }
  }

  /** Traduce una clave al idioma actual (si no existe, devuelve el español o la propia clave). */
  t(clave: string): string {
    const lang = this.idioma();
    return DICCIONARIOS[lang][clave] ?? ES[clave] ?? clave;
  }

  /** Consejos viajeros en el idioma actual. */
  consejos(): string[] {
    return CONSEJOS[this.idioma()] ?? CONSEJOS.es;
  }

  private leerInicial(): Idioma {
    if (!this.isBrowser) {
      return 'es';
    }
    try {
      const guardado = localStorage.getItem(STORAGE_KEY) as Idioma | null;
      return guardado && DICCIONARIOS[guardado] ? guardado : 'es';
    } catch {
      return 'es';
    }
  }
}
