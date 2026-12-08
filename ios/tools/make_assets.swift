// Draws the app icon (the same "AL" as web/app/icon.png) and copies the Alo
// drawings into Shared/Assets.xcassets. Run from the repo root:
//   swift ios/tools/make_assets.swift
import AppKit

let catalog = URL(fileURLWithPath: "ios/Shared/Assets.xcassets")
let fm = FileManager.default

func write(_ text: String, _ url: URL) throws {
    try fm.createDirectory(at: url.deletingLastPathComponent(), withIntermediateDirectories: true)
    try text.write(to: url, atomically: true, encoding: .utf8)
}
let info = "\"info\":{\"author\":\"xcode\",\"version\":1}"
try write("{\(info)}", catalog.appendingPathComponent("Contents.json"))

// The icon must be 1024 px with no transparency.
let ctx = CGContext(data: nil, width: 1024, height: 1024, bitsPerComponent: 8, bytesPerRow: 0,
                    space: CGColorSpace(name: CGColorSpace.sRGB)!,
                    bitmapInfo: CGImageAlphaInfo.noneSkipLast.rawValue)!
func colour(_ hex: Int) -> CGColor {
    CGColor(srgbRed: CGFloat(hex >> 16 & 255) / 255, green: CGFloat(hex >> 8 & 255) / 255,
            blue: CGFloat(hex & 255) / 255, alpha: 1)
}
ctx.setFillColor(colour(0x421d2c)); ctx.fill(CGRect(x: 0, y: 0, width: 1024, height: 1024))
ctx.translateBy(x: 0, y: 1024); ctx.scaleBy(x: 2, y: -2) // points below are on the 512 px original
func shape(_ points: [(CGFloat, CGFloat)]) {
    ctx.move(to: CGPoint(x: points[0].0, y: points[0].1))
    for p in points.dropFirst() { ctx.addLine(to: CGPoint(x: p.0, y: p.1)) }
    ctx.closePath()
}
shape([(63, 352), (132, 160), (216, 160), (287, 352), (210, 352), (204, 333), (142, 333), (135, 352)])
shape([(164, 273), (185, 273), (175, 237)])
shape([(298, 160), (370, 160), (370, 281), (449, 281), (449, 352), (298, 352)])
ctx.setFillColor(colour(0xc5e2f0)); ctx.fillPath(using: .evenOdd)

let icon = catalog.appendingPathComponent("AppIcon.appiconset")
try write("{\"images\":[{\"filename\":\"icon.png\",\"idiom\":\"universal\",\"platform\":\"ios\",\"size\":\"1024x1024\"}],\(info)}",
          icon.appendingPathComponent("Contents.json"))
try NSBitmapImageRep(cgImage: ctx.makeImage()!).representation(using: .png, properties: [:])!
    .write(to: icon.appendingPathComponent("icon.png"))

for name in ["alo-wait", "alo-check", "alo-alert", "alo-walk", "alo-collect", "alo-wave"] {
    let set = catalog.appendingPathComponent("\(name).imageset")
    try write("{\"images\":[{\"filename\":\"\(name).png\",\"idiom\":\"universal\"}],\(info)}",
              set.appendingPathComponent("Contents.json"))
    try? fm.removeItem(at: set.appendingPathComponent("\(name).png"))
    try fm.copyItem(at: URL(fileURLWithPath: "web/public/alocup/\(name).png"),
                    to: set.appendingPathComponent("\(name).png"))
}
