const fs = require("fs");
const path = require("path");
const { writeReport, writeLog } = require("./report");
const { getUserInput } = require("./io");
const { defDir, documentsDir, ipMapping } = require("../config");

function padNumber(num) {
  return String(num).padStart(3, "0");
}

/**
 * Головна функція генератора сертифікатів (v5.0.0)
 * Реалізує логіку "Перший номер + Кількість" та заміну за Regex.
 */
function generateCertificates(callback) {
  console.log("\n--- Генератор Сертифікатів ---");

  getUserInput(
    "Який ПЕРШИЙ сертифікат бажаєте створити? (напр., 5)",
    (startNumStr) => {
      const startNum = parseInt(startNumStr, 10);
      if (isNaN(startNum) || startNum <= 0) {
        console.log("Помилка! Введіть дійсний номер (напр., 5 або 10).");
        return generateCertificates(callback);
      }

      getUserInput("Введіть КІЛЬКІСТЬ сертифікатів: (напр., 3)", (countStr) => {
        const count = parseInt(countStr, 10);
        if (isNaN(count) || count <= 0) {
          console.log("Помилка! Введіть дійсну кількість (напр., 1 або 3).");
          return generateCertificates(callback);
        }

        const endNum = startNum + count - 1;

        console.log(
          `\nРозпочинаю генерацію ${count} сертифікатів (від ${startNum} до ${endNum})...`
        );

        for (let i = startNum; i <= endNum; i++) {
          const certNum = i;
          const paddedNum = padNumber(certNum);
          const ip = ipMapping[String(certNum)];

          if (!ip) {
            console.error(
              `ПОМИЛКА: Не знайдено IP для сертифікату №${certNum} у config.js (ipMapping).`
            );
            writeError(`Генерація: Не знайдено IP для №${certNum}`);
            continue;
          }

          const outputDirName = `o100_${paddedNum}`;
          const outputDir = path.join(documentsDir, outputDirName);
          if (!fs.existsSync(outputDir)) {
            fs.mkdirSync(outputDir, { recursive: true });
          }

          const rules = [
            {
              find: /client\d{3}/g,
              replace: `client${paddedNum}`,
            },
            {
              find: /o100_\d{3}/g,
              replace: `o100_${paddedNum}`,
            },
            {
              find: /192\.168\.\d+\./g,
              replace: `${ip}.`,
            },
          ];

          const sourceFiles = fs
            .readdirSync(defDir)
            .filter((f) => f.endsWith(".rsc"));

          for (const file of sourceFiles) {
            const sourcePath = path.join(defDir, file);
            let content = fs.readFileSync(sourcePath, "utf8");

            for (const rule of rules) {
              content = content.replace(rule.find, rule.replace);
            }

            let outputFileName = file;
            if (file === "client001.rsc") {
              outputFileName = `client${paddedNum}.rsc`;
            }

            const outputPath = path.join(outputDir, outputFileName);
            fs.writeFileSync(outputPath, content, "utf8");
          }

          console.log(`... Створено та налаштовано папку: ${outputDirName}`);
          writeLog(`Генератор: Створено ${outputDirName} з IP ${ip}`);
        }

        console.log(`\nГенерація ${count} сертифікатів завершена!`);
        writeReport(
          `Генерація: Створено ${count} сертифікатів (від ${startNum} до ${endNum}).`
        );

        callback();
      });
    }
  );
}

module.exports = { generateCertificates };
