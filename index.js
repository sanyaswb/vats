const {
  isValidChoice,
  isReplacementTextEmpty,
  hasSearchResults, // Ми додали це раніше
} = require("./functions/check");

const { getUserInput, closeInput } = require("./functions/io");
const { writeReport, writeLog } = require("./functions/report");
const { choiceMethod } = require("./functions/methods");
const { resetFiles } = require("./functions/files");
const { searchingTxt, startSearchProcessing } = require("./functions/search");

// **ЗМІНА:** Імпортуємо обидві функції
const { textReplacement, replaceByRules } = require("./functions/replace");

const { deleteText } = require("./functions/delete");
const { choiceTemplate } = require("./functions/templates"); // Використовуємо v4.0.0

// Версія програми
const textRRVersion = "textReplaceRsc v1.0.1";

// Функція запуску програми
function playTextReplaceRsc() {
  console.clear();
  console.log(`Версія програми: ${textRRVersion}`);
  writeReport(`==== Детальний звіт ====
Версія програми: ${textRRVersion}`);
  writeLog(`Програма запущена. Версія: ${textRRVersion}`);

  choiceSection();
}

// Функція вибору розділу
function choiceSection() {
  console.log("\nБажаю здоров’я! Обери розділ:");
  console.log("========================");
  console.log("1 - Пошук тексту");
  console.log("2 - Обрати шаблон");
  console.log("3 - Reset");
  console.log("========================");

  getUserInput("Введіть номер розділу", handleChoice);
}

// Обробка вибору користувача
function handleChoice(choice) {
  if (!isValidChoice(choice, ["1", "2", "3"])) {
    console.log("Так можна і в піхоту попасти… ОБЕРИ РОЗДІЛ!");
    return choiceSection();
  }

  writeReport(`Обраний розділ: ${choice}`);
  writeLog(`Користувач обрав розділ: ${choice}`);

  const actions = {
    1: () => choiceMethod(handleSearch),
    // **ЗМІНА:** Викликаємо choiceTemplate (v4.0.0) і передаємо результат
    // у новий обробник handleTemplateReplace
    2: () => choiceTemplate(handleTemplateReplace),
    3: () => {
      resetFiles();
      choiceSection();
    },
  };
  actions[choice]();
}

// **ВИДАЛЕНО:** Стара функція `handleTemplateSearch` видалена.
// **НОВА ФУНКЦІЯ:** Обробка заміни за шаблоном (v4.0.0)
function handleTemplateReplace(rules) {
  if (rules === null) {
    // Помилка (напр., читання template.txt) або користувач натиснув "2 - Ні"
    console.log("[INFO] Створення/вибір шаблону скасовано.");
    return choiceSection();
  }

  if (rules.length === 0) {
    // Користувач обрав шаблон, але не ввів жодного значення (або шаблон був невалідний)
    console.log("[INFO] Не згенеровано жодного правила для заміни.");
    return choiceSection();
  }

  // Запускаємо нову функцію з replace.js
  replaceByRules(rules, () => {
    choiceSection(); // Повертаємось в меню
  });
}

// Обробка звичайного пошуку (залишається без змін)
function handleSearch(method, caseSensitive) {
  getUserInput("Введіть текст для пошуку через кому", (searchQuery) => {
    searchingTxt(searchQuery, method, caseSensitive, (searchDataProccess) => {
      if (hasSearchResults(searchDataProccess)) {
        startSearchProcessing(searchDataProccess, (processedResults) => {
          if (hasSearchResults(processedResults)) {
            getUserInput(
              "Введіть текст(и) для заміни... або ENTER для видалення",
              (replacementQuery) => {
                if (isReplacementTextEmpty(replacementQuery)) {
                  deleteText(searchQuery, method, caseSensitive, () =>
                    choiceSection()
                  );
                } else {
                  textReplacement(
                    searchQuery,
                    replacementQuery,
                    method,
                    caseSensitive,
                    () => {
                      choiceSection();
                    }
                  );
                }
              }
            );
          } else {
            choiceSection(); // Користувач натиснув "2" (нове меню)
          }
        });
      } else {
        console.log("[INFO] Нічого не знайдено за вашим запитом.");
        writeLog("Пошук завершено, нічого не знайдено.");
        choiceSection();
      }
    });
  });
}

// Обробка Ctrl+C
process.on("SIGINT", () => {
  console.log("\n[INFO] Програму зупинено користувачем (Ctrl+C)");
  writeLog("Програму зупинено користувачем (Ctrl+C)");
  closeInput();
  process.exit(0);
});

// Запуск програми
playTextReplaceRsc();

module.exports = { playTextReplaceRsc, choiceSection };
