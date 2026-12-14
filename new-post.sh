#!/usr/bin/env bash
# Usage: ./new-post.sh "My post title"
# Creates posts/<slug>.md with front matter and registers it in posts/index.json.
set -euo pipefail
title="${1:?Give a title, e.g. ./new-post.sh \"My post title\"}"
slug=$(echo "$title" | tr '[:upper:]' '[:lower:]' | sed -E 's/[^a-z0-9]+/-/g; s/^-|-$//g')
file="posts/$slug.md"
[ -e "$file" ] && { echo "$file already exists"; exit 1; }
cat > "$file" <<MD
---
title: $title
date: $(date +%F)
tags: 
summary: 
---

Write your post here in Markdown.
MD
python3 - "$slug" <<'PY'
import json, sys
p = "posts/index.json"
idx = json.load(open(p))
idx.insert(0, sys.argv[1])
json.dump(idx, open(p, "w"), indent=2)
PY
echo "Created $file — edit it, then commit and push."
