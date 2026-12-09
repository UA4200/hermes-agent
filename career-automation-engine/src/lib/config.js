require('dotenv').config();
const os = require('os');
const path = require('path');

function required(name, fallback = undefined) {
  const v = process.env[name] ?? fallback;
  return v;
}

// .env values aren't shell-expanded, so a literal "~" (as SETUP.md's
// own macOS Drive path example uses) would otherwise end up resolved
// as a directory named "~" under cwd instead of the home directory.
function resolvePath(value) {
  if (value.startsWith('~/') || value === '~') {
    value = path.join(os.homedir(), value.slice(1));
  }
  return path.resolve(process.cwd(), value);
}

const config = {
  claude: {
    apiKey: required('CLAUDE_API_KEY'),
    model: required('CLAUDE_MODEL', 'claude-opus-5'),
    batchSize: Number(required('CLAUDE_BATCH_SIZE', '10')),
    fitThreshold: Number(required('FIT_THRESHOLD', '70')),
  },
  tracker: {
    // Point this at a folder Google Drive for Desktop syncs to get the
    // tracker into Drive/your phone with zero API setup. Defaults to a
    // local file in this project if unset.
    path: resolvePath(required('TRACKER_PATH', './data/tracker.csv')),
  },
  indeed: {
    sessionCookie: required('INDEED_SESSION_COOKIE'),
    accountEmail: required('INDEED_ACCOUNT_EMAIL'),
  },
  linkedin: {
    sessionCookie: required('LINKEDIN_SESSION_COOKIE'),
  },
  applicant: {
    firstName: required('APPLICANT_FIRST_NAME'),
    lastName: required('APPLICANT_LAST_NAME'),
    email: required('APPLICANT_EMAIL'),
    phone: required('APPLICANT_PHONE'),
    resumePath: resolvePath(required('RESUME_PATH', './resume.pdf')),
  },
  automation: {
    dashboardPort: Number(required('DASHBOARD_PORT', '3000')),
    headless: required('HEADLESS_BROWSER', 'true') !== 'false',
    screenshotOnError: required('SCREENSHOT_ON_ERROR', 'true') !== 'false',
    screenshotDir: resolvePath(required('SCREENSHOT_DIR', './screenshots')),
  },
  logging: {
    level: required('LOG_LEVEL', 'INFO'),
    dir: resolvePath(required('LOG_DIR', './logs')),
  },
  stateFile: path.resolve(process.cwd(), 'state/current-job.json'),
};

module.exports = config;
