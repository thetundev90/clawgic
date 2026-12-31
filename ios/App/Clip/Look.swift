import SwiftUI

/// What makes this clip look like Clawgic: its colours, its fonts and the game files it runs
enum Look {
    static let scripts = ["engine", "puzzles", "plush", "sound"]
    static let edge: CGFloat = 12, tipHeight: CGFloat = 46       // the space beside the drawing, and above it for the tip
    static let page = Color(hex: 0xff86ab), onPage = Color(hex: 0x2b1742), shade = Color(hex: 0x2b1742).opacity(0.55)
    static let card = Color(hex: 0xfff7f1), ink = Color(hex: 0x2b1742), star = Color(hex: 0xffd23c)
    static let main = (back: Color(hex: 0xffd23c), text: Color(hex: 0x2b1742)), second = (back: Color(hex: 0xffc4d6), text: Color(hex: 0x2b1742))
    static func title(_ size: CGFloat) -> Font { .custom("ClipFont-400", size: size, relativeTo: .title) }
    static func button(_ size: CGFloat) -> Font { .custom("ClipFont-800", size: size, relativeTo: .body) }
    static func text(_ size: CGFloat) -> Font { .custom("ClipFont-500", size: size, relativeTo: .body) }
}
