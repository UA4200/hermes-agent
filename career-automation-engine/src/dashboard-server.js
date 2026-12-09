const express = require('express');
const path = require('path');
const config = require('./lib/config');
const logger = require('./lib/logger');
const state = require('./lib/state');
const tracker = require('./lib/tracker');

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'dashboard')));

app.get('/api/status', (req, res) => {
  res.json(state.read());
});

app.post('/api/approve', (req, res) => {
  const current = state.read();
  if (current.status !== 'FORM_FILLED') {
    return res.status(409).json({ success: false, message: 'No application is currently awaiting approval.' });
  }
  if (req.body.id !== current.job.id) {
    return res.status(409).json({ success: false, message: 'That application is no longer the one awaiting approval — refresh and try again.' });
  }
  // job-processor.js (which owns the live browser page) is the one
  // watching for this flag and will do the actual submit + confirmation
  // capture; this endpoint can't touch the page directly since it runs
  // in a different process.
  state.write({ status: 'APPROVED', job: current.job });
  logger.info(`Approved by Nathan: ${current.job.company} | ${current.job.role}`);
  res.json({ success: true, message: 'Approved — submitting now.' });
});

app.post('/api/reject', (req, res) => {
  const current = state.read();
  if (current.status !== 'FORM_FILLED') {
    return res.status(409).json({ success: false, message: 'No application is currently awaiting approval.' });
  }
  if (req.body.id !== current.job.id) {
    return res.status(409).json({ success: false, message: 'That application is no longer the one awaiting approval — refresh and try again.' });
  }
  state.write({ status: 'REJECTED', job: current.job });
  logger.info(`Rejected by Nathan: ${current.job.company} | ${current.job.role}`);
  res.json({ success: true, message: 'Rejected — moving to next job.' });
});

app.get('/api/log', async (req, res) => {
  try {
    const jobs = await tracker.readAllJobs();
    const recent = jobs
      .filter((j) => j.status === 'SUBMITTED' || j.status === 'REJECTED' || j.status === 'NEEDS_VERIFICATION')
      .slice(-5)
      .reverse();
    res.json(recent);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Bound to loopback only — this dashboard has no auth, and its
// /api/approve endpoint submits real job applications. Binding to all
// interfaces (Node's default with no host argument) would expose that
// to anything else on the network.
app.listen(config.automation.dashboardPort, '127.0.0.1', () => {
  console.log('🚀 CAREER AUTOMATION DASHBOARD');
  console.log(`Open: http://localhost:${config.automation.dashboardPort}`);
  logger.info(`Dashboard listening on 127.0.0.1:${config.automation.dashboardPort}`);
});
