import '../../../core/storage/json_fields.dart';
import 'pomodoro_phase.dart';

class SessionLog {
  const SessionLog({
    required this.id,
    required this.phase,
    required this.durationSec,
    required this.completedAt,
    this.taskId,
  });

  final String id;
  final PomodoroPhase phase;
  final int durationSec;
  final DateTime completedAt;
  final String? taskId;

  Map<String, dynamic> toJson() => {
        'id': id,
        'phase': phase.name,
        'durationSec': durationSec,
        'completedAt': isoUtc(completedAt),
        if (taskId != null) 'taskId': taskId,
      };

  /// Returns null for a record that cannot be used, so one bad entry does not
  /// throw away the whole history.
  static SessionLog? tryFromJson(Object? json) {
    if (json is! Map) return null;
    final rawId = json['id'];
    final id = nonEmptyString(rawId) ?? (rawId is num ? '$rawId' : null);
    final completedAt = parseInstant(json['completedAt']);
    final durationSec = asInt(json['durationSec']);
    if (id == null || completedAt == null || durationSec == null || durationSec <= 0) {
      return null;
    }
    return SessionLog(
      id: id,
      phase: PomodoroPhaseX.fromStorage(json['phase'] as String?),
      durationSec: durationSec,
      completedAt: completedAt,
      taskId: nonEmptyString(json['taskId']),
    );
  }
}

String todayKey([DateTime? date]) {
  final d = date ?? DateTime.now();
  final y = d.year.toString().padLeft(4, '0');
  final m = d.month.toString().padLeft(2, '0');
  final day = d.day.toString().padLeft(2, '0');
  return '$y-$m-$day';
}

List<String> last7DayKeys([DateTime? now]) {
  final base = now ?? DateTime.now();
  return List.generate(7, (i) {
    final d = base.subtract(Duration(days: 6 - i));
    return todayKey(d);
  });
}
