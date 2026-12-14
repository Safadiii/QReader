import SwiftUI
import VisionKit

/// The backup for guests whose App Clip does not appear. It opens an order from an
/// alocup link or by scanning its QR code, and rings the same way the clip does.
@main
struct QReaderApp: App {
    @UIApplicationDelegateAdaptor(PushDelegate.self) private var delegate
    @StateObject private var model = OrderModel()
    @Environment(\.scenePhase) private var phase

    var body: some Scene {
        WindowGroup {
            HomeView(model: model)
                .onContinueUserActivity(NSUserActivityTypeBrowsingWeb) { a in
                    if let url = a.webpageURL { model.openIfOrder(url) }
                }
                .onOpenURL { model.openIfOrder($0) }
                // Leaving the app hands the ringing over to the notification.
                .onChange(of: phase) { _, new in
                    if new == .background { model.silence() }
                }
                #if DEBUG
                .task {
                    if let s = ProcessInfo.processInfo.environment["_XCAppClipURL"], let u = URL(string: s) {
                        model.openIfOrder(u)
                    }
                }
                #endif
        }
    }
}

extension OrderModel {
    /// A scanned code can point anywhere, so only alocup order links are opened.
    @discardableResult
    func openIfOrder(_ url: URL) -> Bool {
        var trusted = url.scheme == "https" && ["alocup.com", "www.alocup.com"].contains(url.host() ?? "")
        #if DEBUG
        trusted = trusted || url.host() == "localhost"
        #endif
        guard trusted, OrderClient.parse(url) != nil else { return false }
        isOpen = true
        open(url)
        return true
    }
}

struct HomeView: View {
    @ObservedObject var model: OrderModel
    @State private var scanning = false
    @State private var wrongCode = false

    var body: some View {
        if model.isOpen {
            OrderView(model: model)
                .overlay(alignment: .topTrailing) {
                    Button {
                        model.close()
                    } label: {
                        // Both colours set: with one, the X is a hole and vanishes over the slip.
                        Image(systemName: "xmark.circle.fill").font(.title)
                            .symbolRenderingMode(.palette).foregroundStyle(burgundy, blue)
                            .shadow(color: .black.opacity(0.3), radius: 4, y: 1)
                    }
                    .padding()
                    .accessibilityLabel(say("Close", "Kapat", "إغلاق"))
                }
        } else {
            VStack(spacing: 18) {
                Image("alo-wait").resizable().scaledToFit().frame(maxHeight: 240)
                    .padding(20)
                    .background(blue, in: RoundedRectangle(cornerRadius: 24))
                Text("alocup").font(.largeTitle.weight(.black))
                Text(say("Scan your order's QR code to follow it.",
                         "Siparişinizi takip etmek için QR kodunu tarayın.",
                         "امسح رمز QR الخاص بطلبك لمتابعته."))
                    .multilineTextAlignment(.center)
                Button {
                    wrongCode = false
                    scanning = true
                } label: {
                    Label(say("Scan code", "Kodu tara", "مسح الرمز"), systemImage: "qrcode.viewfinder")
                        .font(.headline).frame(maxWidth: .infinity)
                }
                .buttonStyle(.borderedProminent).controlSize(.large)
                .tint(blue).foregroundStyle(burgundy)
                if wrongCode {
                    Text(say("That isn't an alocup order code.", "Bu bir alocup sipariş kodu değil.", "هذا ليس رمز طلب من alocup."))
                        .font(.subheadline)
                }
            }
            .padding(24)
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .foregroundStyle(blue)
            .background(burgundy.ignoresSafeArea())
            .sheet(isPresented: $scanning) {
                ScannerSheet { url in
                    scanning = false
                    wrongCode = !(url.map { model.openIfOrder($0) } ?? false)
                }
            }
        }
    }
}

/// Apple's own QR scanner. Falls back to an explanation when the camera can't be used.
struct ScannerSheet: View {
    let found: (URL?) -> Void

    var body: some View {
        if DataScannerViewController.isSupported && DataScannerViewController.isAvailable {
            Scanner(found: found).ignoresSafeArea()
        } else {
            Text(say("The camera isn't available. Allow it in Settings, or scan the code with the Camera app.",
                     "Kamera kullanılamıyor. Ayarlardan izin verin ya da kodu Kamera uygulamasıyla okutun.",
                     "الكاميرا غير متاحة. اسمح بها من الإعدادات أو امسح الرمز بتطبيق الكاميرا."))
                .multilineTextAlignment(.center).padding(32)
                .presentationDetents([.medium])
        }
    }

    private struct Scanner: UIViewControllerRepresentable {
        let found: (URL?) -> Void

        func makeCoordinator() -> Coordinator { Coordinator(found: found) }

        func makeUIViewController(context: Context) -> DataScannerViewController {
            let scanner = DataScannerViewController(
                recognizedDataTypes: [.barcode(symbologies: [.qr])], isHighlightingEnabled: true)
            scanner.delegate = context.coordinator
            return scanner
        }

        func updateUIViewController(_ scanner: DataScannerViewController, context: Context) {
            try? scanner.startScanning()
        }

        final class Coordinator: NSObject, DataScannerViewControllerDelegate {
            private var found: ((URL?) -> Void)?
            init(found: @escaping (URL?) -> Void) { self.found = found }

            func dataScanner(_ s: DataScannerViewController, didAdd items: [RecognizedItem], allItems: [RecognizedItem]) {
                guard case .barcode(let code) = items.first else { return }
                s.stopScanning()
                found?(code.payloadStringValue.flatMap(URL.init(string:)))
                found = nil // one code per sheet
            }
        }
    }
}
