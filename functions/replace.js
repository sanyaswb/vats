const fs = require("fs");
const path = require("path");
const { writeReport, writeLog } = require("./report");
const { defDir, documentsDir } = require("../config");

// ======================================================
// 1. ДОПОМІЖНІ ФУНКЦІЇ (вони залишаються без змін)
// ======================================================

/**
 * Екранує спеціальні символи Regex
 */
function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Генерує детальний звіт після заміни для report.txt
 */
function generateDetailedReplacementReport(
  replacementDataProccess,
  allFiles,
  method,
  caseSensitive,
  searchQuery
) {
  let reportContent = "\n==== Звіт процесу обробки заміни ===\n\n";
  reportContent += `Метод заміни: ${
    method === "1" ? "Пошук символів" : "Пошук слів"
  }\n`;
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
    reportContent += `  Текст замінено: ${entry.replacementTxtYesNoProccess}\n`;
    reportContent += `  Кількість рядків: ${entry.replacementLineNumbersProccess}\n`;
    if (entry.replacementTxtYesNoProccess === "Yes") {
      const foundLineNumbers = Object.keys(
        entry.replacementLineTextProccess
      ).sort((a, b) => a - b);
      reportContent += `  Знайдено заміну в рядках (${foundLineNumbers.length}):\n`;
      foundLineNumbers.forEach((lineNum) => {
        let termInfo = [];
        for (let term in entry.replacementLineTextProccess[lineNum].terms) {
          termInfo.push(
            `${term} – ${entry.replacementLineTextProccess[lineNum].terms[term]}`
          );
        }
        reportContent += `    Рядок ${lineNum}:\n`;
        reportContent += `      До заміни: ${entry.replacementLineTextProccess[lineNum].lineTextBefore}\n`;
        reportContent += `      Після заміни: ${entry.replacementLineTextProccess[lineNum].lineTextAfter}\n`;
        reportContent += `      (кількість замінених входжень: ${termInfo.join(
          ", "
        )})\n`;
      });
      reportContent += `  Загальна кількість замін: ${entry.replacementFileNumbersProccess}\n`;
      reportContent += `  Замінені входження по термінах:\n`;
      for (let term in entry.replacementEnteringFound) {
        reportContent += `    ${term} -> (кількість: ${entry.replacementEnteringFound[term]})\n`;
      }
      if (entry.replacementEnteringNotFound.length > 0) {
        reportContent += `  Не замінено наступні терміни: ${entry.replacementEnteringNotFound.join(
          ", "
        )}\n`;
      }
    } else {
      reportContent += `  У файлі не знайдено жодного для заміни.\n`;
    }
    reportContent += "\n";
  });
  return reportContent;
}

/**
 * Виводить короткий звіт після заміни в консоль
 */
function printShortReplacementReport(replacementDataProccess) {
  console.log("\nПроцес обробки заміни пройшов успішно!");
  console.log("Процес обробки заміни записано в файл: report.txt!\n");

  replacementDataProccess.forEach((entry) => {
    if (entry.replacementTxtYesNoProccess === "Yes") {
      console.log(
        `У файлі ${entry.replacementFileNamesProccess} замінено наступні слова:`
      );
      console.log(
        `Загальна кількість замін: (${entry.replacementFileNumbersProccess})`
      );
      for (let term in entry.replacementEnteringFound) {
        console.log(
          `${term} (кількість: ${entry.replacementEnteringFound[term]})`
        );
      }
      console.log("");
    } else {
      console.log(
        `У файлі ${entry.replacementFileNamesProccess} не знайдено жодного для заміни!`
      );
      console.log("");
    }
  });
}

// ======================================================
// 2. ФУНКЦІЯ ЗВИЧАЙНОЇ ЗАМІНИ (v3.0.0)
// ======================================================

/**
 * Адаптована функція textReplacement (v3.0.0)
 * (Ця функція залишається без змін)
 */
async function textReplacement(
  searchQuery,
  replacementQuery,
  method,
  caseSensitive,
  callback
) {
  // ... (весь ваш код для textReplacement залишається тут, як і раніше) ...
  if (!fs.existsSync(documentsDir)) {
    fs.mkdirSync(documentsDir, { recursive: true });
    writeLog(`Створено папку /data: ${documentsDir}`);
  }

  let searchTerms = [];
  if (method === "1") {
    const quoteRegex = /"([^"]+)"/g;
    let match;
    while ((match = quoteRegex.exec(searchQuery)) !== null) {
      searchTerms.push(match[1]);
    }
  } else {
    searchTerms = searchQuery
      .split(",")
      .map((term) => term.trim())
      .filter((term) => term !== "");
  }

  let replacementTerms = [];
  if (method === "1") {
    const validSymbolInputRegex = /^(\s*"[^"]+"\s*)+$/;
    if (!validSymbolInputRegex.test(replacementQuery)) {
      console.log('Введені значення для заміни повинні бути в "лапках"!');
      writeLog("Некоректний ввід для заміни: не всі значення в лапках");
      return callback();
    }
    const quoteRegex = /"([^"]+)"/g;
    let match;
    while ((match = quoteRegex.exec(replacementQuery)) !== null) {
      replacementTerms.push(match[1]);
    }
  } else {
    replacementTerms = replacementQuery
      .split(",")
      .map((term) => term.trim())
      .filter((term) => term !== "");
  }

  if (replacementTerms.length > searchTerms.length) {
    console.log(
      "Кількість замін повинна не перевищувати кількість вводів для пошуку!"
    );
    writeLog(
      "Некоректний ввід для заміни: замін більше, ніж пошукових термінів"
    );
    return callback();
  }
  if (replacementTerms.length < searchTerms.length) {
    let notReplaced = searchTerms.slice(replacementTerms.length);
    console.log(
      `Увага! Наступні слова не будуть замінені: ${notReplaced.join(", ")}`
    );
    writeLog(`Warning: наступні слова не замінені: ${notReplaced.join(", ")}`);
  }

  let replacementDataProccess = [];
  let replacementProcessComplited = 0;

  const allFiles = fs.readdirSync(defDir);
  const rscFiles = allFiles.filter((file) => file.endsWith(".rsc"));
  let count = Math.min(searchTerms.length, replacementTerms.length);

  for (let file of rscFiles) {
    const sourcePath = path.join(defDir, file);
    const destPath = path.join(documentsDir, file);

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
          let replacement = replacementTerms[j];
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
              newLine = newLine.replace(regex, replacement); // Проста заміна для символів
            } else {
              newLine = newLine.replace(regex, `$1${replacement}`); // Заміна зі збереженням $1 для слів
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

      if (fileModified) {
        fs.writeFileSync(destPath, lines.join("\n"), "utf8");
        fileReport.replacementTxtYesNoProccess = "Yes";
        replacementProcessComplited++;
        console.log(`Файл ${file} створено у /data!`);
        writeLog(`Файл ${file} створено у /data!`);
      } else {
        fs.copyFileSync(sourcePath, destPath);
        writeLog(`Файл ${file} скопійовано у /data (без змін).`);
      }

      for (let j = 0; j < count; j++) {
        let term = searchTerms[j];
        if (!fileReport.replacementEnteringNotFound[term]) {
          fileReport.replacementEnteringNotFound.push(term);
        }
      }
      replacementDataProccess.push(fileReport);
    } catch (err) {
      console.error(`Помилка обробки файлу ${file}: ${err.message}`);
      writeLog(`Помилка обробки файлу ${file}: ${err.message}`);
    }
  }

  const reportContent = generateDetailedReplacementReport(
    replacementDataProccess,
    rscFiles,
    method,
    caseSensitive,
    searchQuery
  );
  writeReport(reportContent);
  printShortReplacementReport(replacementDataProccess);
  writeLog("Процес обробки заміни пройшов успішно, дані записано в звіт.");

  callback();
}

// ======================================================
// 3. НОВА ФУНКЦІЯ (ЗАМІНА ЗА ШАБЛОНОМ v4.0.0)
// ======================================================

/**
 * НОВА ФУНКЦІЯ:
 * Виконує заміну на основі масиву правил, згенерованих `templates.js`.
 * @param {Array} rules - Масив об'єктів ( { findRegex, replaceString } )
 * @param {Function} callback - Функція, яку потрібно викликати після завершення
 */
async function replaceByRules(rules, callback) {
  // 1. Переконуємось, що папка /data існує
  if (!fs.existsSync(documentsDir)) {
    fs.mkdirSync(documentsDir, { recursive: true });
    writeLog(`Створено папку /data: ${documentsDir}`);
  }

  // 2. Отримуємо файли з /def
  const allFiles = fs.readdirSync(defDir);
  const rscFiles = allFiles.filter((file) => file.endsWith(".rsc"));
  let filesModifiedCount = 0;

  // 3. Обробляємо кожен файл
  for (let file of rscFiles) {
    const sourcePath = path.join(defDir, file);
    const destPath = path.join(documentsDir, file);
    let fileModified = false;

    try {
      let content = fs.readFileSync(sourcePath, "utf8");
      let lines = content.split(/\r?\n/);

      // Обробляємо кожен рядок
      for (let i = 0; i < lines.length; i++) {
        let newLine = lines[i];
        let lineModifiedInThisPass = false;

        // Застосовуємо КОЖНЕ правило до ЦЬОГО рядка
        for (const rule of rules) {
          // .test() перевіряє, чи є збіг
          if (rule.findRegex.test(newLine)) {
            // .replace() виконує заміну
            newLine = newLine.replace(rule.findRegex, rule.replaceString);
            lineModifiedInThisPass = true;
          }
        }

        // Якщо рядок змінився, оновлюємо його в масиві
        if (lineModifiedInThisPass) {
          lines[i] = newLine;
          fileModified = true; // Позначаємо, що весь файл змінився
        }
      }

      // 4. Записуємо у /data (або копіюємо)
      if (fileModified) {
        fs.writeFileSync(destPath, lines.join("\n"), "utf8");
        console.log(`Файл ${file} оновлено у /data (за шаблоном)!`);
        writeLog(`Файл ${file} оновлено у /data (за шаблоном)!`);
        filesModifiedCount++;
      } else {
        // Копіюємо оригінал, якщо змін не було
        fs.copyFileSync(sourcePath, destPath);
      }
    } catch (err) {
      console.error(`Помилка обробки файлу ${file} (шаблон): ${err.message}`);
      writeLog(`Помилка обробки файлу ${file} (шаблон): ${err.message}`);
    }
  }

  // 5. Фінальний звіт та повернення
  console.log(
    `\nЗаміна за шаблоном завершена. Оновлено файлів: ${filesModifiedCount}`
  );
  writeReport(
    `Заміна за шаблоном завершена. Оновлено файлів: ${filesModifiedCount}`
  );

  callback(); // Повернення до головного меню
}

// ======================================================
// 4. ЕКСПОРТ
// ======================================================

module.exports = {
  textReplacement,
  replaceByRules, // <-- Додаємо нову функцію до експорту
};
