import SwiftUI

// Milestone 0 proof that a watch app can live beside the Expo app. S57 comes in milestone 10.
@main
struct TrainingWatchApp: App {
  var body: some Scene {
    WindowGroup {
      Text("Start a workout on your iPhone")
        .multilineTextAlignment(.center)
    }
  }
}
