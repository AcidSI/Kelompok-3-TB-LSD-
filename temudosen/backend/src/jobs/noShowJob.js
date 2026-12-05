const slotService = require('../services/slotService');

function startNoShowJob(intervalMs = 5 * 60 * 1000) {
  let running = false;

  async function run() {
    if (running) {
      return;
    }

    running = true;
    try {
      const updatedCount = await slotService.markMissedWithoutLogbook();
      if (updatedCount > 0) {
        console.info(`Marked ${updatedCount} booked slot(s) as TIDAK_HADIR.`);
      }
    } catch (error) {
      console.error('Unable to mark missed booked slots', {
        name: error.name,
        code: error.code,
      });
    } finally {
      running = false;
    }
  }

  const timer = setInterval(run, intervalMs);
  run();
  return () => clearInterval(timer);
}

module.exports = { startNoShowJob };
