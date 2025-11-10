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
      getUserInput("Створити новий шаблон? (1 - Так, 2 - Ні)", (choice) => {
        if (choice === "1") {
          createTemplate(() => choiceTemplate(callback));
        } else {
          callback(null);
        }
      });
      return;
    }
    templates = fs
      .readFileSync(templatePath, "utf8")
      .split("\n")
      .filter(Boolean);
  } catch (err) {
    console.error(`Помилка читання template.txt: ${err.message}`);
    writeLog(`Помилка читання template.txt: ${err.message}`);
    return callback(null);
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

    const chosenLine = templates[choiceIndex];
    const parts = chosenLine.split(",").map((p) => p.trim());
    const rules = [];

    function askForPart(index) {
      if (index >= parts.length) {
        writeLog(`Згенеровано ${rules.length} правил із шаблону.`);
        callback(rules);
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
        console.log(
          `Помилка: Частина шаблону "${part}" не містить маркера (XXX або "").`
        );
        return askForPart(index + 1);
      }

      // Запитуємо у користувача нове значення
      getUserInput(`${part}: > `, (newValue) => {
        const findRegex = new RegExp(`(${escapeRegex(prefix)})[^ \n\r,]+`, "g");
        const replaceString = `$1${newValue}`;

        rules.push({ findRegex, replaceString });

        askForPart(index + 1);
      });
    }

    askForPart(0);
  });
}

module.exports = { createTemplate, choiceTemplate };
