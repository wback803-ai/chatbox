# FUTELVO MCP — Implementation Plan

This document defines the free-first MCP integration plan for the FUTELVO Chatbox fork.

## Goal

Give Chatbox Work Mode a controlled way to work with FUTELVO project data without putting secrets, API keys, OAuth tokens, or publishing permissions into the repository.

## Architecture

```
Chatbox Work Mode
    |
    | MCP
    v
FUTELVO MCP server
    |
    +--> Read-only FUTELVO project data
    +--> FUTELVO GitHub repository
    +--> Approved local project files
```

The first implementation should be read-only. Write/publish actions remain explicit and reviewable.

## Initial tool surface

### 1. futelvo_get_brand
Returns the current immutable brand rules:
- FUTELVO
- @FUTELVO
- Where Football Lives.
- Football • Gaming • Highlights • Shorts
- Black / White / Electric Green / Gold

### 2. futelvo_list_content
Lists approved content records and their status.

### 3. futelvo_get_content
Returns one content record including confirmed match details and packaging fields.

### 4. futelvo_get_rules
Returns current title, description, hashtag, tag, and thumbnail rules.

### 5. futelvo_search_content
Searches approved FUTELVO records by team, competition, format, or keyword.

## Safety rules

- Never return secrets or credentials.
- Never invent scores, players, dates, venues, or results.
- Never publish to YouTube automatically.
- Never delete or overwrite FUTELVO records without explicit approval.
- Prefer read-only operations for the first MCP version.
- Keep every repository change small and reviewable.

## Free-first policy

Do not require a paid Chatbox MCP server for the FUTELVO integration.

Chatbox supports custom MCP servers through Remote HTTP/SSE or Local stdio. The local stdio route is the preferred first implementation for the desktop fork because it avoids hosting costs.

Built-in cloud MCP servers such as Context7, Fetch, and Sequential Thinking are optional and should not be treated as required dependencies.

## Implementation order

1. Keep this plan in the repository.
2. Create a small local MCP server package.
3. Implement the five read-only tools above.
4. Add FUTELVO repository/file adapters.
5. Add local stdio configuration instructions for Chatbox.
6. Test the MCP server independently.
7. Connect it to Chatbox Work Mode.
8. Verify that the tools expose only approved FUTELVO data.
9. Add write tools only if a real need appears.

## Current status

- Chatbox Work Mode: supported upstream.
- Custom MCP: supported upstream.
- FUTELVO integration documentation: present.
- Read-only MCP implementation: planned.
- Paid services: not required for the first implementation.

## Source of truth

The FUTELVO YouTube repository remains the source of truth for channel content and confirmed metadata. This Chatbox fork is the AI workspace and integration layer.
