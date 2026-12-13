import SwiftUI

/// One language at a time, following the phone.
func say(_ en: String, _ tr: String, _ ar: String) -> String {
    switch Locale.preferredLanguages.first?.prefix(2) {
    case "tr": tr
    case "ar": ar
    default: en
    }
}

let burgundy = Color(red: 0x42 / 255, green: 0x1d / 255, blue: 0x2c / 255)
let blue = Color(red: 0xc5 / 255, green: 0xe2 / 255, blue: 0xf0 / 255)

struct OrderView: View {
    @ObservedObject var model: OrderModel

    private var title: String {
        switch model.order?.status {
        case .pending: say("Order received", "Sipariş alındı", "تم استلام الطلب")
        case .preparing: say("Being prepared", "Hazırlanıyor", "قيد التحضير")
        case .ready: say("Your order is ready!", "Siparişiniz hazır!", "طلبك جاهز!")
        case .collected: say("Collected. Enjoy!", "Teslim edildi. Afiyet olsun!", "تم الاستلام. بالعافية!")
        case .cancelled: say("Cancelled", "İptal edildi", "تم الإلغاء")
        case nil: ""
        }
    }

    private var drawing: String {
        switch model.order?.status {
        case .preparing: "alo-check"
        case .ready: model.order?.coming == true ? "alo-walk" : "alo-alert"
        case .collected: "alo-collect"
        case .cancelled: "alo-wave"
        default: "alo-wait"
        }
    }

    var body: some View {
        VStack(spacing: 18) {
            if let problem = model.problem, model.order == nil || problem != .offline {
                Text(problem == .expired ? say("This code has expired", "Bu kodun süresi doldu", "انتهت صلاحية الرمز")
                     : problem == .offline ? say("Can't connect", "Bağlanılamıyor", "تعذّر الاتصال")
                     : say("Invalid code", "Geçersiz kod", "رمز غير صالح"))
                    .font(.title3.bold()).multilineTextAlignment(.center)
            } else if let order = model.order, let page = model.pageURL {
                TrackWebView(url: page)
                    .ignoresSafeArea()
                    .safeAreaInset(edge: .bottom, spacing: 0) { bar(order) }
            } else if model.linked {
                ProgressView().tint(blue)
            } else {
                Text(say("Scan your order's QR code to follow it.",
                         "Siparişinizi takip etmek için QR kodunu okutun.",
                         "امسح رمز QR الخاص بطلبك لتتابعه."))
                    .font(.title3.bold()).multilineTextAlignment(.center)
            }
        }
        .padding(model.order == nil || model.problem != nil ? 24 : 0)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .foregroundStyle(blue)
        .background(burgundy.ignoresSafeArea())
        .animation(.easeInOut, value: model.order?.status)
    }

    /// What only the app can do, under the web page: ring the phone and ask for notifications.
    @ViewBuilder
    private func bar(_ order: Order) -> some View {
        let showsPush = order.status == .pending || order.status == .preparing
        let silence = order.status == .ready && !order.coming && model.ringing
        if showsPush || silence {
            VStack(spacing: 8) {
                if showsPush { actions(order) }
                if silence {
                    Button(say("Silence", "Sessize al", "كتم الرنين")) { model.stopRinging() }
                        .buttonStyle(.borderedProminent).controlSize(.large)
                        .tint(blue).foregroundStyle(burgundy)
                }
            }
            .padding(14)
            .frame(maxWidth: .infinity)
            .background(burgundy.ignoresSafeArea(edges: .bottom))
        }
    }

    /// The paper slip, as on the web page.
    private func slip(_ order: Order) -> some View {
        VStack(spacing: 8) {
            Text(order.storeName).font(.headline)
            Text(verbatim: String(order.orderNumber))
                .font(.system(size: 96, weight: .black))
                .minimumScaleFactor(0.4).lineLimit(1)
            Image(drawing).resizable().scaledToFit().frame(maxHeight: 190)
            Text(title).font(.title2.bold()).multilineTextAlignment(.center)
        }
        .padding(22)
        .frame(maxWidth: .infinity)
        .foregroundStyle(burgundy)
        .background(blue, in: RoundedRectangle(cornerRadius: 24))
    }

    @ViewBuilder
    private func actions(_ order: Order) -> some View {
        if order.status == .pending || order.status == .preparing {
            switch model.push {
            case .on:
                note(say("We'll ring you when it's ready. You can lock your phone.",
                         "Hazır olunca telefonunuz çalacak. Telefonu kilitleyebilirsiniz.",
                         "سنرنّ عليك عندما يجهز. يمكنك قفل هاتفك."), icon: "bell.fill")
            case .off:
                button(say("Ring me when it's ready", "Hazır olunca çal", "رنّ عليّ عندما يجهز"), icon: "bell") {
                    await model.askForPush()
                }
            case .denied:
                note(say("Notifications are off. Allow them in Settings, or keep this open.",
                         "Bildirimler kapalı. Ayarlardan izin verin ya da bu ekranı açık tutun.",
                         "الإشعارات متوقفة. اسمح بها من الإعدادات أو أبقِ هذه الشاشة مفتوحة."), icon: "bell.slash")
            }
        }
        if order.status == .ready {
            if order.coming {
                note(say("The café knows you're on your way.", "Geldiğinizi haber verdik.", "أبلغنا المقهى أنك في الطريق."),
                     icon: "checkmark.circle.fill")
            } else {
                button(say("I'm coming", "Geliyorum", "أنا قادم"), icon: "figure.walk") { await model.imComing() }
                if model.ringing {
                    Button(say("Silence", "Sessize al", "كتم الرنين")) { model.stopRinging() }.tint(blue)
                }
            }
        }
    }

    private func note(_ text: String, icon: String) -> some View {
        Label(text, systemImage: icon).font(.subheadline).multilineTextAlignment(.center)
    }

    private func button(_ text: String, icon: String, action: @escaping () async -> Void) -> some View {
        Button {
            Task { await action() }
        } label: {
            Label(text, systemImage: icon).font(.headline).frame(maxWidth: .infinity)
        }
        .buttonStyle(.borderedProminent).controlSize(.large)
        .tint(blue).foregroundStyle(burgundy)
    }
}
