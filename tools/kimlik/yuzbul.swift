import Foundation
import Vision
import AppKit
// kullanım: yuzbul <girdi klasörü> <çıktı klasörü> <referans.jpg>
let a = CommandLine.arguments
let inDir = URL(fileURLWithPath: a[1]), outDir = URL(fileURLWithPath: a[2]), refURL = URL(fileURLWithPath: a[3])
try? FileManager.default.createDirectory(at: outDir, withIntermediateDirectories: true)
func cg(_ u: URL) -> CGImage? { guard let i = NSImage(contentsOf: u) else { return nil }; var r = CGRect(origin: .zero, size: i.size); return i.cgImage(forProposedRect: &r, context: nil, hints: nil) }
func faces(_ img: CGImage) -> [VNFaceObservation] { let r = VNDetectFaceRectanglesRequest(); try? VNImageRequestHandler(cgImage: img).perform([r]); return r.results ?? [] }
func fp(_ img: CGImage) -> VNFeaturePrintObservation? { let r = VNGenerateImageFeaturePrintRequest(); try? VNImageRequestHandler(cgImage: img).perform([r]); return r.results?.first }
func crop(_ img: CGImage, _ f: VNFaceObservation, pad: CGFloat) -> CGImage? {
  let W = CGFloat(img.width), H = CGFloat(img.height); let b = f.boundingBox
  var w = b.width*W, h = b.height*H; var x = b.minX*W, y = (1-b.maxY)*H
  let s = max(w,h)*(1+pad*2); x = x + w/2 - s/2; y = y + h/2 - s/2*0.9; w = s; h = s
  let r = CGRect(x: max(0,x), y: max(0,y), width: min(s, W-max(0,x)), height: min(s, H-max(0,y)))
  return img.cropping(to: r) }
func save(_ img: CGImage, _ u: URL) { let rep = NSBitmapImageRep(cgImage: img); try? rep.representation(using: .jpeg, properties: [.compressionFactor: 0.93])?.write(to: u) }
guard let ref = cg(refURL), let rf = faces(ref).max(by: {$0.boundingBox.width < $1.boundingBox.width}), let rc = crop(ref, rf, pad: 0.15), let rp = fp(rc) else { print("referans yüz yok"); exit(1) }
var lines: [String] = []
let files = try FileManager.default.contentsOfDirectory(at: inDir, includingPropertiesForKeys: nil).filter{ ["jpg","jpeg","png"].contains($0.pathExtension.lowercased()) }.sorted{ $0.lastPathComponent < $1.lastPathComponent }
for f in files {
  guard let img = cg(f) else { continue }
  for (i, fo) in faces(img).enumerated() {
    let px = Int(fo.boundingBox.width * CGFloat(img.width))
    guard px >= 60, let c = crop(img, fo, pad: 0.15), let p = fp(c) else { continue }
    var d: Float = 0; try? p.computeDistance(&d, to: rp)
    let name = f.deletingPathExtension().lastPathComponent + "_y\(i).jpg"
    if let big = crop(img, fo, pad: 0.6) { save(big, outDir.appendingPathComponent(name)) }
    lines.append(String(format: "%.3f\t%d\t%@", d, px, name))
  }
}
lines.sort(); try lines.joined(separator: "\n").write(to: outDir.appendingPathComponent("uzaklik.tsv"), atomically: true, encoding: .utf8)
print("yüz:", lines.count)
