// 実行: swift scripts/prepare-mascot.swift（プロジェクトのルートから）
// 元画像を変更せず、共通倍率・足元位置の透過PNGをprepared/へ出力する。
import AppKit

let source = URL(fileURLWithPath: "src/assets/mascot", isDirectory: true)
let destination = source.appendingPathComponent("prepared", isDirectory: true)
let names = ["cat-idle", "cat-shuffling", "cat-thinking", "cat-happy"]
let frameSize = 256
let footX = 104.0
let footY = 240.0

struct Pose {
    let name: String
    let image: CGImage
    let bounds: CGRect
    let anchorX: Double
}

let poses: [Pose] = try names.map { name in
    let data = try Data(contentsOf: source.appendingPathComponent(name + ".png"))
    guard let bitmap = NSBitmapImageRep(data: data), let image = bitmap.cgImage else {
        fatalError("画像を読み込めません: \(name)")
    }
    let width = image.width
    let height = image.height
    var pixels = [UInt8](repeating: 0, count: width * height * 4)
    let bounds: CGRect = pixels.withUnsafeMutableBytes { buffer in
        let context = CGContext(data: buffer.baseAddress, width: width, height: height,
            bitsPerComponent: 8, bytesPerRow: width * 4,
            space: CGColorSpaceCreateDeviceRGB(),
            bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
        context.draw(image, in: CGRect(x: 0, y: 0, width: width, height: height))
        var left = width, top = height, right = 0, bottom = 0
        for y in 0..<height {
            for x in 0..<width where buffer[(y * width + x) * 4 + 3] >= 128 {
                left = min(left, x); top = min(top, y)
                right = max(right, x); bottom = max(bottom, y)
            }
        }
        return CGRect(x: left, y: top, width: right - left + 1, height: bottom - top + 1)
    }
    // 足先の最下部だけを使い、右へ伸びるしっぽで中心がずれないようにする。
    let bandTop = Int(bounds.maxY) - max(1, Int(bounds.height * 0.015))
    var left = width, right = 0
    for y in bandTop..<Int(bounds.maxY) {
        for x in 0..<width where pixels[(y * width + x) * 4 + 3] >= 128 {
            left = min(left, x); right = max(right, x)
        }
    }
    let anchorX = Double(left + right + 1) / 2
    print("\(name): bounds=\(bounds), 足元X=\(anchorX)")
    return Pose(name: name, image: image, bounds: bounds, anchorX: anchorX)
}

// 4枚で共通倍率を使い、縦192px以内・左右16px以上の余白を確保する。
let scale = poses.reduce(Double.infinity) { value, pose in
    min(value, 192 / pose.bounds.height,
        (footX - 16) / (pose.anchorX - pose.bounds.minX),
        (Double(frameSize) - 16 - footX) / (pose.bounds.maxX - pose.anchorX))
}
try FileManager.default.createDirectory(at: destination, withIntermediateDirectories: true)
for pose in poses {
    let context = CGContext(data: nil, width: frameSize, height: frameSize,
        bitsPerComponent: 8, bytesPerRow: frameSize * 4,
        space: CGColorSpaceCreateDeviceRGB(),
        bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
    context.interpolationQuality = .high
    // CGContextの描画座標は下から上。画像の上から測った足元を共通位置へ合わせる。
    let x = footX - pose.anchorX * scale
    let y = Double(frameSize) - footY - (Double(pose.image.height) - pose.bounds.maxY) * scale
    context.draw(pose.image, in: CGRect(x: x, y: y,
        width: Double(pose.image.width) * scale, height: Double(pose.image.height) * scale))
    let output = NSBitmapImageRep(cgImage: context.makeImage()!)
    try output.representation(using: .png, properties: [:])!.write(
        to: destination.appendingPathComponent(pose.name + ".png"))
}
print("4枚を256×256px・足元(104, 240)・共通倍率\(scale)で出力しました。")
