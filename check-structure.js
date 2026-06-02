// Этот скрипт не зависит от package.json
console.log('🔍 ПРОВЕРКА СТРУКТУРЫ ПРОЕКТА');
console.log('=============================\n');

const fs = require('fs');
const path = require('path');

// Безопасная проверка существования файла
function safeExists(filepath) {
    try {
        return fs.existsSync(filepath);
    } catch {
        return false;
    }
}

// Безопасное чтение директории
function safeReadDir(dirpath) {
    try {
        return fs.readdirSync(dirpath)
            .filter(item => !['node_modules', '.git'].includes(item))
            .sort();
    } catch {
        return [];
    }
}

const projectDir = __dirname;
console.log('📍 Проект:', path.basename(projectDir));
console.log('📂 Путь:', projectDir);
console.log();

console.log('📊 СОДЕРЖИМОЕ КОРНЕВОЙ ПАПКИ:\n');

const rootItems = safeReadDir(projectDir);
rootItems.forEach(item => {
    const itemPath = path.join(projectDir, item);
    let type = '❓';
    
    try {
        const stats = fs.statSync(itemPath);
        type = stats.isDirectory() ? '📁 ПАПКА' : '📄 ФАЙЛ';
    } catch {
        type = '❌ ОШИБКА';
    }
    
    console.log(`   ${type} ${item}`);
});

console.log('\n🔍 ПРОВЕРКА КЛЮЧЕВЫХ КОМПОНЕНТОВ:\n');

// Проверяем backend
const backendPath = path.join(projectDir, 'backend');
if (safeExists(backendPath)) {
    console.log('✅ BACKEND найден');
    const backendItems = safeReadDir(backendPath);
    console.log(`   📁 Папок/файлов: ${backendItems.length}`);
    
    // Проверяем ключевые элементы backend
    ['package.json', 'src', 'app.js', 'index.js', 'server.js', 'main.py', 'requirements.txt'].forEach(file => {
        const exists = safeExists(path.join(backendPath, file));
        console.log(`   ${exists ? '✅' : '❌'} ${file}`);
    });
} else {
    console.log('❌ BACKEND не найден');
}

console.log();

// Проверяем frontend
const frontendPath = path.join(projectDir, 'frontend');
if (safeExists(frontendPath)) {
    console.log('✅ FRONTEND найден');
    const frontendItems = safeReadDir(frontendPath);
    console.log(`   📁 Папок/файлов: ${frontendItems.length}`);
    
    // Проверяем ключевые элементы frontend
    ['package.json', 'src', 'public', 'index.html', 'App.js', 'App.jsx', 'main.js', 'main.ts'].forEach(file => {
        const exists = safeExists(path.join(frontendPath, file));
        console.log(`   ${exists ? '✅' : '❌'} ${file}`);
    });
} else {
    console.log('❌ FRONTEND не найден');
}

console.log('\n=============================');
console.log('🎉 АНАЛИЗ ЗАВЕРШЕН!');
console.log('\n📝 ДАЛЬНЕЙШИЕ ДЕЙСТВИЯ:');
console.log('1. Для детального анализа backend:');
console.log('   node scripts/analyze-backend.js ./backend');
console.log('2. Для детального анализа frontend:');
console.log('   node scripts/analyze-frontend.js ./frontend');