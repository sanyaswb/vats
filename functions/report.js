const fs = require("fs");
const path = require("path");

const logPath = path.join(__dirname, "../logs/log.json");
const reportPath = path.join(__dirname, "../logs/report.txt");

// Функція запису у log.json (файл: functions/report.js)
function writeLog(entry) {
  let logs = [];

  // **ПОЧАТОК ВИПРАВЛЕННЯ:**
  try {
    if (fs.existsSync(logPath)) {
      const fileContent = fs.readFileSync(logPath, "utf8");

      // Перевіряємо, чи файл не порожній, перш ніж парсити
      if (fileContent.trim() === "") {
        logs = []; // Файл порожній, починаємо з нового масиву
      } else {
        logs = JSON.parse(fileContent); // Файл не порожній, парсимо
      }
    }
  } catch (e) {
    // Якщо парсинг не вдався (наприклад, файл пошкоджений)
    console.error(`Помилка читання або парсингу log.json: ${e.message}`);
    logs = []; // Скидаємо до порожнього масиву, щоб уникнути краху
  }
  // **КІНЕЦЬ ВИПРАВЛЕННЯ:**

  logs.push({ timestamp: new Date().toISOString(), entry });

  try {
    fs.writeFileSync(logPath, JSON.stringify(logs, null, 2));
  } catch (e) {
    console.error(`Не вдалося записати у log.json: ${e.message}`);
  }
}

// Функція запису у report.txt
function writeReport(entry) {
  try {
    // Переконуємось, що папка logs існує
    const logDir = path.dirname(reportPath);
    if (!fs.existsSync(logDir)) {
      fs.mkdirSync(logDir, { recursive: true });
    }
    fs.appendFileSync(reportPath, entry + "\n");
  } catch (e) {
    console.error(`Не вдалося записати у report.txt: ${e.message}`);
  }
}

// Функція збереження помилок у log.json
function writeError(errorMessage) {
  console.log(`Помилка: ${errorMessage}`);
  writeLog(`Помилка: ${errorMessage}`);
}

module.exports = { writeLog, writeReport, writeError };
