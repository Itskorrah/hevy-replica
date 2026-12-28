import ActivityKit
import AppIntents

/// The lock screen's tick. Apple runs it inside the app's own process, so it works with the app
/// closed and without JavaScript.
@available(iOS 17.0, *)
struct LogSetIntent: LiveActivityIntent {
  static var title: LocalizedStringResource = "Log set"
  static var isDiscoverable = false

  @Parameter(title: "Set")
  var setId: String

  init() {}
  init(setId: String) { self.setId = setId }

  func perform() async throws -> some IntentResult {
    try SurfaceCommands.write(type: "complete_set", setId: setId)
    for activity in Activity<WorkoutActivityAttributes>.activities {
      var state = activity.content.state
      guard state.setId == setId else { continue }
      state.logged = true
      await activity.update(ActivityContent(state: state, staleDate: nil))
    }
    return .result()
  }
}
