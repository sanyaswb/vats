const fs = require("fs");
const path = require("path");
const { writeReport, writeLog } = require("./report");
const { getUserInput } = require("./io"); // Правильний імпорт

// Правильний шлях до template.txt у корені проекту
const templatePath = path.join(__dirname, "../template.txt");

/**
 * Допоміжна функція для екранування символів Regex
 */
function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Функція створення шаблону (v4.0.0)
 * Тепер вона просто зберігає рядок, який ви вводите.
 */
function createTemplate(callback) {
  console.log(
    "\nВведіть новий рядок шаблону (напр., 'user=XXX, password=\"\"'):"
  );
  getUserInput("", (templateContent) => {
    if (templateContent.trim() === "") {
      console.log("Шаблон не може бути порожнім.");
      return createTemplate(callback);
    }

    try {
      fs.appendFileSync(templatePath, `${templateContent}\n`);
      writeReport(`Створено шаблон: ${templateContent}`);
      writeLog(`Створено шаблон: ${templateContent}`);
      console.log(`Шаблон "${templateContent}" створено успішно!`);
    } catch (err) {
      console.error(`Помилка запису у template.txt: ${err.message}`);
      writeLog(`Помилка запису у template.txt: ${err.message}`);
    }
    // Повертаємось до вибору шаблонів
    choiceTemplate(callback);
  });
}

/**
 * Функція вибору шаблону (v4.0.0)
 * Реалізує логіку "Пошук-та-Заміна за Шаблоном".
 */
function choiceTemplate(callback) {
  console.log("\nДоступні шаблони:");
  let templates;
  try {
    if (
      !fs.existsSync(templatePath) ||
      fs.readFileSync(templatePath, "utf8").trim() === ""
    ) {
      console.log("Немає доступних шаблонів.");
      // Пропонуємо створити перший шаблон
      getUserInput("Створити новий шаблон? (1 - Так, 2 - Ні)", (choice) => {
        if (choice === "1") {
          // Після створення, ми знову запускаємо вибір
          createTemplate(() => choiceTemplate(callback));
        } else {
          callback(null); // Користувач відмовився, повертаємо null
        }
      });
      return; // Зупиняємо виконання тут
    }
    templates = fs
      .readFileSync(templatePath, "utf8")
      .split("\n")
      .filter(Boolean);
  } catch (err) {
    console.error(`Помилка читання template.txt: ${err.message}`);
    writeLog(`Помилка читання template.txt: ${err.message}`);
    return callback(null); // Повертаємо null у разі помилки
  }

  templates.forEach((template, index) =>
    console.log(`${index + 1}. ${template}`)
  );

  console.log("\nОберіть шаблон за номером:");
  getUserInput("", (choice) => {
    const choiceIndex = parseInt(choice, 10) - 1;
    if (
      isNaN(choiceIndex) ||
      choiceIndex < 0 ||
      choiceIndex >= templates.length
    ) {
      console.log("Помилка вводу! Виберіть існуючий шаблон.");
      return choiceTemplate(callback);
    }

    const chosenLine = templates[choiceIndex]; // напр., "clientXXX, o100_XXX"
    const parts = chosenLine.split(",").map((p) => p.trim()); // напр., ["clientXXX", "o100_XXX"]
    const rules = []; // Тут ми збережемо наші правила { findRegex, replaceString }

    // Нам потрібен асинхронний цикл для опитування користувача
    // Ми робимо це через рекурсивну функцію
    function askForPart(index) {
      if (index >= parts.length) {
        // Ми опитали всі частини, завершуємо.
        writeLog(`Згенеровано ${rules.length} правил із шаблону.`);
        callback(rules); // Повертаємо готовий масив правил
        return;
      }

      const part = parts[index]; // напр., "password=XXX"
      let marker = "";
      let prefix = "";

      // Визначаємо, який маркер використовується (XXX чи "")
      if (part.includes("XXX")) {
        marker = "XXX";
        prefix = part.replace("XXX", "");
      } else if (part.includes('""')) {
        marker = '""';
        prefix = part.replace('""', "");
      } else {
        // Немає маркера, це невалідний шаблон
        console.log(
          `Помилка: Частина шаблону "${part}" не містить маркера (XXX або "").`
        );
        // Переходимо до наступної частини
        return askForPart(index + 1);
      }

      // Запитуємо у користувача нове значення
      getUserInput(`${part}: > `, (newValue) => {
        // Генеруємо правило (як у вашому прикладі з password=)
        // (prefix)(anything_not_a_space_or_comma)
        const findRegex = new RegExp(`(${escapeRegex(prefix)})[^ \n\r,]+`, "g");
        // Замінюємо на: (Group 1: префікс) + (нове значення)
        const replaceString = `$1${newValue}`;

        rules.push({ findRegex, replaceString });

        // Асинхронно запитуємо наступну частину
        askForPart(index + 1);
      });
    }

    // Запускаємо цикл з першого елемента (індекс 0)
    askForPart(0);
  });
}

module.exports = { createTemplate, choiceTemplate };
