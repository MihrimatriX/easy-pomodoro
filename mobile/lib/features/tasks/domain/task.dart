import '../../../core/storage/json_fields.dart';

class Task {
  const Task({
    required this.id,
    required this.title,
    required this.completed,
    required this.createdAt,
    this.estimatedPomodoros = 0,
    this.linkedHabitId,
  });

  final String id;
  final String title;
  final bool completed;
  final DateTime createdAt;

  /// Target focus sessions for this task (0 = unset, max 20).
  final int estimatedPomodoros;

  /// Optional habit auto-checked when a focus session completes for this task.
  final String? linkedHabitId;

  int get estimatedClamped => estimatedPomodoros.clamp(0, 20);

  Task copyWith({
    String? id,
    String? title,
    bool? completed,
    DateTime? createdAt,
    int? estimatedPomodoros,
    String? linkedHabitId,
    bool clearLinkedHabitId = false,
  }) {
    return Task(
      id: id ?? this.id,
      title: title ?? this.title,
      completed: completed ?? this.completed,
      createdAt: createdAt ?? this.createdAt,
      estimatedPomodoros: estimatedPomodoros ?? this.estimatedPomodoros,
      linkedHabitId: clearLinkedHabitId
          ? null
          : (linkedHabitId ?? this.linkedHabitId),
    );
  }

  Map<String, dynamic> toJson() => {
        'id': id,
        'title': title,
        'completed': completed,
        'createdAt': isoUtc(createdAt),
        if (estimatedClamped > 0) 'estimatedPomodoros': estimatedClamped,
        if (linkedHabitId != null) 'linkedHabitId': linkedHabitId,
      };

  /// Returns null for a record that cannot be used (no id or no title).
  static Task? tryFromJson(Object? json) {
    if (json is! Map) return null;
    final id = nonEmptyString(json['id']);
    final title = json['title'] is String ? (json['title'] as String).trim() : '';
    if (id == null || title.isEmpty) return null;
    final estimate = asInt(json['estimatedPomodoros']) ?? 0;
    return Task(
      id: id,
      title: title,
      completed: json['completed'] == true,
      createdAt: parseInstant(json['createdAt']) ?? epoch,
      estimatedPomodoros: estimate.clamp(0, 20),
      linkedHabitId: nonEmptyString(json['linkedHabitId']),
    );
  }
}
