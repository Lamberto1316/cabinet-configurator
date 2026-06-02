#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

class ProjectStructure {
  constructor() {
    this.ignorePatterns = [
      /node_modules/,
      /\.git/,
      /dist/,
      /build/,
      /\.next/,
      /\.vscode/,
      /\.idea/,
      /coverage/,
      /__pycache__/,
      /\.pytest_cache/,
      /\.env/,
      /\.env\.local/,
      /\.DS_Store/
    ];
    
    this.fileIcons = {
      '.js': '📄',
      '.jsx': '⚛️',
      '.ts': '📘',
      '.tsx': '⚛️📘',
      '.py': '🐍',
      '.json': '📋',
      '.md': '📝',
      '.html': '🌐',
      '.css': '🎨',
      '.scss': '🎨',
      '.svg': '🖼️',
      '.png': '🖼️',
      '.jpg': '🖼️',
      '.ico': '🎯',
      '.gitignore': '👁️',
      '.env': '🔐',
      '.lock': '🔒',
      'package.json': '📦',
      'requirements.txt': '📋🐍',
      'Dockerfile': '🐳',
      'docker-compose': '🐳',
      'README': '📖'
    };
    
    this.folderIcons = {
      'src': '📁✨',
      'public': '📁🌐',
      'components': '📁⚛️',
      'pages': '📁📄',
      'api': '📁🔌',
      'utils': '📁🛠️',
      'hooks': '📁🎣',
      'styles': '📁🎨',
      'config': '📁⚙️',
      'models': '📁🗃️',
      'migrations': '📁🔄',
      'tests': '📁🧪',
      '__tests__': '📁🧪',
      'node_modules': '📦',
      'dist': '📁📦',
      'build': '📁🏗️'
    };
  }

  getIcon(filename, isDirectory) {
    if (isDirectory) {
      for (const [pattern, icon] of Object.entries(this.folderIcons)) {
        if (filename.includes(pattern)) return icon;
      }
      return '📁';
    }
    
    for (const [ext, icon] of Object.entries(this.fileIcons)) {
      if (filename.endsWith(ext)) return icon;
    }
    return '📄';
  }

  shouldIgnore(filepath) {
    return this.ignorePatterns.some(pattern => pattern.test(filepath));
  }

  getFileSize(filepath) {
    try {
      const stats = fs.statSync(filepath);
      if (stats.isDirectory()) return '';
      
      const size = stats.size;
      if (size < 1024) return `${size} B`;
      if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
      return `${(size / (1024 * 1024)).toFixed(1)} MB`;
    } catch {
      return '';
    }
  }

  getFileCount(dir) {
    let count = 0;
    try {
      const items = fs.readdirSync(dir);
      for (const item of items) {
        const itemPath = path.join(dir, item);
        if (this.shouldIgnore(itemPath)) continue;
        
        const stats = fs.statSync(itemPath);
        if (stats.isDirectory()) {
          count += this.getFileCount(itemPath);
        } else {
          count++;
        }
      }
    } catch {}
    return count;
  }

  printTree(dir, prefix = '', isLast = true, maxDepth = 3, currentDepth = 0) {
    if (currentDepth > maxDepth) return;
    
    try {
      const items = fs.readdirSync(dir).sort((a, b) => {
        const aIsDir = fs.statSync(path.join(dir, a)).isDirectory();
        const bIsDir = fs.statSync(path.join(dir, b)).isDirectory();
        if (aIsDir && !bIsDir) return -1;
        if (!aIsDir && bIsDir) return 1;
        return a.localeCompare(b);
      });

      const filteredItems = items.filter(item => {
        return !this.shouldIgnore(path.join(dir, item));
      });

      for (let i = 0; i < filteredItems.length; i++) {
        const item = filteredItems[i];
        const itemPath = path.join(dir, item);
        const isLastItem = i === filteredItems.length - 1;
        const stats = fs.statSync(itemPath);
        const isDirectory = stats.isDirectory();
        const icon = this.getIcon(item, isDirectory);
        
        // Current item line
        console.log(
          prefix + 
          (isLast ? '└── ' : '├── ') + 
          `${icon} ${item}` +
          (isDirectory ? ' 📂' : '') +
          (!isDirectory ? ` (${this.getFileSize(itemPath)})` : '')
        );

        if (isDirectory) {
          const newPrefix = prefix + (isLast ? '    ' : '│   ');
          const fileCount = this.getFileCount(itemPath);
          console.log(newPrefix + `│   📊 ${fileCount} files`);
          
          // Recursively print directory contents
          this.printTree(
            itemPath, 
            newPrefix, 
            isLastItem, 
            maxDepth, 
            currentDepth + 1
          );
        }
      }
    } catch (error) {
      console.log(prefix + '└── ❌ Error reading directory');
    }
  }

  printProjectInfo(rootDir) {
    console.log('\n🚀 PROJECT STRUCTURE ANALYSIS\n');
    
    // Get package.json info
    const packageJsonPath = path.join(rootDir, 'package.json');
    if (fs.existsSync(packageJsonPath)) {
      try {
        const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));
        console.log('📦 Package Info:');
        console.log(`   Name: ${packageJson.name || 'N/A'}`);
        console.log(`   Version: ${packageJson.version || 'N/A'}`);
        console.log(`   Description: ${packageJson.description || 'N/A'}`);
        console.log(`   Main: ${packageJson.main || 'N/A'}`);
        console.log('');
      } catch (error) {
        console.log('   Unable to read package.json\n');
      }
    }

    // Get total file count
    const totalFiles = this.getFileCount(rootDir);
    console.log(`📊 Total Files: ${totalFiles}`);
    
    // Calculate directory sizes
    console.log('\n📁 Directory Sizes:');
    this.calculateDirectorySizes(rootDir);
  }

  calculateDirectorySizes(dir, depth = 0) {
    try {
      const items = fs.readdirSync(dir);
      const dirSizes = [];

      for (const item of items) {
        const itemPath = path.join(dir, item);
        if (this.shouldIgnore(itemPath)) continue;
        
        const stats = fs.statSync(itemPath);
        if (stats.isDirectory()) {
          const fileCount = this.getFileCount(itemPath);
          if (fileCount > 0) {
            dirSizes.push({ name: item, count: fileCount });
          }
        }
      }

      // Sort by file count (descending)
      dirSizes.sort((a, b) => b.count - a.count);
      
      // Print top directories
      dirSizes.slice(0, 5).forEach(dir => {
        const indent = '   '.repeat(depth + 1);
        console.log(`${indent}${this.getIcon(dir.name, true)} ${dir.name}: ${dir.count} files`);
      });
    } catch {}
  }

  analyze(rootDir, options = {}) {
    const { maxDepth = 3, analyzeOnly = false } = options;
    
    if (!analyzeOnly) {
      console.log('🌳 PROJECT STRUCTURE TREE\n');
      console.log('📁 ' + path.basename(rootDir));
      this.printTree(rootDir, '', true, maxDepth);
    }
    
    this.printProjectInfo(rootDir);
  }
}

// CLI Interface
function main() {
  const args = process.argv.slice(2);
  const options = {
    maxDepth: 3,
    analyzeOnly: false
  };
  
  let targetDir = process.cwd();
  
  // Parse command line arguments
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--depth' || arg === '-d') {
      options.maxDepth = parseInt(args[++i]) || 3;
    } else if (arg === '--analyze' || arg === '-a') {
      options.analyzeOnly = true;
    } else if (arg === '--help' || arg === '-h') {
      printHelp();
      process.exit(0);
    } else if (!arg.startsWith('-')) {
      targetDir = path.resolve(arg);
    }
  }

  // Check if directory exists
  if (!fs.existsSync(targetDir)) {
    console.error('❌ Directory does not exist:', targetDir);
    process.exit(1);
  }

  const analyzer = new ProjectStructure();
  analyzer.analyze(targetDir, options);
}

function printHelp() {
  console.log(`
🌳 Project Structure Viewer
===========================

Usage:
  node project-structure.js [directory] [options]

Options:
  -d, --depth <number>   Maximum depth for tree display (default: 3)
  -a, --analyze          Show analysis only (no tree)
  -h, --help             Show this help message

Examples:
  node project-structure.js                    # Current directory
  node project-structure.js ./frontend         # Specific directory
  node project-structure.js -d 2               # Depth limit 2
  node project-structure.js -a                 # Analysis only
  `);
}

if (require.main === module) {
  main();
}

module.exports = ProjectStructure;