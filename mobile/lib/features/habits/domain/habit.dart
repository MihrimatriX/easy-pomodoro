import '../../../core/storage/json_fields.dart';
import '../../timer/domain/session_log.dart';

const habitEmojis = [
  '💧', '📚', '🏃', '🧘', '🥗', '💤', '✍️', '🎯',
  '🎸', '🧠', '🧹', '🌿', '🦷', '💊', '🚶', '🌞',
];

class Habit {
  const Habit({
    required this.id,
    required this.title,
    required this.emoji,
    required this.completions,
    required this.createdAt,
    this.targetPerWeek = 7,
  });

  final String id;
  final String title;
  final String emoji;
  final List<String> completions;
  final DateTime createdAt;
  final int targetPerWeek;

  int get weekTarget => targetPerWeek.clamp(1, 7);

  bool isDoneOn(String dateKey) => completions.contains(dateKey);
  bool get isDoneToday => isDoneOn(todayKey());

  Habit toggleDate(String dateKey) {
    final has = completions.contains(dateKey);
    final next = has
        ? completions.where((d) => d != dateKey).toList()
        : [...completions, dateKey]..sort();
    return copyWith(completions: next);
  }

  /// Current and best streak, in days done. Same rule as `getHabitStreaks`
  /// in packages/shared/habits.ts:
  ///
  /// A habit with a weekly target of N may skip up to 7 − N days in each
  /// calendar week (Monday to Sunday) without breaking the streak. Skipped
  /// days keep the streak alive but do not add to it. With N = 7 every missed
  /// day breaks it. Today never breaks the streak, because the day is not over.
  ({int current, int best}) streaks([String? today]) {
    final todayKeyValue = today ?? todayKey();
    final done = completions.where((d) => d.compareTo(todayKeyValue) <= 0).toSet();
    if (done.isEmpty) return (current: 0, best: 0);

    final allowedMisses = 7 - weekTarget;
    final first = (done.toList()..sort()).first;
    var current = 0;
    var best = 0;
    var misses = <String, int>{};

    for (var day = first;
        day.compareTo(todayKeyValue) <= 0;
        day = _addDays(day, 1)) {
      if (done.contains(day)) {
        current += 1;
        if (current > best) best = current;
        continue;
      }
      if (day == todayKeyValue) break;
      final week = weekStartKey(day);
      final count = (misses[week] ?? 0) + 1;
      misses[week] = count;
      if (count > allowedMisses) {
        current = 0;
        misses = <String, int>{};
      }
    }
    return (current: current, best: best);
  }

  int currentStreak([String? today]) => streaks(today).current;

  int bestStreak([String? today]) => streaks(today).best;

  int weeklyDone(List<String> weekDays) =>
      weekDays.where(completions.contains).length;

  Habit copyWith({
    String? id,
    String? title,
    String? emoji,
    List<String>? completions,
    DateTime? createdAt,
    int? targetPerWeek,
  }) {
    return Habit(
      id: id ?? this.id,
      title: title ?? this.title,
      emoji: emoji ?? this.emoji,
      completions: completions ?? this.completions,
      createdAt: createdAt ?? this.createdAt,
      targetPerWeek: targetPerWeek ?? this.targetPerWeek,
    );
  }

  Map<String, dynamic> toJson() => {
        'id': id,
        'title': title,
        'emoji': emoji,
        'completions': completions,
        'createdAt': isoUtc(createdAt),
        'targetPerWeek': weekTarget,
      };

  /// Returns null for a record that cannot be used (no id or no title).
  /// Completions are cleaned up: valid `YYYY-MM-DD` keys only, unique, sorted.
  static Habit? tryFromJson(Object? json) {
    if (json is! Map) return null;
    final id = nonEmptyString(json['id']);
    final title = json['title'] is String ? (json['title'] as String).trim() : '';
    if (id == null || title.isEmpty) return null;
    final raw = json['completions'];
    final days = raw is List ? raw.where(isDayKey).cast<String>().toSet().toList() : <String>[];
    days.sort();
    return Habit(
      id: id,
      title: title,
      emoji: nonEmptyString(json['emoji']) ?? '✅',
      completions: days,
      createdAt: parseInstant(json['createdAt']) ?? epoch,
      targetPerWeek: (asInt(json['targetPerWeek']) ?? 7).clamp(1, 7),
    );
  }
}

DateTime _parseDay(String key) => DateTime.parse('${key}T12:00:00');

String _addDays(String key, int days) =>
    todayKey(_parseDay(key).add(Duration(days: days)));

/// Monday of the calendar week that contains [key].
String weekStartKey(String key) {
  final d = _parseDay(key);
  return todayKey(d.subtract(Duration(days: d.weekday - DateTime.monday)));
}

List<Habit> sortHabitsForToday(List<Habit> habits) {
  final list = [...habits];
  list.sort((a, b) {
    if (a.isDoneToday != b.isDoneToday) return a.isDoneToday ? 1 : -1;
    return b.currentStreak() - a.currentStreak();
  });
  return list;
}