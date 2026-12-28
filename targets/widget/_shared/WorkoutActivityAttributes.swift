import ActivityKit
import Foundation

/// What the Live Activity shows. The app and the widget extension both compile this file.
@available(iOS 17.0, *)
struct WorkoutActivityAttributes: ActivityAttributes {
  struct ContentState: Codable, Hashable {
    var exercise: String
    var setLabel: String
    var target: String
    var setId: String
    var logged: Bool
  }
}
