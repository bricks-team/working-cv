# Issue delivery

Use the [delivery board](https://github.com/orgs/bricks-team/projects/1) to select and track repository work.
Search existing issues and pull requests before you create another item.
For each change, open or reuse an issue. Record the outcome, scope, acceptance criteria, owner, and priority.

## Track work

Start in **Todo**. Move to **In Progress** when work starts. Use **In Review** and **Done** as follows:
Keep one implementation issue In Progress. Related issues can share a pull request when their changes form one contract.
When the pull request is ready and you have recorded local evidence, move the issue to **In Review**.
After merge and successful required checks, move the issue to **Done**.
If work is blocked, record the blocker and the condition that permits work to resume.

| Priority                                                                                                      | Use for                   |
| ------------------------------------------------------------------------------------------------------------- | ------------------------- |
| P0                                                                                                            | Urgent production failure |
| P1                                                                                                            | User defect               |
| P2                                                                                                            | Planned improvement       |
| P3                                                                                                            | Optional work             |
| Keep dependencies and unverified acceptance on the issue. Do not copy task status into product docs or specs. |

## Deliver work

Create a `<type>/<description>` branch. Do not push to `main`.
Stage only files for this change.
Use a Conventional Commit scope: `web`, `ui`, `icon`, `typescript-config`, or `root`. Use `root` for server changes. Include generated output only when its source contract changed.
Use an English Conventional Commit title and description for the pull request.
Link the issue. State the problem, the resulting behavior, the checks that ran, and any remaining gaps.
Use the [writing policy](technical-writing.md) and [quality contract](QUALITY.md).

Reply to a review finding before you resolve its thread.
Merge only after all required checks pass. Record delivered scope and residual gaps on the issue.
Keep incomplete scope open. Do not mark unrun acceptance as verified.
