const fs = require("fs");
const path = require("path");
const config = require("../config");

const logPath = path.join(__dirname, "../logs/log.json");
const reportPath = path.join(__dirname, "../logs/report.txt");

// Читаємо ліміт з конфігу
const LOG_LIMIT = config.logLimit || 250;

function writeLog(entry) {
  let logs = [];

  try {
    if (fs.existsSync(logPath)) {
      const fileContent = fs.readFileSync(logPath, "utf8");

      if (fileContent.trim() === "") {
        logs = [];
      } else {
        logs = JSON.parse(fileContent);
      }
    }
  } catch (e) {
    console.error(`Помилка читання або парсингу log.json: ${e.message}`);
    logs = [];
  }

  // LOG_LIMIT з config.js
  while (logs.length >= LOG_LIMIT) {
    logs.shift();
  }

  logs.push({ timestamp: new Date().toISOString(), entry });

  try {
    fs.writeFileSync(logPath, JSON.stringify(logs, null, 2));
  } catch (e) {
    console.error(`Не вдалося записати у log.json: ${e.message}`);
  }
}

function writeReport(entry) {
  try {
    const logDir = path.dirname(reportPath);
    if (!fs.existsSync(logDir)) {
      fs.mkdirSync(logDir, { recursive: true });
    }
    fs.appendFileSync(reportPath, entry + "\n");
  } catch (e) {
    console.error(`Не вдалося записати у report.txt: ${e.message}`);
  }
}

function writeError(errorMessage) {
  console.log(`Помилка: ${errorMessage}`);
  writeLog(`Помилка: ${errorMessage}`);
}

module.exports = { writeLog, writeReport, writeError };
