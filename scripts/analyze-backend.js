#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

class BackendAnalyzer {
  constructor() {
    this.stats = {
      totalFiles: 0,
      totalLines: 0,
      endpoints: 0,
      models: 0,
      routes: 0,
      controllers: 0,
      services: 0,
      middleware: 0,
      tests: 0
    };
    
    this.fileTypes = {
      '.py': 'Python',
      '.js': 'JavaScript',
      '.ts': 'TypeScript',
      '.json': 'JSON',
      '.md': 'Markdown',
      '.sql': 'SQL',
      '.yaml': 'YAML',
      '.yml': 'YAML',
      '.env': 'Environment'
    };
  }

  analyzeProject(rootDir) {
    console.log('🔍 BACKEND PROJECT ANALYSIS\n');
    
    // Check for framework
    this.detectFramework(rootDir);
    
    // Analyze structure
    this.analyzeDirectory(rootDir);
    
    // Print results
    this.printResults();
    
    // Check for common issues
    this.checkIssues(rootDir);
  }

  detectFramework(rootDir) {
    const frameworkIndicators = {
      'Django': ['manage.py', 'requirements.txt', 'wsgi.py'],
      'Flask': ['app.py', 'flask_app.py', 'requirements.txt'],
      'FastAPI': ['main.py', 'requirements.txt'],
      'Express': ['package.json', 'app.js', 'index.js'],
      'NestJS': ['nest-cli.json', 'package.json', 'tsconfig.json'],
      'Spring Boot': ['pom.xml', 'build.gradle', 'application.properties']
    };

    console.log('🏗️ Framework Detection:');
    for (const [framework, files] of Object.entries(frameworkIndicators)) {
      const found = files.some(file => fs.existsSync(path.join(rootDir, file)));
      if (found) {
        console.log(`   ✅ ${framework}`);
        return framework;
      }
    }
    console.log('   ❓ Unknown framework\n');
    return 'Unknown';
  }

  analyzeDirectory(dir, depth = 0) {
    if (depth > 5) return; // Limit recursion depth
    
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
      /__pycache__/,
      /\.pytest_cache/,
      /venv/,
      /env/,
      /\.idea/,
      /\.vscode/,
      /dist/,
      /build/
    ];
    
    return skipPatterns.some(pattern => pattern.test(filepath));
  }

  analyzeDirectoryType(dirName, dirPath) {
    const dirTypes = {
      'api': { type: 'API', increment: 'endpoints' },
      'routes': { type: 'Routes', increment: 'routes' },
      'controllers': { type: 'Controllers', increment: 'controllers' },
      'models': { type: 'Models', increment: 'models' },
      'services': { type: 'Services', increment: 'services' },
      'middleware': { type: 'Middleware', increment: 'middleware' },
      'tests': { type: 'Tests', increment: 'tests' },
      '__tests__': { type: 'Tests', increment: 'tests' },
      'test': { type: 'Tests', increment: 'tests' },
      'migrations': { type: 'Migrations' },
      'utils': { type: 'Utilities' },
      'helpers': { type: 'Helpers' },
      'config': { type: 'Configuration' },
      'database': { type: 'Database' },
      'db': { type: 'Database' }
    };

    if (dirTypes[dirName]) {
      const type = dirTypes[dirName];
      console.log(`   📁 ${dirName}/ (${type.type})`);
      
      if (type.increment && this.stats[type.increment] !== undefined) {
        const count = this.countFilesInDirectory(dirPath);
        this.stats[type.increment] += count;
      }
    }
  }

  countFilesInDirectory(dirPath) {
    try {
      const items = fs.readdirSync(dirPath);
      return items.filter(item => {
        const itemPath = path.join(dirPath, item);
        const stats = fs.statSync(itemPath);
        return !stats.isDirectory() && 
               (item.endsWith('.js') || 
                item.endsWith('.ts') || 
                item.endsWith('.py') ||
                item.endsWith('.json'));
      }).length;
    } catch {
      return 0;
    }
  }

  analyzeFile(filename, filepath) {
    this.stats.totalFiles++;
    
    // Get file type
    const ext = path.extname(filename);
    const type = this.fileTypes[ext] || 'Other';
    
    // Count lines
    try {
      const content = fs.readFileSync(filepath, 'utf8');
      const lines = content.split('\n').length;
      this.stats.totalLines += lines;
      
      // Special analysis for specific files
      if (filename === 'package.json' || filename === 'requirements.txt') {
        this.analyzeDependencies(filepath, content);
      } else if (filename === 'docker-compose.yml' || filename === 'Dockerfile') {
        console.log(`   🐳 ${filename} (Docker)`);
      }
    } catch (error) {
      // Skip binary files
    }
  }

  analyzeDependencies(filepath, content) {
    if (filepath.endsWith('package.json')) {
      try {
        const pkg = JSON.parse(content);
        console.log(`   📦 package.json (${pkg.name || 'Unnamed'} v${pkg.version || '?.?.?'})`);
        
        if (pkg.dependencies) {
          const depCount = Object.keys(pkg.dependencies).length;
          console.log(`      Dependencies: ${depCount}`);
        }
        
        if (pkg.devDependencies) {
          const devDepCount = Object.keys(pkg.devDependencies).length;
          console.log(`      Dev Dependencies: ${devDepCount}`);
        }
      } catch {}
    } else if (filepath.endsWith('requirements.txt')) {
      const lines = content.split('\n').filter(line => 
        line.trim() && !line.startsWith('#')
      ).length;
      console.log(`   📋 requirements.txt (${lines} packages)`);
    }
  }

  printResults() {
    console.log('\n📊 ANALYSIS RESULTS\n');
    
    console.log('📈 Statistics:');
    console.log(`   📄 Total Files: ${this.stats.totalFiles}`);
    console.log(`   📏 Total Lines: ${this.stats.totalLines.toLocaleString()}`);
    console.log(`   🔌 Endpoints: ${this.stats.endpoints}`);
    console.log(`   🗃️ Models: ${this.stats.models}`);
    console.log(`   🛣️ Routes: ${this.stats.routes}`);
    console.log(`   🎮 Controllers: ${this.stats.controllers}`);
    console.log(`   ⚙️ Services: ${this.stats.services}`);
    console.log(`   🛡️ Middleware: ${this.stats.middleware}`);
    console.log(`   🧪 Tests: ${this.stats.tests}`);
    
    if (this.stats.totalFiles > 0) {
      const avgLines = (this.stats.totalLines / this.stats.totalFiles).toFixed(1);
      console.log(`   📊 Average lines/file: ${avgLines}`);
    }
  }

  checkIssues(rootDir) {
    console.log('\n🔍 COMMON ISSUES CHECK\n');
    
    const issues = [];
    
    // Check for .env files
    if (fs.existsSync(path.join(rootDir, '.env'))) {
      console.log('   ⚠️  .env file found - make sure it\'s in .gitignore');
    }
    
    // Check for node_modules size
    const nodeModulesPath = path.join(rootDir, 'node_modules');
    if (fs.existsSync(nodeModulesPath)) {
      try {
        const stats = fs.statSync(nodeModulesPath);
        const sizeMB = stats.size / (1024 * 1024);
        if (sizeMB > 100) {
          console.log(`   ⚠️  node_modules is ${sizeMB.toFixed(1)} MB - consider cleaning`);
        }
      } catch {}
    }
    
    // Check for large files
    this.findLargeFiles(rootDir);
    
    if (issues.length === 0) {
      console.log('   ✅ No major issues found');
    }
  }

  findLargeFiles(dir, maxSizeMB = 1) {
    try {
      const items = fs.readdirSync(dir);
      
      for (const item of items) {
        const itemPath = path.join(dir, item);
        
        if (this.shouldSkip(itemPath)) continue;
        
        const stats = fs.statSync(itemPath);
        
        if (stats.isDirectory()) {
          this.findLargeFiles(itemPath, maxSizeMB);
        } else {
          const sizeMB = stats.size / (1024 * 1024);
          if (sizeMB > maxSizeMB && !item.includes('.min.') && !item.includes('.bundle.')) {
            console.log(`   ⚠️  Large file: ${item} (${sizeMB.toFixed(1)} MB)`);
          }
        }
      }
    } catch {}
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
  
  const analyzer = new BackendAnalyzer();
  analyzer.analyzeProject(targetDir);
}

module.exports = BackendAnalyzer;