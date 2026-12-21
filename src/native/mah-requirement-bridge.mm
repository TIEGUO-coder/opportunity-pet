#import <Cocoa/Cocoa.h>
#import <ApplicationServices/ApplicationServices.h>
#import <CommonCrypto/CommonDigest.h>
#include <node_api.h>
#include <string>
#include <chrono>
#include <thread>
#include <functional>

static id attribute(AXUIElementRef element, CFStringRef name) {
  CFTypeRef value = nullptr;
  if (AXUIElementCopyAttributeValue(element, name, &value) != kAXErrorSuccess) return nil;
  return CFBridgingRelease(value);
}
static NSString *stringAttribute(AXUIElementRef element, CFStringRef name) {
  id value = attribute(element, name);
  return [value isKindOfClass:NSString.class] ? value : @"";
}
static NSString *label(AXUIElementRef element) {
  for (id name in @[(__bridge id)kAXTitleAttribute, (__bridge id)kAXDescriptionAttribute, (__bridge id)kAXHelpAttribute]) {
    NSString *value = stringAttribute(element, (__bridge CFStringRef)name);
    if (value.length) return value;
  }
  return @"";
}
static id find(AXUIElementRef root, const std::function<bool(AXUIElementRef)> &predicate) {
  NSMutableArray *queue = [NSMutableArray arrayWithObject:(__bridge id)root];
  for (NSUInteger i = 0; i < queue.count && i < 20000; ++i) {
    AXUIElementRef item = (__bridge AXUIElementRef)queue[i];
    if (predicate(item)) return queue[i];
    id children = attribute(item, kAXChildrenAttribute);
    if ([children isKindOfClass:NSArray.class]) [queue addObjectsFromArray:children];
  }
  return nil;
}
static bool role(AXUIElementRef item, CFStringRef wanted) { return [stringAttribute(item, kAXRoleAttribute) isEqualToString:(__bridge NSString *)wanted]; }
static bool selected(AXUIElementRef item) { return [attribute(item, kAXValueAttribute) respondsToSelector:@selector(boolValue)] && [attribute(item, kAXValueAttribute) boolValue]; }
static bool press(AXUIElementRef item) { return AXUIElementPerformAction(item, kAXPressAction) == kAXErrorSuccess; }
struct Request {
  napi_deferred deferred; napi_async_work work;
  std::string applicationPath, projectRoot, draft, reason = "navigation_unavailable", digest;
};
static bool waitFor(double seconds, const std::function<bool()> &predicate) {
  auto end = std::chrono::steady_clock::now() + std::chrono::milliseconds((int)(seconds * 1000));
  do { if (predicate()) return true; std::this_thread::sleep_for(std::chrono::milliseconds(120)); } while (std::chrono::steady_clock::now() < end);
  return false;
}
static void navigate(Request *request) {
  // Runs inside the authorized Electron main process, never a separately authorized helper.
  if (!AXIsProcessTrusted()) { request->reason = "accessibility_required"; return; }
  NSString *path = @(request->applicationPath.c_str()), *project = @(request->projectRoot.c_str()), *draft = @(request->draft.c_str());
  NSRunningApplication *application = nil;
  for (NSRunningApplication *candidate in NSWorkspace.sharedWorkspace.runningApplications) {
    if ([candidate.bundleIdentifier isEqualToString:@"bot.mah.desktop"] && [candidate.bundleURL.path.stringByStandardizingPath isEqualToString:path.stringByStandardizingPath]) { application = candidate; break; }
  }
  if (!application) { request->reason = "mah_not_running"; return; }
  dispatch_sync(dispatch_get_main_queue(), ^{ [application activateWithOptions:0]; });
  AXUIElementRef root = AXUIElementCreateApplication(application.processIdentifier);
  AXUIElementSetMessagingTimeout(root, 0.7);
  @try {
    id projects = find(root, [](AXUIElementRef item) { return [label(item) isEqualToString:@"Open Projects"]; });
    id projectNode = projects ? find((__bridge AXUIElementRef)projects, [&](AXUIElementRef item) {
      for (id name in @[(__bridge id)kAXTitleAttribute, (__bridge id)kAXDescriptionAttribute, (__bridge id)kAXHelpAttribute]) {
        NSString *value = stringAttribute(item, (__bridge CFStringRef)name);
        if ([value isEqualToString:project] || [value hasPrefix:[project stringByAppendingString:@" "]] || [value hasPrefix:[project stringByAppendingString:@"\n"]]) return true;
      } return false;
    }) : nil;
    if (!projectNode) { request->reason = "project_not_open"; CFRelease(root); return; }
    AXUIElementRef projectElement = (__bridge AXUIElementRef)projectNode;
    id tabNode = (role(projectElement, kAXRadioButtonRole) || role(projectElement, CFSTR("AXTab"))) ? projectNode : [attribute(projectElement, kAXChildrenAttribute) firstObject];
    AXUIElementRef tab = (__bridge AXUIElementRef)tabNode;
    if (!tab || (!selected(tab) && !press(tab))) { CFRelease(root); return; }
    id evolution = find(root, [](AXUIElementRef item) { return role(item, kAXRadioButtonRole) && [label(item) hasPrefix:@"Evolution"]; });
    if (!evolution || (!selected((__bridge AXUIElementRef)evolution) && !press((__bridge AXUIElementRef)evolution))) { CFRelease(root); return; }
    auto form = [&]() -> id { return find(root, [](AXUIElementRef item) { return role(item, kAXGroupRole) && [label(item) isEqualToString:@"Propose a New Requirement"]; }); };
    auto field = [&]() -> id { id container = form(); return container ? find((__bridge AXUIElementRef)container, [](AXUIElementRef item) { return role(item, kAXTextAreaRole) && [label(item) isEqualToString:@"Describe your need"]; }) : nil; };
    if (!waitFor(2, [&] { return field() != nil; })) {
      id home = find(root, [](AXUIElementRef item) { return role(item, kAXRadioButtonRole) && [label(item) isEqualToString:@"Home"]; });
      if (!home || (!selected((__bridge AXUIElementRef)home) && !press((__bridge AXUIElementRef)home))) { CFRelease(root); return; }
      id start = nil;
      if (!waitFor(6, [&] { start = find(root, [](AXUIElementRef item) { return role(item, kAXButtonRole) && [label(item) hasPrefix:@"Propose a New Requirement"]; }); return start != nil; }) || !press((__bridge AXUIElementRef)start) || !waitFor(10, [&] { return field() != nil; })) { request->reason = "requirement_form_unavailable"; CFRelease(root); return; }
    }
    id input = field(); AXUIElementRef inputElement = (__bridge AXUIElementRef)input;
    if (!selected(tab) || !input) { request->reason = "requirement_form_unavailable"; CFRelease(root); return; }
    NSString *existing = stringAttribute(inputElement, kAXValueAttribute);
    if ([existing stringByTrimmingCharactersInSet:NSCharacterSet.whitespaceAndNewlineCharacterSet].length && ![existing isEqualToString:draft]) { request->reason = "draft_has_text"; CFRelease(root); return; }
    if (AXUIElementSetAttributeValue(inputElement, kAXFocusedAttribute, kCFBooleanTrue) != kAXErrorSuccess) { request->reason = "draft_not_editable"; CFRelease(root); return; }
    if (![existing isEqualToString:draft] && AXUIElementSetAttributeValue(inputElement, kAXValueAttribute, (__bridge CFStringRef)draft) != kAXErrorSuccess) { request->reason = "draft_not_editable"; CFRelease(root); return; }
    auto ready = [&]() -> bool {
      id current = field(), container = form();
      if (!selected(tab) || !current || ![stringAttribute((__bridge AXUIElementRef)current, kAXValueAttribute) isEqualToString:draft]) return false;
      id submit = container ? find((__bridge AXUIElementRef)container, [](AXUIElementRef item) { return role(item, kAXButtonRole) && [label(item) isEqualToString:@"Submit Proposal"]; }) : nil;
      return submit && [attribute((__bridge AXUIElementRef)submit, kAXEnabledAttribute) boolValue];
    };
    if (!waitFor(4, ready)) { request->reason = "draft_not_ready"; CFRelease(root); return; }
    // Read back again after React has had time to render, without touching Submit.
    std::this_thread::sleep_for(std::chrono::milliseconds(700));
    if (!ready()) { request->reason = "draft_not_ready"; CFRelease(root); return; }
    unsigned char bytes[CC_SHA256_DIGEST_LENGTH]; CC_SHA256(request->draft.data(), (CC_LONG)request->draft.size(), bytes);
    char hex[65]; for (int i = 0; i < 32; ++i) snprintf(hex + i * 2, 3, "%02x", bytes[i]); request->digest = hex; request->reason = "draft_ready";
  } @catch (NSException *exception) { request->reason = "navigation_unavailable"; }
  CFRelease(root);
}
static std::string argument(napi_env env, napi_value value) { size_t length; if (napi_get_value_string_utf8(env, value, nullptr, 0, &length) != napi_ok) return ""; std::string result(length + 1, '\0'); napi_get_value_string_utf8(env, value, result.data(), result.size(), &length); result.resize(length); return result; }
static napi_value prepare(napi_env env, napi_callback_info info) {
  size_t count = 3; napi_value args[3]; napi_get_cb_info(env, info, &count, args, nullptr, nullptr);
  if (count != 3) { napi_throw_type_error(env, nullptr, "Expected application path, project root and draft"); return nullptr; }
  Request *request = new Request; request->applicationPath = argument(env,args[0]); request->projectRoot = argument(env,args[1]); request->draft = argument(env,args[2]);
  if (request->applicationPath.empty() || request->applicationPath[0] != '/' || request->projectRoot.empty() || request->projectRoot[0] != '/' || request->draft.empty() || request->draft.size() > 32768) { delete request; napi_throw_type_error(env,nullptr,"Invalid requirement target"); return nullptr; }
  napi_value promise, name; napi_create_promise(env,&request->deferred,&promise); napi_create_string_utf8(env,"MAHRequirementPrefill",NAPI_AUTO_LENGTH,&name);
  napi_create_async_work(env,nullptr,name,[](napi_env,void *data) { @autoreleasepool { navigate((Request *)data); } },[](napi_env env,napi_status,void *data) {
    Request *request=(Request *)data; napi_value result,value; napi_create_object(env,&result);
    napi_create_string_utf8(env,request->reason.c_str(),NAPI_AUTO_LENGTH,&value); napi_set_named_property(env,result,"reason",value);
    napi_create_string_utf8(env,request->digest.c_str(),NAPI_AUTO_LENGTH,&value); napi_set_named_property(env,result,"verifiedDraftSHA256",value);
    napi_get_boolean(env,!request->digest.empty(),&value); napi_set_named_property(env,result,"requirementPrepared",value);
    napi_get_boolean(env,false,&value); napi_set_named_property(env,result,"submitted",value);
    napi_resolve_deferred(env,request->deferred,result); napi_delete_async_work(env,request->work); delete request;
  },request,&request->work); napi_queue_async_work(env,request->work); return promise;
}
NAPI_MODULE_INIT() { napi_value function; napi_create_function(env,"prepare",NAPI_AUTO_LENGTH,prepare,nullptr,&function); napi_set_named_property(env,exports,"prepare",function); return exports; }
