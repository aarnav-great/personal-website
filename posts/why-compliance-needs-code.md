---
title: Why compliance needs code
date: 2026-12-10
tags: tech, compliance
summary: A due-date calendar is just a function of a company's profile. So let's write the function.
---

Most compliance work is **rules applied to facts**. That is exactly what software is good at.

## A tiny example

```python
def agm_due(fy_end):
    # Section 96: within six months from the close of the financial year
    return fy_end + relativedelta(months=6)
```

Once rules live in code, you get three things for free:

1. Consistency — the same input always gives the same answer
2. Speed — a year's calendar in milliseconds
3. Audit trail — every change is a commit

The professional judgement stays with us. The drudgery doesn't have to.
