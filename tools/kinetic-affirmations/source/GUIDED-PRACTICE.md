# Guided practice in Kinetic Affirmations

This is a self-guided reflection tool. The aim is to try a response in an ordinary situation and see whether it helps. It makes no claim about health or lasting psychological change.

## Try it

1. Choose **Guided practice** and **After a mistake**. Read the line and try **Softer**, **Question**, **My words** or **Silence**. Silence removes the middle phrase and its surrounding words. **Quiet minute** opens a separate, still practice with a single neutral line.
2. Choose a value if you like. Select **Self-paced** to advance by hand. **Still words** removes movement. During playback you can pause, go back, switch to text only, choose quiet or exit immediately. The timer pauses when the page is hidden. Escape leaves the guide.
3. After the last phase, finish or make a plan. Edit the moment and the response. Add a smaller step if useful. **Rehearse plan** plays them on separate screens. You can try this before deciding whether to save.
4. **Saved plans** lets you edit, rehearse, review or delete a plan. Review a real opportunity when you have one. If only part of the action worked, you can make it smaller. If the moment never came, you can change the cue. Recording a review and updating a saved plan are separate choices.

## Practice library

| Situation | Duration | Optional focus |
| --- | --- | --- |
| After a mistake | 3 min | Return to the music after a missed note |
| Starting a draft | 3 min | Write a rough line before editing |
| Before saying yes | 3 min | Make room to check a commitment |
| A conversation | 3 min | Listen before forming a reply |
| Leaving work behind | 3 min | Leave a cue for tomorrow |
| Posle greške | 3 min | Music practice in Serbian Latin script with English controls |
| What a mistake means | 7 min | Distinguish what happened from the story around it |
| Room to notice | 7 min | Pause with an ordinary sight or sound |

**Seven visits** offers a different question and exercise on each visit for the first five situations. Visits can be repeated, skipped or completed in any order. The two longer practices finish without a planning step.

## What stays on the device

- By default, selected wording, values, edits and temporary visit marks stay in memory until you leave the guide or reload. **Original JSON** downloads the unedited five-stage Studio profile. **Download note** includes the plan text. Files remain on the device after you leave.
- **Save on device** requires confirmation. The stored fields are plan name, practice ID, cue, response, smaller option, identifier, expiry and any explicitly recorded reviews. Choose 30 days from saving or keep until deletion. Expired plans are removed on the next opening of Guided practice. Each plan can retain the last 30 recorded outcomes and their dates.
- **Remember visits for this focus** stores only that focus ID and its marked visit numbers. Uncheck to remove that record. **Clear guided data** removes all guided records and leaves Studio profiles, favorites and journals alone.
- Browser storage is unencrypted and shared with other pages on the same origin. Avoid sensitive text on shared devices. With storage blocked, practice and note downloads still work. Portable files and the hosted app have separate storage in most browsers.

## How to extend the feature

Use stable practice IDs. Add five phases, alternatives and one word set per phase in `practice/library.ts`. Each phase defines seconds. The compiler converts to minutes for Studio. Add seven question and exercise pairs in `practice/visits.ts` for a new path. Review the wording with a fluent reader before publishing another language. Extend the duration and coverage assertions in `practice/sequence.test.mjs`.

`practice/sequence.ts` keeps portable profiles separate from choices, visit variations and rehearsal. `hooks/useStageClock.ts` and `components/Field.tsx` serve both playback routes. The guide passes its own stage objects to the renderer. It never adds private answers to the Studio queue, speech mixer or recent presets. `practice/storage.ts` validates and expires records under `kai-kinetic-practice-v1`.

## Release checks

- Follow the build and test instructions in [README.md](README.md). Compare all published assets and index.html against dist. Keep the previous static build available for rollback.
- Check iOS Safari with VoiceOver and Android Chrome with TalkBack on real devices. Include 200% zoom, keyboard-only use, manual pace, orientation changes, backgrounding, mid-session reduced motion, blocked storage and narrow screens.
- Pilot **After a mistake** and **Starting a draft** with five adults who recognize those situations. Allow a quiet-only choice. Observe whether each person can change or decline a phrase, pause, explain saving and leave unassisted. Collect interface observations only, with permission.
- Aim for four independent completions or intentional pauses out of five. Address any blocked exit, privacy surprise or unwelcome pressure before a wider release. Follow up only with permission. Record no opportunity separately from an unused opportunity. Use this as a usability check.
