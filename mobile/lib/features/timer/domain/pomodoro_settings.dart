import '../../../core/theme/app_palette.dart';
import 'pomodoro_phase.dart';

enum AppThemeMode { system, light, dark }

/// Surface language ? independent of [ColorPaletteId].
enum UiSurfaceStyle { neo, skeuo, glass }

class PomodoroSettings {
  const PomodoroSettings({
    this.focusMin = 25,
    this.shortBreakMin = 5,
    this.longBreakMin = 15,
    this.longBreakInterval = 4,
    this.autoStart = true,
    this.sound = true,
    this.notifications = true,
    this.themeMode = AppThemeMode.system,
    this.wakelock = true,
    this.uiStyle = UiSurfaceStyle.neo,
    this.paletteId = ColorPaletteId.tomato,
  });

  final int focusMin;
  final int shortBreakMin;
  final int longBreakMin;
  final int longBreakInterval;
  final bool autoStart;
  final bool sound;
  final bool notifications;
  final AppThemeMode themeMode;
  final bool wakelock;
  final UiSurfaceStyle uiStyle;
  final ColorPaletteId paletteId;

  static const defaults = PomodoroSettings();

  int durationSecFor(PomodoroPhase phase) {
    final min = switch (phase) {
      PomodoroPhase.focus => focusMin,
      PomodoroPhase.shortBreak => shortBreakMin,
      PomodoroPhase.longBreak => longBreakMin,
    };
    return min * 60;
  }

  PomodoroSettings copyWith({
    int? focusMin,
    int? shortBreakMin,
    int? longBreakMin,
    int? longBreakInterval,
    bool? autoStart,
    bool? sound,
    bool? notifications,
    AppThemeMode? themeMode,
    bool? wakelock,
    UiSurfaceStyle? uiStyle,
    ColorPaletteId? paletteId,
  }) {
    return PomodoroSettings(
      focusMin: focusMin ?? this.focusMin,
      shortBreakMin: shortBreakMin ?? this.shortBreakMin,
      longBreakMin: longBreakMin ?? this.longBreakMin,
      longBreakInterval: longBreakInterval ?? this.longBreakInterval,
      autoStart: autoStart ?? this.autoStart,
      sound: sound ?? this.sound,
      notifications: notifications ?? this.notifications,
      themeMode: themeMode ?? this.themeMode,
      wakelock: wakelock ?? this.wakelock,
      uiStyle: uiStyle ?? this.uiStyle,
      paletteId: paletteId ?? this.paletteId,
    );
  }

  /// JSON keys match the web app (see DATA_MODEL.md). `wakelock` is mobile-only.
  Map<String, dynamic> toJson() => {
        'focusMin': focusMin,
        'shortBreakMin': shortBreakMin,
        'longBreakMin': longBreakMin,
        'longBreakInterval': longBreakInterval,
        'autoStart': autoStart,
        'sound': sound,
        'notifications': notifications,
        'theme': themeMode.name,
        'wakelock': wakelock,
        'uiStyle': uiStyle.name,
        'colorTheme': paletteId.name,
      };

  /// Reads the current keys and the old ones (`longBreakEvery`, `themeMode`,
  /// `paletteId`, `surfaceStyle`). Out-of-range numbers are clamped.
  factory PomodoroSettings.fromJson(Map<String, dynamic>? json) {
    if (json == null) return defaults;
    int pick(String key, String? legacy, SettingsLimit limit, int fallback) {
      final raw = json[key] ?? (legacy == null ? null : json[legacy]);
      if (raw is! num || !raw.isFinite) return fallback;
      return raw.round().clamp(limit.min, limit.max);
    }

    bool flag(String key, bool fallback) {
      final raw = json[key];
      return raw is bool ? raw : fallback;
    }

    const d = defaults;
    return PomodoroSettings(
      focusMin: pick('focusMin', null, SettingsLimits.focusMin, d.focusMin),
      shortBreakMin:
          pick('shortBreakMin', null, SettingsLimits.shortBreakMin, d.shortBreakMin),
      longBreakMin:
          pick('longBreakMin', null, SettingsLimits.longBreakMin, d.longBreakMin),
      longBreakInterval: pick('longBreakInterval', 'longBreakEvery',
          SettingsLimits.longBreakInterval, d.longBreakInterval),
      autoStart: flag('autoStart', d.autoStart),
      sound: flag('sound', d.sound),
      notifications: flag('notifications', d.notifications),
      themeMode: AppThemeMode.values.firstWhere(
        (e) => e.name == (json['theme'] ?? json['themeMode']),
        orElse: () => d.themeMode,
      ),
      wakelock: flag('wakelock', d.wakelock),
      uiStyle: UiSurfaceStyle.values.firstWhere(
        (e) => e.name == (json['uiStyle'] ?? json['surfaceStyle']),
        orElse: () => d.uiStyle,
      ),
      paletteId: ColorPaletteId.values.firstWhere(
        (e) => e.name == (json['colorTheme'] ?? json['paletteId']),
        orElse: () => d.paletteId,
      ),
    );
  }
}

class SettingsLimit {
  const SettingsLimit(this.min, this.max);
  final int min;
  final int max;
}

/// Allowed ranges, the same as `SETTINGS_LIMITS` in packages/shared/settings.ts.
abstract final class SettingsLimits {
  static const focusMin = SettingsLimit(1, 120);
  static const shortBreakMin = SettingsLimit(1, 60);
  static const longBreakMin = SettingsLimit(1, 60);
  static const longBreakInterval = SettingsLimit(1, 12);
}
