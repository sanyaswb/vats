// Файл: functions/check.js
const fs = require("fs");
const path = require("path");

// Перевірка, чи вибір користувача є допустимим
function isValidChoice(choice, validOptions) {
  return validOptions.includes(choice);
}

// Перевірка, чи текст для заміни є порожнім
function isReplacementTextEmpty(text) {
  return text.trim() === "";
}

// Перевірка, чи існує директорія
function isDirectoryExists(directoryPath) {
  return fs.existsSync(directoryPath);
}

// Перевірка, чи існує файл
function isFileExists(filePath) {
  return fs.existsSync(filePath);
}

// Перевірка, чи існують файли у директорії
function isFilesExist(files) {
  return files.length > 0;
}

// Перевірка, чи текст для пошуку є допустимим
function isValidSearchInput(input) {
  return input.trim().length > 0;
}

// --- ВИПРАВЛЕНО ---
// Перевірка, чи є знайдені результати пошуку
function hasSearchResults(searchResults) {
  // **ЗМІНА:** Тепер ми перевіряємо, що це масив і його довжина більша за 0.
  return Array.isArray(searchResults) && searchResults.length > 0;
}
// ------------------

// Перевірка, чи введений метод пошуку є допустимим (1 або 2)
function isValidSearchMethod(choice) {
  return ["1", "2"].includes(choice);
}

// Перевірка, чи можна виконати скидання файлів
function canResetFiles(backupPath) {
  return fs.existsSync(backupPath) && fs.readdirSync(backupPath).length > 0;
}

module.exports = {
  isValidChoice,
  isReplacementTextEmpty,
  isDirectoryExists,
  isFileExists,
  isFilesExist,
  isValidSearchInput,
  hasSearchResults,
  isValidSearchMethod,
  canResetFiles,
};
