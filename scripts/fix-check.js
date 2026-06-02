#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

console.log('🔍 Проверка package.json файлов...\n');

// Проверяем корневой package.json
const rootPackagePath = path.join(__dirname, '..', 'package.json');
console.log('1. Корневой package.json:');

if (fs.existsSync(rootPackagePath)) {
  try {
    const content = fs.readFileSync(rootPackagePath, 'utf8');
    const json = JSON.parse(content);
    console.log('   ✅ Валидный JSON');
    console.log(`   📦 Имя: ${json.name || 'не указано'}`);
    console.log(`   🏷️ Версия: ${json.version || 'не указана'}`);
  } catch (error) {
    console.log(`   ❌ Ошибка парсинга: ${error.message}`);
    console.log('\nПопробуйте исправить ошибку в package.json.');
    console.log('Общие проблемы:');
    console.log('- Лишние запятые в конце объектов/массивов');
    console.log('- Кавычки вместо двойных кавычек');
    console.log('- Отсутствующие кавычки в ключах');
  }
} else {
  console.log('   ⚠️ Файл не найден');
}

// Проверяем package.json в scripts
const scriptsPackagePath = path.join(__dirname, 'package.json');
console.log('\n2. package.json в scripts/:');

if (fs.existsSync(scriptsPackagePath)) {
  try {
    const content = fs.readFileSync(scriptsPackagePath, 'utf8');
    const json = JSON.parse(content);
    console.log('   ✅ Валидный JSON');
  } catch (error) {
    console.log(`   ❌ Ошибка парсинга: ${error.message}`);
  }
} else {
  console.log('   ⚠️ Файл не найден');
}

// Предлагаем решение
console.log('\n⚡ БЫСТРОЕ РЕШЕНИЕ:');
console.log('1. Удалите "type": "module" из package.json если он есть');
console.log('2. Убедитесь, что в package.json валидный JSON');
console.log('3. Попробуйте запустить скрипт напрямую без package.json');