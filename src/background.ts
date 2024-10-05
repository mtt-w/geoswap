export {}

console.log(
  'Live now; make now always the most precious time. Now will never come again.'
)

const rules = {
  removeRuleIds: [1],
  addRules: [
    {
      id: 1,
      priority: 1,
      action: {
        type: chrome.declarativeNetRequest.RuleActionType.MODIFY_HEADERS,
        requestHeaders: [
          {
            header: 'Origin',
            operation: chrome.declarativeNetRequest.HeaderOperation.SET,
            value: 'your-own-user-agent'
          }
        ]
      },
      condition: {
        resourceTypes: [chrome.declarativeNetRequest.ResourceType.MAIN_FRAME],
        urlFilter: '*'
      }
    }
  ]
}

chrome.declarativeNetRequest.updateDynamicRules(rules)
