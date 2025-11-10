const fs = require("fs");
const path = require("path");
const { writeReport, writeLog } = require("./report");
const {
  isDirectoryExists,
  isFilesExist,
  isValidSearchInput,
  hasSearchResults,
} = require("./check");
const { defDir } = require("../config"); // <-- Імпортуємо правильний шлях
const { getUserInput } = require("./io"); // <-- Потрібен для запиту "Продовжити"

// ======================================================
// 1. ДОПОМІЖНІ ФУНКЦІЇ (перенесено з index.js)
// ======================================================

/**
 * Екранує спеціальні символи Regex
 */
function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Обробляє один файл і повертає агреговані дані
 * (Перенесено з processFile з index.js)
 */
async function processFile(file, regexes, defDir) {
  const fileReport = {
    searchFileNamesProccess: file,
    searchTxtYesNoProccess: "No",
    searchLineNumbersProccess: 0,
    searchLineTextProccess: {}, // ключ – номер рядка, значення: { lineText, terms: {} }
    searchEnteringFound: {}, // ключ – термін, значення – загальна кількість входжень
    searchFileNumbersProccess: 0,
    searchEnteringNotFound: [],
  };

  try {
    const content = await fs.promises.readFile(path.join(defDir, file), "utf8");
    const lines = content.split(/\r?\n/);
    fileReport.searchLineNumbersProccess = lines.length;

    // Проходимо по кожному рядку і шукаємо входження за кожним regex
    lines.forEach((line, index) => {
      regexes.forEach(({ term, regex }) => {
        let matches = line.match(regex);
        if (matches && matches.length > 0) {
          fileReport.searchTxtYesNoProccess = "Yes";
          const lineNumber = index + 1;
          if (!fileReport.searchLineTextProccess[lineNumber]) {
            fileReport.searchLineTextProccess[lineNumber] = {
              lineText: line,
              terms: {},
            };
          }
          // Рахуємо входження для даного терміну у цьому рядку
          if (!fileReport.searchLineTextProccess[lineNumber].terms[term]) {
            fileReport.searchLineTextProccess[lineNumber].terms[term] = 0;
          }
          fileReport.searchLineTextProccess[lineNumber].terms[term] +=
            matches.length;

          // Загальний підрахунок для файлу
          fileReport.searchFileNumbersProccess += matches.length;

          // Групуємо дані по термінах для файлу
          if (!fileReport.searchEnteringFound[term]) {
            fileReport.searchEnteringFound[term] = 0;
          }
          fileReport.searchEnteringFound[term] += matches.length;
        }
      });
    });
  } catch (err) {
    console.error(`Помилка читання файлу ${file}: ${err.message}`);
    writeLog(`Помилка читання файлу ${file}: ${err.message}`);
  }
  return fileReport;
}

/**
 * Генерує детальний звіт для report.txt
 * (Перенесено з generateDetailedReport з index.js)
 */
function generateDetailedReport(
  searchDataProccess,
  allFiles,
  method,
  caseSensitive,
  searchQuery
) {
  let reportContent = "==== Звіт процесу обробки пошуку ===\n\n";
  reportContent += `Метод пошуку: ${
    method === "1" ? "Пошук символів" : "Пошук слів"
  }\n`;
  reportContent += `caseSensitive: ${
    caseSensitive ? "з урахуванням" : "без урахування"
  }\n`;
  reportContent += `Введений текст: ${searchQuery}\n\n`;
  reportContent += "Файли:\n";
  allFiles.forEach((file, idx) => {
    reportContent += `${idx + 1}. ${file}\n`;
  });
  reportContent += "\n";

  searchDataProccess.forEach((entry) => {
    reportContent += `Файл: ${entry.searchFileNamesProccess}\n`;
    reportContent += `  Текст знайдено: ${entry.searchTxtYesNoProccess}\n`;
    reportContent += `  Кількість рядків: ${entry.searchLineNumbersProccess}\n`;
    if (entry.searchTxtYesNoProccess === "Yes") {
      const foundLineNumbers = Object.keys(entry.searchLineTextProccess).sort(
        (a, b) => a - b
      );
      reportContent += `  Знайдено входження в рядках (${foundLineNumbers.length}):\n`;
      foundLineNumbers.forEach((lineNum) => {
        let termInfo = [];
        for (let term in entry.searchLineTextProccess[lineNum].terms) {
          termInfo.push(
            `${term} – ${entry.searchLineTextProccess[lineNum].terms[term]}`
          );
        }
        reportContent += `    Рядок ${lineNum} - ${
          entry.searchLineTextProccess[lineNum].lineText
        } (кількість входжень: ${termInfo.join(", ")})\n`;
      });
      reportContent += `  Загальна кількість входжень: ${entry.searchFileNumbersProccess}\n`;
      reportContent += `  Знайдені входження по термінах:\n`;
      for (let term in entry.searchEnteringFound) {
        reportContent += `    ${term} (кількість: ${entry.searchEnteringFound[term]})\n`;
      }
      if (entry.searchEnteringNotFound.length > 0) {
        reportContent += `  Не знайдено наступні терміни: ${entry.searchEnteringNotFound.join(
          ", "
        )}\n`;
      }
    } else {
      reportContent += `  У файлі не знайдено жодного з введених текстів.\n`;
    }
    reportContent += "\n";
  });
  return reportContent;
}

/**
 * Виводить короткий звіт в консоль
 * (Перенесено з printShortReport з index.js)
 */
function printShortReport(searchDataProccess) {
  console.log("\nПроцес обробки пошуку пройшов успішно!");
  console.log("Процес обробки пошуку записано в файл: report.txt!\n");

  searchDataProccess.forEach((entry) => {
    if (entry.searchTxtYesNoProccess === "No") {
      console.log(
        `У файлі ${entry.searchFileNamesProccess} не знайдено жодного введення!`
      );
    } else {
      if (entry.searchEnteringNotFound.length > 0) {
        console.log(
          `У файлі ${
            entry.searchFileNamesProccess
          } не знайдено наступні слова: ${entry.searchEnteringNotFound.join(
            ", "
          )}`
        );
      }
      console.log(
        `У файлі ${entry.searchFileNamesProccess} знайдено наступні слова:`
      );
      console.log(`Загальна кількість: (${entry.searchFileNumbersProccess})`);
      for (let term in entry.searchEnteringFound) {
        console.log(
          `- ${term} (кількість: ${entry.searchEnteringFound[term]})`
        );
      }
      console.log("");
    }
  });
  console.log("");
}

// ======================================================
// 2. ОСНОВНІ ФУНКЦІЇ (адаптовані)
// ======================================================

/**
 * Адаптована функція searchingTxt (v2.0.0)
 * Виконує пошук на основі переданих параметрів.
 */
async function searchingTxt(searchQuery, method, caseSensitive, callback) {
  // 1. Перевірка файлів (логіка з searchingTxt)
  if (!isDirectoryExists(defDir)) {
    console.log('Папка "def" не існує.');
    writeLog('Папка "def" не існує.');
    return callback([]); // Повертаємо порожній результат
  }
  const allFiles = fs.readdirSync(defDir);
  const rscFiles = allFiles.filter((file) => file.endsWith(".rsc"));
  if (rscFiles.length === 0) {
    console.log("Не знайдено жодного файлу з розширенням .rsc!");
    writeLog("Відсутні файли з розширенням .rsc");
    return callback([]); // Повертаємо порожній результат
  }

  // 2. Валідація вводу (логіка з searchingTxt)
  if (!isValidSearchInput(searchQuery)) {
    console.log("Текст для пошуку не може містити лише розділові знаки!");
    writeLog(
      "Некоректний ввід: текст містить лише розділові знаки і/або пробіли"
    );
    return callback([]); // Повертаємо порожній результат
  }

  // 3. Формування термінів (логіка з searchingTxt)
  let terms = [];
  if (method === "1") {
    // "symbol"
    const validSymbolInputRegex = /^(\s*"[^"]+"\s*)+$/;
    if (!validSymbolInputRegex.test(searchQuery)) {
      console.log('Введені значення повинні бути в "лапках"!');
      writeLog(
        "Некоректний ввід: для методу 1 всі значення мають бути в окремих лапках"
      );
      return callback([]);
    }
    const quoteRegex = /"([^"]+)"/g;
    let match;
    while ((match = quoteRegex.exec(searchQuery)) !== null) {
      terms.push(match[1]);
    }
  } else {
    // "word"
    terms = searchQuery
      .split(",")
      .map((term) => term.trim())
      .filter((term) => term !== "");
    if (terms.length === 0) {
      console.log("Введіть текст для пошуку!");
      writeLog("Некоректний ввід: порожній масив термінів");
      return callback([]);
    }
  }

  // 4. Формування Regex (логіка з searchingTxt)
  let regexes = [];
  if (method === "1") {
    // "symbol"
    regexes = terms.map((term) => {
      const flags = caseSensitive ? "g" : "gi"; // <-- ВИПРАВЛЕННЯ
      const escapedTerm = escapeRegex(term);
      return { term, regex: new RegExp(escapedTerm, flags) }; // <-- ВИПРАВЛЕННЯ
    });
  } else {
    // "word"
    regexes = terms.map((term) => {
      const flags = caseSensitive ? "g" : "gi";
      return {
        term,
        regex: new RegExp(
          `(?:^|[\\s.,!?;:\\-_=])${term}(?=[\\s.,!?;:\\-_=]|$)`,
          flags
        ),
      };
    });
  }

  // 5. Виконання пошуку (логіка з startSearchProcessing)
  // (Ми виконуємо "глибокий" пошук одразу)
  let searchDataProccess = [];
  let processComplited = 0;

  const filePromises = rscFiles.map((file) =>
    processFile(file, regexes, defDir)
  );
  const results = await Promise.allSettled(filePromises);

  results.forEach((result) => {
    if (result.status === "fulfilled") {
      const fileReport = result.value;
      if (fileReport.searchTxtYesNoProccess === "Yes") {
        processComplited++;
      }
      searchDataProccess.push(fileReport);
    }
  });

  // 6. Визначення не знайдених термінів (логіка з startSearchProcessing)
  searchDataProccess.forEach((fileReport) => {
    terms.forEach((term) => {
      if (!fileReport.searchEnteringFound[term]) {
        fileReport.searchEnteringNotFound.push(term);
      }
    });
  });

  // 7. Запис звіту (логіка з startSearchProcessing)
  const reportContent = generateDetailedReport(
    searchDataProccess,
    rscFiles,
    method,
    caseSensitive,
    searchQuery
  );
  writeReport(reportContent); // Використовуємо нашу модульну функцію

  // 8. Вивід в консоль (логіка з startSearchProcessing)
  printShortReport(searchDataProccess);

  // 9. Передача результатів в index.js
  if (processComplited > 0) {
    // Ми передаємо детальні результати (searchDataProccess) у callback
    // `startSearchProcessing` (наступна функція) їх обробить
    callback(searchDataProccess);
  } else {
    console.log("Пошук завершено. Нічого не знайдено.");
    writeLog("Пошук завершено, нічого не знайдено.");
    callback([]); // Повертаємо порожній масив, щоб index.js повернувся в меню
  }
}

/**
 * Адаптована функція startSearchProcessing (v2.0.0)
 * Тепер вона лише форматує результати для `replace`/`delete`
 * і запитує користувача про наступний крок.
 */
function startSearchProcessing(searchResults, callback) {
  // searchResults - це 'searchDataProccess'
  console.log("\nЗапуск обробки результатів пошуку...");
  writeLog("Обробка результатів пошуку розпочата");

  if (!hasSearchResults(searchResults)) {
    console.log("Жоден з введених текстів не знайдено у жодному з файлів!");
    writeReport("Жоден з введених текстів не знайдено у жодному з файлів!");
    return [];
  }

  // Створюємо спрощений масив, який очікує `index.js` для `replace`
  let processedResults = [];
  searchResults.forEach((fileReport) => {
    if (fileReport.searchTxtYesNoProccess === "Yes") {
      Object.entries(fileReport.searchEnteringFound).forEach(
        ([term, count]) => {
          processedResults.push({
            file: fileReport.searchFileNamesProccess,
            term: term,
            count: count,
          });
        }
      );
    }
  });

  // Запит наступної дії (логіка з startSearchProcessing)
  getUserInput("Продовжити (заміна) - 1, нове меню - 2\n> ", (answer) => {
    if (answer === "1") {
      // Повертаємо відформатовані дані
      callback(processedResults);
    } else {
      // Повертаємо порожній масив, щоб `index.js` повернувся в меню
      callback([]);
    }
  });
}

module.exports = { searchingTxt, startSearchProcessing };
