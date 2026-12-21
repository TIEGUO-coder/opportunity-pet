import AppKit
import ApplicationServices
import CryptoKit

// Navigates visible MAH controls. Requirement mode fills a draft only; never presses Submit.
func finish(_ reason: String, _ id: String = "") -> Never {
    let result: [String: Any] = ["reason": reason, "taskOpened": !id.isEmpty, "verifiedTaskId": id]
    print(String(data: try! JSONSerialization.data(withJSONObject: result), encoding: .utf8)!)
    exit(0)
}
func attribute(_ element: AXUIElement, _ name: String) -> CFTypeRef? {
    var value: CFTypeRef?
    AXUIElementCopyAttributeValue(element, name as CFString, &value)
    return value
}
func text(_ element: AXUIElement, _ name: String) -> String {
    attribute(element, name) as? String ?? ""
}
func children(_ element: AXUIElement) -> [AXUIElement] {
    attribute(element, kAXChildrenAttribute) as? [AXUIElement] ?? []
}
func find(_ root: AXUIElement, _ predicate: (AXUIElement) -> Bool) -> AXUIElement? {
    var queue = [root], index = 0
    while index < queue.count && index < 20000 {
        let item = queue[index]; index += 1
        if predicate(item) { return item }
        queue.append(contentsOf: children(item))
    }
    return nil
}
func label(_ element: AXUIElement) -> String {
    let title = text(element, kAXTitleAttribute)
    if !title.isEmpty { return title }
    let description = text(element, kAXDescriptionAttribute)
    return description.isEmpty ? text(element, kAXHelpAttribute) : description
}
func press(_ element: AXUIElement) -> Bool {
    AXUIElementPerformAction(element, kAXPressAction as CFString) == .success
}
func selected(_ element: AXUIElement) -> Bool {
    (attribute(element, kAXValueAttribute) as? NSNumber)?.intValue == 1
}
let navigationDeadline = Date().addingTimeInterval(85)
func waitUntil(_ seconds: Double, _ condition: () -> Bool) -> Bool {
    let end = min(Date().addingTimeInterval(seconds), navigationDeadline)
    repeat {
        if condition() { return true }
        Thread.sleep(forTimeInterval: 0.1)
    } while Date() < end
    return false
}
func waitUntil(_ condition: () -> Bool) -> Bool { waitUntil(4, condition) }
let args = Array(CommandLine.arguments.dropFirst())
let requirementMode = args.count == 4 && args[2] == "--requirement-draft"
guard args.count == 4, (requirementMode || UUID(uuidString: args[2]) != nil), args[1].hasPrefix("/"), !args[3].isEmpty else {
    finish("invalid_target")
}
// Permission is granted through the explicit settings action. A retry must
// never reopen the system authorization dialog or steal focus repeatedly.
guard AXIsProcessTrusted() else { finish("accessibility_required") }
let appPath = URL(fileURLWithPath: args[0]).standardizedFileURL
guard let application = NSWorkspace.shared.runningApplications.first(where: {
    $0.bundleIdentifier == "bot.mah.desktop" && $0.bundleURL?.standardizedFileURL == appPath
}) else { finish("mah_not_running") }
application.activate(options: [])
let root = AXUIElementCreateApplication(application.processIdentifier)
AXUIElementSetMessagingTimeout(root, 1)
let projectRoot = args[1], taskId = args[2].lowercased(), title = args[3]
guard waitUntil({ find(root, { label($0) == "Open Projects" }) != nil }),
      let projects = find(root, { label($0) == "Open Projects" }) else { finish("project_tabs_unavailable") }
guard let project = find(projects, { item in
    [kAXTitleAttribute, kAXDescriptionAttribute, kAXHelpAttribute].contains { key in
        let value = text(item, key)
        return value == projectRoot || value.hasPrefix(projectRoot + " ") || value.hasPrefix(projectRoot + "\n")
    }
}) else {
    finish("project_not_open")
}
let projectRole = text(project, kAXRoleAttribute)
guard let tab = projectRole == kAXRadioButtonRole || projectRole == "AXTab" ? project : children(project).first else { finish("project_tab_unavailable") }
guard selected(tab) || press(tab) else { finish("navigation_unavailable") }
if requirementMode {
    func finishDraft(_ reason: String, _ digest: String = "") -> Never {
        let result: [String: Any] = ["reason": reason, "requirementPrepared": !digest.isEmpty,
            "verifiedDraftSHA256": digest, "submitted": false]
        print(String(data: try! JSONSerialization.data(withJSONObject: result), encoding: .utf8)!)
        exit(0)
    }
    guard args[3].hasPrefix("/"), let draft = try? String(contentsOfFile: args[3], encoding: .utf8),
          !draft.isEmpty, draft.utf8.count <= 32768 else { finishDraft("invalid_draft") }
    guard let evolution = find(root, { label($0).hasPrefix("Evolution") && text($0, kAXRoleAttribute) == kAXRadioButtonRole }),
          selected(evolution) || press(evolution) else { finishDraft("navigation_unavailable") }
    func form() -> AXUIElement? {
        find(root, { label($0) == "Propose a New Requirement" && text($0, kAXRoleAttribute) == kAXGroupRole })
    }
    func field() -> AXUIElement? {
        guard let container = form() else { return nil }
        return find(container, { text($0, kAXRoleAttribute) == kAXTextAreaRole && label($0) == "Describe your need" })
    }
    if !waitUntil(3, { field() != nil }) {
        guard let home = find(root, { label($0) == "Home" && text($0, kAXRoleAttribute) == kAXRadioButtonRole }),
              selected(home) || press(home),
              waitUntil({ find(root, { text($0, kAXRoleAttribute) == kAXButtonRole && label($0).hasPrefix("Propose a New Requirement") }) != nil }),
              let start = find(root, { text($0, kAXRoleAttribute) == kAXButtonRole && label($0).hasPrefix("Propose a New Requirement") }),
              press(start), waitUntil(15, { field() != nil }) else { finishDraft("requirement_form_unavailable") }
    }
    guard selected(tab), let input = field() else { finishDraft("requirement_form_unavailable") }
    let existing = text(input, kAXValueAttribute)
    // A retry may focus the same draft; never replace something the user has edited.
    guard existing.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty || existing == draft else { finishDraft("draft_has_text") }
    guard AXUIElementSetAttributeValue(input, kAXFocusedAttribute as CFString, kCFBooleanTrue) == .success else { finishDraft("draft_not_editable") }
    if existing != draft {
        guard AXUIElementSetAttributeValue(input, kAXValueAttribute as CFString, draft as CFString) == .success else { finishDraft("draft_not_editable") }
    }
    guard waitUntil({
        guard selected(tab), let input = field(), text(input, kAXValueAttribute) == draft,
              let container = form(), let submit = find(container, { text($0, kAXRoleAttribute) == kAXButtonRole && label($0) == "Submit Proposal" }) else { return false }
        return (attribute(submit, kAXEnabledAttribute) as? NSNumber)?.boolValue == true
    }) else { finishDraft("draft_not_ready") }
    let digest = SHA256.hash(data: Data(draft.utf8)).map { String(format: "%02x", $0) }.joined()
    finishDraft("draft_ready", digest)
}
guard waitUntil({ find(root, { label($0).hasPrefix("Workbench") && text($0, kAXRoleAttribute) == kAXRadioButtonRole }) != nil }),
      let workbench = find(root, { label($0).hasPrefix("Workbench") && text($0, kAXRoleAttribute) == kAXRadioButtonRole }), selected(workbench) || press(workbench) else {
    finish("navigation_unavailable")
}
func verified() -> Bool {
    // Require both selected project and exact ID, never infer success from a title.
    return selected(tab) && find(root, { text($0, kAXDescriptionAttribute).lowercased() == "current task id " + taskId }) != nil
}
if verified() { finish("opened", taskId) }
// ponytail: visible task lists only; a future public MAH task URL replaces this adapter.
func selectTask() -> Bool {
    guard let list = find(root, { text($0, kAXRoleAttribute) == kAXListRole }) else { return false }
    for row in children(list) where label(row) == title {
        // MAH exposes the clickable title/summary container inside each task row.
        for target in [row] + children(row).filter({ label($0).hasPrefix(title) }) {
            if press(target) && waitUntil({ verified() }) { return true }
        }
    }
    return false
}
// Project selection and filters render before the task query finishes. Keep one
// navigation pending through that transition, including a previous Archive view.
var refreshAttempts = 0
var lastRefresh = Date.distantPast
if waitUntil(65, {
    if let archive = find(root, { label($0) == "Archive" && text($0, kAXRoleAttribute) == kAXGroupRole }),
       let back = find(archive, { label($0) == "Back" && text($0, kAXRoleAttribute) == kAXButtonRole }) { _ = press(back) }
    if let all = find(root, { label($0).hasPrefix("All (") }), !selected(all) { _ = press(all) }
    // MAH may expose a recoverable read failure after switching project. Use its
    // own Refresh Tasks action rather than asking the owner to find/retry it.
    if refreshAttempts < 2, Date().timeIntervalSince(lastRefresh) > 15,
       let refresh = find(root, { label($0) == "Refresh Tasks" && text($0, kAXRoleAttribute) == kAXButtonRole }), press(refresh) {
        refreshAttempts += 1
        lastRefresh = Date()
    }
    return selectTask()
}) { finish("opened", taskId) }
if let archived = find(root, { text($0, kAXRoleAttribute) == kAXButtonRole && label($0) == "Archived" }), press(archived) {
    if waitUntil(15, { selectTask() }) { finish("opened", taskId) }
}
finish("task_not_reached")
