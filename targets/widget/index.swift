import ActivityKit
import SwiftUI
import WidgetKit

@main
struct TrainingWidgets: WidgetBundle {
  var body: some Widget { WorkoutActivity() }
}

// Milestone 0 proof. S55 is designed in replica/design/surfaces.md and built in milestone 6.
struct WorkoutActivity: Widget {
  var body: some WidgetConfiguration {
    ActivityConfiguration(for: WorkoutActivityAttributes.self) { context in
      SetView(state: context.state)
        .padding()
        .activityBackgroundTint(.black)
    } dynamicIsland: { context in
      DynamicIsland {
        DynamicIslandExpandedRegion(.bottom) { SetView(state: context.state) }
      } compactLeading: {
        Image(systemName: "dumbbell.fill")
      } compactTrailing: {
        Text(context.state.setLabel)
      } minimal: {
        Image(systemName: "dumbbell.fill")
      }
    }
  }
}

struct SetView: View {
  let state: WorkoutActivityAttributes.ContentState

  var body: some View {
    HStack {
      VStack(alignment: .leading) {
        Text(state.exercise).font(.headline).lineLimit(1).truncationMode(.middle)
        Text("\(state.target) · \(state.setLabel)").font(.title3).monospacedDigit()
      }
      Spacer()
      if state.logged {
        Label("Logged", systemImage: "checkmark")
      } else {
        Button(intent: LogSetIntent(setId: state.setId)) {
          Label("Log", systemImage: "checkmark")
        }
      }
    }
    .foregroundStyle(.white)
  }
}
