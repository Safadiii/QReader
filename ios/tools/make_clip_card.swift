// Draws the App Clip card images for App Store Connect (no transparency, no text):
//   app-clip-card.png          1800 x 1200  default experience
//   app-clip-card-advanced.png 3000 x 2000  advanced experience (QR codes, links)
// Run from the repo root: swift ios/tools/make_clip_card.swift
import AppKit

let src = NSImage(contentsOfFile: "ios/Shared/Assets.xcassets/alo-wave.imageset/alo-wave.png")!
let cg = src.cgImage(forProposedRect: nil, context: nil, hints: nil)!

func render(width w: Int, height h: Int, to path: String) throws {
    let k = CGFloat(w) / 1800
    let ctx = CGContext(data: nil, width: w, height: h, bitsPerComponent: 8, bytesPerRow: 0,
                        space: CGColorSpace(name: CGColorSpace.sRGB)!,
                        bitmapInfo: CGImageAlphaInfo.noneSkipLast.rawValue)!
    ctx.setFillColor(CGColor(srgbRed: 0xc5 / 255, green: 0xe2 / 255, blue: 0xf0 / 255, alpha: 1))
    ctx.fill(CGRect(x: 0, y: 0, width: w, height: h))
    let dw = 420 * 3.1 * k, dh = 368 * 3.1 * k   // 420 x 368 drawing
    ctx.interpolationQuality = .high
    ctx.draw(cg, in: CGRect(x: CGFloat(w) / 2 - 0.40 * dw, y: 0, width: dw, height: dh))
    try NSBitmapImageRep(cgImage: ctx.makeImage()!).representation(using: .png, properties: [:])!
        .write(to: URL(fileURLWithPath: path))
}
try render(width: 1800, height: 1200, to: "ios/store/app-clip-card.png")
try render(width: 3000, height: 2000, to: "ios/store/app-clip-card-advanced.png")
