import ActivityKit
import Foundation

/// How the React Native module, which cannot see these types, reaches ActivityKit.
@objc(LogSurfaces)
final class LogSurfaces: NSObject {
  /// Starts the Live Activity, or updates the one that is running.
  @objc static func showWorkout(_ json: String) -> NSNumber {
    guard #available(iOS 17.0, *), ActivityAuthorizationInfo().areActivitiesEnabled,
          let state = try? JSONDecoder().decode(WorkoutActivityAttributes.ContentState.self, from: Data(json.utf8))
    else { return false }
    let content = ActivityContent(state: state, staleDate: nil)
    if let running = Activity<WorkoutActivityAttributes>.activities.first {
      Task { await running.update(content) }
      return true
    }
    let started = try? Activity.request(attributes: WorkoutActivityAttributes(), content: content)
    return NSNumber(value: started != nil)
  }

  @objc static func endWorkout() {
    guard #available(iOS 17.0, *) else { return }
    Task {
      for activity in Activity<WorkoutActivityAttributes>.activities {
        await activity.end(nil, dismissalPolicy: .immediate)
      }
    }
  }
}
