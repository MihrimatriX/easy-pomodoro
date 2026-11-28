import 'dart:math';

final _random = Random();

/// Same format as `createId()` in packages/shared/pomodoro.ts:
/// `<epoch ms>-<7 random base-36 chars>`. IDs are opaque; only uniqueness matters.
String createId() {
  const chars = '0123456789abcdefghijklmnopqrstuvwxyz';
  final suffix =
      List.generate(7, (_) => chars[_random.nextInt(chars.length)]).join();
  return '${DateTime.now().millisecondsSinceEpoch}-$suffix';
}
