/** The app name everywhere (web, desktop, mobile). Code and storage keep "easy-pomodoro". */
export const APP_NAME = "Easy Productivity";
export const APP_TAGLINE = "Odaklan. Kişiselleştir. İlerlemeni gör.";

export const APP_DESCRIPTION =
  "Neo ve cam efektli pomodoro zamanlayıcı — görevler, alışkanlıklar ve istatistikler tamamen cihazınızda.";

export const APP_DESCRIPTION_EN =
  "A neo and glass pomodoro timer with tasks, habits, and stats — everything stays on your device. No account, no cloud.";

export const APP_TAGLINE_EN = "Focus. Personalize. See your progress.";

export const APP_INTRO =
  "Dikkatin dağılmasın diye tasarlandı. Odak seanslarını zamanlayın, görevlerinize pomodoro atayın, alışkanlıklarınızı işaretleyin — tüm veriler yalnızca sizin cihazınızda kalır.";

export const APP_PILLARS = [
  {
    id: "focus",
    title: "Derin odak",
    description:
      "Klasik pomodoro döngüsü: odak, kısa mola, uzun mola. Ses ve bildirimle seans bitişini kaçırmayın.",
  },
  {
    id: "tasks",
    title: "Net plan",
    description:
      "Görevlerinize tahmini pomodoro hedefi koyun. Hangi işe ne kadar odaklandığınızı istatistiklerden görün.",
  },
  {
    id: "habits",
    title: "Küçük adımlar",
    description:
      "Su içmekten meditasyona — günlük alışkanlıklarınızı işaretleyin, seri oluşturun, motive kalın.",
  },
] as const;

export const APP_HIGHLIGHTS = [
  { label: "Hesap gerekmez" },
  { label: "Veriler cihazında" },
  { label: "PWA desteği" },
  { label: "6 UI stili" },
] as const;

export const APP_PRIVACY_NOTE =
  "Tüm ayarlar ve istatistikler sunucuya gönderilmez — yalnızca tarayıcınızın yerel deposunda saklanır.";

export const APP_STORAGE_NOTE =
  "Görevler, alışkanlıklar, oturum kayıtları ve tercihleriniz localStorage ile cihazınızda tutulur. Hesap veya internet bağlantısı gerekmez.";
