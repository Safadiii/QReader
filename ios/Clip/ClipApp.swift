import SwiftUI

@main
struct QReaderClipApp: App {
    @UIApplicationDelegateAdaptor(PushDelegate.self) private var delegate
    @StateObject private var model = OrderModel()
    @Environment(\.scenePhase) private var phase

    var body: some Scene {
        WindowGroup {
            OrderView(model: model)
                .onContinueUserActivity(NSUserActivityTypeBrowsingWeb) { a in
                    if let url = a.webpageURL { model.open(url) }
                }
                .onOpenURL { model.open($0) }
                // Leaving the clip hands the ringing over to the notification.
                .onChange(of: phase) { _, new in
                    if new == .background { model.silence() }
                }
                #if DEBUG
                // Simulator testing: SIMCTL_CHILD__XCAppClipURL=<url> xcrun simctl launch ...
                .task {
                    if let s = ProcessInfo.processInfo.environment["_XCAppClipURL"], let u = URL(string: s) {
                        model.open(u)
                    }
                }
                #endif
        }
    }
}
