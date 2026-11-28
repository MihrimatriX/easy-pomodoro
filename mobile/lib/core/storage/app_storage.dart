import 'dart:convert';

import 'package:shared_preferences/shared_preferences.dart';

import '../../features/habits/domain/habit.dart';
import '../../features/tasks/domain/task.dart';
import '../../features/timer/domain/pomodoro_phase.dart';
import '../../features/timer/domain/pomodoro_settings.dart';
import '../../features/timer/domain/session_log.dart';
import '../../features/timer/domain/timer_session.dart';

/// Local storage. Keys and record layouts are the same as the web app
/// (see DATA_MODEL.md at the repo root).
class AppStorage {
  AppStorage(this._prefs);

  final SharedPreferences _prefs;

  /// Version of the stored layout. Same as `SCHEMA_VERSION` in packages/shared/types.ts.
  static const schemaVersion = 2;

  /// Oldest sessions are dropped beyond this many. Same as `MAX_SESSIONS`.
  static const maxSessions = 10000;

  static const _kSettings = 'easy-pomodoro:settings';
  static const _kTimer = 'easy-pomodoro:timer';
  static const _kSessions = 'easy-pomodoro:sessions';
  static const _kHabits = 'easy-pomodoro:habits';
  static const _kTasks = 'easy-pomodoro:tasks';
  static const _kActiveTask = 'easy-pomodoro:active-task';
  static const _kSchemaVersion = 'easy-pomodoro:schema-version';

  Object? _read(String key) {
    final raw = _prefs.getString(key);
    if (raw == null) return null;
    try {
      return jsonDecode(raw);
    } catch (_) {
      return null;
    }
  }

  Future<void> _write(String key, Object? value) =>
      _prefs.setString(key, jsonEncode(value));

  /// Bad records are skipped one by one, so a single broken entry never
  /// wipes the whole list.
  List<T> _readList<T>(String key, T? Function(Object?) parse, String Function(T) idOf) {
    final raw = _read(key);
    if (raw is! List) return [];
    final seen = <String>{};
    final out = <T>[];
    for (final item in raw) {
      final value = parse(item);
      if (value == null || !seen.add(idOf(value))) continue;
      out.add(value);
    }
    return out;
  }

  /// Rewrites stored data in the current layout once per schema version.
  /// Loading already upgrades old records; this makes what is on disk match
  /// DATA_MODEL.md.
  Future<void> migrate() async {
    if ((_prefs.getInt(_kSchemaVersion) ?? 0) >= schemaVersion) return;
    final settings = loadSettings();
    if (_prefs.containsKey(_kSettings)) await saveSettings(settings);
    if (_prefs.containsKey(_kTasks)) await saveTasks(loadTasks());
    if (_prefs.containsKey(_kHabits)) await saveHabits(loadHabits());
    if (_prefs.containsKey(_kSessions)) await saveSessions(loadSessions());
    if (_prefs.containsKey(_kTimer)) await saveTimer(loadTimer(settings));
    final activeTaskId = loadActiveTaskId();
    if (activeTaskId != null) await saveActiveTaskId(activeTaskId);
    await _prefs.setInt(_kSchemaVersion, schemaVersion);
  }

  PomodoroSettings loadSettings() {
    final raw = _read(_kSettings);
    return raw is Map<String, dynamic>
        ? PomodoroSettings.fromJson(raw)
        : PomodoroSettings.defaults;
  }

  Future<void> saveSettings(PomodoroSettings settings) =>
      _write(_kSettings, settings.toJson());

  TimerSession loadTimer(PomodoroSettings settings) {
    final raw = _read(_kTimer);
    return TimerSession.fromJson(
      raw is Map<String, dynamic> ? raw : null,
      fallbackDuration: settings.durationSecFor(PomodoroPhase.focus),
      fallbackFor: settings.durationSecFor,
    );
  }

  Future<void> saveTimer(TimerSession session) =>
      _write(_kTimer, session.toJson());

  /// Newest first in memory. Stored oldest first, like the web.
  List<SessionLog> loadSessions() {
    return _readList(_kSessions, SessionLog.tryFromJson, (s) => s.id)
      ..sort((a, b) => b.completedAt.compareTo(a.completedAt));
  }

  Future<void> saveSessions(List<SessionLog> sessions) async {
    final newestFirst = [...sessions]
      ..sort((a, b) => b.completedAt.compareTo(a.completedAt));
    final kept = newestFirst.take(maxSessions).toList().reversed;
    await _write(_kSessions, kept.map((e) => e.toJson()).toList());
  }

  Future<void> addSession(SessionLog log) async {
    await saveSessions([log, ...loadSessions()]);
  }

  List<Habit> loadHabits() =>
      _readList(_kHabits, Habit.tryFromJson, (h) => h.id);

  Future<void> saveHabits(List<Habit> habits) =>
      _write(_kHabits, habits.map((e) => e.toJson()).toList());

  List<Task> loadTasks() => _readList(_kTasks, Task.tryFromJson, (t) => t.id);

  Future<void> saveTasks(List<Task> tasks) =>
      _write(_kTasks, tasks.map((e) => e.toJson()).toList());

  /// Stored as a JSON string, like the web (`"abc"`, with quotes).
  /// Older Flutter builds stored the bare id; both are read.
  String? loadActiveTaskId() {
    final raw = _prefs.getString(_kActiveTask);
    if (raw == null || raw.isEmpty) return null;
    try {
      final decoded = jsonDecode(raw);
      if (decoded is String && decoded.isNotEmpty) return decoded;
    } catch (_) {}
    return raw;
  }

  Future<void> saveActiveTaskId(String? id) async {
    if (id == null || id.isEmpty) {
      await _prefs.remove(_kActiveTask);
    } else {
      await _write(_kActiveTask, id);
    }
  }
}
