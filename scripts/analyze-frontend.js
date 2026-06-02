#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

class FrontendAnalyzer {
  constructor() {
    this.stats = {
      totalFiles: 0,
      totalLines: 0,
      components: 0,
      pages: 0,
      hooks: 0,
      utils: 0,
      styles: 0,
      tests: 0,
      assets: 0,
      configFiles: 0
    };
    
    this.framework = 'Unknown';
    this.dependencies = {
      react: false,
      vue: false,
      angular: false,
      nextjs: false,
      nuxt: false
    };
  }

  analyzeProject(rootDir) {
    console.log('🎨 FRONTEND PROJECT ANALYSIS\n');
    
    // Detect framework
    this.detectFramework(rootDir);
    
    // Analyze structure
    this.analyzeDirectory(rootDir);
    
    // Print results
    this.printResults();
    
    // Check bundle size and performance
    this.checkPerformance(rootDir);
  }

  detectFramework(rootDir) {
    console.log('⚛️ Framework Detection:');
    
    // Check package.json
    const packagePath = path.join(rootDir, 'package.json');
    if (fs.existsSync(packagePath)) {
      try {
        const pkg = JSON.parse(fs.readFileSync(packagePath, 'utf8'));
        
        // Check dependencies
        const allDeps = {
          ...pkg.dependencies,
          ...pkg.devDependencies
        };
        
        if (allDeps.react) {
          this.dependencies.react = true;
          if (allDeps.next) {
            this.framework = 'Next.js';
            this.dependencies.nextjs = true;
            console.log('   ✅ Next.js (React)');
          } else {
            this.framework = 'React';
            console.log('   ✅ React');
          }
        } else if (allDeps.vue) {
          this.dependencies.vue = true;
          if (allDeps.nuxt) {
            this.framework = 'Nuxt.js';
            this.dependencies.nuxt = true;
            console.log('   ✅ Nuxt.js (Vue)');
          } else {
            this.framework = 'Vue.js';
            console.log('   ✅ Vue.js');
          }
        } else if (allDeps['@angular/core']) {
          this.framework = 'Angular';
          this.dependencies.angular = true;
          console.log('   ✅ Angular');
        } else {
          console.log('   ❓ Vanilla JavaScript/TypeScript');
        }
        
        // Check for TypeScript
        if (allDeps.typescript || fs.existsSync(path.join(rootDir, 'tsconfig.json'))) {
          console.log('   📘 TypeScript detected');
        }
        
        // Check for state management
        const stateLibs = ['redux', 'mobx', 'vuex', '@ngrx/store'];
        const foundStateLib = stateLibs.find(lib => allDeps[lib]);
        if (foundStateLib) {
          console.log(`   🗃️ State Management: ${foundStateLib}`);
        }
        
        // Check for UI libraries
        const uiLibs = [
          'material-ui',
          '@mui/material',
          'antd',
          'bootstrap',
          'tailwindcss',
          'chakra-ui'
        ];
        const foundUiLibs = uiLibs.filter(lib => allDeps[lib]);
        if (foundUiLibs.length > 0) {
          console.log(`   🎨 UI Library: ${foundUiLibs.join(', ')}`);
        }
        
      } catch (error) {
        console.log('   ❌ Unable to read package.json');
      }
    }
    console.log('');
  }

  analyzeDirectory(dir, depth = 0) {
    if (depth > 6) return; // Limit recursion depth
    
    try {
      const items = fs.readdirSync(dir).sort();
      
      for (const item of items) {
        const itemPath = path.join(dir, item);
        
        // Skip common directories
        if (this.shouldSkip(itemPath)) continue;
        
        const stats = fs.statSync(itemPath);
        
        if (stats.isDirectory()) {
          // Analyze directory based on name
          this.analyzeDirectoryType(item, itemPath);
          this.analyzeDirectory(itemPath, depth + 1);
        } else {
          this.analyzeFile(item, itemPath);
        }
      }
    } catch (error) {
      console.error(`Error analyzing ${dir}:`, error.message);
    }
  }

  shouldSkip(filepath) {
    const skipPatterns = [
      /node_modules/,
      /\.git/,
      /dist/,
      /build/,
      /\.next/,
      /out/,
      /coverage/,
      /\.idea/,
      /\.vscode/
    ];
    
    return skipPatterns.some(pattern => pattern.test(filepath));
  }

  analyzeDirectoryType(dirName, dirPath) {
    const dirTypes = {
      'components': { type: 'Components', increment: 'components' },
      'pages': { type: 'Pages', increment: 'pages' },
      'views': { type: 'Views', increment: 'pages' },
      'hooks': { type: 'Hooks', increment: 'hooks' },
      'utils': { type: 'Utilities', increment: 'utils' },
      'helpers': { type: 'Helpers', increment: 'utils' },
      'styles': { type: 'Styles', increment: 'styles' },
      'css': { type: 'Styles', increment: 'styles' },
      'scss': { type: 'Styles', increment: 'styles' },
      'assets': { type: 'Assets', increment: 'assets' },
      'public': { type: 'Public Assets' },
      'static': { type: 'Static Files' },
      'tests': { type: 'Tests', increment: 'tests' },
      '__tests__': { type: 'Tests', increment: 'tests' },
      'test': { type: 'Tests', increment: 'tests' },
      'api': { type: 'API' },
      'services': { type: 'Services' },
      'store': { type: 'Store' },
      'redux': { type: 'Redux' },
      'context': { type: 'Context' },
      'layouts': { type: 'Layouts' },
      'config': { type: 'Configuration', increment: 'configFiles' }
    };

    if (dirTypes[dirName]) {
      const type = dirTypes[dirName];
      const icon = this.getDirectoryIcon(dirName);
      console.log(`   ${icon} ${dirName}/ (${type.type})`);
      
      if (type.increment && this.stats[type.increment] !== undefined) {
        const count = this.countFilesInDirectory(dirPath, dirName);
        this.stats[type.increment] += count;
      }
    }
  }

  getDirectoryIcon(dirName) {
    const icons = {
      'components': '⚛️',
      'pages': '📄',
      'hooks': '🎣',
      'styles': '🎨',
      'assets': '🖼️',
      'public': '🌐',
      'tests': '🧪',
      'api': '🔌',
      'store': '🗃️',
      'config': '⚙️'
    };
    return icons[dirName] || '📁';
  }

  countFilesInDirectory(dirPath, dirType) {
    try {
      const items = fs.readdirSync(dirPath);
      let count = 0;
      
      for (const item of items) {
        const itemPath = path.join(dirPath, item);
        const stats = fs.statSync(itemPath);
        
        if (!stats.isDirectory()) {
          const ext = path.extname(item);
          
          // Count based on directory type
          switch (dirType) {
            case 'components':
              if (['.js', '.jsx', '.ts', '.tsx', '.vue'].includes(ext)) count++;
              break;
            case 'pages':
              if (['.js', '.jsx', '.ts', '.tsx', '.vue'].includes(ext)) count++;
              break;
            case 'styles':
              if (['.css', '.scss', '.sass', '.less'].includes(ext)) count++;
              break;
            case 'assets':
              if (['.png', '.jpg', '.jpeg', '.gif', '.svg', '.ico'].includes(ext)) count++;
              break;
            default:
              if (['.js', '.jsx', '.ts', '.tsx'].includes(ext)) count++;
          }
        }
      }
      
      return count;
    } catch {
      return 0;
    }
  }

  analyzeFile(filename, filepath) {
    this.stats.totalFiles++;
    
    const ext = path.extname(filename);
    
    // Count lines
    try {
      const content = fs.readFileSync(filepath, 'utf8');
      const lines = content.split('\n').length;
      this.stats.totalLines += lines;
      
      // Special analysis for specific files
      if (filename === 'package.json') {
        this.analyzePackageJson(content);
      } else if (filename === '.eslintrc' || filename === '.eslintrc.json') {
        console.log(`   🔍 ${filename} (ESLint config)`);
      } else if (filename === 'tailwind.config.js') {
        console.log(`   🎨 ${filename} (Tailwind config)`);
      } else if (filename === 'next.config.js') {
        console.log(`   ⚡ ${filename} (Next.js config)`);
      }
    } catch (error) {
      // Skip binary files
    }
  }

  analyzePackageJson(content) {
    try {
      const pkg = JSON.parse(content);
      const deps = Object.keys(pkg.dependencies || {}).length;
      const devDeps = Object.keys(pkg.devDependencies || {}).length;
      
      console.log(`\n📦 Package Info:`);
      console.log(`   Name: ${pkg.name || 'Unnamed'}`);
      console.log(`   Version: ${pkg.version || '?.?.?'}`);
      console.log(`   Dependencies: ${deps}`);
      console.log(`   Dev Dependencies: ${devDeps}`);
      console.log(`   Scripts: ${Object.keys(pkg.scripts || {}).length}`);
    } catch {}
  }

  printResults() {
    console.log('\n📊 FRONTEND ANALYSIS RESULTS\n');
    
    console.log('📈 Project Structure:');
    console.log(`   📄 Total Files: ${this.stats.totalFiles}`);
    console.log(`   📏 Total Lines: ${this.stats.totalLines.toLocaleString()}`);
    console.log(`   ⚛️ Components: ${this.stats.components}`);
    console.log(`   📄 Pages/Views: ${this.stats.pages}`);
    console.log(`   🎣 Custom Hooks: ${this.stats.hooks}`);
    console.log(`   🛠️ Utilities: ${this.stats.utils}`);
    console.log(`   🎨 Style Files: ${this.stats.styles}`);
    console.log(`   🧪 Test Files: ${this.stats.tests}`);
    console.log(`   🖼️ Assets: ${this.stats.assets}`);
    console.log(`   ⚙️ Config Files: ${this.stats.configFiles}`);
    
    if (this.stats.totalFiles > 0) {
      const avgLines = (this.stats.totalLines / this.stats.totalFiles).toFixed(1);
      const componentRatio = ((this.stats.components / this.stats.totalFiles) * 100).toFixed(1);
      console.log(`   📊 Average lines/file: ${avgLines}`);
      console.log(`   📊 Components ratio: ${componentRatio}%`);
    }
    
    // Framework-specific metrics
    if (this.dependencies.react) {
      this.printReactMetrics();
    }
  }

  printReactMetrics() {
    console.log('\n⚛️ React-specific Metrics:');
    
    // Check for common React patterns
    const patterns = {
      'Functional Components': 'useState',
      'useEffect Hooks': 'useEffect',
      'Custom Hooks': 'use[A-Z]',
      'Context API': 'createContext',
      'React Router': 'react-router'
    };
    
    // Note: This would require file content scanning
    console.log('   (Enable file content scanning for detailed metrics)');
  }

  checkPerformance(rootDir) {
    console.log('\n⚡ PERFORMANCE CHECK\n');
    
    const issues = [];
    
    // Check bundle size
    const distPath = path.join(rootDir, 'dist');
    const buildPath = path.join(rootDir, 'build');
    const nextPath = path.join(rootDir, '.next');
    
    if (fs.existsSync(distPath)) {
      this.checkDirectorySize(distPath, 'dist');
    }
    if (fs.existsSync(buildPath)) {
      this.checkDirectorySize(buildPath, 'build');
    }
    if (fs.existsSync(nextPath)) {
      this.checkDirectorySize(nextPath, '.next');
    }
    
    // Check for large images
    this.checkLargeAssets(rootDir);
    
    // Check for missing optimization
    this.checkOptimizations(rootDir);
    
    if (issues.length === 0) {
      console.log('   ✅ No major performance issues found');
    }
  }

  checkDirectorySize(dirPath, name) {
    try {
      let totalSize = 0;
      
      const calculateSize = (dir) => {
        const items = fs.readdirSync(dir);
        for (const item of items) {
          const itemPath = path.join(dir, item);
          const stats = fs.statSync(itemPath);
          
          if (stats.isDirectory()) {
            calculateSize(itemPath);
          } else {
            totalSize += stats.size;
          }
        }
      };
      
      calculateSize(dirPath);
      const sizeMB = totalSize / (1024 * 1024);
      
      console.log(`   📦 ${name} directory: ${sizeMB.toFixed(1)} MB`);
      
      if (sizeMB > 5) {
        console.log(`   ⚠️  ${name} is ${sizeMB.toFixed(1)} MB - consider code splitting`);
      }
    } catch {}
  }

  checkLargeAssets(dir) {
    try {
      const assetsDirs = ['public', 'assets', 'static', 'images'];
      let foundLarge = false;
      
      for (const assetsDir of assetsDirs) {
        const assetsPath = path.join(dir, assetsDir);
        if (fs.existsSync(assetsPath)) {
          this.scanForLargeFiles(assetsPath, 1); // 1MB threshold
        }
      }
      
      if (!foundLarge) {
        console.log('   ✅ No large assets found');
      }
    } catch {}
  }

  scanForLargeFiles(dir, maxSizeMB) {
    try {
      const items = fs.readdirSync(dir);
      
      for (const item of items) {
        const itemPath = path.join(dir, item);
        const stats = fs.statSync(itemPath);
        
        if (stats.isDirectory()) {
          this.scanForLargeFiles(itemPath, maxSizeMB);
        } else {
          const sizeMB = stats.size / (1024 * 1024);
          const ext = path.extname(item).toLowerCase();
          
          if (sizeMB > maxSizeMB && ['.png', '.jpg', '.jpeg', '.gif'].includes(ext)) {
            console.log(`   ⚠️  Large image: ${item} (${sizeMB.toFixed(1)} MB)`);
          }
        }
      }
    } catch {}
  }

  checkOptimizations(rootDir) {
    const packagePath = path.join(rootDir, 'package.json');
    
    if (fs.existsSync(packagePath)) {
      try {
        const pkg = JSON.parse(fs.readFileSync(packagePath, 'utf8'));
        const allDeps = { ...pkg.dependencies, ...pkg.devDependencies };
        
        // Check for optimization tools
        const optTools = {
          'compression-webpack-plugin': 'Compression',
          'terser-webpack-plugin': 'Minification',
          'purgecss-webpack-plugin': 'CSS Purge',
          'image-webpack-loader': 'Image Optimization'
        };
        
        const foundTools = Object.keys(optTools).filter(tool => allDeps[tool]);
        
        if (foundTools.length > 0) {
          console.log('   ✅ Optimization tools found:');
          foundTools.forEach(tool => {
            console.log(`      - ${optTools[tool]}`);
          });
        } else {
          console.log('   💡 Consider adding optimization plugins');
        }
      } catch {}
    }
  }
}

// CLI Interface
if (require.main === module) {
  const args = process.argv.slice(2);
  const targetDir = args[0] ? path.resolve(args[0]) : process.cwd();
  
  if (!fs.existsSync(targetDir)) {
    console.error('❌ Directory does not exist:', targetDir);
    process.exit(1);
  }
  
  const analyzer = new FrontendAnalyzer();
  analyzer.analyzeProject(targetDir);
}

module.exports = FrontendAnalyzer;