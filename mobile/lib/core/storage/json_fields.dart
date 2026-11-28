/// Small helpers for reading stored JSON the same way as packages/shared/model.ts.
library;

/// Instants are stored as ISO 8601 in UTC (`...Z`).
String isoUtc(DateTime value) => value.toUtc().toIso8601String();

/// Reads an ISO string (with or without offset) and returns local time.
/// Old Flutter data had no offset; that was local time, which is how Dart reads it.
DateTime? parseInstant(Object? value) {
  if (value is! String) return null;
  return DateTime.tryParse(value)?.toLocal();
}

/// Fallback for a missing `createdAt`, same as the web (Unix epoch).
final DateTime epoch = DateTime.fromMillisecondsSinceEpoch(0, isUtc: true).toLocal();

String? nonEmptyString(Object? value) =>
    value is String && value.trim().isNotEmpty ? value : null;

int? asInt(Object? value) => value is num && value.isFinite ? value.round() : null;

final _dayKey = RegExp(r'^\d{4}-\d{2}-\d{2}$');

bool isDayKey(Object? value) => value is String && _dayKey.hasMatch(value);
