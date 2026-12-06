# 0001: Extension permissions for Pro features

- Status: accepted
- Date: 2026-12-05
- Issue: [#37](https://github.com/designmatty/geoswap/issues/37)

## Context

The extension declares only `storage`. Chrome disables an extension after an
update that adds a permission with an install warning, until the user
approves it, so every Pro feature needs a plan that keeps updates silent.

The web API already accepts extension calls: `apps/web/app/lib/cors.server.ts`
returns `Access-Control-Allow-Origin: *` on bearer-authorized endpoints, so
the popup can call it without `host_permissions`.

Opening a tab with `tabs.create` needs no permission either. Chrome's `tabs`
permission only unlocks privileged fields of `Tab` objects. The 2.0.0
background script relies on this to open the changelog after a major update.

## Decision

Required permissions stay `['storage']`. Pro features use the web API or run
locally; the on-page popover is the only feature that needs more.

| Feature                   | New permission? | How                                                                                                                                     |
| ------------------------- | --------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| Reverse geocoding         | None            | Call `/api/reverse-geocode` from the popup with a bearer token. Never call BigDataCloud directly: that needs host access to its domain. |
| Saved/synced history      | None            | Through the web API. The history endpoints need `withCors` and bearer support, as the bulk and reverse-geocode endpoints have.          |
| Bulk conversion           | None            | Web app only. The extension's Pro screen links to `/bulk` with a plain `target="_blank"` link; no bulk UI in the extension.             |
| Interactive map mode      | None            | MapLibre already runs in the popup.                                                                                                     |
| Alternate map projections | None            | proj4js runs locally, loaded lazily through `@geoswap/core/projections/toProjected`. Watch bundle size.                                 |
| On-page popover           | Yes             | See below.                                                                                                                              |

### On-page popover

Ship it in two parts:

1. **Right-click a selection, then "Convert with GeoSwap"** (the Pro default):
   `contextMenus`, `activeTab` and `scripting`. Chrome's permission list shows
   no warning for any of the three, and its warnings guide says `activeTab`
   "does not display a permission warning". `activeTab` grants access to the
   current tab only when the user picks the menu item. Adding these in an
   update doesn't disable the extension. Check Firefox's install prompt for
   `menus`/`contextMenus` in the same update test before shipping.
2. **Popover on highlight, no click** (opt-in): needs a content script on every
   site, so `<all_urls>`, which warns "Read and change all your data on all
   websites". Make it optional:
   - Declare `<all_urls>` under `optional_host_permissions` in
     `wxt.config.ts`. Optional permissions aren't in the install or update
     prompt.
   - Call `browser.permissions.request({ origins: ['<all_urls>'] })` as the
     **first** call in the click handler that turns the feature on. Browsers
     only allow the request in a user-action handler, and Firefox rejects it
     if anything is awaited first.
   - Request it from a full extension page (options page or a tab), not the
     popup: the prompt can close the popup, especially in Firefox, and the
     code waiting on the result never finishes.
   - After it's granted, register the content script with
     `browser.scripting.registerContentScripts`. A static manifest content
     script would need host access at install.
   - Check with `permissions.contains`, and handle `permissions.onRemoved`:
     the user can take the permission back on the browser's extension page.

## Consequences

- Updates through 2.x add no warning permissions, so no user is disabled by
  an update.
- The popover's right-click path adds `contextMenus`, `activeTab` and
  `scripting` in the release that ships it. Run the update test in Chrome and
  Firefox for that release: load the previous build unpacked, update it, and
  confirm the extension stays enabled with no prompt.
- Any later feature that needs a warning permission must be optional and
  requested at runtime, as above.

## Sources

- [Chrome permissions list](https://developer.chrome.com/docs/extensions/reference/permissions-list)
- [Chrome permission warnings](https://developer.chrome.com/docs/extensions/develop/concepts/permission-warnings)
- [MDN `permissions.request()`](https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/API/permissions/request)
