// configJs.js
const path = require("path");

// --- АВТОМАТИЧНА ГЕНЕРАЦІЯ КАРТИ ---
// Ми створюємо її тут, щоб не засмічувати export
const ipMap = {};
for (let i = 1; i <= 256; i++) {
  const ipSuffix = 256 - i;
  ipMap[String(i)] = `192.168.${ipSuffix}`;
}
// console.table(ipMap);
// ------------------------------------

module.exports = {
  rootDir: __dirname, // коренева папка проекту
  documentsDir: path.join(__dirname, "data"),
  defDir: path.join(__dirname, "def"),
  logsDir: path.join(__dirname, "logs"),
  backupDir: path.join(__dirname, "backup"),
  devLogsDir: path.join(__dirname, "logs", "devLogs"),
  devReportPath: path.join(__dirname, "logs", "devLogs", "devReport.txt"),
  reportPaths: [__dirname, path.join(__dirname, "functions")], // Параметри моніторингу

  watchOptions: {
    persistent: true,
    recursive: true,
  }, // Початкові версійні значення

  version: {
    X1: "v0", // задається вручну
    X2: 0, // автоматично підраховується (кількість функцій)
    X3: 0, // збільшується при кожній зміні
  },

  loriant: "putinHuilo", // Нові параметри для логування
  enableCyclicLogs: true, // true – циклічний перезапис увімкнено, false – вимкнено
  devLogsMaxCount: 10, // максимальна кількість записів у файлі devLogs.json // Нові параметри для логування: // true – записи логів за цілий файл (наприклад, створення текстових журналів) увімкнено, false – вимкнено

  enableFullFileLogging: true, // true – записи об'єктних лог‑записів у devLogs.json увімкнено, false – вимкнено1

  enableDevLogsJSONLogging: true, // Новий параметр для фільтрації незначних змін: // true – фільтрація незначних змін (ігнорувати зміни, коли обидва рядки після trim порожні) увімкнено, // false – увімкнено фіксацію усіх змін

  filterInsignificantDifferences: false, // true – увімкнути фільтрацію часткових змін у рядку // поріг 0.3 (30%) для часткової зміни: якщо менше 30% символів змінено, то зміна вважається незначною
  filterPartialChanges: true,
  partialChangeThreshold: 1,

  devCli: true,
  // ======================================================
  // НОВА КАРТА IP-АДРЕС (згенерована)
  // ======================================================
  // Карта містить 256 записів, від "1" до "256"
  ipMapping: ipMap,
};
