import 'dart:convert';

import 'package:easy_pomodoro/core/storage/app_storage.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:shared_preferences/shared_preferences.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  Future<(AppStorage, SharedPreferences)> storageWith(Map<String, Object> values) async {
    SharedPreferences.setMockInitialValues(values);
    final prefs = await SharedPreferences.getInstance();
    return (AppStorage(prefs), prefs);
  }

  test('one broken record does not wipe the list', () async {
    final (storage, _) = await storageWith({
      'easy-pomodoro:tasks': jsonEncode([
        {'id': 'a', 'title': 'Good', 'completed': false, 'createdAt': '2026-11-28T06:00:00.000Z'},
        {'id': 'b'},
        {'id': 'c', 'title': 'Also good', 'createdAt': 12},
      ]),
    });
    expect(storage.loadTasks().map((t) => t.id), ['a', 'c']);
  });

  test('migrate rewrites old Flutter data in the shared layout', () async {
    final (storage, prefs) = await storageWith({
      'easy-pomodoro:settings': jsonEncode({'longBreakEvery': 3, 'themeMode': 'dark', 'paletteId': 'forest'}),
      'easy-pomodoro:timer': jsonEncode({
        'phase': 'focus',
        'status': 'paused',
        'duration': 1500,
        'pausedRemaining': 600,
        'focusCompletedInCycle': 1,
        'pomodoroCount': 1,
      }),
      'easy-pomodoro:active-task': 'task-1',
    });

    await storage.migrate();

    final settings = jsonDecode(prefs.getString('easy-pomodoro:settings')!) as Map;
    expect(settings['longBreakInterval'], 3);
    expect(settings['theme'], 'dark');
    expect(settings['colorTheme'], 'forest');
    expect(settings.containsKey('longBreakEvery'), isFalse);

    expect(jsonDecode(prefs.getString('easy-pomodoro:timer')!), {
      'phase': 'focus',
      'status': 'paused',
      'durationSec': 1500,
      'remainingSec': 600,
      'endsAt': null,
      'pomodoroCount': 1,
    });
    expect(prefs.getString('easy-pomodoro:active-task'), '"task-1"');
    expect(storage.loadActiveTaskId(), 'task-1');
    expect(prefs.getInt('easy-pomodoro:schema-version'), AppStorage.schemaVersion);
  });

  test('sessions are stored oldest first and capped', () async {
    final (storage, prefs) = await storageWith({
      'easy-pomodoro:sessions': jsonEncode([
        for (var i = 0; i < AppStorage.maxSessions + 5; i++)
          {
            'id': 's$i',
            'phase': 'focus',
            'durationSec': 1500,
            'completedAt': DateTime.utc(2020).add(Duration(hours: i)).toIso8601String(),
          },
      ]),
    });
    await storage.saveSessions(storage.loadSessions());
    final stored = jsonDecode(prefs.getString('easy-pomodoro:sessions')!) as List;
    expect(stored.length, AppStorage.maxSessions);
    expect((stored.first as Map)['id'], 's5');
    expect((stored.last as Map)['id'], 's${AppStorage.maxSessions + 4}');
  });
}
