// Checks the Flutter data rules against contract/fixtures/*.json.
// packages/shared/contract.test.ts runs the same fixtures against the web code.
import 'dart:convert';
import 'dart:io';

import 'package:easy_pomodoro/features/habits/domain/habit.dart';
import 'package:easy_pomodoro/features/tasks/domain/task.dart';
import 'package:easy_pomodoro/features/timer/domain/pomodoro_phase.dart';
import 'package:easy_pomodoro/features/timer/domain/pomodoro_settings.dart';
import 'package:easy_pomodoro/features/timer/domain/session_log.dart';
import 'package:easy_pomodoro/features/timer/domain/timer_session.dart';
import 'package:flutter_test/flutter_test.dart';

Map<String, dynamic> fixture(String name) {
  // `flutter test` runs from mobile/, the fixtures live at the repo root.
  final file = File('../contract/fixtures/$name');
  return jsonDecode(file.readAsStringSync()) as Map<String, dynamic>;
}

List<Map<String, dynamic>> casesOf(Map<String, dynamic> json, String key) =>
    (json[key] as List).cast<Map<String, dynamic>>();

void main() {
  group('next phase', () {
    for (final c in casesOf(fixture('next-phase.json'), 'cases')) {
      test(c['name'], () {
        final next = TimerSession.nextPhase(
          current: PomodoroPhaseX.fromStorage(c['current'] as String),
          pomodoroCount: c['pomodoroCount'] as int,
          longBreakInterval: c['longBreakInterval'] as int,
          countFocus: c['countFocus'] as bool,
        );
        expect(
          {'phase': next.phase.name, 'pomodoroCount': next.pomodoroCount},
          c['expected'],
        );
      });
    }
  });

  group('habit streaks', () {
    for (final c in casesOf(fixture('habit-streaks.json'), 'cases')) {
      test(c['name'], () {
        final habit = Habit(
          id: 'h',
          title: 'h',
          emoji: '✅',
          completions: (c['completions'] as List).cast<String>(),
          createdAt: DateTime.utc(2026),
          targetPerWeek: (c['targetPerWeek'] as int?) ?? 7,
        );
        final s = habit.streaks(c['today'] as String);
        expect({'current': s.current, 'best': s.best}, c['expected']);
      });
    }
  });

  group('records', () {
    final records = fixture('records.json');

    for (final c in casesOf(records, 'tasks')) {
      test('task: ${c['name']}', () {
        expect(Task.tryFromJson(c['input'])?.toJson(), c['expected']);
      });
    }

    for (final c in casesOf(records, 'habits')) {
      test('habit: ${c['name']}', () {
        expect(Habit.tryFromJson(c['input'])?.toJson(), c['expected']);
      });
    }

    for (final c in casesOf(records, 'sessions')) {
      test('session: ${c['name']}', () {
        expect(SessionLog.tryFromJson(c['input'])?.toJson(), c['expected']);
      });
    }

    for (final c in casesOf(records, 'settings')) {
      test('settings: ${c['name']}', () {
        final result =
            PomodoroSettings.fromJson(c['input'] as Map<String, dynamic>).toJson();
        final expected = c['expected'] as Map<String, dynamic>;
        expect({for (final k in expected.keys) k: result[k]}, expected);
      });
    }

    for (final c in casesOf(records, 'timers')) {
      test('timer: ${c['name']}', () {
        final result = TimerSession.fromJson(
          c['input'] as Map<String, dynamic>,
          fallbackFor: PomodoroSettings.defaults.durationSecFor,
        ).toJson();
        if (result['status'] == 'running') result.remove('remainingSec');
        expect(result, c['expected']);
      });
    }
  });
}
