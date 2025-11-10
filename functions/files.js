const fs = require("fs");
const path = require("path");
const { writeReport, writeLog } = require("./report");
const { isFileExists, isDirectoryExists } = require("./check");

// **ЗМІНА:** Імпортуємо шляхи з config.js
const { documentsDir, backupDir } = require("../config");

// Функція копіювання файлів
function copyFile(fileName, destinationFolder) {
  console.log("\nЗапуск процесу копіювання файлів...");
  writeLog(`Копіювання файлу ${fileName} у папку ${destinationFolder}`);

  // **ЗМІНА:** Використовуємо documentsDir
  const sourcePath = path.join(documentsDir, fileName);
  const destinationPath = path.join(documentsDir, destinationFolder, fileName);

  if (!isFileExists(sourcePath)) {
    console.log(`Файл ${fileName} не знайдено!`);
    writeLog(`Помилка: файл ${fileName} не знайдено`);
    return;
  }

  // **ЗМІНА:** Використовуємо documentsDir
  fs.mkdirSync(path.join(documentsDir, destinationFolder), { recursive: true });
  fs.copyFileSync(sourcePath, destinationPath);

  console.log(`Файл ${fileName} скопійовано у ${destinationFolder}`);
  writeReport(`Файл ${fileName} скопійовано у ${destinationFolder}`);
}

// Функція перейменування файлів
function renameClient(oldName, newName) {
  console.log("\nЗапуск процесу перейменування файлу...");
  writeLog(`Перейменування файлу ${oldName} -> ${newName}`);

  // **ЗМІНА:** Використовуємо documentsDir
  const oldPath = path.join(documentsDir, oldName);
  const newPath = path.join(documentsDir, newName);

  if (!isFileExists(oldPath)) {
    console.log(`Файл ${oldName} не знайдено!`);
    writeLog(`Помилка: файл ${oldName} не знайдено`);
    return;
  }

  fs.renameSync(oldPath, newPath);
  console.log(`Файл ${oldName} перейменовано -> ${newName}`);
  writeReport(`Файл ${oldName} перейменовано -> ${newName}`);
}

// Функція скидання файлів у вихідний стан
function resetFiles() {
  console.log("\nЗапуск процесу скидання файлів...");
  writeLog("Розпочато скидання файлів (/data)");

  // **ЗМІНА:** Використовуємо backupDir
  if (!isDirectoryExists(backupDir)) {
    console.log("Папка /backup відсутня! Неможливо скинути файли.");
    writeLog("Помилка: папка /backup відсутня");
    return;
  }

  // **ЗМІНА:** Переконуємось, що /data існує
  if (!isDirectoryExists(documentsDir)) {
    console.log("Папка /data ще не створена. Скидання не потрібне.");
    writeLog("Папка /data не існує, скидання не потрібне.");
    return;
  }

  // **ЗМІНА:** Чистимо /data (documentsDir)
  fs.readdirSync(documentsDir).forEach((file) => {
    if (file.endsWith(".rsc")) {
      fs.unlinkSync(path.join(documentsDir, file));
    }
  });

  // **ЗМІНА:** Копіюємо з /backup (backupDir) -> /data (documentsDir)
  fs.readdirSync(backupDir).forEach((file) => {
    if (file.endsWith(".rsc")) {
      fs.copyFileSync(
        path.join(backupDir, file),
        path.join(documentsDir, file)
      );
    }
  });

  console.log("Файли у /data успішно скинуті до вихідного стану.");
  writeReport("Файли у /data успішно скинуті до вихідного стану.");
  writeLog("Скидання файлів (/data) завершено успішно");
}

module.exports = { copyFile, renameClient, resetFiles };
