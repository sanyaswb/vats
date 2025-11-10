const {
  isValidChoice,
  isReplacementTextEmpty,
  hasSearchResults,
} = require("./functions/check");

const { getUserInput, closeInput } = require("./functions/io");
const { writeReport, writeLog } = require("./functions/report");
const { choiceMethod } = require("./functions/methods");
const { resetFiles } = require("./functions/files");
const { searchingTxt, startSearchProcessing } = require("./functions/search");
const { textReplacement, replaceByRules } = require("./functions/replace");
const { deleteText } = require("./functions/delete");
const { choiceTemplate } = require("./functions/templates");
const { generateCertificates } = require("./functions/certificate");

const textRRVersion = "textReplaceRsc v1.0.1";

function playTextReplaceRsc() {
  console.clear();
  writeLog(`Програма запущена. Версія: ${textRRVersion}`);
  choiceSection();
}

function choiceSection() {
  console.log("\nБажаю здоров’я! Обери розділ:");
  console.log("========================");
  console.log("1 - Пошук тексту");
  console.log("2 - Обрати шаблон");
  console.log("3 - Reset");
  console.log("4 - Створити сертифікат");
  console.log("========================");

  getUserInput("Введіть номер розділу", handleChoice);
}

function handleChoice(choice) {
  if (!isValidChoice(choice, ["1", "2", "3", "4"])) {
    console.log("Так можна і в піхоту попасти… ОБЕРИ РОЗДІЛ!");
    return choiceSection();
  }

  writeReport(`Обраний розділ: ${choice}`);
  writeLog(`Користувач обрав розділ: ${choice}`);

  const actions = {
    1: () => choiceMethod(handleSearch),
    2: () => choiceTemplate(handleTemplateReplace),
    3: () => {
      resetFiles();
      choiceSection();
    },
    4: () => generateCertificates(choiceSection),
  };
  actions[choice]();
}

function handleTemplateReplace(rules) {
  if (rules === null) {
    console.log("[INFO] Створення/вибір шаблону скасовано.");
    return choiceSection();
  }
  if (rules.length === 0) {
    console.log("[INFO] Не згенеровано жодного правила для заміни.");
    return choiceSection();
  }
  replaceByRules(rules, () => {
    choiceSection();
  });
}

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
            choiceSection();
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

process.on("SIGINT", () => {});

playTextReplaceRsc();

module.exports = { playTextReplaceRsc, choiceSection };
