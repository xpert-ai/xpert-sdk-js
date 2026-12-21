---
'@xpert-ai/xpert-sdk': minor
---

Preview assistant assignments and pipeline settings for new or existing projects. Create a project with its initial pipeline, apply a confirmed setup to an existing project, or read a saved configuration.

The projects client now requires the Xpert `/api/ai/projects` routes. It sends setup creation and confirmation requests once, even when the client enables retries.
