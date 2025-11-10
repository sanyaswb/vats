const fs = require("fs");
const path = require("path");
const { writeReport, writeLog } = require("./report");
const { defDir, documentsDir } = require("../config");

// ======================================================
// 1. ДОПОМІЖНІ ФУНКЦІЇ (з index.js)
// ======================================================

/**
 * Екранує спеціальні символи Regex
 */
function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Генерує детальний звіт після ВИДАЛЕННЯ для report.txt
 */
function generateDetailedDeletionReport(
  replacementDataProccess,
  allFiles,
  method,
  caseSensitive,
  searchQuery
) {
  let reportContent = "\n==== Звіт процесу обробки видалення ===\n\n"; // <-- Змінено
  reportContent += `Метод видалення: ${
    method === "1" ? "Пошук символів" : "Пошук слів"
  }\n`; // <-- Змінено
  reportContent += `caseSensitive: ${
    caseSensitive ? "з урахуванням" : "без урахування"
  }\n`;
  reportContent += `Введений текст для пошуку: ${searchQuery}\n\n`;
  reportContent += "Файли:\n";
  allFiles.forEach((file, idx) => {
    reportContent += `${idx + 1}. ${file}\n`;
  });
  reportContent += "\n";

  replacementDataProccess.forEach((entry) => {
    reportContent += `Файл: ${entry.replacementFileNamesProccess}\n`;
    reportContent += `  Текст видалено: ${entry.replacementTxtYesNoProccess}\n`; // <-- Змінено
    reportContent += `  Кількість рядків: ${entry.replacementLineNumbersProccess}\n`;
    if (entry.replacementTxtYesNoProccess === "Yes") {
      const foundLineNumbers = Object.keys(
        entry.replacementLineTextProccess
      ).sort((a, b) => a - b);
      reportContent += `  Знайдено видалення в рядках (${foundLineNumbers.length}):\n`; // <-- Змінено
      foundLineNumbers.forEach((lineNum) => {
        let termInfo = [];
        for (let term in entry.replacementLineTextProccess[lineNum].terms) {
          termInfo.push(
            `${term} – ${entry.replacementLineTextProccess[lineNum].terms[term]}`
          );
        }
        reportContent += `    Рядок ${lineNum}:\n`;
        reportContent += `      До видалення: ${entry.replacementLineTextProccess[lineNum].lineTextBefore}\n`; // <-- Змінено
        reportContent += `      Після видалення: ${entry.replacementLineTextProccess[lineNum].lineTextAfter}\n`; // <-- Змінено
        reportContent += `      (кількість видалених входжень: ${termInfo.join(
          ", "
        )})\n`; // <-- Змінено
      });
      reportContent += `  Загальна кількість видалень: ${entry.replacementFileNumbersProccess}\n`; // <-- Змінено
      reportContent += `  Видалені входження по термінах:\n`; // <-- Змінено
      for (let term in entry.replacementEnteringFound) {
        reportContent += `    ${term} -> (кількість: ${entry.replacementEnteringFound[term]})\n`;
      }
      if (entry.replacementEnteringNotFound.length > 0) {
        reportContent += `  Не видалено наступні терміни: ${entry.replacementEnteringNotFound.join(
          ", "
        )}\n`; // <-- Змінено
      }
    } else {
      reportContent += `  У файлі не знайдено жодного для видалення.\n`; // <-- Змінено
    }
    reportContent += "\n";
  });
  return reportContent;
}

/**
 * Виводить короткий звіт після видалення в консоль
 */
function printShortDeletionReport(replacementDataProccess) {
  console.log("\nПроцес обробки видалення пройшов успішно!"); // <-- Змінено
  console.log("Процес обробки видалення записано в файл: report.txt!\n"); // <-- Змінено

  replacementDataProccess.forEach((entry) => {
    if (entry.replacementTxtYesNoProccess === "Yes") {
      console.log(
        `У файлі ${entry.replacementFileNamesProccess} видалено наступні слова:`
      ); // <-- Змінено
      console.log(
        `Загальна кількість видалень: (${entry.replacementFileNumbersProccess})`
      ); // <-- Змінено
      for (let term in entry.replacementEnteringFound) {
        console.log(
          `${term} (кількість: ${entry.replacementEnteringFound[term]})`
        );
      }
      console.log("");
    } else {
      console.log(
        `У файлі ${entry.replacementFileNamesProccess} не знайдено жодного для видалення!`
      ); // <-- Змінено
      console.log("");
    }
  });
}

// ======================================================
// 2. ОСНОВНА ФУНКЦІЯ (Адаптована v3.0 - Логіка Def->Data)
// ======================================================

/**
 * Адаптована функція deleteText (v3.0.0)
 * Виконує повний цикл видалення та звітування.
 * ЧИТАЄ з /def, ПИШЕ в /data.
 */

async function deleteText(searchQuery, method, caseSensitive, callback) {
  // 0. Переконуємось, що папка /data існує
  if (!fs.existsSync(documentsDir)) {
    fs.mkdirSync(documentsDir, { recursive: true });
    writeLog(`Створено папку /data: ${documentsDir}`);
  }

  // 1. Парсимо пошукові терміни
  let searchTerms = [];
  if (method === "1") {
    // "symbol"
    const quoteRegex = /"([^"]+)"/g;
    let match;
    while ((match = quoteRegex.exec(searchQuery)) !== null) {
      searchTerms.push(match[1]);
    }
  } else {
    // "word"
    searchTerms = searchQuery
      .split(",")
      .map((term) => term.trim())
      .filter((term) => term !== "");
  }

  // 2. Встановлюємо терміни для заміни як порожні рядки
  const count = searchTerms.length;
  const replacementTerms = Array(count).fill(""); // Замінюємо на ""

  // 3. Виконуємо видалення
  let replacementDataProccess = [];
  let replacementProcessComplited = 0;

  // **ЗМІНА:** Читаємо з defDir
  const allFiles = fs.readdirSync(defDir);
  const rscFiles = allFiles.filter((file) => file.endsWith(".rsc"));

  // Обробка кожного файлу
  for (let file of rscFiles) {
    // **ЗМІНА:** Визначаємо два шляхи
    const sourcePath = path.join(defDir, file); // <-- Джерело
    const destPath = path.join(documentsDir, file); // <-- Призначення

    let fileReport = {
      replacementFileNamesProccess: file,
      replacementTxtYesNoProccess: "No",
      replacementLineNumbersProccess: 0,
      replacementLineTextProccess: {},
      replacementEnteringFound: {},
      replacementFileNumbersProccess: 0,
      replacementEnteringNotFound: [],
    };

    try {
      // **ЗМІНА:** Читаємо з sourcePath
      let content = fs.readFileSync(sourcePath, "utf8");
      let lines = content.split(/\r?\n/);
      fileReport.replacementLineNumbersProccess = lines.length;
      let fileModified = false;

      for (let i = 0; i < lines.length; i++) {
        let originalLine = lines[i];
        let newLine = originalLine;
        let lineReplacementInfo = {};

        for (let j = 0; j < count; j++) {
          let searchTerm = searchTerms[j];
          let replacement = replacementTerms[j]; // Тут буде ""
          let regex;
          if (method === "1") {
            // "symbol"
            const flags = caseSensitive ? "g" : "gi"; // <-- ДОДАЙТЕ ЦЕ
            regex = new RegExp(escapeRegex(searchTerm), flags); // <-- ЗМІНІТЬ ЦЕ
          } else {
            const flags = caseSensitive ? "g" : "gi";
            regex = new RegExp(
              `(^|[\\s.,!?;:\\-_=])(${searchTerm})(?=[\\s.,!?;:\\-_=]|$)`,
              flags
            );
          }
          let matches = newLine.match(regex);
          if (matches) {
            let countMatches = matches.length;
            if (method === "1") {
              newLine = newLine.replace(regex, ""); // <-- ВИПРАВЛЕННЯ (Без $1)
            } else {
              newLine = newLine.replace(regex, "$1"); // <-- (З $1)
            }
            lineReplacementInfo[searchTerm] =
              (lineReplacementInfo[searchTerm] || 0) + countMatches;
            fileReport.replacementFileNumbersProccess += countMatches;
            fileReport.replacementEnteringFound[searchTerm] =
              (fileReport.replacementEnteringFound[searchTerm] || 0) +
              countMatches;
            fileModified = true;
          }
        }
        if (Object.keys(lineReplacementInfo).length > 0) {
          fileReport.replacementLineTextProccess[i + 1] = {
            lineTextBefore: originalLine,
            lineTextAfter: newLine,
            terms: lineReplacementInfo,
          };
        }
        lines[i] = newLine;
      }

      // **ЗМІНА:** Логіка запису
      if (fileModified) {
        // Пишемо у /data
        fs.writeFileSync(destPath, lines.join("\n"), "utf8");
        fileReport.replacementTxtYesNoProccess = "Yes";
        replacementProcessComplited++;
        console.log(`Файл ${file} створено у /data (текст видалено)!`);
        writeLog(`Файл ${file} створено у /data (текст видалено)!`);
      } else {
        // Копіюємо оригінал у /data, якщо змін не було
        fs.copyFileSync(sourcePath, destPath);
        writeLog(`Файл ${file} скопійовано у /data (без змін).`);
      }

      for (let j = 0; j < count; j++) {
        let term = searchTerms[j];
        if (!fileReport.replacementEnteringFound[term]) {
          fileReport.replacementEnteringNotFound.push(term);
        }
      }
      replacementDataProccess.push(fileReport);
    } catch (err) {
      console.error(`Помилка обробки файлу ${file}: ${err.message}`);
      writeLog(`Помилка обробки файлу ${file}: ${err.message}`);
    }
  }

  // 4. Звітування
  const reportContent = generateDetailedDeletionReport(
    replacementDataProccess,
    rscFiles,
    method,
    caseSensitive,
    searchQuery
  );
  writeReport(reportContent);
  printShortDeletionReport(replacementDataProccess);
  writeLog("Процес обробки видалення пройшов успішно, дані записано в звіт.");

  // 5. Повернення до головного меню
  callback();
}

module.exports = { deleteText };
