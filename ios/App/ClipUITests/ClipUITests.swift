import XCTest

/// Plays the App Clip the way a person does: by touching the screen.
@MainActor final class ClipUITests: XCTestCase {
    let app = XCUIApplication()

    /// demo: JavaScript that jumps ahead, for the parts that take a while to reach by hand
    private func open(_ demo: String? = nil) {
        continueAfterFailure = false
        app.launchEnvironment["CLIP_DEMO"] = demo; app.launchEnvironment["CLIP_SLOW"] = "1"; app.launch()
        XCTAssert(app.staticTexts["tip"].waitForExistence(timeout: 20))
    }
    private func snap(_ name: String) { let a = XCTAttachment(screenshot: app.screenshot()); a.name = name; a.lifetime = .keepAlways; add(a) }
    private func spot(_ id: String) -> XCUICoordinate {
        let b = app.buttons[id]; XCTAssert(b.waitForExistence(timeout: 10), "\(id) is missing")
        return b.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5))
    }
    private func status(_ part: String, _ time: Double = 10) {
        let e = expectation(for: NSPredicate(format: "label CONTAINS %@", part), evaluatedWith: app.descendants(matching: .any)["status"])
        XCTAssertEqual(XCTWaiter().wait(for: [e], timeout: time), .completed, "expected \(part)")
    }
    private func finish(_ title: String) {
        XCTAssert(app.staticTexts[title].waitForExistence(timeout: 20)); sleep(1); snap("finished")
        XCTAssert(app.buttons["Get the full game"].isHittable); XCTAssert(app.buttons["Challenge a friend"].exists)
        app.buttons["Play again"].tap(); XCTAssert(app.staticTexts[title].waitForNonExistence(timeout: 5))
    }

    func testTicketsAndClaw() {
        open(); snap("start")
        for _ in 0..<2 { sleep(2); let up = (0..<2).map { "ticket-\($0)" }.first { app.buttons[$0].exists && app.buttons[$0].label.hasSuffix("ready") }!; spot(up).tap() }
        status("18, to clear", 15); sleep(1); snap("claw")
        spot("drop").press(forDuration: 0.05, thenDragTo: spot("ticket-1")); status("1 drops", 15)
    }
    func testFinishing() {
        open("Clip.start(1, false, 5); Clip.G.cleared = 20; Clip.G.drops = 8; Clip.G.big = 5; Clip.G.end = 'won';")
        finish("Prize won!")
    }
}
