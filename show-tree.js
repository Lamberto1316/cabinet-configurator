// show-tree.js
const fs = require('fs');
const path = require('path');

console.log('📁 СТРУКТУРА ПРОЕКТА cabinet-configurator\n');
console.log('Текущая директория:', process.cwd());
console.log('='.repeat(50));

function printDir(dir, prefix = '', isLast = true, depth = 0) {
  if (depth > 4) return; // Ограничиваем глубину
  
  try {
    // Получаем и фильтруем содержимое
    const items = fs.readdirSync(dir)
      .filter(item => {
        // Игнорируем стандартные папки
        const ignore = ['node_modules', '.git', 'dist', 'build', '.next'];
        return !ignore.includes(item);
      })
      .sort((a, b) => {
        // Сначала папки, потом файлы
        const aPath = path.join(dir, a);
        const bPath = path.join(dir, b);
        const aIsDir = fs.statSync(aPath).isDirectory();
        const bIsDir = fs.statSync(bPath).isDirectory();
        
        if (aIsDir && !bIsDir) return -1;
        if (!aIsDir && bIsDir) return 1;
        return a.localeCompare(b);
      });

    // Выводим каждый элемент
    items.forEach((item, index) => {
      const isLastItem = index === items.length - 1;
      const itemPath = path.join(dir, item);
      
      try {
        const stats = fs.statSync(itemPath);
        const isDirectory = stats.isDirectory();
        
        // Выбираем иконку
        let icon = '📄';
        if (isDirectory) {
          const dirIcons = {
            'backend': '🔧 BACKEND',
            'frontend': '🎨 FRONTEND',
            'src': '📁✨',
            'public': '📁🌐',
            'components': '📁⚛️',
            'api': '📁🔌',
            'utils': '📁🛠️',
            'styles': '📁🎨',
            'scripts': '📁🛠️',
            'config': '📁⚙️',
            'models': '📁🗃️',
            'migrations': '📁🔄',
            'tests': '📁🧪'
          };
          icon = dirIcons[item] || '📁';
        } else {
          const ext = path.extname(item);
          const fileIcons = {
            '.js': '📄 JS',
            '.jsx': '⚛️ JSX',
            '.ts': '📘 TS',
            '.tsx': '⚛️📘 TSX',
            '.json': '📋 JSON',
            '.md': '📝 MD',
            '.py': '🐍 PY',
            '.html': '🌐 HTML',
            '.css': '🎨 CSS',
            '.scss': '🎨 SCSS',
            '.env': '🔐 ENV',
            'package.json': '📦 PACKAGE',
            'README': '📖 README'
          };
          
          for (const [key, value] of Object.entries(fileIcons)) {
            if (item.includes(key)) {
              icon = value;
              break;
            }
          }
        }
        
        console.log(`${prefix}${isLast ? '└── ' : '├── '}${icon} ${item}`);
        
        // Если это директория и не слишком глубокая вложенность
        if (isDirectory && depth < 3) {
          printDir(itemPath, prefix + (isLast ? '    ' : '│   '), isLastItem, depth + 1);
        }
      } catch (err) {
        console.log(`${prefix}${isLast ? '└── ' : '├── '}❌ ${item} (ошибка доступа)`);
      }
    });
  } catch (error) {
    console.log(`${prefix}└── ❌ Ошибка чтения директории: ${error.message}`);
  }
}

// Выводим дерево
printDir(process.cwd());

// Добавляем статистику
console.log('\n' + '='.repeat(50));
console.log('📊 БЫСТРАЯ СТАТИСТИКА:');

function countItems(dir) {
  let files = 0;
  let dirs = 0;
  
  try {
    const items = fs.readdirSync(dir);
    
    for (const item of items) {
      const itemPath = path.join(dir, item);
      
      // Пропускаем игнорируемые папки
      if (['node_modules', '.git', 'dist', 'build'].includes(item)) {
        continue;
      }
      
      try {
        const stats = fs.statSync(itemPath);
        if (stats.isDirectory()) {
          dirs++;
          const subCount = countItems(itemPath);
          files += subCount.files;
          dirs += subCount.dirs;
        } else {
          files++;
        }
      } catch {
        // Пропускаем ошибки доступа
      }
    }
  } catch {
    // Пропускаем ошибки
  }
  
  return { files, dirs };
}

const stats = countItems(process.cwd());
console.log(`   📁 Директорий: ${stats.dirs}`);
console.log(`   📄 Файлов: ${stats.files}`);
console.log(`   📊 Всего: ${stats.dirs + stats.files}`);

// Проверяем наличие ключевых папок
console.log('\n🔍 КЛЮЧЕВЫЕ ПАПКИ:');
['backend', 'frontend', 'src', 'public', 'components', 'api'].forEach(folder => {
  const exists = fs.existsSync(path.join(process.cwd(), folder));
  console.log(`   ${exists ? '✅' : '❌'} ${folder}`);
});

console.log('\n🎉 Готово! Для детального анализа используйте:');
console.log('   node analyze-backend.js ./backend');
console.log('   node analyze-frontend.js ./frontend');