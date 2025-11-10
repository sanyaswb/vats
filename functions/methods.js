const { writeReport, writeLog } = require("./report");
const { getUserInput } = require("./io");

// Функція вибору методу пошуку
function choiceMethod(callback) {
  console.log("\nОбери метод пошуку тексту:");
  console.log("(Пошук символів - введіть: 1)");
  console.log("(Пошук слів - введіть: 2)");

  getUserInput("Введіть номер методу", (choice) => {
    if (!["1", "2"].includes(choice)) {
      console.log("Так можна і в піхоту попасти… МЕТОД!");
      return choiceMethod(callback);
    }

    writeReport(`Обраний метод: ${choice}`);
    writeLog(`Користувач обрав метод пошуку: ${choice}`);
    console.log(
      `Метод ${choice} обрано! Здійснюватиметься пошук: ${
        choice === "1" ? "символів" : "слів"
      }.`
    );

    // Запитуємо про чутливість до регістру
    getUserInput(
      "Увімкнути чутливість до регістру? (1 - Так, 2 - Ні)",
      (sensitivityChoice) => {
        if (!["1", "2"].includes(sensitivityChoice)) {
          console.log("Помилка! Введіть 1 (Так) або 2 (Ні)");
          return choiceMethod(callback);
        }

        const caseSensitive = sensitivityChoice === "1";
        writeLog(
          `Чутливість до регістру: ${caseSensitive ? "УВІМКНЕНО" : "ВИМКНЕНО"}`
        );

        callback(choice, caseSensitive);
      }
    );
  });
}

module.exports = { choiceMethod };
