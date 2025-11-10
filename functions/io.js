const readline = require('readline');
const { writeLog } = require('./report');

// Ініціалізація інтерфейсу вводу/виводу
const rl = readline.createInterface({
	input: process.stdin,
	output: process.stdout
});

let isInputProcessing = false; // Запобігання дублюванню вводу

// Функція отримання вводу від користувача
function getUserInput(promptMessage, callback) {
	if (isInputProcessing) return;
	isInputProcessing = true;

	process.stdout.write(`${promptMessage}\n> `);
	rl.once('line', (input) => {
		const trimmedInput = input.trim();
		console.log(`[DEBUG] Отримано введення: ${trimmedInput}`);
		writeLog(`Користувач ввів: ${trimmedInput}`);
		isInputProcessing = false;
		callback(trimmedInput);
	});
}

// Функція закриття інтерфейсу вводу
function closeInput() {
	rl.close();
	writeLog("Інтерфейс вводу закрито");
}

module.exports = { rl, getUserInput, closeInput };