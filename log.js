// Update log, newest first: [version, date, changes]. Add one entry with every release.
const RILIS = [
  ['2.5', '29 Dec 2026', ['The examples in the prompt now show the new format: level, three-line explanation and a calculation to check']],
  ['2.4', '29 Dec 2026', ['Questions from an AI are calculated again before a quiz. Wrong keys, equal options and wrong explanations are refused, with the reason', 'Doubtful questions wait for your own check', 'Each question shows whether its answer is verified', 'The prompt asks for steps, a fast method and the trap in every explanation']],
  ['2.3', '29 Dec 2026', ['Sync uses one file per month, so uploads stay small', 'Update all your devices: older versions do not see answers given in this version']],
  ['2.2', '29 Dec 2026', ['Answers save instantly, however long your history gets', 'Room for thousands of sessions on each device. Your old data stays as a backup']],
  ['2.1', '29 Dec 2026', ['History opens faster and shows 200 sessions at a time', 'Uploads once when a quiz ends or you leave the app, not after every answer']],
  ['2.0', '29 Dec 2026', ['One damaged record or file no longer stops the app or the sync', 'History also lists unfinished sessions, and finished sessions can be deleted', 'Mock tests whose time has ended are closed by themselves', 'A failed sync tries again by itself', 'Answers in a mock test are kept when another device has a wrong clock']],
  ['1.9', '29 Dec 2026', ['Smoother intro: syncing and updates wait until it is over', 'No light flashes: the page behind the intro is dark, and the glow rises and fades once']],
  ['1.8', '28 Dec 2026', ['The intro on iPad waits until the screen has finished turning, so the logo starts in the middle']],
  ['1.7', '28 Dec 2026', ['Answers from two tabs or two devices are now combined, none are lost', 'A finished mock test cannot be replaced by an old copy', 'Mock tests keep to their own topics before sync is set up', 'Automatic quizzes no longer repeat a question', 'AI replies with a missing text or two equal options are skipped']],
  ['1.6', '28 Dec 2026', ['Settings, sync messages and this log are in English']],
  ['1.5', '28 Dec 2026', ['The intro appears in the middle right away on iPad', 'Smoother intro, moved by the graphics chip']],
  ['1.4', '28 Dec 2026', ['Larger intro logo when the iPad is on its side', 'Settings page: appearance, intro and sync', 'Update log with a sync button at the bottom left on iPad and Mac', 'Update button when a new version is ready', 'The sync repository name is filled in for you']],
  ['1.3', '28 Dec 2026', ['Lighter intro, tap to skip it', 'All text in Indonesian except the page titles']],
  ['1.2', '28 Dec 2026', ['Fixed the intro showing a blank page']],
  ['1.1', '28 Dec 2026', ['Web app that can be installed and used offline', 'Prompt maker for the next quiz or mock test', 'Sync through a private GitHub repository']],
  ['1.0', '28 Dec 2026', ['Lessons, practice, mock tests and history for eight TPA topics']],
];
