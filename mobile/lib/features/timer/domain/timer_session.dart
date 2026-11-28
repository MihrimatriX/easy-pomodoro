import 'pomodoro_phase.dart';
import 'timer_status.dart';

/// The running timer. Same rules as `TimerState` in packages/shared/types.ts.
///
/// In memory the engine keeps [startedAt] (wall-clock start) because it makes
/// pausing simple. On disk it is written in the shared layout, with `endsAt`.
class TimerSession {
  const TimerSession({
    this.phase = PomodoroPhase.focus,
    this.status = TimerStatus.idle,
    this.startedAt,
    required this.duration,
    this.pausedRemaining,
    this.pomodoroCount = 0,
  });

  final PomodoroPhase phase;
  final TimerStatus status;

  /// Wall-clock start when [status] is running.
  final DateTime? startedAt;

  /// Full phase duration in seconds.
  final int duration;

  /// Focus sessions completed so far. Every `longBreakInterval`-th one leads
  /// to a long break.
  final int pomodoroCount;

  /// Remaining seconds stored while paused.
  final int? pausedRemaining;

  bool get isRunning => status == TimerStatus.running;
  bool get isPaused => status == TimerStatus.paused;
  bool get isIdle => status == TimerStatus.idle;

  /// When a running phase ends.
  DateTime? get endsAt =>
      isRunning && startedAt != null ? startedAt!.add(Duration(seconds: duration)) : null;

  /// Remaining seconds at [now]. UI ticker only; engine uses this for reconcile.
  int remainingAt(DateTime now) {
    if (status == TimerStatus.paused) {
      return (pausedRemaining ?? duration).clamp(0, duration);
    }
    if (status == TimerStatus.running && startedAt != null) {
      final elapsed = now.difference(startedAt!).inMilliseconds / 1000.0;
      final left = duration - elapsed;
      return left.ceil().clamp(0, duration);
    }
    return duration;
  }

  double progressAt(DateTime now) {
    if (duration <= 0) return 0;
    final rem = remainingAt(now);
    return ((duration - rem) / duration).clamp(0.0, 1.0);
  }

  /// Same as `getNextPhase` in packages/shared/pomodoro.ts: after a counted
  /// focus session the count goes up, and every [longBreakInterval]-th one
  /// leads to a long break. A skipped focus is not counted.
  static ({PomodoroPhase phase, int pomodoroCount}) nextPhase({
    required PomodoroPhase current,
    required int pomodoroCount,
    required int longBreakInterval,
    bool countFocus = true,
  }) {
    if (current != PomodoroPhase.focus) {
      return (phase: PomodoroPhase.focus, pomodoroCount: pomodoroCount);
    }
    if (!countFocus) {
      return (phase: PomodoroPhase.shortBreak, pomodoroCount: pomodoroCount);
    }
    final newCount = pomodoroCount + 1;
    final interval = longBreakInterval < 1 ? 1 : longBreakInterval;
    return (
      phase: newCount % interval == 0
          ? PomodoroPhase.longBreak
          : PomodoroPhase.shortBreak,
      pomodoroCount: newCount,
    );
  }

  TimerSession copyWith({
    PomodoroPhase? phase,
    TimerStatus? status,
    DateTime? startedAt,
    bool clearStartedAt = false,
    int? duration,
    int? pomodoroCount,
    int? pausedRemaining,
    bool clearPausedRemaining = false,
  }) {
    return TimerSession(
      phase: phase ?? this.phase,
      status: status ?? this.status,
      startedAt: clearStartedAt ? null : (startedAt ?? this.startedAt),
      duration: duration ?? this.duration,
      pomodoroCount: pomodoroCount ?? this.pomodoroCount,
      pausedRemaining: clearPausedRemaining
          ? null
          : (pausedRemaining ?? this.pausedRemaining),
    );
  }

  /// Shared layout, see DATA_MODEL.md.
  Map<String, dynamic> toJson() => {
        'phase': phase.name,
        'status': status.name,
        'durationSec': duration,
        'remainingSec': isPaused ? (pausedRemaining ?? duration) : duration,
        'endsAt': endsAt?.toUtc().toIso8601String(),
        'pomodoroCount': pomodoroCount,
      };

  /// Reads the shared layout and the old Flutter one
  /// (`duration`, `startedAt`, `pausedRemaining`, `focusCompletedInCycle`)
  /// and the old web one (`remainingMs`, `endTime`).
  factory TimerSession.fromJson(
    Map<String, dynamic>? json, {
    int fallbackDuration = 25 * 60,
    int Function(PomodoroPhase phase)? fallbackFor,
  }) {
    if (json == null) {
      return TimerSession(duration: fallbackDuration);
    }
    int? asInt(Object? v) => v is num && v.isFinite ? v.round() : null;
    int? positive(int? v) => v != null && v > 0 ? v : null;

    final phase = PomodoroPhaseX.fromStorage(json['phase'] as String?);
    var status = TimerStatusX.fromStorage(json['status'] as String?);
    final count = asInt(json['pomodoroCount']) ?? 0;
    final duration = positive(asInt(json['durationSec'])) ??
        positive(asInt(json['duration'])) ??
        (fallbackFor?.call(phase) ?? fallbackDuration);

    DateTime? startedAt;
    if (status == TimerStatus.running) {
      final endsAt = _parseInstant(json['endsAt']) ?? _parseInstant(json['endTime']);
      startedAt = endsAt?.subtract(Duration(seconds: duration)) ??
          _parseInstant(json['startedAt']);
      if (startedAt == null) status = TimerStatus.idle;
    }

    int? paused;
    if (status == TimerStatus.paused) {
      final ms = asInt(json['remainingMs']);
      final raw = asInt(json['remainingSec']) ??
          (ms != null ? (ms / 1000).ceil() : null) ??
          asInt(json['pausedRemaining']) ??
          duration;
      paused = raw.clamp(0, duration);
    }

    return TimerSession(
      phase: phase,
      status: status,
      startedAt: startedAt,
      duration: duration,
      pomodoroCount: count < 0 ? 0 : count,
      pausedRemaining: paused,
    );
  }
}

/// ISO string or epoch milliseconds, returned in local time.
DateTime? _parseInstant(Object? value) {
  if (value is num) {
    return DateTime.fromMillisecondsSinceEpoch(value.round());
  }
  if (value is String) return DateTime.tryParse(value)?.toLocal();
  return null;
}
