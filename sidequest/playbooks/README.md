# Playbooks

One helper (Claude) with a playbook for each job, instead of a new AI agent for every task.

Each playbook has four parts:
- **Goal**: what the job is for, in one line.
- **Steps**: in order.
- **Rules**: what must always or never happen.
- **Done means**: a checklist Claude checks its own work against before showing you anything.

The **toolbox** for each playbook is the existing files it lists: templates, plans and prices. If a file changes, update the playbook that points to it.

## How to use one

In Claude, say: *"Follow `sidequest/playbooks/weekly-socials.md` for next week."* Claude does the steps and checks the work against **Done means**. Then it shows you the result. Nothing is posted, sent or paid until you say yes.

## The playbooks

| Playbook | When | Takes |
|---|---|---|
| [weekly-socials.md](weekly-socials.md) | Every Sunday | 10 minutes of your time |
| [weekly-competition.md](weekly-competition.md) | Monday to Sunday of each competition week | 20 minutes |
| [moderation.md](moderation.md) | Daily, or when the review queue has items | 5 minutes |
| [business-onboarding.md](business-onboarding.md) | When a business asks to join | 15 minutes per business |
| [monthly-finance.md](monthly-finance.md) | First week of each month | 15 minutes (once payments are live) |

## Making a new playbook

When a job comes up twice, do it once with Claude while talking it through. Then use these three prompts:

1. **Interview**: "Turn everything I just told you into a playbook for this task: the goal, the steps in order, the rules, and what done looks like. Save it in `sidequest/playbooks/`."
2. **Toolbox**: "Save every file, approved script, template and doc you made into the repo, and add a line to the playbook that points to each one."
3. **Proof**: "Write a checklist of what done looks like for this task and add it to the playbook. Check your own work against it before you show me anything."
