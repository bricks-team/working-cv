# Issue delivery

Use the [delivery board](https://github.com/orgs/bricks-team/projects/1) to select and track repository work.
Search existing issues and pull requests before you create another item.
Each implementation needs an issue with an outcome, scope, acceptance criteria, owner, and priority.

## Track work

Use Todo → In Progress → In Review → Done.
Keep one implementation issue In Progress. Related issues can share a pull request when their changes form one contract.
Move an item to In Review when its pull request is ready and its local evidence is recorded.
Move an item to Done after merge and required checks pass.
If work is blocked, record the blocker and the condition that permits work to resume.

Use P0 for an urgent production failure, P1 for a user defect, P2 for a planned improvement, and P3 for optional work.
Keep dependencies and unverified acceptance on the issue. Do not copy task status into product docs or specs.

## Deliver work

Stage only changed files. Include generated output only when its source contract changed.
Use an English Conventional Commit title and description for the pull request.
Link its issue and state the problem, resulting behavior, verification, and remaining gaps.
Use the [writing policy](technical-writing.md) and [quality contract](QUALITY.md).

Reply to a review finding before you resolve its thread.
Merge only after all required checks pass. Record delivered scope and residual gaps on the issue.
Keep incomplete scope open. Do not mark unrun acceptance as verified.
