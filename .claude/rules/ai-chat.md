---
paths:
  - "src/components/AIChatPanel.tsx"
  - "src/components/AIResponse.tsx"
  - "src/components/aiChatResponses.ts"
  - "src/components/SearchPopover.tsx"
---

# AI assistant (BitGo Assist)

Spec: `docs/ai-chat/AI-chat-spec.md` — read before changing layout, streaming, the response model or agentic flows; update it with the change.

- The closed panel must stay `pointer-events: none` or it swallows clicks over the top-right
- Interactive blocks (actions, policyCards, approvalGate, quickReplies) render in Ideal mode only
- `SAMPLE_PROMPTS` is shared by the chat idle state and the search palette
