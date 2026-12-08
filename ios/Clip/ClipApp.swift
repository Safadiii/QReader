import SwiftUI
import UserNotifications
import AVFoundation

final class PushDelegate: NSObject, UIApplicationDelegate, UNUserNotificationCenterDelegate {
    static var onToken: ((String) -> Void)?

    func application(_ app: UIApplication, didFinishLaunchingWithOptions o: [UIApplication.LaunchOptionsKey: Any]? = nil) -> Bool {
        UNUserNotificationCenter.current().delegate = self
        return true
    }
    func application(_ app: UIApplication, didRegisterForRemoteNotificationsWithDeviceToken token: Data) {
        PushDelegate.onToken?(token.map { String(format: "%02x", $0) }.joined())
    }
    func application(_ app: UIApplication, didFailToRegisterForRemoteNotificationsWithError error: Error) {
        print("APNs registration failed:", error)
    }
    // While the clip is open it rings by itself, so only the banner is needed.
    func userNotificationCenter(_ c: UNUserNotificationCenter, willPresent n: UNNotification) async -> UNNotificationPresentationOptions {
        [.banner]
    }
}

/// Loops the store's chosen ring while the clip is on screen.
@MainActor
final class Ringer {
    private var player: AVAudioPlayer?

    func start(_ name: String) {
        guard player == nil,
              let url = Bundle.main.url(forResource: name, withExtension: "caf")
                ?? Bundle.main.url(forResource: "pager", withExtension: "caf") else { return }
        // .playback is heard even with the side switch on silent.
        try? AVAudioSession.sharedInstance().setCategory(.playback)
        try? AVAudioSession.sharedInstance().setActive(true)
        player = try? AVAudioPlayer(contentsOf: url)
        player?.numberOfLoops = -1
        player?.play()
    }

    func stop() {
        guard player != nil else { return }
        player?.stop()
        player = nil
        try? AVAudioSession.sharedInstance().setActive(false, options: .notifyOthersOnDeactivation)
    }
}

enum PushState { case off, on, denied }

@MainActor
final class ClipModel: ObservableObject {
    @Published var order: Order?
    @Published var problem: OrderError?
    @Published var push = PushState.off
    @Published var ringing = false
    private var client: OrderClient?
    private var poll: Task<Void, Never>?
    private var seenRing: String?
    private var answeredRing: String?
    private var scanned = false
    private let ringer = Ringer()

    func open(_ url: URL) {
        guard let (base, token) = OrderClient.parse(url) else { problem = .invalid; return }
        if client?.token != token {
            order = nil; problem = nil; push = .off; scanned = false
            seenRing = nil; answeredRing = nil
            silence()
        }
        client = OrderClient(base: base, token: token)
        poll?.cancel()
        poll = Task { [weak self] in
            // Notifications first: the customer may leave within a second or two.
            await self?.enablePushIfAllowed()
            while !Task.isCancelled {
                await self?.refresh()
                try? await Task.sleep(for: .seconds(3))
            }
        }
    }

    func refresh() async {
        guard let client else { return }
        do {
            if !scanned {
                try await client.markScanned()
                scanned = true
            }
            let o = try await client.fetch()
            order = o; problem = nil
            guard o.status == .ready else { silence(); return }
            if !o.coming && o.ringKey != answeredRing {
                if !ringing {
                    ringing = true
                    ringer.start(o.sound)
                    UINotificationFeedbackGenerator().notificationOccurred(.success)
                }
            } else {
                silence()
            }
            // The clip is on screen, so the customer is looking at a ready order.
            if UIApplication.shared.applicationState == .active && seenRing != o.ringKey {
                seenRing = o.ringKey
                try? await client.markSeen()
            }
        } catch let e as OrderError {
            if order == nil || e != .offline { problem = e }
        } catch {}
    }

    func silence() {
        ringing = false
        ringer.stop()
    }

    func stopRinging() {
        answeredRing = order?.ringKey
        silence()
    }

    func imComing() async {
        guard let client else { return }
        stopRinging()
        if let o = try? await client.imComing() { order = o }
    }

    /// An App Clip opened from its card may already be allowed to notify for 8 hours
    /// ("ephemeral"), with no question asked. Then subscribe without any tap.
    func enablePushIfAllowed() async {
        switch await UNUserNotificationCenter.current().notificationSettings().authorizationStatus {
        case .ephemeral, .authorized, .provisional: register()
        case .denied: push = .denied
        default: break
        }
    }

    /// The button, for customers whose card did not include notifications.
    func askForPush() async {
        let granted = (try? await UNUserNotificationCenter.current()
            .requestAuthorization(options: [.alert, .sound, .badge])) ?? false
        if granted { register() } else { push = .denied }
    }

    private func register() {
        PushDelegate.onToken = { [weak self] hex in
            Task { @MainActor in
                #if DEBUG
                let sandbox = true
                #else
                let sandbox = false
                #endif
                do {
                    try await self?.client?.subscribe(deviceToken: hex, sandbox: sandbox)
                    self?.push = .on
                } catch { print("subscribe failed:", error) }
            }
        }
        UIApplication.shared.registerForRemoteNotifications()
    }
}

@main
struct QReaderClipApp: App {
    @UIApplicationDelegateAdaptor(PushDelegate.self) private var delegate
    @StateObject private var model = ClipModel()
    @Environment(\.scenePhase) private var phase

    var body: some Scene {
        WindowGroup {
            ClipView(model: model)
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
